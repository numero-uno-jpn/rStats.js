// The `subset` option of lmer and glmer (1.48.0): the rows of the data that the fit uses, as lme4's `subset`. The fit
// is that of the data restricted to those rows (in their order; the bases of poly(), ns(), bs() and scale() are those of
// all the rows, as in R: src/models/wholeData.ts), with the weights and the offset given as arrays
// restricted to them too; a column name is read from the restricted data. Everything after (the model frame, the
// missing values and `naAction`, `rows`, the predictions, the refits) is then relative to the restricted data, as R's
// na.action and residuals are relative to its subset (experiments/w148/b3/07-subset.txt).
//
// Written for rStats.js (no ported code) from R's documentation of `subset` (?lm, ?model.frame) and lme4's outputs.
//
// The restricted data of a data object and a subset is kept (a WeakMap on the data object) and given again while its
// columns are the same, so that two fits with the same subset of the same data have the same data object, which the
// comparison of fits (lmerAnova, glmerAnova) requires.

import type { DataFrame } from "./modelFrame.js";
import { subsetOf, wholeData } from "./wholeData.js";

/**
 * The rows of a fit's data to use (lme4's `subset`): booleans, one per row of the data (`true` keeps the row; `false`,
 * `null` and `undefined` drop it), or 0-based row indices (in any order, repeats allowed, as R's 1-based indices).
 *
 * @category Mixed models
 */
export type MixedSubset = readonly (boolean | null)[] | readonly number[];

const CACHE = new WeakMap<object, Map<string, { whole: DataFrame; restricted: DataFrame }>>();

/** The number of rows of a data frame (its first column), 0 without columns */
function rowCount(data: DataFrame): number {
  const first = Object.values(data)[0];
  return first?.length ?? 0;
}

/** The 0-based rows a subset selects, with its checks */
export function subsetRows(subset: unknown, n: number, fn: string): number[] {
  if (!Array.isArray(subset)) throw new TypeError(`${fn}: subset must be an array of booleans or of 0-based row indices`);
  const logical = subset.every((v) => typeof v === "boolean" || v === null || v === undefined);
  if (logical && subset.some((v) => typeof v === "boolean")) {
    if (subset.length !== n) throw new RangeError(`${fn}: a logical subset must have one value per row of the data (${n}), not ${subset.length}`);
    // (a missing value drops the row, as R's subset(); R's model frame makes it a row of NA: experiments/w148/b3/07-subset.txt)
    return subset.flatMap((v, i) => (v === true ? [i] : []));
  }
  return subset.map((v) => {
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= n) {
      throw new RangeError(`${fn}: subset must hold booleans or 0-based row indices from 0 to ${n - 1}, not ${String(v)}`);
    }
    return v;
  });
}

/** The columns of a data frame at the given rows (typed arrays stay typed) */
function atRows(data: DataFrame, rows: readonly number[]): DataFrame {
  return Object.fromEntries(
    Object.entries(data).map(([k, col]) => [k, col instanceof Float64Array ? Float64Array.from(rows, (i) => col[i]!) : rows.map((i) => col[i]!)]),
  ) as DataFrame;
}

/** Whether two data frames hold the same columns and values */
function sameColumns(a: DataFrame, b: DataFrame): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((k) => {
    const u = a[k]!;
    const v = b[k];
    return v !== undefined && u.length === v.length && Array.prototype.every.call(u, (x: unknown, i: number) => Object.is(x, v[i]));
  });
}

/**
 * The data and the options of a fit with `subset` applied (internal: lmer and glmer): the restricted data and the
 * options without `subset`, the arrays of `weights`, `offset` and glmer's `mustart` and `etastart` restricted to the same
 * rows (the starting values were left whole until 1.48.0 B3b, and the fit was the error "variable lengths differ").
 * Without `subset` the data and the options as they are.
 */
export function withSubset<T extends { subset?: unknown; weights?: unknown; offset?: unknown; mustart?: unknown; etastart?: unknown }>(
  data: DataFrame,
  options: T | undefined,
  fn: string,
): { data: DataFrame; options: T | undefined } {
  // (subset: undefined is the default, as for the other options: 1.48.0's review F3)
  if (options?.subset === undefined) return { data, options };
  const { subset, ...rest } = options;
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const n = rowCount(data);
  const rows = subsetRows(subset, n, fn);
  const restrict = (v: unknown, what: string): unknown => {
    if (v === undefined || typeof v === "string") return v;
    if (!Array.isArray(v) && !(v instanceof Float64Array)) return v;
    if ((v as ArrayLike<unknown>).length !== n) throw new RangeError(`variable lengths differ (found for '(${what})')`);
    return v instanceof Float64Array ? Float64Array.from(rows, (i) => v[i]!) : rows.map((i) => (v as unknown[])[i]);
  };
  const out = { ...rest } as T;
  if (rest.weights !== undefined) (out as { weights?: unknown }).weights = restrict(rest.weights, "weights");
  if (rest.offset !== undefined) (out as { offset?: unknown }).offset = restrict(rest.offset, "offset");
  if (rest.mustart !== undefined) (out as { mustart?: unknown }).mustart = restrict(rest.mustart, "mustart");
  if (rest.etastart !== undefined) (out as { etastart?: unknown }).etastart = restrict(rest.etastart, "etastart");
  const key = rows.join(",");
  let byKey = CACHE.get(data);
  if (byKey === undefined) CACHE.set(data, (byKey = new Map()));
  const cached = byKey.get(key);
  if (cached !== undefined && sameColumns(cached.whole, data)) return { data: cached.restricted, options: out };
  // (a copy of all the rows: a refit has the bases of the fit, also when the data were changed in between)
  // (a subset of a subset, as the refits on the rows of a fit, has the bases of all the rows as well)
  const whole = atRows(data, Array.from({ length: n }, (_, i) => i));
  const restricted = subsetOf(atRows(data, rows), wholeData(data) ?? whole);
  byKey.set(key, { whole, restricted });
  return { data: restricted, options: out };
}
