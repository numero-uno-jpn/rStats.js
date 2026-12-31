import { type DataFrame } from "../models/modelFrame.js";
import type { Sample } from "../htest/types.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * A contingency table: the counts with the first dimension varying fastest (R's order), the number of levels of each
 * dimension, the dimensions' names and the names of their levels.
 *
 * @category Descriptive statistics
 */
export interface ContingencyTable {
    /** The counts (or sums), the first dimension varying fastest. */
    counts: number[];
    /** The number of levels of each dimension. */
    dim: number[];
    /** The names of the dimensions. */
    names: string[];
    /** The names of the levels of each dimension. */
    levels: string[][];
}
/**
 * A table given to the table functions: names and levels may be left out (then "", and "1", "2", ...).
 *
 * @category Descriptive statistics
 */
export interface TableInput {
    /** The counts (or sums), the first dimension varying fastest. */
    counts: readonly number[];
    /** The number of levels of each dimension. */
    dim: readonly number[];
    /** The names of the dimensions. Default: empty strings. */
    names?: readonly string[];
    /** The names of the levels of each dimension. Default: "1", "2", ... */
    levels?: readonly (readonly string[])[];
}
/**
 * Options for {@link xtabs}.
 *
 * @category Descriptive statistics
 */
export interface XtabsOptions {
    /** Weights to sum instead of counting rows (as a left-hand side): an array parallel to the rows, or a column's name. */
    weights?: Sample | string;
    /** Count missing values as a level `"NA"`, the last (R's `addNA = TRUE`). Default `false`: such rows are left out. */
    addNA?: boolean;
    /** Leave out the levels with no row (R's `drop.unused.levels`; a row left out for a missing value in another factor still counts, as in R). Default `false`. */
    dropUnusedLevels?: boolean;
    /** The levels of factors, by column (as `factor(x, levels = ...)`); values not among them are missing. */
    levels?: LevelsOption;
}
/**
 * Contingency table of the rows of a data frame by the variables of a formula: `"~ a + b"` counts the rows, `"n ~ a +
 * b"` sums the column `n` (or give `weights`). Equivalent to R's `xtabs()`. Rows with a missing value in a variable are
 * left out unless `addNA`; string columns' levels are sorted by code point (R: in the locale), numbers' in increasing
 * order, and `levels` gives a factor's levels in its order (unused levels kept unless `dropUnusedLevels`). A missing
 * value of the left-hand side or of `weights` is not such a row: it makes its cell NaN, as R's NA by default.
 *
 * @example
 * ```ts
 * const d = { a: ["x", "y", "x", "z"], b: ["p", "q", "q", "p"], n: [3, 1, 2, 5] };
 * xtabs("~ a + b", d); // { counts: [1, 0, 1, 1, 1, 0], dim: [3, 2], names: ["a", "b"], levels: [["x", "y", "z"], ["p", "q"]] }
 * xtabs("n ~ a", d).counts; // [5, 1, 5]
 * ```
 *
 * @throws RangeError for a malformed formula, an unknown column, or both a left-hand side and `weights`.
 * @param formula Formula specifying the table dimensions and optional frequency weights.
 * @param data Data frame containing the variables named in `formula`.
 * @param options See {@link XtabsOptions}; controls sparse output, missing values, and weighting.
 * @category Descriptive statistics
 */
export declare function xtabs(formula: string, data: DataFrame, options?: XtabsOptions): ContingencyTable;
/**
 * Options for {@link ftable}.
 *
 * @category Descriptive statistics
 */
export interface FtableOptions {
    /** The dimensions of the rows (names or 1-based numbers). Default: all but the column ones. */
    rowVars?: readonly (string | number)[];
    /** The dimensions of the columns (names or 1-based numbers). Default: the last dimension, or the rest of `rowVars`. */
    colVars?: readonly (string | number)[];
}
/**
 * Result of {@link ftable}: a flat table.
 *
 * @category Descriptive statistics
 */
export interface FlatTable {
    /** The row variables, outermost first (the last varies fastest down the rows). */
    rowVars: {
        /** The name of the dimension. */
        name: string;
        /** The names of its levels. */
        levels: string[];
    }[];
    /** The column variables, outermost first (the last varies fastest across the columns). */
    colVars: {
        /** The name of the dimension. */
        name: string;
        /** The names of its levels. */
        levels: string[];
    }[];
    /** The values, one array per row. */
    values: number[][];
}
/**
 * A flat table: a contingency table of any dimension written as a matrix, some dimensions in the rows and the others
 * in the columns. Equivalent to R's `ftable()`. For a table; dimensions in neither `rowVars` nor `colVars` are summed
 * over.
 *
 * @example
 * ```ts
 * const t = { counts: [1, 2, 3, 4, 5, 6, 7, 8], dim: [2, 2, 2], names: ["a", "b", "c"] };
 * ftable(t).values; // rows a x b (b fastest), columns c: [[1, 5], [3, 7], [2, 6], [4, 8]]
 * ```
 *
 * @param table Contingency table to flatten for display.
 * @param options See {@link FtableOptions}; controls the displayed margins and row / column arrangement.
 * @category Descriptive statistics
 */
export declare function ftable(table: TableInput, options?: FtableOptions): FlatTable;
/**
 * Options for {@link addmargins}.
 *
 * @category Descriptive statistics
 */
export interface AddmarginsOptions {
    /** The dimensions to add a margin to, in order (names or 1-based numbers). Default: all of them. */
    margin?: readonly (string | number)[] | string | number;
    /** The function of each margin, of the values along the dimension. Default: the sum. */
    fun?: (values: number[]) => number;
    /** The margin's level name. Default `"Sum"`, or the name of `fun` (as R). */
    name?: string;
}
/**
 * The table with margins added: a level `"Sum"` on each given dimension holding the sums over it, one dimension after
 * another (so with two the corner holds the total). Equivalent to R's `addmargins()`. One function serves all the margins.
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"], levels: [["x", "y", "z"], ["p", "q"]] };
 * addmargins(t).counts; // [3, 4, 5, 12, 4, 1, 0, 5, 7, 5, 5, 17]
 * ```
 *
 * @param table Contingency table to augment with marginal totals.
 * @param options See {@link AddmarginsOptions}; selects the margins and summary functions.
 * @category Descriptive statistics
 */
export declare function addmargins(table: TableInput, options?: AddmarginsOptions): ContingencyTable;
/**
 * The sums of a table over the dimensions not given; with no margin, the total as a table of no dimension (`counts` of
 * one value). Equivalent to R's `margin.table()` and `marginSums()`.
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"] };
 * marginTable(t, 1).counts; // [7, 5, 5]
 * marginTable(t).counts; // [17]
 * ```
 *
 * @param table Contingency table to aggregate.
 * @param margin Margins to retain, by dimension name or index; omitted to sum over all dimensions.
 * @category Descriptive statistics
 */
export declare function marginTable(table: TableInput, margin?: readonly (string | number)[] | string | number): ContingencyTable;
/**
 * The table divided by its total, or by the sums over the dimensions not given (proportions within each level of the
 * given dimensions). Equivalent to R's `prop.table()` and `proportions()`. NaN where a sum is 0.
 *
 * @example
 * ```ts
 * const t = { counts: [3, 4, 5, 4, 1, 0], dim: [3, 2], names: ["a", "b"] };
 * propTable(t, 1).counts; // rows sum to 1: [0.42857, 0.8, 1, 0.57143, 0.2, 0]
 * ```
 *
 * @param table Contingency table to convert to proportions.
 * @param margin Margins over which proportions are computed, by dimension name or index.
 * @category Descriptive statistics
 */
export declare function propTable(table: TableInput, margin?: readonly (string | number)[] | string | number): ContingencyTable;
