import type { GroupLabel, GroupLevelsOptions } from "./groups.js";
import { type PMCMRResult } from "./multipleComparisons.js";
import { type Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Scheffé's all-pairs test for a one-way layout with normal errors and equal variances. Equivalent to
 * `PMCMRplus::scheffeTest()` in R. The statistic is F = (x̄_i − x̄_j)² / (s² (1/n_i + 1/n_j)) / (k − 1) with the pooled
 * s², and the p-value comes from F(k − 1, N − k). A group of one observation adds nothing to the pooled variance
 * (R's result is NA there).
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels, or of `levels.g`).
 * @param options See {@link GroupLevelsOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * scheffeTest(x, g).pValue; // [[0.040575654227732794, NaN], [0.0018700611694819228, 0.05356005492898652]]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function scheffeTest(x: Sample, g: readonly GroupLabel[], options?: GroupLevelsOptions): PMCMRResult;
/**
 * Options of {@link scheffePostHoc}.
 *
 * @category Multiple comparisons
 */
export interface ScheffePostHocOptions {
    /**
     * Contrasts as a levels × contrasts matrix (one row per group in the order of the sorted labels, one column per
     * contrast, each column summing to 0 as DescTools asks; not checked, as DescTools). Default: all pairwise differences.
     */
    contrasts?: readonly (readonly number[])[];
    /** Confidence level of the simultaneous intervals, in (0, 1); `null` for p-values only (DescTools's NA). Default `0.95`. */
    confLevel?: number | null;
}
/**
 * Result of {@link scheffePostHoc}: one entry per contrast (DescTools's matrix with columns diff, lwr.ci, upr.ci and
 * pval).
 *
 * @category Multiple comparisons
 */
export interface ScheffePostHocResult extends DataUsageResult {
    /** The contrasts' names: "j-i" for a pair (later level minus earlier), else the positive levels, "-", the negative ones. */
    names: string[];
    /** The estimates Σ c_i x̄_i. */
    diff: number[];
    /** Lower ends of the simultaneous intervals (NaN without a level). */
    lower: number[];
    /** Upper ends of the simultaneous intervals (NaN without a level). */
    upper: number[];
    /** Scheffé's p-values. */
    pValue: number[];
    /** The confidence level, or `null`. */
    confLevel: number | null;
    /** The residual degrees of freedom N − k. */
    df: number;
    /** R's warnings (none). */
    warnings: string[];
}
/**
 * Scheffé's simultaneous intervals and p-values for all pairwise differences or for given contrasts of the group means
 * of a one-way layout. Equivalent to `DescTools::ScheffeTest()` in R. With R's `x`, `g`, `contrasts` and
 * `conf.level`, for a contrast c the interval is Σ c_i x̄_i ∓ √((k − 1) F_{level}(k − 1, N − k)) √(MSE Σ c_i²/n_i), and the p-value of F = (estimate/se)²/(k − 1).
 * DescTools's form for an `aov` fit with several terms is not included.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x` (groups in the order of the sorted labels).
 * @param options See {@link ScheffePostHocOptions}.
 *
 * @example
 * ```ts
 * const x = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2];
 * const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c"];
 * scheffePostHoc(x, g, { contrasts: [[1], [-0.5], [-0.5]] }).names; // ["a-b,c"]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function scheffePostHoc(x: Sample, g: readonly GroupLabel[], options?: ScheffePostHocOptions): ScheffePostHocResult;
/**
 * Options of {@link kendallW}.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface KendallWOptions {
    /** Correct W for ties within raters (irr's `correct`). Default `false`. */
    correct?: boolean;
}
/**
 * Result of {@link kendallW} (irr's `irrlist`).
 *
 * @category Agreement, reliability and factor analysis
 */
export interface KendallWResult extends DataUsageResult {
    /** "Kendall's coefficient of concordance W" (or "Wt" when corrected). */
    method: string;
    /** Number of subjects (complete rows). */
    subjects: number;
    /** Number of raters. */
    raters: number;
    /** The coefficient W (or W_t). */
    value: number;
    /** The chi-squared statistic m (n − 1) W. */
    statistic: number;
    /** Its degrees of freedom, n − 1. */
    df: number;
    /** The p-value of the chi-squared test (valid for large samples). */
    pValue: number;
    /** R's message "Coefficient may be incorrect due to ties" when uncorrected with ties (irr's `$error`). */
    warnings: string[];
}
/**
 * Kendall's coefficient of concordance W of the rankings of n subjects by m raters, with its chi-squared test.
 * Equivalent to `irr::kendall()` in R. Each rater's ratings are ranked (average ranks for ties); with `correct`, W is
 * corrected for those ties. Subjects with a missing rating are dropped (listwise).
 *
 * @param ratings An n × m matrix: one row per subject, one column per rater.
 * @param options See {@link KendallWOptions}.
 *
 * @example
 * ```ts
 * const r = kendallW([[1, 2, 1], [2, 1, 3], [3, 3, 2], [4, 5, 4], [5, 4, 6], [6, 6, 5]]);
 * r.value;  // 0.8730158730158731
 * r.pValue; // 0.022502443866208456
 * ```
 *
 * @category Agreement, reliability and factor analysis
 */
export declare function kendallW(ratings: readonly (readonly number[])[], options?: KendallWOptions): KendallWResult;
