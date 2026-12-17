import { type HTest, type Counts } from "./types.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Options for {@link chisqTest}.
 *
 * @category Hypothesis tests
 */
export interface ChisqTestOptions {
    /** Apply Yates' continuity correction (2 x 2 tables only). Default `true`. */
    correct?: boolean;
    /**
     * The factor form (x, y): the order of the rows and columns, `{ x: [...], y: [...] }`, as R's
     * `table(factor(x, levels = ...), factor(y, levels = ...))` (values matched by their text; the empty string is
     * missing). Every value must be listed (any other is an error); a listed level without data is a row or column of
     * zeros, as in R. Without it, the levels are sorted.
     */
    levels?: LevelsOption;
    /** Expected probabilities for the goodness-of-fit test. Default: equal probabilities. Ignored for contingency tables. */
    p?: readonly number[];
    /** Rescale `p` to sum to 1. Default `false`, in which case `p` must sum to 1. */
    rescaleP?: boolean;
    /**
     * Compute the p-value by Monte Carlo simulation with `B` replicates (R's `simulate.p.value`), using the random
     * stream of {@link setSeed} as R does. Default `false`.
     */
    simulatePValue?: boolean;
    /** Number of replicates for `simulatePValue`. Default `2000`. */
    B?: number;
    /**
     * The 'N - 1' chi-squared test (Campbell 2007; not in R): Pearson's statistic times `(N - 1) / N`, without continuity
     * correction, for a contingency table (2 x 2 or larger). Default `false`. An error for goodness of fit (a vector or
     * a matrix with one row or column), with `simulatePValue`, and with `correct: true` given explicitly (the default
     * correction is not applied).
     */
    nMinus1?: boolean;
}
/**
 * Result of {@link chisqTest}. Has no `alternative`, because R's `chisq.test()` does not return one.
 *
 * @category Hypothesis tests
 */
export interface ChisqTestResult extends Omit<HTest, "alternative"> {
    /** Degrees of freedom (`parameterName` is `"df"`). */
    parameter: number;
    /** Observed counts (an array of rows for a contingency table). */
    observed: number[] | number[][];
    /** Expected counts under the null hypothesis. */
    expected: number[] | number[][];
    /** Pearson residuals `(O - E) / sqrt(E)`. */
    residuals: number[] | number[][];
    /**
     * Standardized residuals `(O - E) / sqrt(V)`, where `V` is
     * `E (1 - row proportion) (1 - column proportion)` for a contingency table and
     * `n p (1 - p)` for goodness of fit. For a contingency table the complements are the other rows' and columns'
     * sums over the total, and the residual and `V` are computed in double-double.
     */
    stdres: number[] | number[][];
    /**
     * Freeman-Tukey deviates `sqrt(O) + sqrt(O + 1) - sqrt(4E + 1)` (Bishop, Fienberg and Holland 1975; not in R),
     * approximately standard normal under the null hypothesis; their sum of squares is the Freeman-Tukey statistic.
     */
    ftResiduals: number[] | number[][];
}
/**
 * Result of {@link chisqTest} with two factor vectors: also the levels that label the rows and columns.
 *
 * @category Hypothesis tests
 */
export interface ChisqTestFactorsResult extends ChisqTestResult {
    observed: number[][];
    expected: number[][];
    residuals: number[][];
    stdres: number[][];
    ftResiduals: number[][];
    /** Levels of `x` (rows of the table), sorted by code point. */
    rowLevels: string[];
    /** Levels of `y` (columns of the table), sorted by code point. */
    colLevels: string[];
}
/**
 * A factor: category labels, with `null` or `undefined` for missing values (R's NA).
 *
 * @category Hypothesis tests
 */
export type Factor = readonly (string | null | undefined)[];
/**
 * Pearson's chi-squared test. Equivalent to R's `chisq.test()`.
 *
 * Given an array of counts, tests goodness of fit to `options.p`. Given a matrix (an array
 * of rows), tests independence in the contingency table; a matrix with a single row or
 * column is treated as a goodness-of-fit test, as in R. Yates' correction is applied to
 * 2 x 2 tables by default; as in R, the amount subtracted is `min(0.5, min |O - E|)` over
 * all cells. Sums are computed in extended precision, like R.
 *
 * With `simulatePValue: true` the p-value is computed from `B` simulated samples (multinomial for goodness of fit,
 * random tables with the observed margins otherwise), drawn from the random stream of {@link setSeed} exactly as in
 * R, so `setSeed(s)` before the call gives R's p-value after `set.seed(s)`.
 *
 * Given two factor vectors (arrays of labels of the same length), tests independence in their contingency table, as
 * R's `chisq.test(x, y)`; pairs with a missing label are dropped and the levels are sorted by code point.
 *
 * With `nMinus1: true` (not in R) the statistic is Campbell's (2007) 'N - 1' chi-squared, Pearson's statistic without
 * continuity correction times `(N - 1) / N`, for 2 x 2 and larger tables with a total N above 1. The result also has
 * the Freeman-Tukey deviates `ftResiduals` (not in R).
 *
 * As R, `warnings` has "Chi-squared approximation may be incorrect" where an expected count is below 5 (unless the
 * p-value is simulated), and "cannot compute simulated p-value with zero marginals" where `simulatePValue` is asked for
 * a table with a zero row or column sum (the ordinary test is done).
 *
 * @param x Counts, or a contingency table as an array of rows (or a factor, with `y`).
 * @param options See {@link ChisqTestOptions}.
 * @returns The test result, with `statisticName` `"X-squared"`; see {@link ChisqTestResult}.
 *
 * @example
 * ```ts
 * const r = chisqTest([[12, 5], [7, 15]]);
 * r.statistic; // 4.322120391218687 (with Yates' continuity correction)
 * r.pValue;    // 0.03762001663483994
 *
 * chisqTest([20, 30, 50]).pValue; // 0.0009118819655545154 (goodness of fit, equal p)
 *
 * setSeed(1);
 * chisqTest([20, 15, 25], { simulatePValue: true }).pValue; // 0.296351824087956 (R: set.seed(1); chisq.test(...))
 *
 * chisqTest(["a", "b", "a", "b"], ["u", "u", "v", "v"]).rowLevels; // ["a", "b"]
 *
 * chisqTest([[12, 5], [7, 9]], { nMinus1: true }).statistic; // 2.3569217160548437 (the 'N - 1' test)
 * ```
 *
 * @category Hypothesis tests
 */
export declare function chisqTest(x: Counts | readonly Counts[], options?: ChisqTestOptions): ChisqTestResult;
export declare function chisqTest(x: Factor, y: Factor, options?: ChisqTestOptions): ChisqTestFactorsResult;
