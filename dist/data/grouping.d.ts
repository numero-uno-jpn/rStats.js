import { type DataFrame } from "../models/modelFrame.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * A level of a grouping factor (a label that is not missing).
 *
 * @category Data frames
 */
export type GroupingLevel = number | string | boolean;
/**
 * The group labels of the rows: one per row.
 *
 * @category Data frames
 */
export type GroupingLabels = readonly (number | string | boolean | null)[] | Float64Array;
/**
 * Options of {@link tapply}.
 *
 * @category Data frames
 */
export interface TapplyOptions {
    /**
     * The levels of the grouping factor in order, `{ index: [...] }` (with several factors `"index[0]"`, `"index[1]"`,
     * ...), as R's `factor(g, levels = ...)` (values matched by their text, so `1` and `"1"` are one value; the empty
     * string is missing): every level is a cell (a level without rows gets no value, as R's NA), in this order. Every
     * label must be listed (any other is an error).
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link tapply}.
 *
 * @category Data frames
 */
export interface TapplyResult<R> {
    /** The number of levels of each factor. */
    dim: number[];
    /** The levels of each factor (numbers as numbers). */
    dimnames: GroupingLevel[][];
    /**
     * The cells in column-major order (the first factor varies fastest). When the function gave a single number for
     * every non-empty cell, numbers with NaN for the empty cells; otherwise the function's results, `null` for the
     * empty cells.
     */
    values: [R] extends [number] ? number[] : (R | null)[];
}
/**
 * The function applied to the values of each group. Equivalent to R's `tapply(x, index, fun)`.
 *
 * `index` is one array of group labels (one per value of `x`) or an array of such arrays, one per factor. The
 * function is called only for the non-empty cells; a value of `x` whose label is missing is left out.
 *
 * @example
 * ```ts
 * tapply([1, 2, 3, 4], ["b", "a", "b", "a"], (v) => v.length); // { dim: [2], dimnames: [["a", "b"]], values: [2, 2] }
 * ```
 *
 * @param options See {@link TapplyOptions} (the order of the groups).
 *
 * @category Data frames
 * @param x Values to divide into groups and summarize.
 * @param index Group labels for each value of `x`, or one label array per grouping factor.
 * @param fun Function applied to the values in each non-empty group.
 */
export declare function tapply<T, R>(x: readonly T[] | Float64Array, index: GroupingLabels | readonly GroupingLabels[], fun: (values: T[]) => R, options?: TapplyOptions): TapplyResult<R>;
/**
 * Options for {@link split}.
 *
 * @category Data frames
 */
export interface SplitOptions {
    /** With several factors, leave out the combinations without a row. Default `false`. */
    drop?: boolean;
    /**
     * The levels of the grouping factor in order, `{ f: [...] }` (with several factors `"f[0]"`, `"f[1]"`, ...), as R's
     * `split(x, factor(f, levels = ...))` (values matched by their text; the empty string is missing): the groups in
     * this order, a listed level without rows an empty group (unless `drop`), as in R. Every label must be listed (any
     * other is an error).
     */
    levels?: LevelsOption;
    /** The separator of the levels in the names of combinations. Default `"."`. */
    sep?: string;
}
/**
 * The values of `x` (or the rows of a data frame) divided into groups. Equivalent to R's `split(x, f, drop, sep)`.
 *
 * `f` is one array of group labels or an array of such arrays, one per factor. The result is a `Map` from the group's
 * name to its values, in R's order: with one factor its levels; with several every combination of their levels (the
 * first factor varying fastest), named by joining the levels with `sep`, the empty ones included unless `drop`.
 * Values whose label is missing are left out.
 *
 * @example
 * ```ts
 * split([1, 2, 3], ["b", "a", "b"]); // Map { "a" => [2], "b" => [1, 3] }
 * ```
 *
 * @category Data frames
 * @param x Values or data-frame rows to divide into groups.
 * @param f Group labels for each value or row, or one label array per grouping factor.
 * @param options Whether to drop empty groups and the separator used to join factor labels.
 */
export declare function split(x: DataFrame, f: GroupingLabels | readonly GroupingLabels[], options?: SplitOptions): Map<string, DataFrame>;
export declare function split(x: Float64Array, f: GroupingLabels | readonly GroupingLabels[], options?: SplitOptions): Map<string, number[]>;
export declare function split<T>(x: readonly T[], f: GroupingLabels | readonly GroupingLabels[], options?: SplitOptions): Map<string, T[]>;
/**
 * Options of {@link aggregate}.
 *
 * @category Data frames
 */
export interface AggregateOptions {
    /**
     * The levels of grouping columns in order, keyed by their names, as R's `factor(g, levels = ...)` (values matched by
     * their text, so `1` and `"1"` are one value; the empty string is missing): the groups in this order (groups
     * without rows left out, as R's aggregate). With `by`, every label must be listed (any other is an error); with a
     * formula, a label not listed is missing, its row left out, as in R.
     */
    levels?: LevelsOption;
}
/**
 * What the function of {@link aggregate} returns for a group: a number, an array of numbers, or named numbers.
 *
 * @category Data frames
 */
export type AggregateValue = number | readonly number[] | Readonly<Record<string, number>>;
/**
 * The function applied to the values of each group, as a data frame. Equivalent to R's `aggregate()`.
 *
 * Formula form, `aggregate(formula, data, fun)`: `"y ~ g"`, `"y ~ g + h"`, `"cbind(y, z) ~ g"` or `". ~ g"` (every
 * column not on the right). The grouping variables are all the variables of the right-hand side in order of first
 * appearance, whatever its operators (`"y ~ g:h"` and `"y ~ g * h"` group by g and h); `"y ~ ."` groups by every
 * column not summarised, and `"y ~ 1"` gives one row without a grouping column. The rows with a missing value in any
 * variable of the formula are dropped first. Data frame form, `aggregate(x, by, fun)`: the columns of `x` summarised
 * by the label columns of `by` (its keys name them); only the rows with a missing label are dropped, so `fun` sees the
 * missing values of `x`.
 *
 * The result has the grouping columns first (with the labels as in the data), then one column per summarised column,
 * and one row per non-empty combination of the groups (the first factor varying fastest). When `fun` returns k > 1
 * values, a summarised column `y` becomes `y.1`, ..., `y.k` (an array) or `y.<name>` (an object of numbers).
 *
 * @example
 * ```ts
 * aggregate("y ~ g", { y: [1, 2, 3, 4], g: ["b", "a", "b", "a"] }, mean); // { g: ["a", "b"], y: [3, 2] }
 * ```
 *
 * @param options See {@link AggregateOptions} (the order of the groups).
 *
 * @category Data frames
 * @param formula Formula specifying the response columns and grouping variables.
 * @param data Data frame containing the variables named in `formula`.
 * @param fun Function applied to each grouped set of numeric values.
 * @param x Data frame whose columns are summarized by groups.
 * @param by Named grouping-label arrays, one per grouping variable.
 * @param options Group ordering and other aggregation settings.
 */
export declare function aggregate(formula: string, data: DataFrame, fun: (values: number[]) => AggregateValue, options?: AggregateOptions): DataFrame;
export declare function aggregate(x: DataFrame, by: Readonly<Record<string, GroupingLabels>>, fun: (values: number[]) => AggregateValue, options?: AggregateOptions): DataFrame;
