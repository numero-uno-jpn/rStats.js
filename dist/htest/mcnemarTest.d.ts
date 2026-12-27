import type { HTest } from "./types.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Options for {@link mcnemarTest}.
 *
 * @category Hypothesis tests
 */
export interface McnemarTestOptions {
    /** Apply the continuity correction (2 x 2 tables only). Default `true`. */
    correct?: boolean;
    /**
     * The form of two samples: the order of the categories, `{ x: [...], y: [...] }` (Bowker's test matches the rows
     * and columns by position, so give both the same order), as R's `mcnemar.test(factor(x, levels = ...),
     * factor(y, levels = ...))` (values matched by their text; the empty string is missing). Every value must be listed
     * (any other is an error); a listed level without data is a row or column of zeros, as in R.
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link mcnemarTest}. Has no `alternative`, as R's `mcnemar.test()` returns none.
 *
 * @category Hypothesis tests
 */
export interface McnemarTestResult extends Omit<HTest, "alternative"> {
    /** Degrees of freedom (`parameterName` is `"df"`). */
    parameter: number;
}
/**
 * McNemar's chi-squared test for symmetry of rows and columns in a square table of counts. Equivalent to R's
 * `mcnemar.test()`. Takes a matrix, or two factors given as paired category codes.
 *
 * @param x Square table of counts as an array of rows, or the first of two paired samples of category codes.
 * @param y Second paired sample of category codes, when `x` is a sample. May be omitted (and the options passed in
 *   its place) when `x` is a table.
 * @param options See {@link McnemarTestOptions}.
 *
 * @example
 * ```ts
 * mcnemarTest([[794, 86], [150, 570]]).statistic; // 16.81779661016949
 * ```
 *
 * @category Hypothesis tests
 */
export declare function mcnemarTest(x: readonly (readonly number[])[] | readonly (number | string)[], y?: readonly (number | string)[] | McnemarTestOptions, options?: McnemarTestOptions): McnemarTestResult;
