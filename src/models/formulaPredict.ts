// Predictions from formula fits on new data (1.22.0): the model matrix of a fit's right-hand side on new data, with
// the fit's factor levels and contrasts and the state of its calls (poly, scale, ns, bs, factor: R's safe
// prediction, see src/models/formulaExpr.ts), the offset() terms evaluated on the new data.
//
// Written for rStats.js (no ported code) from oracle/formula-behaviour.md (log 1.5-1.6, 2.4-2.7). As R's predict with
// na.action = na.pass, a row with a missing value gets NaN columns (its prediction NaN), and a factor level not seen in
// the fit is an error ("factor g has new level d").

import { dotColumns, expandDot, formulaCalls, parseFormula, termsOf, type FormulaNode, type ParsedFormula } from "./formula.js";
import { qr } from "../linalg/qr.js";
import { exprVariables, type FormulaState } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import { design, type ColumnPart, type Design, type DesignContrast } from "./modelMatrix.js";
import { fittedLevels, levelText } from "../internal/levels.js";
import { naLabels } from "../internal/missing.js";
import { maxOf } from "../internal/extremes.js";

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
  /** glm: the offset option was given as an array, whose values for new rows are not known */
  offsetArray?: boolean;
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

/** The fit's right-hand side as a design on other data, with the fit's levels, contrasts and state of its calls */
function designOn(info: FormulaModelInfo, newdata: DataFrame): Design {
  const parsed: ParsedFormula = { response: undefined, rhs: info.rhs };
  const levels: Record<string, string[]> = {};
  for (const [name, lv] of Object.entries(info.xlevels)) if (Object.hasOwn(newdata, name)) levels[name] = fittedLevels(lv);
  const options = {
    intercept: info.intercept,
    formulaState: info.state,
    anyResponse: true,
    ...(info.contrasts === undefined ? {} : { contrasts: info.contrasts }),
  };
  let d = design(parsed, newdata, { levels, ...options });
  if (d.colNames.length !== info.colNames.length) {
    // a factor call (factor(g)) keeps the levels of its column, also one whose only rows the fit dropped: the columns
    // are those of the fit's levels, as for a plain column
    const calls: Record<string, string[]> = {};
    d.terms.variables.forEach((v, i) => {
      const fv = d.frame.variables[i];
      const fitted = Object.hasOwn(info.xlevels, v) ? info.xlevels[v]! : undefined;
      if (fitted === undefined || Object.hasOwn(newdata, v) || fv?.kind !== "factor") return;
      for (const code of fv.codes) {
        const label = code < 0 ? undefined : fv.levels[code]!;
        if (label !== undefined && !fitted.includes(label)) throw new RangeError(`factor ${v} has new level ${label}`);
      }
      calls[v] = fittedLevels(fitted);
    });
    d = design(parsed, newdata, { levels: { ...levels, ...calls }, ...options });
  }
  return d;
}

/**
 * What each column of a fit's model matrix stands for (see {@link ColumnPart}) and which columns of the data each part
 * reads, from the data and rows of the fit. The columns are those of `colNames`, aliased ones included; `x` holds their
 * values, one array per row.
 */
export function fitColumns(info: FormulaModelInfo, data: DataFrame, rows: readonly number[]): { x: number[][]; parts: ColumnPart[][]; columnsOf: (variable: string) => readonly string[]; calls: ReturnType<typeof formulaCalls>; offsets: string[] } {
  const parsed: ParsedFormula = { response: undefined, rhs: info.rhs };
  const calls = formulaCalls(parsed);
  const d = designOn(info, dataRows(data, rows));
  if (d.colNames.length !== info.colNames.length || d.colNames.some((c, j) => c !== info.colNames[j])) {
    throw new RangeError("the data do not give the model's columns (pass the data it was fitted on)");
  }
  return { x: d.x, parts: d.columnParts(), columnsOf: (variable) => (calls.has(variable) ? exprVariables(calls.get(variable)!) : [variable]), calls, offsets: d.terms.offsets.map((v) => d.terms.variables[v]!) };
}

/** The rows `rows` of a data frame (a column too short for them is left as it is) */
export function dataRows(data: DataFrame, rows: readonly number[]): DataFrame {
  const n = (rows.at(-1) ?? -1) + 1;
  return Object.fromEntries(Object.entries(data).map(([k, col]) => {
    const c = col as ArrayLike<unknown> | null | undefined;
    return [k, typeof c === "object" && c !== null && c.length >= n ? rows.map((r) => c[r]) : col];
  })) as DataFrame;
}

/**
 * New data with "" (an empty cell) as the missing value null wherever the fit cannot have met it as a value: a column
 * that the fit read as numbers, or a factor without the level "". `levels` are those of the fit's factors (by variable,
 * such as "g" or "factor(g)"), `data` the fit's data where it is at hand: a column of strings holding "" may be
 * compared with "" in a call, and stays; a fit that does not keep its data keeps the names of those columns instead
 * ({@link blankColumns}). `newdata` itself when there is nothing to change
 */
export function blankCells<T>(newdata: T, levels: Readonly<Record<string, readonly unknown[]>>, data: object | readonly string[] | undefined): T {
  if (!isDataFrame(newdata)) return newdata;
  let out: Record<string, unknown> | undefined;
  for (const [name, column] of Object.entries(newdata)) {
    const values = column as ArrayLike<unknown> | null | undefined;
    if (!Array.isArray(values) || !values.includes("")) continue;
    if (Object.hasOwn(levels, name)) {
      if (levels[name]!.includes("")) continue;
    } else {
      // a column that a call reads: factor(g), interaction(g, h), ifelse(g == "", ...)
      const word = new RegExp(`(^|[^A-Za-z0-9._])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9._])`);
      if (Object.entries(levels).some(([key, lv]) => lv.includes("") && word.test(key))) continue;
      if (Array.isArray(data) ? data.includes(name) : holdsBlank((data as Record<string, unknown> | undefined)?.[name])) continue;
    }
    (out ??= { ...(newdata as Record<string, unknown>) })[name] = values.map((v) => (v === "" ? null : v));
  }
  return (out ?? newdata) as T;
}

const holdsBlank = (column: unknown): boolean => Array.isArray(column) && column.includes("") && (naLabels(column) as readonly unknown[]).includes("");

/** The columns of strings of a fit's data that hold "" as a value, as an option of the fit's model (none: no field) */
export function blankColumns(data: DataFrame): { blankColumns?: string[] } {
  const names = Object.keys(data).filter((name) => holdsBlank(data[name]));
  return names.length === 0 ? {} : { blankColumns: names };
}

/** An error for a value of a factor's column in new data that is none of the fit's levels */
export function checkNewLevels(name: string, column: ArrayLike<unknown>, levels: readonly string[]): void {
  let values = Array.from(column);
  // ("" among numbers is a missing value, as in the fit's data)
  if (values.includes("")) values = naLabels(values);
  for (const v of values) {
    // (a missing value is null, undefined or NaN, as in the model frame: 1.43.0)
    if (v === null || v === undefined || (typeof v === "number" && Number.isNaN(v))) continue;
    // labelled as the model frame labels them (levelText), so that a value is checked against the level it is matched
    // to there: Inf and 0.1 + 0.2 are found, and 1 is new against "1.0" (experiments/debug144-log.md M4)
    const label = typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : levelText(v);
    if (!levels.includes(label)) throw new RangeError(`factor ${name} has new level ${label}`);
  }
}

/**
 * The rows of the fit's model matrix for new data (one per row of `newdata`, NaN where a value is missing) and the
 * offset of each row (0 without offset() terms, NaN where missing).
 */
export function predictionMatrix(info: FormulaModelInfo, newdata: DataFrame): { x: number[][]; offset: number[]; n: number; warnings: string[] } {
  newdata = blankCells(newdata, info.xlevels, info.data);
  // a level not seen in the fit, in a plain column (calls check theirs)
  for (const [name, levels] of Object.entries(info.xlevels)) {
    if (Object.hasOwn(newdata, name)) checkNewLevels(name, newdata[name] as ArrayLike<unknown>, levels);
  }
  const d = designOn(info, newdata);
  // the rows of the variables the model uses, not of the first column (experiments/debug144-log.md M2)
  const n = d.rowCount;
  if (d.colNames.length !== info.colNames.length || d.colNames.some((c, j) => c !== info.colNames[j])) {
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

/**
 * Without an intercept the first factor of a formula has an indicator for every level and so holds the constant; the
 * columns left when that term is taken out of the fit's matrix are those of the later factors' contrasts, a space that
 * the formula without the term does not have (y ~ h + g - 1 without h would be "g with the mean of level a fixed at
 * 0"). This gives the model matrix of the formula with the terms `labels` alone (and no intercept) on the fit's rows,
 * when its column space is inside that of the fit's matrix `x` and differs from that of its columns `cols`; else
 * undefined, and the columns are the reduced model (R's drop1 and car's Anova take the columns in every case).
 * The rank is judged on the rows of positive weight.
 */
export function marginalDesign(fit: object, labels: readonly string[], x: readonly (readonly number[])[], cols: readonly number[], weights?: ArrayLike<number>): number[][] | undefined {
  const info = formulaInfoOf(fit);
  if (info?.data === undefined || info.rows === undefined || info.intercept || labels.length === 0) return undefined;
  const rows = info.rows;
  const n = maxOf(rows) + 1;
  const data = Object.fromEntries(Object.entries(info.data).map(([name, c]) => [name, (c as ArrayLike<unknown> | undefined)?.length! >= n && typeof c !== "string" ? rows.map((i) => (c as ArrayLike<unknown>)[i]) : c])) as DataFrame;
  const parsed = parseFormula(`~ ${labels.join(" + ")} - 1`);
  const d = design(parsed, data, {
    levels: Object.fromEntries(Object.entries(info.xlevels).map(([name, lv]) => [name, fittedLevels(lv)])),
    formulaState: info.state,
    anyResponse: true,
    ...(info.contrasts === undefined ? {} : { contrasts: info.contrasts }),
  });
  if (d.x.length !== x.length) return undefined;
  const used = x.flatMap((_, i) => (weights === undefined || weights[i]! > 0 ? [i] : []));
  const rank = (m: readonly (readonly number[])[]): number => ((m[0]?.length ?? 0) === 0 ? 0 : qr(used.map((i) => [...m[i]!])).rank);
  const own = x.map((r) => cols.map((j) => r[j]!));
  const reduced = rank(d.x);
  const nested = rank(x.map((r, i) => [...r, ...d.x[i]!])) === rank(x);
  const same = reduced === rank(own) && rank(own.map((r, i) => [...r, ...d.x[i]!])) === reduced;
  return nested && !same ? d.x : undefined;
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
