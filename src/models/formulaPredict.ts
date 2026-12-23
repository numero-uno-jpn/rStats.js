// Predictions from formula fits on new data (1.22.0): the model matrix of a fit's right-hand side on new data, with
// the fit's factor levels and contrasts and the state of its calls (poly, scale, ns, bs, factor: R's safe
// prediction, see src/models/formulaExpr.ts), the offset() terms evaluated on the new data.
//
// Written for rStats.js (no ported code) from oracle/formula-behaviour.md (log 1.5-1.6, 2.4-2.7). As R's predict with
// na.action = na.pass, a row with a missing value gets NaN columns (its prediction NaN), and a factor level not seen in
// the fit is an error ("factor g has new level d").

import { dotColumns, expandDot, formulaCalls, termsOf, type FormulaNode, type ParsedFormula } from "./formula.js";
import { exprVariables, type FormulaState } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { design, type Design, type DesignContrast } from "./modelMatrix.js";
import { fittedLevels, levelText } from "../internal/levels.js";

/** What a formula fit keeps to build its model matrix on new data. */
export interface FormulaModelInfo {
  /** The right-hand side with `.` expanded (and without the parts the fit handles itself) */
  rhs: FormulaNode;
  intercept: boolean;
  state: FormulaState;
  /** The levels of the factors of the fit (plain columns and calls) */
  xlevels: Record<string, string[]>;
  contrasts?: Record<string, DesignContrast>;
  colNames: string[];
  /** The fit's offset argument when it named a column (evaluated on new data too, as R) */
  offsetColumn?: string;
  /** The data frame given to the fit (the same object: the reference grids of emmeans read its variables) */
  data?: DataFrame;
  /** 0-based indices of the rows of `data` the fit used */
  rows?: number[];
}

/** The information of a fit's design for predictions (rhs as used, `.` expanded with the fit's data columns) */
export function formulaModelInfo(parsed: ParsedFormula, d: Design, data: DataFrame, contrasts?: Record<string, DesignContrast>, rhs: FormulaNode | undefined = parsed.rhs): FormulaModelInfo {
  const xlevels: Record<string, string[]> = {};
  d.terms.variables.forEach((v, i) => {
    const fv = d.frame.variables[i];
    if (i !== d.terms.response && fv?.kind === "factor") xlevels[v] = fv.levels;
  });
  const info: FormulaModelInfo = {
    rhs: expandDot(rhs ?? { type: "num", value: 1, text: "1" }, dotColumns(parsed, Object.keys(data))),
    intercept: d.terms.intercept,
    state: d.formulaState,
    xlevels,
    colNames: d.colNames,
    data,
    rows: d.frame.rows,
  };
  if (contrasts !== undefined) info.contrasts = contrasts;
  return info;
}

/**
 * Keeps the information with a fit, as its field `formulaInfo` (plain data: a copy of the fit, by a spread or JSON,
 * has it too)
 */
export function attachFormulaInfo<T extends object>(fit: T, info: FormulaModelInfo): T {
  (fit as { formulaInfo?: FormulaModelInfo }).formulaInfo = info;
  return fit;
}

/** The information kept with a fit, if it was fitted from a formula */
export function formulaInfoOf(fit: object): FormulaModelInfo | undefined {
  const info = (fit as { formulaInfo?: unknown }).formulaInfo;
  return typeof info === "object" && info !== null ? (info as FormulaModelInfo) : undefined;
}

/** Whether a value is a data frame (an object of columns) rather than a matrix or a vector */
export const isDataFrame = (v: unknown): v is DataFrame => typeof v === "object" && v !== null && !Array.isArray(v) && !ArrayBuffer.isView(v);

/**
 * The rows of the fit's model matrix for new data (one per row of `newdata`, NaN where a value is missing) and the
 * offset of each row (0 without offset() terms, NaN where missing).
 */
export function predictionMatrix(info: FormulaModelInfo, newdata: DataFrame): { x: number[][]; offset: number[]; n: number; warnings: string[] } {
  // a level not seen in the fit, in a plain column (calls check theirs)
  for (const [name, levels] of Object.entries(info.xlevels)) {
    if (!Object.hasOwn(newdata, name)) continue;
    const col = Array.from(newdata[name] as ArrayLike<unknown>);
    for (const v of col) {
      // (a missing value is null, undefined or NaN, as in the model frame: 1.43.0)
      if (v === null || v === undefined || (typeof v === "number" && Number.isNaN(v))) continue;
      // labelled as the model frame labels them (levelText), so that a value is checked against the level it is matched
      // to there: Inf and 0.1 + 0.2 are found, and 1 is new against "1.0" (experiments/debug144-log.md M4)
      const label = typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : levelText(v);
      if (!levels.includes(label)) {
        throw new RangeError(`factor ${name} has new level ${label}`);
      }
    }
  }
  const parsed: ParsedFormula = { response: undefined, rhs: info.rhs };
  const levels: Record<string, string[]> = {};
  for (const [name, lv] of Object.entries(info.xlevels)) if (Object.hasOwn(newdata, name)) levels[name] = fittedLevels(lv);
  const d = design(parsed, newdata, {
    levels,
    intercept: info.intercept,
    formulaState: info.state,
    anyResponse: true,
    ...(info.contrasts === undefined ? {} : { contrasts: info.contrasts }),
  });
  // the rows of the variables the model uses, not of the first column (experiments/debug144-log.md M2)
  const n = d.rowCount;
  const pos = d.colNames.map((c) => info.colNames.indexOf(c));
  if (d.colNames.length !== info.colNames.length || pos.some((p, j) => p !== j)) {
    throw new RangeError(`the model matrix of newdata has the columns ${d.colNames.join(", ")}, not those of the fit (${info.colNames.join(", ")})`);
  }
  const x: number[][] = Array.from({ length: n }, () => new Array<number>(info.colNames.length).fill(NaN));
  const offset = new Array<number>(n).fill(d.offset === undefined ? 0 : NaN);
  d.frame.rows.forEach((r, k) => {
    x[r] = d.x[k]!;
    if (d.offset !== undefined) offset[r] = d.offset[k]!;
  });
  return { x, offset, n, warnings: d.warnings };
}

/** The variables of a fit's formula (columns and calls), those of each term, and the columns that a variable reads */
export function termVariables(info: FormulaModelInfo): { variables: string[]; terms: string[][]; columnsOf: (variable: string) => readonly string[] } {
  const parsed: ParsedFormula = { response: undefined, rhs: info.rhs };
  const { variables, terms } = termsOf(parsed, []);
  const calls = formulaCalls(parsed);
  return {
    variables,
    terms: terms.map((t) => t.map((j) => variables[j]!)),
    columnsOf: (variable) => (calls.has(variable) ? exprVariables(calls.get(variable)!) : [variable]),
  };
}

/**
 * Keeps the state of a fit's calls with the fit, as its field `formulaState` (for the fits whose predictions rebuild
 * their own design; nothing for a fit without calls)
 */
export function setFormulaState<T extends object>(fit: T, state: FormulaState): T {
  if (Object.keys(state).length > 0) (fit as { formulaState?: FormulaState }).formulaState = state;
  return fit;
}

/** The design option that makes a prediction reuse the state of the fit's calls (none for a fit without calls) */
export function predictionState(fit: object): { formulaState?: FormulaState } {
  const own = (fit as { formulaState?: unknown }).formulaState;
  const s = (typeof own === "object" && own !== null ? (own as FormulaState) : undefined) ?? formulaInfoOf(fit)?.state;
  return s === undefined || Object.keys(s).length === 0 ? {} : { formulaState: s };
}
