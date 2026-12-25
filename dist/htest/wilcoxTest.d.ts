import type { DataFrame } from "../models/modelFrame.js";
import { type FormulaGroupLevelsOptions } from "./testFormula.js";
import { type Alternative, type HTest, type Sample } from "./types.js";
import { type TestNaActionOptions } from "../models/naAction.js";
/**
 * Options for {@link wilcoxTest}.
 *
 * @category Hypothesis tests
 */
export interface WilcoxTestOptions extends TestNaActionOptions, FormulaGroupLevelsOptions {
    /**
     * Alternative hypothesis: `"two.sided"`, `"less"` or `"greater"`. Default `"two.sided"`.
     * Unambiguous abbreviations such as `"two"`, `"l"` and `"g"` are accepted, as in R.
     */
    alternative?: Alternative | "two" | "l" | "g";
    /** Location under the null hypothesis (location shift for two samples). Default `0`. */
    mu?: number;
    /** Paired test (signed rank test on `x - y`). Requires `y`. Default `false`. */
    paired?: boolean;
    /**
     * Compute an exact p-value (and interval). Default `null`: exact when the sample size is below 50 (both samples,
     * for two samples; zero differences count). With ties or zero differences the exact test is the conditional
     * (permutation) test given the mid-ranks, as in R 4.6; the signed rank test then ranks the zeros with the other
     * differences and leaves them out of the permutation distribution (Pratt).
     *
     * The conditional distribution is built once for the p-value and again for each multiset of scores that the
     * interval's search meets. Where that would take more than about 8 seconds, a RangeError suggesting `exact: false`
     * is thrown before the computation. Measured on a Mac mini (Apple M1, Node 24) with data rounded to one or two
     * decimals: the p-value up to about n = 2400 (one sample) and m = n = 320 (two samples); the interval up to about
     * n = 150 to 300 (one sample; 1 s at n = 150 with 3 decimals, 0.2 s at n = 300 with 1) and m = n = 80 (two samples; 1 s with
     * 1 decimal, 8 s with 2; 49 x 49 takes 0.1 to 2 s). Ties in few places (or none) cost less.
     */
    exact?: boolean | null;
    /**
     * Continuity correction of the normal approximation. Default `true`. As in R 4.6, also `0` (the same as `true`) or
     * `1`, `2`, `3`: the continuity correction plus that many Edgeworth terms in the p-value (only without ties and zero
     * differences; with them, the continuity correction only). The interval and estimate use the continuity correction
     * alone. Any other number throws.
     */
    correct?: boolean | 0 | 1 | 2 | 3;
    /** Compute a confidence interval and the Hodges-Lehmann estimate. Default `false`. */
    confInt?: boolean;
    /** Confidence level of the interval. Default `0.95`. */
    confLevel?: number;
    /**
     * Tolerance of the root search for the interval and estimate in the normal approximation (R's `tol.root`), in the units
     * of the data. Default `1e-4` (R's); where the range searched (of the observations less `mu`, or of the differences
     * between the samples) is narrower than 0.1, a millionth of that range, so that data in small units (mol/L) give the
     * interval of the same data in large ones (R keeps 1e-4, and returns the whole range there).
     */
    tolRoot?: number;
    /**
     * R's `digits.rank`: the values are rounded to this many significant digits (R's `signif`) before they are ranked
     * (the shifted differences, at every shift of the interval's search too), so that values equal to that precision tie.
     * A number below 1 means 1; a non-integer is rounded.
     *
     * Without it, differences (`x - y`, `x - mu`) that differ only by floating-point rounding are ties, and a difference
     * that is 0 up to rounding is 0: the result does not depend on the unit of the data (36.5 − 36.3 ties with
     * 36.8 − 36.6, as 365 − 363 with 368 − 366). `Infinity` ranks the computed differences as they are, as R does by
     * default.
     */
    digitsRank?: number;
}
/**
 * Result of {@link wilcoxTest}. `statisticName` is `"V"` for the signed rank test and `"W"`
 * for the rank sum test; `parameter` is not set. `estimate` and `confInt` are set only
 * with `confInt: true`.
 *
 * @category Hypothesis tests
 */
export interface WilcoxTestResult extends HTest {
    /** `mu`. */
    nullValue: number;
}
/**
 * Wilcoxon signed rank and rank sum (Mann-Whitney) tests. Equivalent to R's `wilcox.test()`.
 *
 * With one sample (or `paired: true`) performs the signed rank test; with two samples the
 * rank sum test. The choice between exact and normal-approximation p-values, the
 * Hodges-Lehmann estimates and the confidence intervals follow R 4.6: with ties or zeros the
 * exact test is the conditional test given the mid-ranks, and an exact interval reports the
 * confidence level it achieves. Only `NaN` is dropped; infinite values are kept and ranked (as
 * R actually does). The conditional interval is the inverse of the test: a `mu` outside it is one the exact test
 * rejects, and it mirrors when the signs or the samples are exchanged (R 4.6.2 and R-devel give other ends for some data). In the
 * normal approximation with ties the estimate can be any point of a range whose points are equally good: which one, unlike the
 * interval, can depend on the unit of the data, as in R. Where R 4.6.2 is wrong, see also small
 * two-sided normal p-values, docs/differences-from-r.md. Differences equal up to floating-point rounding are ties
 * (R ranks them as computed: give `digitsRank: Infinity` for its values).
 *
 * @param x Sample.
 * @param y Second sample for a two-sample or paired test. May be omitted, and the options
 *   passed in its place: `wilcoxTest(x, { mu: 1 })`.
 * @param options See {@link WilcoxTestOptions}.
 * @returns The test result; see {@link WilcoxTestResult}.
 *
 * @example
 * ```ts
 * const x = [1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30];
 * const y = [0.878, 0.647, 0.598, 2.05, 1.06, 1.29, 1.06, 3.14, 1.29];
 * const r = wilcoxTest(x, y, { paired: true, alternative: "greater" });
 * r.statistic; // 40 (V)
 * r.pValue;    // 0.01953125
 * ```
 *
 * There is also a formula form, `wilcoxTest("y ~ g", data, options)` (next overload).
 *
 * @category Hypothesis tests
 */
export declare function wilcoxTest(x: Sample, y?: Sample | WilcoxTestOptions, options?: WilcoxTestOptions): WilcoxTestResult;
/**
 * Wilcoxon tests from a formula and a data frame. As R's `wilcox.test(formula, data)`: `"y ~ g"` is the
 * rank sum test of the two levels of `g` (the first level is `x`), `"y ~ 1"` the signed rank test and
 * `"Pair(a, b) ~ 1"` the paired test of `a` and `b` (the option `paired` is not allowed). Only the variables of the
 * formula count: the rows where one of them is missing are dropped.
 *
 * @param formula `"y ~ g"`, `"y ~ 1"` or `"Pair(a, b) ~ 1"`.
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options See {@link WilcoxTestOptions}.
 */
export declare function wilcoxTest(formula: string, data: DataFrame, options?: WilcoxTestOptions): WilcoxTestResult;
/** R's signif(digits.rank): digits below 1 taken as 1 and a fraction rounded; NA (and undefined) do not round */
export declare function rankDigits(digitsRank: number | undefined): number;
/** f(), with `error` as the bound of the rounding error of the `mu` of its wilcoxTest calls (a computed mu + bound) */
export declare function withMuError<T>(error: number, f: () => T): T;
/**
 * R's signif(v, digits): the value scaled to `digits` digits before the point is rounded half to even, as R's
 * outputs show (signif(c(0.5, 1.5, 2.5, 3.5, 0.15, 0.25, 0.35, -2.5), 1) is 0.5 2 2 4 0.2 0.2 0.4 -2, signif(0.125, 2)
 * 0.12, signif(1234568.5, 7) 1234568: experiments/w148/p9/01-review-s1-s3.txt). JavaScript's toPrecision rounds the
 * binary value's decimal expansion half away from zero ((2.5).toPrecision(1) "3", (0.15).toPrecision(1) "0.1"), which
 * changed ranks of such values (1.48.0's review S1)
 */
export declare function signifRank(v: number, digits: number): number;
