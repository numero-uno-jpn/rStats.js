import type { Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link blandAltmanRegression}.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface BlandAltmanRegressionOptions {
    /** The multiple of the standard deviation in the limits, positive. Default `1.96`. */
    two?: number;
    /** `1` for the differences `x - y` (the default), `2` for `y - x`. */
    mode?: 1 | 2;
}
/**
 * A straight line `intercept + slope A` of the mean A of a pair.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface AgreementLine {
    /** The value at A = 0. */
    intercept: number;
    /** The change per unit of A. */
    slope: number;
}
/**
 * Result of {@link blandAltmanRegression}.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface BlandAltmanRegressionResult extends DataUsageResult {
    /** The mean of each complete pair, `(x + y)/2`. */
    means: number[];
    /** The difference of each complete pair, `x - y` (mode 1) or `y - x` (mode 2). */
    diffs: number[];
    /** Number of complete pairs. */
    n: number;
    /** The least-squares line of the differences on the means (the bias as a function of the mean). */
    bias: AgreementLine;
    /** The least-squares line of the absolute residuals of `bias` on the means. */
    absResidual: AgreementLine;
    /** The standard deviation of the differences as a function of the mean, `sqrt(π/2)` times `absResidual`. */
    sd: AgreementLine;
    /** The lower limit `bias - two sd` as a line. */
    lower: AgreementLine;
    /** The upper limit `bias + two sd` as a line. */
    upper: AgreementLine;
    /** The bias at each pair's mean. */
    fitted: number[];
    /** The lower limit at each pair's mean. */
    lowerLimit: number[];
    /** The upper limit at each pair's mean. */
    upperLimit: number[];
    /** `two`. */
    two: number;
    /** Warnings (a standard deviation that is not positive within the range of the means). */
    warnings: string[];
}
/**
 * Regression-based limits of agreement (Bland and Altman 1999, section 3.2): the bias and the standard deviation of
 * the differences as linear functions of the magnitude (the mean of the pair). Not an R function. The packages
 * rStats.js follows have none; the values are those of R's lm used as the paper describes.
 *
 * The differences D are regressed on the means A by least squares, D = b0 + b1 A (the bias), and the absolute
 * residuals of that fit on A, |R| = c0 + c1 A. Since the mean absolute deviation of a normal variable is σ sqrt(2/π),
 * the standard deviation of the differences at A is sqrt(π/2)(c0 + c1 A), and the limits of agreement are b0 + b1 A ±
 * `two` sqrt(π/2)(c0 + c1 A). Pairs with a missing value are dropped. The paper gives no confidence interval of these
 * limits. Where the standard deviation line is not positive at some of the observed means (the limits cross there),
 * a warning is given.
 *
 * @param x Measurements by the first method.
 * @param y Measurements by the second method, paired with `x`.
 * @param options See {@link BlandAltmanRegressionOptions}.
 * @returns See {@link BlandAltmanRegressionResult}.
 * @throws TypeError if `x` and `y` differ in length or are not numeric; RangeError for infinite values, fewer than 3
 *   complete pairs, means that are all equal, or an invalid option.
 *
 * @example
 * ```ts
 * const x = [10.2, 12.9, 15.1, 20.4, 22.8, 30.1, 35.5, 41.0, 48.3, 55.2];
 * const y = [10.0, 13.5, 14.2, 21.9, 21.0, 32.6, 33.0, 44.8, 44.9, 60.1];
 * const r = blandAltmanRegression(x, y);
 * r.bias.slope;   // -0.058171679856771734
 * r.upper.slope;  // 0.11097321782920391 (the upper limit as a line of the mean)
 * ```
 *
 * @category Agreement, reliability and factor analysis
 */
export declare function blandAltmanRegression(x: Sample, y: Sample, options?: BlandAltmanRegressionOptions): BlandAltmanRegressionResult;
/**
 * Options for {@link blandAltmanRepeated}.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface BlandAltmanRepeatedOptions {
    /**
     * `"varying"` (the default): the true value changes between a subject's occasions, and `x[i]`, `y[i]` are a pair
     * measured on one occasion of subject `subject[i]`; `"constant"`: the true value is the same on all of a subject's
     * occasions, and the replicates of the two methods are not paired (`x` belongs to `subject`, `y` to `ySubject`).
     */
    trueValue?: "varying" | "constant" | (string & {});
    /** `"constant"`: the subject of each value of `y` (default: `subject`, when `y` has the length of `x`). */
    ySubject?: readonly (string | number)[];
    /** The multiple of the standard deviation in the limits, positive. Default `1.96`. */
    two?: number;
    /** `1` for the differences `x - y` (the default), `2` for `y - x`. */
    mode?: 1 | 2;
    /**
     * `"varying"`: the estimates. `"anova"` (the default): Bland and Altman (1999, 2007), the mean of all the pairs and the
     * variance components of the one-way analysis of variance, without intervals of the limits; `"zou"`: Zou (2013), the
     * mean of the subjects' mean differences and the variance var(d̄_i) + (1 − mean(1/m_i)) s²_w, with MOVER intervals of
     * the limits. The two agree when every subject has the same number of pairs and the between-subject variance is not
     * negative ("anova" sets a negative one to 0, "zou"'s variance keeps it; both warn). `"constant"`: the estimates of both are
     * the same, and the intervals are given with either.
     */
    method?: "anova" | "zou" | (string & {});
    /** Level of the intervals of the limits (Zou 2013), in (0, 1). Default `0.95`. */
    confLevel?: number;
}
/**
 * Result of {@link blandAltmanRepeated}.
 *
 * @category Agreement, reliability and factor analysis
 */
export interface BlandAltmanRepeatedResult extends DataUsageResult {
    /** `"varying"` or `"constant"`. */
    trueValue: "varying" | "constant";
    /** Number of subjects (with at least one measurement by each method). */
    subjects: number;
    /** Number of pairs (`"varying"`) or of measurements by x and by y (`"constant"`). */
    n: number | [number, number];
    /**
     * The mean difference: of all the pairs (`"varying"`), or of the subjects' differences of means (`"constant"`).
     */
    meanDiff: number;
    /** The standard deviation of a difference of single measurements. */
    sd: number;
    /**
     * The variance components: between and within subjects (`"varying"`: of the differences, σ²_b set to 0 where the
     * analysis of variance gives a negative value); `"constant"`: the variance of the subjects' mean differences and the
     * within-subject variances of x and y.
     */
    components: {
        /** `"varying"`: the between-subject variance of the differences. */
        between?: number;
        /** `"varying"`: the within-subject variance of the differences. */
        within?: number;
        /** `"constant"`: the variance of the subjects' differences of means. */
        meanDiffs?: number;
        /** `"constant"`: the within-subject variance of x. */
        withinX?: number;
        /** `"constant"`: the within-subject variance of y. */
        withinY?: number;
    };
    /** Lower limit of agreement `meanDiff - two sd`. */
    lowerLimit: number;
    /** Upper limit of agreement `meanDiff + two sd`. */
    upperLimit: number;
    /** `two`. */
    two: number;
    /** The estimates of `"varying"`: `"anova"` or `"zou"` (`"constant"`: the option as given, default `"anova"`). */
    method: "anova" | "zou";
    /**
     * Zou's (2013) MOVER interval of the lower limit (`"constant"`, and `"varying"` with `method` `"zou"`; `null`
     * otherwise).
     */
    lowerLimitConfInt: [number, number] | null;
    /** The interval of the upper limit, as `lowerLimitConfInt`. */
    upperLimitConfInt: [number, number] | null;
    /** The level of the intervals. */
    confLevel: number;
    /** Warnings (a negative between-subject variance set to 0). */
    warnings: string[];
}
/**
 * Limits of agreement from repeated measurements per subject (Bland and Altman 1999, section 5, and 2007). Not an R
 * function. The packages rStats.js follows have none; the values are those of R's aov used as the papers describe.
 *
 * - **`"varying"`** (the default): each subject is measured on several occasions, on each by both methods, and the
 *   true value may change between occasions. The differences of the pairs are analysed by a one-way analysis of
 *   variance by subject: the within-subject variance σ²_w = MSW, the between-subject variance σ²_b = (MSB − MSW)/m0
 *   with m0 = (N² − Σ m_i²)/((n − 1)N) (m_i pairs of subject i, N in all, n subjects), set to 0 with a warning where it
 *   is negative; the standard deviation of a difference is sqrt(σ²_b + σ²_w) and the mean difference that of all
 *   the pairs.
 * - **`"constant"`**: the true value of a subject does not change, and the replicates of the two methods are not
 *   paired (their numbers may differ). The mean difference is the mean of the subjects' differences of means d̄_i;
 *   the variance of a difference of single measurements is var(d̄_i) + (1 − mean(1/m_xi)) s²_xw + (1 − mean(1/m_yi))
 *   s²_yw, with s²_xw, s²_yw the within-subject mean squares of x and y and m_xi, m_yi their numbers of replicates
 *   (a method without replicates contributes 0; without any, these are the ordinary limits of the subjects).
 *
 * The limits are the mean difference ± `two` times the standard deviation. Values with a missing measurement are
 * dropped (`"varying"`: the pair), and so are those with a missing subject label. With `method` `"zou"` (`"varying"`) the estimates are Zou's (2013): the mean of the
 * subjects' mean differences d̄_i and the variance var(d̄_i) + (1 − mean(1/m_i)) s²_w (s²_w the within-subject mean
 * square of the differences), equal to the above when every subject has the same number of pairs and the between-subject
 * variance is not negative.
 *
 * Intervals of the limits (`"constant"`, and `"varying"` with `"zou"`) are Zou's (2013) MOVER: the variance components
 * get the chi-squared intervals of their degrees of freedom (n − 1 for var(d̄_i), N − n for a within-subject mean
 * square of N values), combined into an interval [L, U] of their sum T; with z the normal quantile of `confLevel`,
 * the lower limit's interval is [lower − E₁, lower + E₂] and the upper's [upper − E₂, upper + E₁], E₁ =
 * sqrt(z² var(d̄_i)/n + two² (√U − √T)²), E₂ = sqrt(z² var(d̄_i)/n + two² (√T − √L)²). They reproduce the paper's
 * examples (Tables 1 and 2) to its two decimals.
 *
 * @param x Measurements by the first method.
 * @param y Measurements by the second method (`"varying"`: paired with `x`).
 * @param subject The subject of each value of `x` (and of `y` unless `ySubject` is given).
 * @param options See {@link BlandAltmanRepeatedOptions}.
 * @returns See {@link BlandAltmanRepeatedResult}.
 * @throws TypeError for arrays of different lengths or values that are not numbers; RangeError for infinite values,
 *   fewer than 2 subjects, no subject with replicates (`"varying"`: no within-subject variance), or an invalid option.
 *
 * @example
 * ```ts
 * const subject = [1, 1, 1, 2, 2, 3, 3, 3, 4, 4];
 * const x = [5.2, 5.6, 5.1, 7.9, 8.4, 6.1, 6.5, 6.0, 9.2, 9.0];
 * const y = [5.0, 5.9, 5.4, 7.2, 7.8, 6.3, 6.1, 5.6, 8.8, 9.1];
 * const r = blandAltmanRepeated(x, y, subject);
 * r.meanDiff;                    // 0.18
 * [r.lowerLimit, r.upperLimit];  // [-0.5868914045850477, 0.9468914045850474]
 * ```
 *
 * @category Agreement, reliability and factor analysis
 */
export declare function blandAltmanRepeated(x: Sample, y: Sample, subject: readonly (string | number)[], options?: BlandAltmanRepeatedOptions): BlandAltmanRepeatedResult;
