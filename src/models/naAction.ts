// The missing-value action of the fitting functions (1.43.0; oracle/naaction-behaviour.md): R's na.omit, na.exclude
// and na.fail. The fit is the same under "omit" and "exclude" (the rows with a missing value in a variable of the model
// are dropped); "exclude" pads the per-row outputs of the extractors (residuals, fitted values, influence measures,
// predict without new data) with NaN at the dropped rows, so that they line up with the input rows (R's naresid and
// napredict); "fail" stops with R's message when a row has a missing value. The result records the dropped rows in
// its field `naAction` (R's attribute na.action).
//
// Provenance: written for rStats.js (1.43.0), from R's outputs (experiments/na143-probe1.R, na143-probe2.R) and the
// help pages' text; no R source read.

import { dotColumns, parseFormula, type FormulaNode } from "./formula.js";
import { exprVariables, type Expr } from "./formulaExpr.js";

/**
 * A missing-value action: R's `na.omit` (the default), `na.exclude` or `na.fail`.
 *
 * @category Linear models and ANOVA
 */
export type NaAction = "omit" | "exclude" | "fail";

/**
 * The rows of the input left out of a fit for a missing value (R's attribute `na.action`), absent from a result when
 * no row was left out.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionInfo {
  /** `"omit"` (the per-row outputs have one value per row used) or `"exclude"` (padded with NaN to the input rows) */
  type: "omit" | "exclude";
  /** The 0-based indices of the input rows left out */
  omitted: number[];
  /** The number of input rows */
  nInput: number;
}

/**
 * The option of the fitting functions for the rows with a missing value.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionOptions {
  /**
   * The rows with a missing value (NaN, or null in a data frame) in a variable of the model: `"omit"` (default)
   * leaves them out, `"exclude"` leaves them out and pads the per-row outputs of the extractors (residuals, fitted
   * values, influence measures, predictions without new data) with NaN at those rows, `"fail"` throws "missing
   * values in object". R's `na.action = na.omit`, `na.exclude`, `na.fail`.
   */
  naAction?: NaAction;
}

/**
 * The option of the formula forms of the tests for the rows with a missing value (a test has no per-row output, so
 * there is no `"exclude"`).
 *
 * @category Hypothesis tests
 */
export interface TestNaActionOptions {
  /**
   * With a formula: the rows with a missing value in a variable of the formula are left out (`"omit"`, default) or
   * make the test throw "missing values in object" (`"fail"`). R's `na.action = na.omit` and `na.fail`. Not used
   * with vectors.
   */
  naAction?: "omit" | "fail";
}

/**
 * The field of a fit that records the rows left out for a missing value.
 *
 * @category Linear models and ANOVA
 */
export interface NaActionResult {
  /** The input rows left out for a missing value and the action (absent when none was left out). R's `na.action`. */
  naAction?: NaActionInfo;
}

const ACTIONS = ["omit", "exclude", "fail"] as const;

/** The option `naAction` checked (default "omit"); the tests take only "omit" and "fail" (no per-row output) */
export function naActionOption(value: unknown, fn: string, withExclude = true): NaAction {
  if (value === undefined) return "omit";
  const allowed: readonly string[] = withExclude ? ACTIONS : ["omit", "fail"];
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw new RangeError(`${fn}: 'naAction' must be ${allowed.map((v) => `"${v}"`).join(", ").replace(/, ([^,]*)$/, " or $1")}`);
  }
  return value as NaAction;
}

/**
 * The option naAction of a test's formula form: checked, and with "fail" an error when a column of the data named in
 * the formula has a missing value (NaN, null or undefined) in a row
 */
export function testNaFail(formula: string, data: object, value: unknown, fn: string): void {
  if (naActionOption(value, fn, false) !== "fail") return;
  failOnColumns(formulaColumns(formula, Object.keys(data)), data);
}

/** R's error "missing values in object" when a named column of the data has a missing value (NaN, null, undefined) */
function failOnColumns(named: readonly string[], data: object): void {
  const miss = (v: unknown): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));
  for (const k of named) {
    const col = (data as Record<string, ArrayLike<unknown>>)[k]!;
    for (let i = 0; i < col.length; i++) if (miss(col[i])) throw new RangeError("missing values in object");
  }
}

/**
 * "fail" checked before a fit on the variables of its formula (a row with a missing value there is a row the fit
 * leaves out), so that a fit that would leave out rows is not run (1.43.0 review); withNaAction checks the rows the fit
 * used after it (weights, offsets and other variables given in the options). A formula the parser does not take is
 * left to the fit.
 */
export function failBeforeFit(formula: string, data: object, options: { naAction?: unknown } | undefined, fn: string): void {
  if (naActionOption(options?.naAction, fn) !== "fail") return;
  let named: string[];
  try {
    named = formulaColumns(formula, Object.keys(data));
  } catch {
    return;
  }
  failOnColumns(named, data);
}

/**
 * The columns of the data that a test's formula uses, from its parsed terms (1.43.0 review: a regular expression
 * missed the columns of `.` and took a column named as a function, `log` in `log(y) ~ g`): the response's variables
 * (those of a call such as `Pair(a, b)` or `log(y)`), the right-hand side's (`.` the columns not in the response;
 * `y ~ g | b` the group and the block).
 */
function formulaColumns(formula: string, columns: readonly string[]): string[] {
  // Pair(a, b) of the paired tests is read as cbind(a, b) (the two columns of the response)
  const parsed = parseFormula(formula.replace(/^\s*Pair\s*\(/, "cbind("), false, true, true);
  const out = new Set<string>();
  const add = (name: string, expr?: Expr): void => { for (const v of expr === undefined ? [name] : exprVariables(expr)) out.add(v); };
  if (parsed.responseExpr !== undefined) add("", parsed.responseExpr);
  else for (const r of parsed.responseColumns ?? (parsed.response === undefined ? [] : [parsed.response])) add(r);
  const dot = dotColumns(parsed, columns);
  const walk = (n: FormulaNode): void => {
    switch (n.type) {
      case "var": add(n.name, n.expr); return;
      case "dot": for (const c of dot) out.add(c); return;
      case "num": return;
      case "binary": walk(n.left); if (n.op !== "^") walk(n.right); return;
      case "unary": case "paren": case "Error": walk(n.arg); return;
      case "bar": walk(n.lhs); walk(n.group);
    }
  };
  walk(parsed.rhs);
  return columns.filter((c) => out.has(c));
}

/** R's na.fail: an error when rows were dropped for a missing value (`kept` rows of `nInput`) */
export function naFail(action: NaAction, kept: number, nInput: number | undefined): void {
  if (action === "fail" && nInput !== undefined && kept < nInput) throw new RangeError("missing values in object");
}

/** Records the rows dropped (those of `0..nInput-1` not in `rows`) in the field `naAction` of a fit and returns it */
export function recordNaAction<T extends object>(fit: T, action: NaAction, rows: readonly number[], nInput: number | undefined): T {
  if (nInput === undefined || rows.length >= nInput) return fit;
  const used = new Set(rows);
  const omitted: number[] = [];
  for (let i = 0; i < nInput; i++) if (!used.has(i)) omitted.push(i);
  (fit as { naAction?: NaActionInfo }).naAction = { type: action === "exclude" ? "exclude" : "omit", omitted, nInput };
  return fit;
}

/** The 0-based input rows a fit used, from its field `rows` or `model.rows` (undefined when it has neither) */
export function rowsUsed(fit: object): readonly number[] | undefined {
  const isRows = (v: unknown): v is number[] => Array.isArray(v) && (v.length === 0 || typeof v[0] === "number");
  const f = fit as { rows?: unknown; model?: { rows?: unknown } };
  if (isRows(f.rows)) return f.rows;
  if (typeof f.model === "object" && f.model !== null && isRows(f.model.rows)) return f.model.rows;
  return undefined;
}

/** The number of rows of a data frame (its first column), or undefined */
export function frameRows(data: object): number | undefined {
  for (const col of Object.values(data)) if (col !== null && typeof col === "object" && "length" in col) return (col as ArrayLike<unknown>).length;
  return undefined;
}

/**
 * The action applied after a fit whose rows used are known (`rows`, or found by rowsUsed): "fail" throws when a row
 * was left out, otherwise the rows left out are recorded. The fit is returned.
 */
export function finishNaAction<T extends object>(fit: T, action: NaAction, nInput: number | undefined, rows: readonly number[] | undefined = rowsUsed(fit)): T {
  if (rows === undefined) return fit;
  naFail(action, rows.length, nInput);
  return recordNaAction(fit, action, rows, nInput);
}

/** finishNaAction with the option read from the options and the number of input rows from the data frame */
export function withNaAction<T extends object>(fit: T, options: { naAction?: unknown } | undefined, data: object, fn: string, rows?: readonly number[]): T {
  return finishNaAction(fit, naActionOption(options?.naAction, fn), frameRows(data), rows ?? rowsUsed(fit));
}

/** The options without naAction, for a fitting function's inner calls (which check their keys) */
export function withoutNaAction<T extends object | undefined>(options: T): T {
  if (options === undefined || !Object.hasOwn(options, "naAction")) return options;
  const { naAction: _, ...rest } = options as { naAction?: unknown };
  return rest as T;
}

/** The same for a fit that records the rows used as booleans per input row (glm's usedRows) */
export function recordNaActionMask<T extends object>(fit: T, action: NaAction, used: readonly boolean[] | undefined): T {
  if (used === undefined) return fit;
  return recordNaAction(fit, action, used.flatMap((u, i) => (u ? [i] : [])), used.length);
}

/**
 * Pads a per-row output of a fit with missing values at the input rows that the fit left out, when the fit was made
 * with `naAction: "exclude"`; otherwise returns the values as they are (a copy). A vector gets NaN, an array of rows
 * a row of NaN (of the width of the first row), an array of strings or labels `null`. Values whose length is not the
 * number of rows used are returned unchanged. Equivalent to R's `naresid()`.
 *
 * @param fit A fitted model (its field `naAction`).
 * @param values One value (or one row) per row used in the fit.
 * @returns One value per input row.
 *
 * @example
 * const fit = lm("y ~ x", { x: [1, 2, 3, 4], y: [2, NaN, 5, 8] }, { naAction: "exclude" });
 * naResid(fit, [0.1, -0.2, 0.1]); // [0.1, NaN, -0.2, 0.1]
 *
 * @category Linear models and ANOVA
 */
export function naResid<T>(fit: object, values: ArrayLike<T>): (T | number | null)[] {
  return padWith(fit, values, undefined) as (T | number | null)[];
}

/** The value of a row left out: given (R pads hat values and dfbeta with 0), or chosen by the type */
type PadFill = number | boolean | null;

/** naResid with the value of the rows left out given (R pads hat values and dfbeta with 0), or chosen by the type */
function padWith<T>(fit: object, values: ArrayLike<T>, given: PadFill | undefined, weights?: ArrayLike<number>): (T | PadFill)[] {
  const info = (fit as { naAction?: NaActionInfo }).naAction;
  const v = Array.from(values);
  if (info?.type !== "exclude") return v;
  const k = info.nInput - info.omitted.length;
  // an output that also leaves out the rows of weight 0 (R's hat values and the influence measures of lm and glm):
  // padded at the rows left out for a missing value only, the rows of weight 0 staying out (R's length, n minus the
  // rows of weight 0; R names the values by their rows, 1.43.0 review)
  let skip: boolean[] | undefined;
  if (v.length !== k) {
    if (weights === undefined || weights.length !== k) return v;
    skip = Array.from(weights, (w) => !(w > 0));
    if (v.length !== skip.filter((s) => !s).length) return v;
  }
  const first = v[0];
  const base = given === undefined ? NaN : given;
  const fill: T | PadFill = Array.isArray(first) ? (first.map(() => base) as T) : given !== undefined ? given : typeof first === "number" || first === undefined ? NaN : null;
  const out: (T | PadFill)[] = [];
  const omitted = new Set(info.omitted);
  let used = 0, next = 0;
  for (let i = 0; i < info.nInput; i++) {
    if (omitted.has(i)) out.push(Array.isArray(fill) ? ([...fill] as T) : fill);
    else if (!(skip?.[used++] ?? false)) out.push(v[next++]!);
  }
  return out;
}

/**
 * The output of a per-row extractor padded for a fit made with "exclude": an array of one value (or row) per row used.
 * Anything else is returned as it is (an object's per-row fields are padded by padFields, named). `fill` is the value
 * of the rows left out (default NaN; R's hat values and dfbeta(s) have 0). `weights` (one per row used) are given for
 * an output that also leaves out the rows of weight 0.
 */
export function padOut<T>(fit: object, value: T, fill?: PadFill, weights?: ArrayLike<number>): T {
  const info = (fit as { naAction?: NaActionInfo }).naAction;
  if (info?.type !== "exclude") return value;
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return padWith(fit, value as ArrayLike<unknown>, fill, weights) as T;
  return value;
}

/** padOut for a prediction: padded only without new data (R's napredict); an object's fields `fit` and `seFit` */
export function padPrediction<T>(fit: object, newdata: unknown, value: T): T {
  if (newdata !== undefined || value === null || typeof value !== "object") return value;
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return padOut(fit, value);
  return padFields(fit, value as T & object, ["fit", "seFit"] as (keyof (T & object))[]) as T;
}

/** naResid for a numeric vector, typed */
export const padRows = (fit: object, values: ArrayLike<number>): number[] => naResid(fit, values) as number[];

/** naResid for an array of rows, typed */
export const padRowArrays = (fit: object, values: readonly (readonly number[])[]): number[][] => naResid(fit, values) as number[][];

/**
 * Pads the named per-row fields of an object (a copy; fields absent or of another length are left as they are), with
 * padOut's `fill` and `weights`. The fields are named, never guessed by their length (a field of another kind, such as
 * the names of the coefficients, can have the length of the rows, 1.43.0 review).
 */
export function padFields<T extends object>(fit: object, obj: T, fields: readonly (keyof T)[], fill?: PadFill, weights?: ArrayLike<number>): T {
  if ((fit as { naAction?: NaActionInfo }).naAction?.type !== "exclude") return obj;
  const out = { ...obj };
  for (const f of fields) {
    const v = out[f];
    if (Array.isArray(v) || ArrayBuffer.isView(v)) out[f] = padWith(fit, v as ArrayLike<unknown>, fill, weights) as T[keyof T];
  }
  return out;
}

/** The line of a summary about the rows left out (R's naprint), or undefined when none were */
export function naPrintCount(fit: object): number | undefined {
  const info = (fit as { naAction?: NaActionInfo }).naAction;
  return info === undefined || info.omitted.length === 0 ? undefined : info.omitted.length;
}
