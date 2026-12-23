// Model frames: the variables of a formula taken from a data frame, with the rows that have a missing value dropped
// and string and boolean columns turned into factors (R's model.frame with na.omit).
//
// Written for rStats.js (no ported code) from oracle/anova-behaviour.md ("Data and missing values"). A string
// column is a factor formed from the rows kept (R's factor() after na.omit): its levels are the distinct values of
// those rows sorted by code point, unless `levels` gives them; a boolean column always has the levels FALSE and TRUE
// (R keeps it logical, and model.matrix codes a logical with both levels); numeric columns stay numeric.
// `dropUnusedLevels` removes the levels of the columns with `levels` given that have no row left (R's
// drop.unused.levels = TRUE, used by lm and aov); it does not apply to boolean columns. Functions that group rows by
// a variable use the levels present (`presentLevels`).

import { naNumbers } from "../internal/missing.js";
import { float64Column } from "../internal/typed.js";
import type { Sample } from "../htest/types.js";
import { currentUsage } from "../internal/dataUsage.js";
import { emptyIsMissingIn, levelKey, type LevelValue } from "../internal/levels.js";

/**
 * A data frame: an object of columns of equal length. `null` (and `NaN` in a numeric column) is a missing value.
 *
 * @category Data frames
 */
export type DataFrame = Record<string, readonly (number | string | boolean | null)[] | Float64Array>;

/** A variable of a model frame: numeric values, or a factor (level index per row). */
export type FrameVariable =
  | { kind: "numeric"; values: number[] }
  | { kind: "factor"; levels: string[]; codes: number[] }
  /** A variable of several columns (poly(), ns(), bs()): one array of values per column, rows kept */
  | { kind: "matrix"; colNames: string[]; columns: number[][] };

/** Result of {@link modelFrame}. */
export interface ModelFrame {
  /** 0-based indices of the rows of the data that were kept. */
  rows: number[];
  /** One entry per variable (in the order given), restricted to the rows kept. */
  variables: FrameVariable[];
  /** The weights of the rows kept (absent without weights). */
  weights?: number[];
}

/** Options for {@link modelFrame}. */
export interface ModelFrameOptions {
  /**
   * The order of the levels of factors (`factor(x, levels = ...)`); values not among them are missing. The levels are
   * matched by their text as R's as.character writes them (numbers with 15 digits, booleans "TRUE" / "FALSE"), so
   * numbers and booleans may be given as well as strings (1.46.0). A missing value (null, NaN, the empty string) is not
   * a level, and an empty string in the column is missing (the user's decision (a)-1 of 2026-12-16).
   */
  levels?: Readonly<Record<string, readonly LevelValue[]>>;
  /** Weights: an array parallel to the rows of the data, or the name of a numeric column. */
  weights?: Sample | string;
  /** Drop the levels of the columns with `levels` given that have no row left (not those of boolean columns). */
  dropUnusedLevels?: boolean;
  /** Variables of several columns (the calls poly(), ns(), bs() of a formula), by name; a row is missing when any column is NaN */
  matrices?: Record<string, { cols: readonly (readonly number[])[]; names: readonly string[] }>;
  /**
   * Rows of variables made from a column with levels given (the survival formulas' Surv event, strata(), cluster(),
   * frailty()) that are missing because the value is not among those levels: dataUsage records them as "notInLevels"
   */
  notInLevels?: Readonly<Record<string, readonly boolean[]>>;
  /**
   * Values over all rows of arguments that are no variable of `names` (the mixed models' offset, mustart and
   * etastart), by the name R's model frame gives them ("(offset)"): a row is missing where one is NaN, and dataUsage
   * records it as "missing" in that name
   */
  missingIn?: Readonly<Record<string, readonly number[]>>;
}

/** Comparison of strings by code point (not by UTF-16 code unit) */
export function compareCodePoints(a: string, b: string): number {
  const ia = a[Symbol.iterator]();
  const ib = b[Symbol.iterator]();
  for (;;) {
    const x = ia.next();
    const y = ib.next();
    if (x.done) return y.done ? 0 : -1;
    if (y.done) return 1;
    const d = x.value.codePointAt(0)! - y.value.codePointAt(0)!;
    if (d !== 0) return d;
  }
}

type Raw = readonly (number | string | boolean | null)[] | Float64Array;

/** How a factor's levels were set: given by `levels`, the values of a string column, or FALSE and TRUE */
type LevelSource = "given" | "values" | "logical";

/** A column as a variable over all rows, with a missing flag per row */
function convert(
  name: string,
  col: Raw,
  levels: readonly LevelValue[] | undefined,
): { v: FrameVariable; missing: boolean[]; source?: LevelSource; notInLevels?: boolean[] } {
  if (col instanceof Float64Array && levels === undefined) {
    const values = Array.from(col);
    return { v: { kind: "numeric", values }, missing: values.map((x) => Number.isNaN(x)) };
  }
  // a column of numbers (and missing values) in one pass
  if (levels === undefined) {
    const raw = col as ArrayLike<unknown>;
    const values = new Array<number>(raw.length);
    const missing = new Array<boolean>(raw.length);
    let i = 0;
    for (; i < raw.length; i++) {
      const x = raw[i] ?? NaN;
      if (typeof x !== "number") break;
      values[i] = x;
      missing[i] = Number.isNaN(x);
    }
    if (i === raw.length) return { v: { kind: "numeric", values }, missing };
  }
  let vals = Array.from(col as ArrayLike<number | string | boolean | null | undefined>);
  // ("" among numbers is a missing value, 1.49.2; in a column of strings it stays a level: naNumbers)
  if (levels === undefined && vals.includes("")) vals = naNumbers(vals);
  // a missing value is null, NaN or undefined in a column of any kind (as the formula's own columns,
  // src/models/formulaExpr.ts; a NaN or undefined in a string column threw "mixes string and number values", 1.43.0)
  const isMissing = (x: unknown): boolean => x === null || x === undefined || (typeof x === "number" && Number.isNaN(x));
  const kinds = new Set(vals.filter((x) => !isMissing(x)).map((x) => typeof x));
  if (kinds.size > 1) throw new TypeError(`column '${name}' mixes ${[...kinds].join(" and ")} values`);
  const kind = [...kinds][0] ?? "number";
  if (kind !== "number" && kind !== "string" && kind !== "boolean") throw new TypeError(`column '${name}' has values of an unsupported type`);
  if (kind === "number" && levels === undefined) {
    const values = vals.map((x) => (isMissing(x) ? NaN : (x as number)));
    return { v: { kind: "numeric", values }, missing: values.map((x) => Number.isNaN(x)) };
  }
  // the text of a value as R's as.character writes it (shared with the levels of the array forms, internal/levels.ts);
  // with levels given an empty string is missing too (the user's decision (a)-1; R keeps "" as a value, so the row of
  // an "" not among the levels is dropped as in R, but "" cannot be listed)
  const str = (x: number | string | boolean | null | undefined): string | null => levelKey(x, emptyIsMissingIn(levels)) ?? null;
  const labels = vals.map(str);
  let lev: string[];
  if (levels !== undefined) {
    if (!Array.isArray(levels)) throw new TypeError(`levels of '${name}' must be an array`);
    lev = Array.from(levels, (l) => {
      const t = levelKey(l, emptyIsMissingIn(levels));
      if (t === undefined) throw new TypeError(`levels of '${name}' must be numbers, strings or booleans`);
      if (t === null) throw new RangeError(`levels of '${name}' cannot contain a missing value (null, NaN or the empty string "")`);
      return t;
    });
    const seen = new Set<string>();
    const dup = lev.findIndex((l) => seen.size === seen.add(l).size);
    if (dup >= 0) throw new RangeError(`factor level [${dup + 1}] is duplicated`);
  }
  else if (kind === "boolean") lev = ["FALSE", "TRUE"];
  else lev = [...new Set(labels.filter((x): x is string => x !== null))].sort(compareCodePoints);
  const pos = new Map(lev.map((l, i) => [l, i]));
  // a value not among the given levels is missing, as in R (its row is dropped; dataUsage gives the reason
  // "notInLevels", and naAction "fail" is an error as R's na.fail of the NA that factor() makes)
  const codes = labels.map((l) => (l === null ? -1 : (pos.get(l) ?? -1)));
  const source: LevelSource = levels !== undefined ? "given" : kind === "boolean" ? "logical" : "values";
  const notInLevels = levels === undefined ? undefined : labels.map((l, i) => l !== null && codes[i]! < 0);
  return { v: { kind: "factor", levels: lev, codes }, missing: codes.map((c) => c < 0), source, ...(notInLevels === undefined ? {} : { notInLevels }) };
}

/** A factor restricted to its levels that occur in `codes` (their order kept) */
function dropUnused(levels: readonly string[], codes: readonly number[]): { levels: string[]; codes: number[] } {
  const used = levels.map(() => false);
  for (const c of codes) used[c] = true;
  const map = new Map<number, number>();
  const kept = levels.filter((_, k) => {
    if (used[k]) map.set(k, map.size);
    return used[k];
  });
  return { levels: kept, codes: codes.map((c) => map.get(c)!) };
}

/**
 * A factor variable of a model frame with only the levels that occur in its rows (in level order), for functions
 * that group the rows by it: a boolean column keeps both levels in the frame, but its groups are the values present.
 */
export function presentLevels(v: { levels: readonly string[]; codes: readonly number[] }): { levels: string[]; codes: number[] } {
  return dropUnused(v.levels, v.codes);
}

/**
 * The model frame of the given variables: each variable taken from the data, the rows with a missing value in any
 * of them (or in the weights) dropped.
 *
 * Errors as R: `object 'Q' not found` for a variable that is not a column, `variable lengths differ (found for 'x')`
 * for columns of different lengths.
 */
export function modelFrame(data: DataFrame, names: readonly string[], options: ModelFrameOptions = {}): ModelFrame {
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const matrices = options.matrices ?? {};
  const isMatrix = (v: string): boolean => Object.hasOwn(matrices, v);
  const cols: Raw[] = names.map((v) => {
    if (isMatrix(v)) return Float64Array.from(matrices[v]!.cols[0] ?? []);
    const c = Object.prototype.hasOwnProperty.call(data, v) ? data[v] : undefined;
    if (c === undefined) throw new RangeError(`object '${v}' not found`);
    const column = float64Column(c);
    if (!Array.isArray(column) && !(column instanceof Float64Array)) throw new TypeError(`column '${v}' must be an array`);
    return column;
  });
  let w: Raw | undefined;
  if (typeof options.weights === "string") {
    const c = Object.prototype.hasOwnProperty.call(data, options.weights) ? data[options.weights] : undefined;
    if (c === undefined) throw new RangeError(`object '${options.weights}' not found`);
    w = float64Column(c);
  } else if (options.weights !== undefined) w = Array.from(options.weights);
  const n = cols.length > 0 ? cols[0]!.length : (w?.length ?? Object.values(data)[0]?.length ?? 0);
  names.forEach((v, i) => {
    if (cols[i]!.length !== n) throw new RangeError(`variable lengths differ (found for '${v}')`);
  });
  if (w !== undefined && w.length !== n) throw new RangeError("variable lengths differ (found for '(weights)')");
  // own properties only: a column named toString has no given levels unless they are given
  const { levels } = options;
  const conv = names.map((v, i) => {
    if (isMatrix(v)) {
      const m = matrices[v]!;
      const missing = Array.from({ length: n }, (_, r) => m.cols.some((c) => Number.isNaN(c[r]!)));
      return { v: { kind: "matrix", colNames: [...m.names], columns: m.cols.map((c) => Array.from(c)) } as FrameVariable, missing };
    }
    const c = convert(v, cols[i]!, levels !== undefined && Object.hasOwn(levels, v) ? levels[v] : undefined);
    const given = options.notInLevels !== undefined && Object.hasOwn(options.notInLevels, v) ? options.notInLevels[v] : undefined;
    return given === undefined ? c : { ...c, notInLevels: c.missing.map((m, r) => m && (c.notInLevels?.[r] === true || given[r] === true)) };
  });
  let weights: number[] | undefined;
  if (w !== undefined) {
    weights = Array.from(w as ArrayLike<unknown>, (x) => {
      // undefined is missing, as in a column of the data (experiments/debug144-log.md M8)
      // ("" is missing too, as among the numbers of a column)
      if (x === null || x === undefined || x === "") return NaN;
      if (typeof x !== "number") throw new TypeError("the weights must be numeric");
      return x;
    });
  }
  const missingIn = Object.entries(options.missingIn ?? {});
  const rows: number[] = [];
  // the rows left out, with the variables that leave them out, go to the sink of dataUsage (1.46.0) when one is set
  // for an input of these rows (a frame of other data, such as a prediction's, records nothing)
  // (a sink made before the number of rows was known, nInput < 0, takes the first frame's)
  const sink = currentUsage();
  const record = sink !== undefined && (sink.nInput === n || sink.nInput < 0) ? sink : undefined;
  if (record !== undefined && record.nInput < 0) record.nInput = n;
  // (the weights are the variable "(weights)" whether given as a column's name or as values, as in R's model frame)
  const weightName = "(weights)";
  for (let i = 0; i < n; i++) {
    const out = conv.some((c) => c.missing[i]) || (weights !== undefined && Number.isNaN(weights[i]!)) || missingIn.some(([, v]) => Number.isNaN(v[i]!));
    if (record !== undefined) {
      conv.forEach((c, j) => {
        // (the weights given to some fits as a variable of the frame, "(weights)", are missing weights)
        if (c.missing[i]) record.drop(i, (c as { notInLevels?: boolean[] }).notInLevels?.[i] ? "notInLevels" : names[j] === "(weights)" ? "missingWeight" : "missing", names[j]!);
      });
      if (weights !== undefined && Number.isNaN(weights[i]!)) record.drop(i, "missingWeight", weightName);
      // a weight of 0 keeps the row in the frame (and in the fit's rows) but it is not counted as used
      else if (!out && weights?.[i] === 0) record.drop(i, "zeroWeight", weightName);
      for (const [name, v] of missingIn) if (Number.isNaN(v[i]!)) record.drop(i, "missing", name);
    }
    if (out) continue;
    rows.push(i);
  }
  const variables = conv.map(({ v, source }): FrameVariable => {
    if (v.kind === "numeric") return { kind: "numeric", values: rows.map((i) => v.values[i]!) };
    if (v.kind === "matrix") return { kind: "matrix", colNames: v.colNames, columns: v.columns.map((c) => rows.map((i) => c[i]!)) };
    const codes = rows.map((i) => v.codes[i]!);
    // a string column's levels are the values of the rows kept; given levels are dropped only on request; a boolean
    // column keeps FALSE and TRUE
    if (source === "values" || (source === "given" && options.dropUnusedLevels)) return { kind: "factor", ...dropUnused(v.levels, codes) };
    return { kind: "factor", levels: v.levels, codes };
  });
  const out: ModelFrame = { rows, variables };
  if (weights !== undefined) {
    out.weights = rows.map((i) => weights[i]!);
    if (out.weights.some((x) => x < 0)) throw new RangeError("missing or negative weights not allowed");
  }
  return out;
}
