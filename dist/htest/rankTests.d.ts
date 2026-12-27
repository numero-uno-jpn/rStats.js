import type { DataFrame } from "../models/modelFrame.js";
import { type GroupLabel } from "./groups.js";
import { type FormulaGroupLevelsOptions } from "./testFormula.js";
import { type Alternative, type HTest, type Sample } from "./types.js";
import { type TestNaActionOptions } from "../models/naAction.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Result of a k-sample test with a chi-squared statistic. Has no `alternative`, as R returns none.
 *
 * @category Hypothesis tests
 */
export interface ChisqStatTestResult extends Omit<HTest, "alternative"> {
    /** Degrees of freedom (`parameterName` is `"df"`). */
    parameter: number;
}
/**
 * Kruskal-Wallis rank sum test. Equivalent to R's `kruskal.test()`.
 *
 * @param x An array of samples (each with at least one non-missing value, as R requires), or one sample with group
 *   labels `g`.
 * @param g Group labels, parallel to `x`.
 *
 * There is also a formula form, `kruskalTest("y ~ g", data)` (next overload).
 *
 * @example
 * ```ts
 * const r = kruskalTest([[2.9, 3.0, 2.5, 2.6, 3.2], [3.8, 2.7, 4.0, 2.4], [2.8, 3.4, 3.7, 2.2, 2.0]]);
 * r.statistic; // 0.7714285714285722
 * r.pValue;    // 0.6799647735788935
 * ```
 *
 * @category Hypothesis tests
 */
export declare function kruskalTest(x: Sample | readonly Sample[], g?: readonly GroupLabel[]): ChisqStatTestResult;
/**
 * Kruskal-Wallis test from a formula and a data frame. As R's `kruskal.test(formula, data)`: `"y ~ g"`,
 * one group per level of `g`. Only the variables of the formula count: the rows where one of them is missing are
 * dropped.
 *
 * @param formula `"y ~ g"` (one variable on each side).
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options `naAction`: `"omit"` (default) or `"fail"` (R's `na.action`).
 */
export declare function kruskalTest(formula: string, data: DataFrame, options?: TestNaActionOptions): ChisqStatTestResult;
/**
 * Friedman rank sum test for an unreplicated complete block design. Equivalent to R's `friedman.test()`. Takes a
 * matrix.
 *
 * @param y Blocks as rows, treatments as columns. Rows with a missing value are dropped.
 *
 * There is also a formula form, `friedmanTest("y ~ w | b", data)` (next overload).
 *
 * @example
 * ```ts
 * const r = friedmanTest([[5.4, 5.5, 5.55], [5.85, 5.7, 5.75], [5.2, 5.6, 5.5], [5.55, 5.5, 5.4], [5.9, 5.85, 5.7]]);
 * r.statistic; // 0.4
 * r.pValue;    // 0.8187307530779818
 * ```
 *
 * @category Hypothesis tests
 */
export declare function friedmanTest(y: readonly (readonly number[])[]): ChisqStatTestResult;
/**
 * Friedman test from a formula and a data frame. As R's `friedman.test(formula, data)`: `"y ~ w | b"`
 * with the groups `w` and the blocks `b`. The rows where `y`, `w` or `b` is missing are dropped first; then every
 * combination of group and block must occur exactly once (else the error `not an unreplicated complete block
 * design`, so that one missing value fails, unlike the matrix form, which drops its block).
 *
 * @param formula `"y ~ w | b"` (one variable on each side of `|`).
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options `naAction`: `"omit"` (default) or `"fail"` (R's `na.action`).
 */
export declare function friedmanTest(formula: string, data: DataFrame, options?: TestNaActionOptions): ChisqStatTestResult;
/**
 * Options for {@link pageTest}.
 *
 * @category Hypothesis tests
 */
export interface PageTestOptions extends TestNaActionOptions {
    /** Alternative hypothesis. Abbreviations are accepted. Default "two.sided". */
    alternative?: Alternative | "two" | "l" | "g";
    /**
     * The long form (x, groups, blocks): the hypothesised order of the treatments, `{ groups: [...] }`, as R's
     * `factor(groups, levels = ...)` (values matched by their text; the empty string is missing). Every label must be
     * listed. Without it, the treatments are in sorted order.
     */
    levels?: LevelsOption;
}
/**
 * Page's ordered aligned rank-sum test. Equivalent to R's `PMCMRplus::pageTest()`. A missing value (NaN) is ranked after
 * the observed values of its block, several in their order, as PMCMRplus (R's `rank(na.last = TRUE)`; 1.47.0, before an
 * error); an infinite value is an error. One block gives the test of its ranks, as R's. The continuity correction moves
 * L half a unit towards its expectation: -0.5 for `"greater"`, +0.5 for `"less"`, towards 0 (never past it) for the
 * two-sided test. PMCMRplus subtracts 0.5 for every alternative.
 *
 * @param y A blocks-by-treatments matrix in the hypothesised treatment order.
 * @param options Alternative hypothesis.
 *
 * @category Hypothesis tests
 */
export declare function pageTest(y: readonly (readonly number[])[], options?: PageTestOptions): HTest;
/**
 * Page's test from long-form observations. Treatment and block labels follow R's factor() level order.
 *
 * @param x Numeric observations.
 * @param groups Treatment labels, parallel to x.
 * @param blocks Block labels, parallel to x.
 * @param options Alternative hypothesis.
 */
export declare function pageTest(x: Sample, groups: readonly GroupLabel[], blocks: readonly GroupLabel[], options?: PageTestOptions): HTest;
/**
 * Page's test from a formula and data frame: `"y ~ treatment | block"` (PMCMRplus's `pageTest` has no formula form).
 * The rows where the treatment or the block is missing are dropped first; then every combination of treatment and
 * block must occur exactly once, and a missing `y` is ranked last in its block, as the long form (1.47.0; before, its
 * row was dropped). `naAction: "fail"` makes any missing value an error.
 *
 * @param formula Formula with one treatment and one block variable.
 * @param data Data frame.
 * @param options Alternative hypothesis, and `naAction`: `"omit"` (default) or `"fail"` (R's `na.action`; 1.46.0).
 */
export declare function pageTest(formula: string, data: DataFrame, options?: PageTestOptions): HTest;
/**
 * Options of {@link cochranQTest}.
 *
 * @category Hypothesis tests
 */
export interface CochranQTestOptions {
    /**
     * The values of the responses in order, `{ y: [<0 value>, <1 value>] }`, as R's `factor(x, levels = ...)` (values
     * matched by their text, so `1` and `"1"` are one value; the empty string is missing): the test of the responses
     * recoded to 0/1 (any two labels). Any value not listed and not missing is an error.
     */
    levels?: LevelsOption;
}
/**
 * Cochran's Q test for binary responses in an unreplicated complete block design. Equivalent to
 * `DescTools::CochranQTest()` in R. Takes a matrix: the Friedman test of the 0/1 matrix (with ties), reported as Q.
 *
 * @param y Blocks as rows, treatments as columns, values 0 or 1 (any two labels with `levels.y`). Rows with a missing
 *   value are dropped.
 * @param options See {@link CochranQTestOptions}.
 *
 * @example
 * ```ts
 * const r = cochranQTest([[1, 1, 0], [1, 0, 0], [1, 1, 1], [0, 0, 0], [1, 1, 0], [1, 0, 1]]);
 * r.statistic; // 3.5
 * r.pValue;    // 0.17377394345044514
 * ```
 *
 * @category Hypothesis tests
 */
export declare function cochranQTest(y: readonly (readonly (number | string | boolean | null)[])[], options?: CochranQTestOptions): ChisqStatTestResult;
/**
 * Result of {@link quadeTest}: an F statistic with two degrees of freedom.
 *
 * @category Hypothesis tests
 */
export interface QuadeTestResult extends Omit<HTest, "alternative" | "parameter" | "parameterName"> {
    /** `[num df, denom df]`. */
    parameter: [number, number];
    /** Names of `parameter`: `["num df", "denom df"]`. */
    parameterName: [string, string];
}
/**
 * Quade test for an unreplicated complete block design. Equivalent to R's `quade.test()`. Takes a matrix.
 *
 * Block ranges that differ only by floating-point rounding are ties, so that the result does not depend on the unit of
 * the data (R ranks the ranges as computed).
 *
 * When every block has all its values tied the statistic and the p-value are `NaN` (R: a p-value of (k!)^(1 - b),
 * which is meant for blocks that all rank the treatments in the same order).
 *
 * @param y Blocks as rows, treatments as columns. Rows with a missing value are dropped.
 *
 * There is also a formula form, `quadeTest("y ~ w | b", data)` (next overload).
 *
 * @example
 * ```ts
 * const r = quadeTest([[5.4, 5.5, 5.55], [5.85, 5.7, 5.75], [5.2, 5.6, 5.5], [5.55, 5.5, 5.4], [5.9, 5.85, 5.7]]);
 * r.statistic; // 0.20634920634920637
 * r.parameter; // [2, 8]
 * r.pValue;    // 0.8177464498805584
 * ```
 *
 * @category Hypothesis tests
 */
export declare function quadeTest(y: readonly (readonly number[])[]): QuadeTestResult;
/**
 * Quade test from a formula and a data frame. As R's `quade.test(formula, data)`: `"y ~ w | b"` with the
 * groups `w` and the blocks `b`. The rows where `y`, `w` or `b` is missing are dropped first; then every combination
 * of group and block must occur exactly once (else the error `not an unreplicated complete block design`).
 *
 * @param formula `"y ~ w | b"` (one variable on each side of `|`).
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options `naAction`: `"omit"` (default) or `"fail"` (R's `na.action`).
 */
export declare function quadeTest(formula: string, data: DataFrame, options?: TestNaActionOptions): QuadeTestResult;
/**
 * Fligner-Killeen (median) test of homogeneity of variances. Equivalent to R's `fligner.test()`. Absolute deviations
 * from the medians that differ only by floating-point rounding are ties, so that the result does not depend on the unit
 * of the data (R ranks them as computed). When all the deviations are equal (constant groups, or 0/1 data
 * with medians 0.5) the statistic is 0/0: it and the p-value are `NaN`.
 *
 * @param x An array of samples (each with at least one non-missing value, as R requires), or one sample with group
 *   labels `g`.
 * @param g Group labels, parallel to `x`.
 *
 * There is also a formula form, `flignerTest("y ~ g", data)` (next overload).
 *
 * @example
 * ```ts
 * const r = flignerTest([[2.9, 3.0, 2.5, 2.6, 3.2], [3.8, 2.7, 4.0, 2.4], [2.8, 3.4, 3.7, 2.2, 2.0]]);
 * r.statistic; // 5.223344723047877
 * r.pValue;    // 0.0734116701945392
 * ```
 *
 * @category Hypothesis tests
 */
export declare function flignerTest(x: Sample | readonly Sample[], g?: readonly GroupLabel[]): ChisqStatTestResult;
/**
 * Fligner-Killeen test from a formula and a data frame. As R's `fligner.test(formula, data)`: `"y ~ g"`,
 * one group per level of `g`. Only the variables of the formula count: the rows where one of them is missing are
 * dropped.
 *
 * @param formula `"y ~ g"` (one variable on each side).
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options `naAction`: `"omit"` (default) or `"fail"` (R's `na.action`).
 */
export declare function flignerTest(formula: string, data: DataFrame, options?: TestNaActionOptions): ChisqStatTestResult;
/**
 * Options for {@link moodTest}.
 *
 * @category Hypothesis tests
 */
export interface MoodTestOptions extends TestNaActionOptions, FormulaGroupLevelsOptions {
    /** Alternative hypothesis (unambiguous abbreviations accepted). Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
}
/**
 * Mood's two-sample test of scale. Equivalent to R's `mood.test()`. `NaN` values are dropped; ties get the average
 * of the scores of their positions.
 *
 * There is also a formula form, `moodTest("y ~ g", data, options)` (next overload).
 *
 * @param x First numeric sample; `NaN` values are omitted.
 * @param y Second numeric sample; `NaN` values are omitted.
 * @param options See {@link MoodTestOptions}.
 *
 * @example
 * ```ts
 * const r = moodTest([0.8, 1.9, 2.4, 3.1, 4.6, 5.0], [2.6, 2.9, 3.0, 3.3, 3.5]);
 * r.statistic; // 2.0919054414739633
 * r.pValue;    // 0.03644697523591335
 * ```
 *
 * @category Hypothesis tests
 */
export declare function moodTest(x: Sample, y: Sample, options?: MoodTestOptions): HTest;
/**
 * Mood's test from a formula and a data frame. As R's `mood.test(formula, data)`: `"y ~ g"` compares the
 * two levels of `g` (the first level is `x`). Only the variables of the formula count: the rows where one of them is
 * missing are dropped.
 *
 * @param formula `"y ~ g"`.
 * @param data The data frame: an object of columns (`null` or `NaN` for a missing value).
 * @param options See {@link MoodTestOptions}.
 */
export declare function moodTest(formula: string, data: DataFrame, options?: MoodTestOptions): HTest;
