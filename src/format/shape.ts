// Recognising the shapes of values for format(): plain objects, numeric vectors and matrices, tables given by columns,
// matrices given with their names, and the arrays of names that label other properties. Written for rStats.js (no
// ported code).
import type { Text } from "./ir.js";
import { formatNumber, P_FLOOR } from "./number.js";

export type Obj = Record<string, unknown>;

export interface WalkOptions {
  /** Significant digits of numbers (default 4) */
  digits: number;
  /** Show long vectors and nested objects too (default false: they are listed under "not shown") */
  full: boolean;
  /** Add the properties' explanations where the locale has them (default false) */
  explain: boolean;
  /** How logarithmic meta-analysis measures are exponentiated for display. */
  exponentiate: "auto" | "always" | "never";
  /**
   * `exponentiate` was given as "always" or "never" (or `backtransf: false`): a result whose layout does not use it is
   * an error (1.48.0), not shown as if it had been
   */
  exponentiateExplicit?: boolean;
}

/** What the layouts and the generic walk share: the options, the number formats and the objects already visited */
export interface Ctx {
  o: WalkOptions;
  num: (v: number) => string;
  pval: (p: number) => Text;
  seen: WeakSet<object>;
  /** A layout read `exponentiate` (an effect of a meta-analysis shown on its scale; 1.48.0) */
  exponentiateUsed?: boolean;
}

export function makeCtx(o: WalkOptions): Ctx {
  const num = (v: number): string => formatNumber(v, o.digits);
  return { o, num, pval: (p) => (p < P_FLOOR ? { msg: "pLess", params: { value: num(P_FLOOR) } } : num(p)), seen: new WeakSet() };
}

export const isObj = (v: unknown): v is Obj => v !== null && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v) && !(v instanceof Map) && !(v instanceof Set) && !(v instanceof Date);
export const isNumArray = (v: unknown): v is ArrayLike<number> =>
  (Array.isArray(v) && v.every((x) => typeof x === "number")) || (ArrayBuffer.isView(v) && !(v instanceof DataView) && typeof (v as unknown as ArrayLike<unknown>)[0] !== "bigint");
export const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string");
export const isBoolArray = (v: unknown): v is boolean[] => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "boolean");
export const isMatrix = (v: unknown): v is ArrayLike<number>[] => Array.isArray(v) && v.length > 0 && v.every((r) => isNumArray(r) && r.length > 0) && v.every((r) => (r as ArrayLike<number>).length === (v[0] as ArrayLike<number>).length);
export const isScalar = (v: unknown): v is number | string | boolean => typeof v === "number" || typeof v === "string" || typeof v === "boolean";

/** A p-value by its name (pValue, p, pval, pAdj, pval.Q, Pr(>F), ...): printed as "< 0.0001" below the floor */
export const isPName = (k: string): boolean => /^(p|P|pval|pvalue|pValue|PVAL|pAdj|pAdjusted|p\.adj|p\.value)$|^p[A-Z.]|^pval|^Pr\(/.test(k);

/** A matrix given with its names (metafor's coefficient matrices: { dim, rowNames, colNames, rows }) */
export function namedMatrix(v: Obj): { rows: ArrayLike<number>[]; rowNames?: string[]; colNames?: string[] } | undefined {
  // (also the form { rows: names, columns: names, values: matrix } of rlm's summary and vcov and of the confint of
  // polr and nls, 1.44.2: before, its names were shown as lists above a matrix numbered [1,], [,1])
  const columnNames = isStrArray(v.columns) ? v.columns : isStrArray(v.cols) ? v.cols : undefined;
  // Labelled matrix results may deliberately carry null row or column names (CA and MDS coordinates). They are still
  // matrices and should be displayed with the ordinary [i,] / [,j] fallback labels.
  if (Array.isArray(v.values) && isMatrix(v.values) &&
      (v.rows === null || isStrArray(v.rows)) && (v.cols === null || isStrArray(v.cols)) &&
      (v.rows === null || v.values.length === v.rows.length) &&
      (v.cols === null || v.values[0]!.length === v.cols.length)) {
    return {
      rows: v.values,
      ...(isStrArray(v.rows) && { rowNames: v.rows }),
      ...(isStrArray(v.cols) && { colNames: v.cols }),
    };
  }
  if (isStrArray(v.rows) && columnNames !== undefined && isMatrix(v.values) && v.values.length === v.rows.length && v.values[0]!.length === columnNames.length) {
    return { rows: v.values, rowNames: v.rows, colNames: columnNames };
  }
  // (rStats.js's NamedMatrix { rowNames, colNames, values } on its own: cor, cov and covWt of a data frame, alias's
  // complete and partial; 1.48.0. Before, it was shown under the title "values", and inside a result not at all)
  if (Object.keys(v).every((k) => k === "rowNames" || k === "colNames" || k === "values") && isMatrix(v.values) &&
      isStrArray(v.rowNames) && isStrArray(v.colNames) && v.values.length === v.rowNames.length && v.values[0]!.length === v.colNames.length) {
    return { rows: v.values, rowNames: v.rowNames, colNames: v.colNames };
  }
  if (!isMatrix(v.rows)) return undefined;
  const names = (n: unknown): string[] | undefined => (isStrArray(n) ? n : typeof n === "string" ? [n] : undefined);
  const rowNames = names(v.rowNames);
  const colNames = names(v.colNames);
  return { rows: v.rows, ...(rowNames?.length === v.rows.length && { rowNames }), ...(colNames?.length === v.rows[0]!.length && { colNames }) };
}

/** Arrays whose values name the entries of other properties of the same length, in the order they are preferred */
export const NAME_ARRAYS = ["coefNames", "fixefNames", "parameterNames", "names", "estimateNames", "xNames", "studlab", "labels", "levels", "groups", "medianRows", "rowNames", "values", "strata"];

/** The names of the entries of a given length, from the arrays of names in an object */
export function namesByLength(x: Obj): Map<number, { key: string; names: string[] }> {
  const out = new Map<number, { key: string; names: string[] }>();
  for (const k of NAME_ARRAYS) {
    const v = x[k];
    if (isStrArray(v) && !out.has(v.length)) out.set(v.length, { key: k, names: v });
  }
  return out;
}

/** A table given by columns: an object whose values are arrays of one length (numbers, strings, booleans or nulls) */
export function columnTable(v: Obj): { keys: string[]; n: number } | undefined {
  const keys = Object.keys(v).filter((k) => v[k] !== undefined);
  if (keys.length === 0) return undefined;
  const len = (y: unknown): number => (isNumArray(y) ? y.length : Array.isArray(y) && y.every((z) => z === null || isScalar(z)) ? y.length : -1);
  const n = len(v[keys[0]!]);
  return n > 0 && keys.every((k) => len(v[k]) === n) ? { keys, n } : undefined;
}

/** A scalar as text: numbers formatted, booleans as yes or no, a missing value as NA */
export function scalarText(v: unknown, ctx: Ctx): Text {
  if (typeof v === "number") return ctx.num(v);
  if (typeof v === "boolean") return { msg: v ? "yes" : "no" };
  if (v === null || v === undefined) return "NA";
  if (typeof v === "bigint") return String(v);
  if (typeof v === "string") return v;
  if (isNumArray(v)) return Array.from(v, ctx.num).join(", ");
  if (Array.isArray(v)) return v.length <= 5 && v.every(isScalar) ? v.map(String).join(", ") : `[${v.length}]`;
  return "{…}";
}

/** Equal numeric arrays (the same values under two names, as se and stdError) */
export function sameArray(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}
