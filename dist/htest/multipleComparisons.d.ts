import { type GroupLabel, type GroupLevelsOptions } from "./groups.js";
import type { LevelsOption } from "../internal/levels.js";
import { type PAdjustMethod } from "./pAdjust.js";
import { type Alternative, type Sample } from "./types.js";
import { type DataUsage, type Usage } from "../internal/dataUsage.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Result of the PMCMRplus tests (R's `PMCMR` objects).
 *
 * @category Multiple comparisons
 */
export interface PMCMRResult extends DataUsageResult {
    /** Description of the test (R's `method`). */
    method: string;
    /**
     * Statistics as a table: for the all-pairs tests row `r` compares group `rowNames[r]` with each group
     * `colNames[c]` (lower triangle; `NaN` above the diagonal), for the many-to-one tests each group with the control
     * (one column).
     */
    statistic: number[][];
    /** p-values, in the same layout as `statistic`. */
    pValue: number[][];
    /** Labels of the rows (groups 2..k). */
    rowNames: string[];
    /** Labels of the columns (groups 1..k-1, or the control). */
    colNames: string[];
    /** How the p-values were adjusted (`"single-step"` for the simultaneous probabilities). */
    pAdjustMethod: string;
    /**
     * The distribution of the statistics, as R's `dist` (`"q"` studentized range, `"t"`, `"z"`, `"X^2"`, `"F"`), for
     * the tests added in 1.28.0.
     */
    dist?: string;
    /** The parameters of that distribution, as R's `parameter` (e.g. `[k, df]` for the studentized range). */
    parameter?: number[];
    /** The alternative of a many-to-one test; dunnettTest, kwManyOneDunnTest and manyOneUTest give it only for a one-sided one. */
    alternative?: Alternative;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Options of the all-pairs Dunn test.
 *
 * @category Multiple comparisons
 */
export interface KwAllPairsDunnTestOptions extends GroupLevelsOptions {
    /** p-value adjustment (see `pAdjust`). Default `"holm"`. */
    pAdjustMethod?: PAdjustMethod | (string & {});
}
/**
 * Options of the many-to-one tests.
 *
 * @category Multiple comparisons
 */
export interface ManyOneTestOptions extends GroupLevelsOptions {
    /** Alternative hypothesis for each group against the control. Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
}
/**
 * Options of the many-to-one Dunn test.
 *
 * @category Multiple comparisons
 */
export interface KwManyOneDunnTestOptions extends ManyOneTestOptions {
    /** `"single-step"` (simultaneous normal probabilities, the default) or a `pAdjust` method. */
    pAdjustMethod?: "single-step" | PAdjustMethod | (string & {});
}
/**
 * Options of Steel's many-to-one rank test (`manyOneUTest`).
 *
 * @category Multiple comparisons
 */
export type ManyOneUTestOptions = KwManyOneDunnTestOptions;
export interface Layout {
    labels: string[];
    groups: number[][];
    n: number[];
    N: number;
    k: number;
    /** The observations used and left out (dataUsage, 1.46.0), put in the results made from the layout */
    usage?: Usage | DataUsage;
}
export declare function layout(x: Sample, g: readonly GroupLabel[], order?: readonly string[]): Layout;
/**
 * The layout of the groups with `levels.g` applied (1.46.0): in the order given, the first the control group of a
 * many-to-one test (`control`), which must then have observations
 */
export declare function levelsLayout(x: Sample, g: readonly GroupLabel[], levels: LevelsOption | undefined, fn: string, control?: boolean): Layout;
/** Lower-triangular table of f(i, j), i > j (row i - 1, column j), NaN above the diagonal */
export declare function lowerTable(k: number, f: (i: number, j: number) => number): number[][];
/** p.adjust over the lower-triangle cells, column by column (as R's pairwise.table) */
export declare function adjustLower(p: number[][], method: string): number[][];
export declare function allPairs(d: Layout, method: string, statistic: number[][], pValue: number[][], adjust: string, warnings?: string[]): PMCMRResult;
export declare function manyOne(d: Layout, method: string, statistic: number[], pValue: number[], adjust: string, warnings?: string[]): PMCMRResult;
/** The field `alternative` of a result that has it only when a side was asked for (the two-sided result is as before) */
export declare const sideAsked: (alternative: Alternative) => {
    alternative?: Alternative;
};
/** A result made from a layout with the layout's counts (dataUsage, 1.46.0) */
export declare function withLayoutUsage<T extends object>(d: Layout, result: T): T;
/**
 * Group means, and the pooled variance sum (n_i - 1) s_i^2 / sum (n_i - 1) with its degrees of freedom, of the data
 * scaled by 2^-k (exact; the variances then stay in range). Means and standard errors are multiplied by 2^k for output.
 * `m` is for differences: the means less `origin` (groupMoments)
 */
export declare function pooled(d: Layout): {
    m: number[];
    s2: number;
    df: number;
    k: number;
    origin: number;
};
/**
 * No inference without a residual variance (the statistics were +-Infinity, or NaN for equal means): the pooled
 * comparisons here, pairwiseTTest with a pooled SD and onewayTest with equal variances. The sum of squares
 * (groupMoments) is double-double, so it is exactly 0 only when every group is constant
 */
export declare function checkPooledVariance(df: number, ssWithin: number): void;
/**
 * Dunn's all-pairs test of mean ranks with adjusted p-values. Equivalent to `PMCMRplus::kwAllPairsDunnTest()` in R.
 *
 * @param x Response values.
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels).
 *
 * @param options See {@link KwAllPairsDunnTestOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * kwAllPairsDunnTest(x, g).pValue; // [[0.3594249897579995, NaN], [0.02187107427460692, 0.3594249897579995]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function kwAllPairsDunnTest(x: Sample, g: readonly GroupLabel[], options?: KwAllPairsDunnTestOptions): PMCMRResult;
/**
 * Dunn's many-to-one test of mean ranks against the control (the first group). Equivalent to
 * `PMCMRplus::kwManyOneDunnTest()` in R. With `pAdjustMethod` `"single-step"` (the default) the p-values are the
 * exact simultaneous normal probabilities (R approximates them by randomised integration).
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * kwManyOneDunnTest(x, g).pValue; // [[0.30272579742071715], [0.013938744281312318]]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response; the first group is the control.
 * @param options See {@link KwManyOneDunnTestOptions}; configures rank comparisons and p-value adjustment.
 * @category Multiple comparisons
 */
export declare function kwManyOneDunnTest(x: Sample, g: readonly GroupLabel[], options?: KwManyOneDunnTestOptions): PMCMRResult;
/**
 * Dunnett's many-to-one test of means against the control (the first group), with the pooled variance. Equivalent to
 * `PMCMRplus::dunnettTest()` in R. The p-values are the exact multivariate t probabilities (R approximates them by
 * randomised integration); two-sided, `P(max |T_i| >= |t|)`, as `multcomp`'s Dunnett contrasts ({@link glhtDunnett}).
 * PMCMRplus gives `min(1, 2 P(max T_i >= |t|))` there, which is larger (1.49.2).
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * dunnettTest(x, g).pValue; // [[0.02601829573165104], [0.0011091043143827048]]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response; the first group is the control.
 * @param options See {@link ManyOneTestOptions}; configures the many-to-one comparison.
 * @category Multiple comparisons
 */
export declare function dunnettTest(x: Sample, g: readonly GroupLabel[], options?: ManyOneTestOptions): PMCMRResult;
/**
 * Steel's many-to-one rank test in its normal approximation: the Mann-Whitney statistic of each group against the
 * control (the first group), each pair ranked on its own (midranks), standardised with the tie-corrected variance.
 * Equivalent to `PMCMRplus::manyOneUTest()` in R. The statistic is positive when the group ranks higher than the
 * control (PMCMRplus takes the sign from the rank sums: with unequal group sizes a higher group can get a negative
 * statistic, and the one-sided p-values are then those of the other direction). With `pAdjustMethod` `"single-step"` (the default; at least three groups) the p-values are the exact
 * simultaneous normal probabilities (R approximates them by randomised integration).
 *
 * @param x Response values.
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels).
 *
 * @param options See {@link ManyOneTestOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * manyOneUTest(x, g).pValue; // [[0.08993551204759488], [0.08993551204759488]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function manyOneUTest(x: Sample, g: readonly GroupLabel[], options?: ManyOneUTestOptions): PMCMRResult;
/**
 * Dwass-Steel-Critchlow-Fligner all-pairs test of pairwise Mann-Whitney statistics. Equivalent to
 * `PMCMRplus::dscfAllPairsTest()` in R. The statistic, sqrt(2) (U - n_i n_j / 2) / sqrt(Var U) with the smaller U,
 * is never positive.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * dscfAllPairsTest(x, g).pValue; // [[0.12122941216677251, NaN], [0.12122941216677251, 0.12122941216677251]]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response value.
 * @param options See {@link GroupLevelsOptions} (the order of the groups).
 * @category Multiple comparisons
 */
export declare function dscfAllPairsTest(x: Sample, g: readonly GroupLabel[], options?: GroupLevelsOptions): PMCMRResult;
/**
 * Options of Tamhane's T2 and T2' all-pairs tests.
 *
 * @category Multiple comparisons
 */
export interface TamhaneT2Options extends GroupLevelsOptions {
    /** Use Welch–Satterthwaite degrees of freedom (T2); false uses n_i + n_j − 2 (T2'). Default true. */
    welch?: boolean;
}
/**
 * Tamhane's T2 (Welch–Satterthwaite df) or T2' (pooled df) all-pairs test of means. Equivalent to
 * `PMCMRplus::tamhaneT2Test()` in R. Character and numeric group labels are ordered as R's factor() levels; list input
 * uses the one-based list positions as group labels.
 *
 * @param x Observations, or a list of samples (one per group).
 * @param g Group labels parallel to x; omit for a list of samples.
 * @param options Set `welch: false` for T2'.
 *
 * @category Multiple comparisons
 */
export declare function tamhaneT2Test(x: Sample | readonly Sample[], g?: readonly GroupLabel[], options?: TamhaneT2Options): PMCMRResult;
/**
 * Games-Howell all-pairs test of means with Welch's standard errors and degrees of freedom. Equivalent to
 * `PMCMRplus::gamesHowellTest()` in R.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * gamesHowellTest(x, g).pValue; // [[0.05271565998164183, NaN], [0.009781818487986175, 0.08494498877912128]]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response value.
 * @param options See {@link GroupLevelsOptions} (the order of the groups).
 * @category Multiple comparisons
 */
export declare function gamesHowellTest(x: Sample, g: readonly GroupLabel[], options?: GroupLevelsOptions): PMCMRResult;
/**
 * Options for {@link gamesHowellIntervals}.
 *
 * @category Multiple comparisons
 */
export interface GamesHowellIntervalsOptions extends GroupLevelsOptions {
    /** Family-wise confidence level in [0, 1] (a RangeError otherwise). Default `0.95`. */
    confLevel?: number;
}
/**
 * Result of {@link gamesHowellIntervals}: one entry per pair of groups, in the order of {@link TukeyHSD} (2-1, 3-1, ...,
 * k-1, 3-2, ...).
 *
 * @category Multiple comparisons
 */
export interface GamesHowellIntervalsResult extends DataUsageResult {
    /**
     * Labels of the comparisons, `"a-b"`: the group labels when given, otherwise the positions of the samples in the
     * list (from 1). Groups without data are left out.
     */
    names: string[];
    /** The group compared (1-based position among the groups compared, i > j). */
    i: number[];
    /** The group it is compared with (1-based position). */
    j: number[];
    /** Difference of means, group i minus group j. */
    diff: number[];
    /** Lower ends of the simultaneous intervals. */
    lwr: number[];
    /** Upper ends. */
    upr: number[];
    /** p-values adjusted for the multiple comparisons, those of {@link gamesHowellTest}. */
    pAdj: number[];
    /** Alias of `pAdj`: the same array. */
    pAdjusted: number[];
    /** Welch's degrees of freedom of each pair. */
    df: number[];
    /** The confidence level of the intervals. */
    confLevel: number;
}
/**
 * Differences of the group means with the simultaneous confidence intervals of Games and Howell (1976), for groups with
 * unequal variances: the difference ± `qtukey(confLevel, k, df)` sqrt((s_i^2 / n_i + s_j^2 / n_j) / 2), with Welch's
 * degrees of freedom of the pair. The p-values are those of {@link gamesHowellTest}, so an interval leaves out 0 where
 * its p-value is below 1 - confLevel. `PMCMRplus::gamesHowellTest()` in R has the p-values without the intervals.
 *
 * The limits and the p-value are NaN where the pair has no test: a group of one value, two groups without variance, or
 * fewer than 2 degrees of freedom (the studentized range starts at 2).
 * Not an R function.
 *
 * @param x An array of samples (groups), or one sample with group labels `g` (then `options` comes third).
 * @param g Group labels parallel to `x`, or {@link GamesHowellIntervalsOptions} in the second position when `x` is an array of samples.
 * @param options See {@link GamesHowellIntervalsOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * const r = gamesHowellIntervals(x, g);
 * r.names; // ["b-a", "c-a", "c-b"]
 * r.diff;  // [1.4333333333333336, 2.7666666666666666, 1.333333333333333]
 * r.lwr;   // [-0.02705597461360454, 1.0656048069422759, -0.29727475702753825]
 * r.upr;   // [2.893722641280272, 4.467728526391057, 2.9639414236942043]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function gamesHowellIntervals(x: Sample | readonly Sample[], g?: readonly GroupLabel[] | GamesHowellIntervalsOptions, options?: GamesHowellIntervalsOptions): GamesHowellIntervalsResult;
/**
 * Tukey's all-pairs test of means (Tukey-Kramer for unequal sizes). Equivalent to `PMCMRplus::tukeyTest()` in R.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * tukeyTest(x, g).pValue; // [[0.03403130149294014, NaN], [0.001492661804896774, 0.04527523376597547]]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response value.
 * @param options See {@link GroupLevelsOptions} (the order of the groups).
 * @category Multiple comparisons
 */
export declare function tukeyTest(x: Sample, g: readonly GroupLabel[], options?: GroupLevelsOptions): PMCMRResult;
/**
 * Adjustment method of {@link dunnTest} (dunn.test's `method`).
 *
 * @category Multiple comparisons
 */
export type DunnTestMethod = "none" | "bonferroni" | "sidak" | "holm" | "hs" | "hochberg" | "bh" | "by";
/**
 * Options of {@link dunnTest}.
 *
 * @category Multiple comparisons
 */
export interface DunnTestOptions extends GroupLevelsOptions {
    /** Adjustment of the p-values. Default `"none"`. */
    method?: DunnTestMethod;
    /** Report two-sided p-values (twice the upper tail of |Z|) instead of one-sided ones. Default `false`. */
    altp?: boolean;
}
/**
 * Result of {@link dunnTest} (dunn.test's list).
 *
 * @category Multiple comparisons
 */
export interface DunnTestResult extends DataUsageResult {
    /** Kruskal-Wallis chi-squared statistic (with the tie correction). */
    chi2: number;
    /** Dunn's z for each comparison. */
    Z: number[];
    /** p-values: the upper tail of |Z|, or twice that with `altp`. */
    P: number[];
    /** Adjusted p-values (no monotonicity step). */
    PAdjusted: number[];
    /** Alias of `Z`: the same array. */
    zValue: number[];
    /** Alias of `P`: the same array. */
    pValue: number[];
    /** Alias of `PAdjusted`: the same array. */
    pAdjusted: number[];
    /** Labels of the comparisons, `"<label j> - <label i>"`, in the order (2,1), (3,1), (3,2), (4,1), ... */
    comparisons: string[];
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Dunn's test of all pairs of mean ranks. Equivalent to `dunn.test::dunn.test(x, g, method, altp)` in R. The step-wise
 * adjustments multiply (or transform) each p-value by the factor of its rank and cap it at 1, without enforcing
 * monotonicity, as dunn.test does (unlike `pAdjust`). Equal p-values share the rank of the first of them in the
 * ordering, so they get the same adjusted value (dunn.test ranks ties in the order of the comparisons).
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * const r = dunnTest(x, g, { method: "bonferroni" });
 * r.comparisons; // ["a - b", "a - c", "b - c"]
 * r.PAdjusted;   // [0.26956874231849964, 0.01093553713730346, 0.26956874231849964]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response.
 * @param options See {@link DunnTestOptions}; selects p-value adjustment and alternative.
 * @category Multiple comparisons
 */
export declare function dunnTest(x: Sample, g: readonly GroupLabel[], options?: DunnTestOptions): DunnTestResult;
/**
 * Options of {@link glhtDunnett}.
 *
 * @category Multiple comparisons
 */
export interface GlhtDunnettOptions extends GroupLevelsOptions {
    /** Alternative hypothesis for each group against the control. Default `"two.sided"`. */
    alternative?: Alternative | "two" | "l" | "g";
}
/**
 * Result of {@link glhtDunnett}.
 *
 * @category Multiple comparisons
 */
export interface GlhtDunnettResult extends DataUsageResult {
    /** Labels of the contrasts, `"<level> - <level 1>"`. */
    names: string[];
    /** Differences of the group means from the control's. */
    estimate: number[];
    /** Their standard errors (pooled). */
    se: number[];
    /** t statistics. */
    t: number[];
    /** Simultaneous (single-step) p-values. */
    p: number[];
    /** Alias of `se`: the same array. */
    stdError: number[];
    /** Alias of `t`: the same array. */
    tValue: number[];
    /** Alias of `p`: the same array. */
    pValue: number[];
    /** Residual degrees of freedom, N - k. */
    df: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /** The alternative, when a one-sided one was asked. */
    alternative?: Alternative;
}
/**
 * Dunnett's many-to-one comparisons of a one-way ANOVA with simultaneous p-values. Equivalent to
 * `multcomp::glht()` in R. It gives `summary(glht(aov(y ~ g), linfct = mcp(g = "Dunnett"), alternative))`, with the
 * exact multivariate t probabilities (R approximates them by randomised integration): two-sided
 * `P(max |T_i| >= |t|)`, greater `P(max T_i >= t)`, less `P(min T_i <= t)`.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * const r = glhtDunnett(x, g);
 * r.names; // ["b - a", "c - a"]
 * r.p;     // [0.02601829573165104, 0.0011091043143827048]
 * ```
 *
 * @param x Numeric response values.
 * @param g Group label for each response value.
 * @param options See {@link GlhtDunnettOptions}; specifies the control group and simultaneous inference settings.
 * @category Multiple comparisons
 */
export declare function glhtDunnett(x: Sample, g: readonly GroupLabel[], options?: GlhtDunnettOptions): GlhtDunnettResult;
