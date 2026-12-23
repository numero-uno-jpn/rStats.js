// Missing values: R's complete.cases and na.omit for arrays and data frames.
//
// Written for rStats.js (no ported code) from oracle/formulatests-behaviour.md. A value is missing when it is `null`,
// or `NaN` (in a numeric column); a row is complete when no column of any argument is missing there.

// generated: na-normalize.mjs (import)
import { naLabels } from "../internal/missing.js";
import { naNumbers } from "../internal/missing.js";
import type { DataFrame } from "../models/modelFrame.js";
import { addColumn } from "./dataFrames.js";
import { markData } from "../internal/dataMark.js";

/**
 * A vector: numbers (`NaN` missing), or strings, booleans or numbers with `null` for a missing value.
 *
 * @category Data frames
 */
export type MissingVector = readonly (number | string | boolean | null)[] | Float64Array;

// (undefined too, as in the model frame and the group labels: 1.43.0)
const isMissing = (v: number | string | boolean | null | undefined): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));

const isVector = (x: MissingVector | DataFrame): x is MissingVector => Array.isArray(x) || ArrayBuffer.isView(x);

/** The columns of an argument (a vector is one column) and its number of rows */
function columnsOf(x: MissingVector | DataFrame): { columns: MissingVector[]; rows: number } {
  // (naNumbers: "" among numbers is a missing value)
  if (isVector(x)) return { columns: [naNumbers(x)], rows: x.length };
  if (typeof x !== "object" || x === null) throw new TypeError("the arguments must be arrays or data frames");
  const columns = Object.values(x).map((c) => naNumbers(c));
  const rows = columns[0]?.length ?? 0;
  if (columns.some((c) => c.length !== rows)) throw new RangeError("not all arguments have the same length");
  return { columns, rows };
}

/**
 * Which rows have no missing value. Equivalent to R's `complete.cases()`. One boolean per row, true when no column
 * of any argument is missing (`null`, or `NaN` in a numeric column) in that row.
 *
 * @param args Data frames (objects of equal-length columns) or arrays, all with the same number of rows.
 *
 * @example
 * ```ts
 * completeCases({ a: [1, NaN, 3], s: ["u", "v", null] }); // [true, false, false]
 * ```
 *
 * @category Data frames
 */
export function completeCases(...args: (MissingVector | DataFrame)[]): boolean[] {
  if (args.length === 0) throw new RangeError("no input has determined the number of cases");
  const all = args.map(columnsOf);
  const rows = all[0]!.rows;
  if (all.some((a) => a.rows !== rows)) throw new RangeError("not all arguments have the same length");
  const columns = all.flatMap((a) => a.columns);
  return Array.from({ length: rows }, (_, i) => columns.every((c) => !isMissing(c[i]!)));
}

/**
 * The values that are not missing. Equivalent to R's `na.omit()`. For a vector.
 *
 * @example
 * ```ts
 * naOmit([1, NaN, 3]); // [1, 3]
 * ```
 *
 * @param x Numeric, string, boolean, or nullable vector from which missing values are omitted.
 * @category Data frames
 */
export function naOmit(x: readonly number[] | Float64Array): number[];
export function naOmit<T extends string | boolean | number>(x: readonly (T | null)[]): T[];
/**
 * The complete rows of a data frame, as R's `na.omit()` for a data frame: the same columns, in order, restricted to the rows where none is missing (`null`, or `NaN` in a numeric column); see {@link completeCases}.
 *
 * @example
 * ```ts
 * naOmit({ a: [1, NaN, 3], s: ["u", "v", null] }); // { a: [1], s: ["u"] }
 * ```
 * @param x Data frame whose incomplete rows are omitted.
 */
export function naOmit<D extends DataFrame>(x: D): D;
export function naOmit(x: MissingVector | DataFrame): (number | string | boolean)[] | DataFrame {
  x = naLabels(x); // generated: na-normalize.mjs
  if (isVector(x)) {
    const read = naNumbers(x) as ArrayLike<number | string | boolean | null>;
    return Array.from(x as ArrayLike<number | string | boolean | null>).filter((_, i): boolean => !isMissing(read[i]!)) as (number | string | boolean)[];
  }
  const keep = completeCases(x);
  const out: Record<string, readonly (number | string | boolean | null)[] | Float64Array> = {};
  for (const [name, column] of Object.entries(x)) {
    const kept = Array.from(column as ArrayLike<number | string | boolean | null>).filter((_, i) => keep[i]);
    // (addColumn: a column named "__proto__" stays an own column; issue #35)
    addColumn(out as DataFrame, name, column instanceof Float64Array ? Float64Array.from(kept as number[]) : kept);
  }
  // (the user's data, marked as the other data frame functions mark theirs: format shows its names as they are)
  return markData(out);
}
