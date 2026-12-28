import { type TTOSTTest } from "./tTOST.js";
import type { Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link logTOST}.
 *
 * @category Hypothesis tests
 */
export interface LogTOSTOptions {
    /**
     * The bounds of the ratio of means: a positive number `e` for `(min(e, 1/e), max(e, 1/e))`, or two positive numbers
     * `[low, high]` (in either order). Default `1.25` (the bounds 0.8 and 1.25 of bioequivalence).
     */
    eqb?: number | readonly number[];
    /** `"EQU"` (default): equivalence, the ratio lies inside the bounds; `"MET"`: minimal effect, outside them. */
    hypothesis?: "EQU" | "MET" | (string & {});
    /** Paired samples (the ratios x/y). Default `false`. */
    paired?: boolean;
    /** Two samples: pooled variance of the logs (Student's t) instead of Welch's. Default `false`. */
    varEqual?: boolean;
    /** The level of each one-sided test, in (0, 0.5); the intervals are 1 − 2 alpha intervals. Default `0.05`. */
    alpha?: number;
    /** The ratio of the two-sided test (the `tTest` row), positive. Default `1`. */
    null?: number;
}
/**
 * Result of {@link logTOST}.
 *
 * @category Hypothesis tests
 */
export interface LogTOSTResult extends DataUsageResult {
    /** The two-sided t test of the log ratio against log(`null`) (TOSTER's "t-test" row). */
    tTest: TTOSTTest;
    /** The test of the lower bound: alternative "greater" (EQU) or "less" (MET). */
    lower: TTOSTTest;
    /** The test of the upper bound: alternative "less" (EQU) or "greater" (MET). */
    upper: TTOSTTest;
    /** The p-value of the TOST: the larger (EQU) or the smaller (MET) of the p-values of `lower` and `upper`. */
    pValue: number;
    /** The bounds `[low, high]` of the log ratio (`log`) and of the ratio (`ratio`). */
    bounds: {
        /** `[log(low), log(high)]`. */
        log: [number, number];
        /** `[low, high]`. */
        ratio: [number, number];
    };
    /** The log of the ratio of (geometric) means: mean(log x) - mean(log y), its standard error and 1 − 2 alpha interval. */
    log: {
        /** The difference of the means of the logs (the mean of log(x/y) for paired samples). */
        estimate: number;
        /** Its standard error. */
        se: number;
        /** Its 1 − 2 alpha interval. */
        confInt: [number, number];
    };
    /** The ratio of (geometric) means, exp of `log`, and its 1 − 2 alpha interval. */
    ratio: {
        /** exp of the log estimate. */
        estimate: number;
        /** exp of the log interval. */
        confInt: [number, number];
    };
    /** `null`. */
    null: number;
    /** `1 - 2 alpha`. */
    confLevel: number;
    /** `"Log-transformed "` followed by the t test's method (`"Welch Two Sample t-test"`, ...). */
    method: string;
    /** `"EQU"` or `"MET"`. */
    hypothesis: "EQU" | "MET";
    /** TOSTER's notes and R's warnings of the call, as warnings. */
    warnings: string[];
}
/**
 * Two one-sided t tests (TOST) of equivalence, or minimal-effect tests, for the ratio of the (geometric) means of two
 * samples or of paired samples, on the log scale. Equivalent to `TOSTER::log_TOST()` in R.
 *
 * The t tests (Welch's, pooled with `varEqual`, or paired) are those of log(x) and log(y), with the bounds log(low)
 * and log(high): equivalence (`"EQU"`, the default) when both one-sided tests reject, the p-value being the larger of
 * the two; `"MET"` reverses the alternatives and takes the smaller. The `tTest` row tests the log ratio against
 * log(`null`); the bound tests, the estimate and the 1 − 2 alpha interval do not depend on `null` (as TOSTER). The
 * ratio of means and its interval are exp of the log estimate and interval. One sample is not offered (as TOSTER).
 *
 * Differences from TOSTER: values of 0 (log 0) are errors, as are negative ones; `NaN` values are dropped (TOSTER
 * fails on missing values); TOSTER's notes are warnings; alpha must be in (0, 0.5).
 *
 * @param x First sample (positive values; NaN values are dropped, for paired samples the pairs with a NaN).
 * @param y Second sample (positive values), paired with `x` for `paired`.
 * @param options See {@link LogTOSTOptions}.
 * @returns See {@link LogTOSTResult}.
 * @throws TypeError for samples that are not arrays of numbers or a missing `y`; RangeError for values that are not
 *   positive or infinite, bounds that are not positive, alpha outside (0, 0.5), a `null` that is not positive, or an
 *   unknown choice; Error where the t test has too few observations or the data are essentially constant.
 *
 * @example
 * ```ts
 * const r = logTOST([5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1], [5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0]);
 * r.pValue;          // 5.949982095622466e-05
 * r.ratio.estimate;  // 1.0329410889750141
 * r.ratio.confInt;   // [0.9690848614051772, 1.1010050159547233] (90%)
 * ```
 *
 * @category Hypothesis tests
 */
export declare function logTOST(x: Sample, y: Sample, options?: LogTOSTOptions): LogTOSTResult;
/**
 * Options for {@link wilcoxTOST}. The equivalence bounds are required: `eqb`, or `lowEqbound` and `highEqbound`.
 *
 * @category Hypothesis tests
 */
export interface WilcoxTOSTOptions {
    /** The bounds of the location shift: a number `e` for `(-|e|, |e|)`, or two numbers `[low, high]` (in either order). */
    eqb?: number | readonly number[];
    /** The lower bound (with `highEqbound`, where `eqb` is not given). */
    lowEqbound?: number;
    /** The upper bound (with `lowEqbound`, where `eqb` is not given). */
    highEqbound?: number;
    /** `"EQU"` (default): equivalence, the shift lies inside the bounds; `"MET"`: minimal effect, outside them. */
    hypothesis?: "EQU" | "MET" | (string & {});
    /** Paired samples (the signed rank test of x - y). Default `false`. */
    paired?: boolean;
    /**
     * The standardised effect size: `"rb"` (rank-biserial correlation, the default), `"odds"` (the Wilcoxon-Mann-Whitney
     * odds), `"logodds"` (their log) or `"cstat"` (the concordance probability).
     */
    ses?: "rb" | "odds" | "logodds" | "cstat" | (string & {});
    /** The level of each one-sided test, in (0, 0.5); the intervals are 1 − 2 alpha intervals. Default `0.05`. */
    alpha?: number;
    /** The shift (two samples) or centre of symmetry (one or paired samples) of the two-sided test. Default `0`. */
    mu?: number;
    /**
     * wilcoxTest's `digitsRank`, for the tests, the location's interval and the effect size: the significant digits to
     * which the differences are rounded before they are ranked. Without it, differences that differ only by
     * floating-point rounding are ties and one that is 0 (or equal to a bound) up to rounding is 0, so that the result
     * does not depend on the unit of the data; `Infinity` ranks them as computed, as R does.
     */
    digitsRank?: number;
}
/**
 * One Wilcoxon test of {@link WilcoxTOSTResult}.
 *
 * @category Hypothesis tests
 */
export interface WilcoxTOSTTest {
    /** The statistic: W (rank sum) or V (signed rank). */
    statistic: number;
    /** p-value (normal approximation with continuity correction). */
    pValue: number;
}
/**
 * Result of {@link wilcoxTOST}.
 *
 * @category Hypothesis tests
 */
export interface WilcoxTOSTResult extends DataUsageResult {
    /** The two-sided test against `mu` (TOSTER's "NHST" row). */
    test: WilcoxTOSTTest;
    /** The test of `mu` + the lower bound: alternative "greater" (EQU) or "less" (MET). */
    lower: WilcoxTOSTTest;
    /** The test of `mu` + the upper bound: alternative "less" (EQU) or "greater" (MET). */
    upper: WilcoxTOSTTest;
    /** The p-value of the TOST: the larger (EQU) or the smaller (MET) of the p-values of `lower` and `upper`. */
    pValue: number;
    /** `"W"` (two samples) or `"V"` (one or paired samples). */
    statisticName: "W" | "V";
    /** The bounds `[low, high]` of the shift. */
    bounds: [number, number];
    /**
     * The location minus `mu`: the Hodges-Lehmann estimate (the median of the differences, two or paired samples; the
     * pseudomedian, one sample) and its 1 − 2 alpha interval, as wilcoxTest's.
     */
    location: {
        /** `"Median of Differences"` or `"pseudomedian"`. */
        label: string;
        /** The estimate minus `mu`. */
        estimate: number;
        /** Its 1 − 2 alpha interval (minus `mu`). */
        confInt: [number, number];
    };
    /**
     * The standardised effect size of x - `mu` against y (or 0): its type, label (`"Rank-Biserial Correlation"`, `"WMW
     * Odds"`, `"WMW Log Odds"`, `"Concordance"`), estimate and 1 − 2 alpha interval.
     */
    ses: {
        /** `"rb"`, `"odds"`, `"logodds"` or `"cstat"`. */
        type: "rb" | "odds" | "logodds" | "cstat";
        /** Its name. */
        label: string;
        /** The estimate. */
        estimate: number;
        /** Its 1 − 2 alpha interval (Fisher's z for the rank-biserial correlation, transformed). */
        confInt: [number, number];
    };
    /** `1 - 2 alpha`. */
    confLevel: number;
    /** wilcoxTest's method (`"Wilcoxon rank sum test with continuity correction"`, ...). */
    method: string;
    /** `"EQU"` or `"MET"`. */
    hypothesis: "EQU" | "MET";
    /** TOSTER's notes and R's warnings of the call, as warnings. */
    warnings: string[];
}
/**
 * Two one-sided Wilcoxon-Mann-Whitney tests (TOST) of equivalence, or minimal-effect tests, of a location shift (two
 * samples) or a centre of symmetry (one or paired samples), with the Hodges-Lehmann estimate and a rank-based
 * standardised effect size. Equivalent to `TOSTER::wilcox_TOST()` in R.
 *
 * The three tests are wilcoxTest's normal approximation with continuity correction (as TOSTER, also without ties): the
 * two-sided test of `mu`, the test of `mu` + low with alternative "greater" and that of `mu` + high with "less" (EQU;
 * reversed for MET). The p-value is the larger (EQU) or smaller (MET) of the two one-sided ones. The location estimate
 * and its 1 − 2 alpha interval are wilcoxTest's Hodges-Lehmann ones, minus `mu` (their roots are found with
 * wilcoxTest's default tolerance: R's 1e-4, finer for data whose range is below 0.1). The effect size is
 * the rank-biserial correlation of x - `mu` against y (two samples) or of the signed ranks of x - y - `mu` (or x -
 * `mu`), with its interval by Fisher's z (normal quantile of 1 - alpha), or the concordance probability (rb + 1)/2,
 * the WMW odds c/(1 - c) or their log, with the interval transformed the same way.
 *
 * The two agree for two samples and `mu` 0. Otherwise they differ: `mu` is applied as in {@link tTOST} (the
 * bound tests are of `mu` + low and `mu` + high, the estimate and interval minus `mu`; TOSTER tests low and high
 * themselves and reports the location itself); the signed-rank effect sizes are positive where x exceeds y (or `mu`),
 * as for two samples (TOSTER takes y - x - mu for paired samples and -x for one sample: the opposite sign, and `mu`
 * with the wrong sign or not at all); differences equal up to floating-point rounding are ties (TOSTER ranks them as
 * computed: give `digitsRank: Infinity` for its values); `"logodds"` is offered (TOSTER fails); TOSTER's notes are warnings; alpha must
 * be in (0, 0.5).
 *
 * @param x Sample (NaN values are dropped; for paired samples, the pairs with a NaN).
 * @param y Second sample (omit for one sample).
 * @param options See {@link WilcoxTOSTOptions}; the bounds are required.
 * @returns See {@link WilcoxTOSTResult}.
 * @throws TypeError without bounds, for samples that are not arrays of numbers, or `paired` without `y`; RangeError
 *   for alpha outside (0, 0.5), bounds that are not finite or in the wrong order, an unknown choice, or the errors of
 *   {@link wilcoxTest}.
 *
 * @example
 * ```ts
 * const r = wilcoxTOST([5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1], [5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0], { eqb: 0.5 });
 * r.pValue;        // 0.07395876659275491
 * r.ses.estimate;  // 0.25 (rank-biserial correlation)
 * r.ses.confInt;   // [-0.21596092129993794, 0.62321286292649003]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function wilcoxTOST(x: Sample, y?: Sample, options?: WilcoxTOSTOptions): WilcoxTOSTResult;
/**
 * Options for {@link bootTTOST}: the bounds and t tests of {@link tTOST} (without `smdCi`) and the bootstrap's. The
 * equivalence bounds are required: `eqb`, or `lowEqbound` and `highEqbound`.
 *
 * @category Hypothesis tests
 */
export interface BootTTOSTOptions {
    /** The bounds: a number `e` for `(-|e|, |e|)`, or two numbers `[low, high]` (in either order). */
    eqb?: number | readonly number[];
    /** The lower bound (with `highEqbound`, where `eqb` is not given). */
    lowEqbound?: number;
    /** The upper bound (with `lowEqbound`, where `eqb` is not given). */
    highEqbound?: number;
    /** `"EQU"` (default): equivalence, the effect lies inside the bounds; `"MET"`: minimal effect, outside them. */
    hypothesis?: "EQU" | "MET" | (string & {});
    /** Paired samples (the pairs are resampled together). Default `false`. */
    paired?: boolean;
    /** Two samples: pooled variance (Student's t) instead of Welch's, in the observed and the resampled t. Default `false`. */
    varEqual?: boolean;
    /** The level of each one-sided test, in (0, 0.5); the intervals are 1 − 2 alpha intervals. Default `0.05`. */
    alpha?: number;
    /** The difference (or mean) of the two-sided test (the `tTest` row), subtracted from the effect. Default `0`. */
    mu?: number;
    /** `"raw"` (default): the bounds are in the units of the data; `"SMD"`: in units of the standardised difference. */
    eqboundType?: "raw" | "SMD" | (string & {});
    /** Hedges' small-sample correction J of the standardised difference (g instead of d). Default `true`. */
    biasCorrection?: boolean;
    /** Paired samples: standardise by the SD of the differences over sqrt(2(1 − r)) (d_rm). Default `false`. */
    rmCorrection?: boolean;
    /** `"glass1"` or `"glass2"`: Glass's delta, standardised by the SD of the first or second sample. */
    glass?: "glass1" | "glass2" | (string & {});
    /** The number of bootstrap replicates, an integer from 2 to 2^24. Default `1999`. */
    R?: number;
    /**
     * The bootstrap interval of the raw effect and of the standardised difference: `"stud"` (default, studentized),
     * `"basic"` or `"perc"` (percentile).
     */
    bootCi?: "stud" | "basic" | "perc" | (string & {});
}
/**
 * Result of {@link bootTTOST}.
 *
 * @category Hypothesis tests
 */
export interface BootTTOSTResult extends DataUsageResult {
    /** The two-sided test against `mu`: the t statistic, standard error and df of the t test, the bootstrap p-value. */
    tTest: TTOSTTest;
    /** The test of the lower bound (alternative "greater" for EQU, "less" for MET): t, SE and df of the t test, bootstrap p-value. */
    lower: TTOSTTest;
    /** The test of the upper bound (alternative "less" for EQU, "greater" for MET): t, SE and df of the t test, bootstrap p-value. */
    upper: TTOSTTest;
    /** The p-value of the TOST: the larger (EQU) or the smaller (MET) of the p-values of `lower` and `upper`. */
    pValue: number;
    /** The bounds `[low, high]` in the units of the data (`raw`) and of the standardised difference (`smd`). */
    bounds: {
        /** `[low, high]` in the units of the data. */
        raw: [number, number];
        /** `[low, high]` in the units of the standardised difference. */
        smd: [number, number];
    };
    /** The raw effect, the difference minus `mu`: estimate, bootstrap standard error and 1 − 2 alpha bootstrap interval. */
    raw: {
        /** The difference minus `mu`. */
        estimate: number;
        /** The standard deviation of the replicates `boot.raw`. */
        se: number;
        /** Its 1 − 2 alpha bootstrap interval. */
        confInt: [number, number];
    };
    /** The standardised mean difference (as {@link tTOST}'s): label, estimate, bootstrap standard error and interval. */
    smd: {
        /** The name of the standardised difference, such as `"Hedges's g(av)"`. */
        label: string;
        /** The estimate. */
        estimate: number;
        /** The standard deviation of the replicates `boot.smd`. */
        se: number;
        /** Its 1 − 2 alpha bootstrap interval. */
        confInt: [number, number];
    };
    /** The bootstrap replicates of the raw effect and of the standardised difference. */
    boot: {
        /** The difference minus `mu` of each resample. */
        raw: number[];
        /** The standardised difference of each resample. */
        smd: number[];
    };
    /** The number of replicates. */
    R: number;
    /** The interval type: `"stud"`, `"basic"` or `"perc"`. */
    bootCi: "stud" | "basic" | "perc";
    /** `1 - 2 alpha`. */
    confLevel: number;
    /** `"Bootstrapped "` followed by the t test's method (`"Bootstrapped Welch Two Sample t-test"`, ...). */
    method: string;
    /** `"EQU"` or `"MET"`. */
    hypothesis: "EQU" | "MET";
    /** TOSTER's notes and the bootstrap's warnings. */
    warnings: string[];
}
/** Which resampled statistic the p-values count: the studentized one (rStats.js), or TOSTER 0.8.6's (internal, for the tests) */
export type BootStatistic = "studentized" | "toster";
/**
 * Two one-sided tests (TOST) of equivalence, or minimal-effect tests, by the bootstrap of the t statistic, for one
 * sample, two samples or paired samples, with bootstrap intervals of the raw effect and of the standardised mean
 * difference. Equivalent to `TOSTER::boot_t_TOST()` in R.
 *
 * The observed tests are those of {@link tTOST} (the effect is the difference minus `mu`; Welch's, pooled with
 * `varEqual`, paired or one-sample t): t0 against `mu`, tL and tU against the bounds. The resamples are drawn as
 * TOSTER does, so that the same seed gives the same resamples as R: R × n draws of each sample at once with the
 * replicate b taking the draws b, b + R, b + 2R, ... (one and two samples; the second sample after the first), or n
 * draws of the pairs per replicate (paired). Each resample is moved to the null as in Efron and Tibshirani's algorithm
 * 16.2 (each group's mean replaced by the mean of both groups; for one sample and pairs, the mean subtracted) and
 * studentized by its own standard error: T* = (d* − d) / se*. The p-values are proportions of the R replicates: of
 * T* > tL and T* < tU (EQU; reversed for MET) and 2 min(#(T* ≤ t0), #(T* > t0)) / R for the two-sided test.
 *
 * The intervals (1 − 2 alpha) of the raw effect and of the standardised difference (that of tTOST with the
 * standard error of its `"z"` interval) are studentized (`"stud"`: the quantiles of (θ* − θ)/se* by interpolation on
 * the normal scale, Davison and Hinkley 1997, eq. 5.8), basic (the same quantiles of θ*) or percentile (`"perc"`:
 * type-7 quantiles of θ*), as TOSTER; the standard errors are the standard deviations of the replicates.
 *
 * Differences from TOSTER (oracle/methodcomparison-behaviour.md, section 4.6): TOSTER computes each resample's
 * variance about its mean moved to the null instead of about its own mean, so that its statistic depends on the
 * location of the data (one sample and pairs) or on the observed difference (two samples); rStats.js studentizes each
 * resample by its own standard error (Efron and Tibshirani; pooled where `varEqual`, as TOSTER). The p-values
 * therefore differ from TOSTER's; the resamples, replicates and intervals are the same. As tTOST, `mu` is subtracted
 * everywhere (TOSTER tests the bounds on the difference itself and gives the two-sample SMD of the difference plus
 * mu); `glass` and `rmCorrection` apply to the standardised difference as in
 * tTOST (TOSTER's boot_t_TOST ignores them); a replicate with no statistic (0/0: resamples with no spread whose
 * difference is the observed one) is left out of the p-values with a warning (TOSTER's t test fails); a standard error
 * within the rounding of the data is 0, in the p-values and the intervals alike, so that no result depends on the unit;
 * TOSTER's notes
 * are warnings. With `mu` 0 and neither `glass` nor `rmCorrection` only the first applies.
 *
 * @param x Sample (NaN values are dropped; for paired samples, the pairs with a NaN).
 * @param y Second sample (omit for one sample).
 * @param options See {@link BootTTOSTOptions}; the bounds are required.
 * @returns See {@link BootTTOSTResult}.
 * @throws The errors of {@link tTOST}; RangeError for an `R` that is not an integer from 2 to 2^24 or an unknown
 *   `bootCi`.
 *
 * @example
 * ```ts
 * setSeed(11);
 * const r = bootTTOST([5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1], [5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0], { eqb: 0.5 });
 * r.pValue;      // 0.06953476738369184 (139 of the 1999 replicates)
 * r.raw.confInt; // [-0.1659689404902429, 0.5384665727426762] (90%, studentized)
 * ```
 *
 * @category Hypothesis tests
 */
export declare function bootTTOST(x: Sample, y?: Sample, options?: BootTTOSTOptions): BootTTOSTResult;
/** {@link bootTTOST} with the choice of the resampled statistic (internal: "toster" is TOSTER 0.8.6's, for the tests against R) */
export declare function bootTTOSTCore(x: Sample, y: Sample | undefined, options: BootTTOSTOptions, statistic: BootStatistic): BootTTOSTResult;
