import { type GroupLabel } from "../htest/groups.js";
import { type LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** A cumulative-incidence curve, represented by its step-function corners.
 * @category Survival analysis
 */
export interface CumincCurve {
    /** The curve's name: the group label and the cause, separated by a space. */
    name: string;
    /** The group label. */
    group: string;
    /** The cause (event code) of the curve. */
    cause: string;
    /** The times of the step-function corners, starting at 0. */
    time: number[];
    /** The estimated cumulative incidence at each corner. */
    est: number[];
    /** The estimated variance of `est` at each corner. */
    var: number[];
}
/** One cause's Gray test across the groups.
 * @category Survival analysis
 */
export interface CumincTest {
    /** The cause (event code) tested. */
    cause: string;
    /** The chi-squared statistic (NaN if the covariance is singular). */
    stat: number;
    /** Alias of `stat`: the same value. */
    statistic: number;
    /** The degrees of freedom, the number of groups less one. */
    df: number;
    /** The upper-tail p-value of `stat`. */
    pValue: number;
}
/** Options for {@link cuminc}.
 * @category Survival analysis
 */
export interface CumincOptions {
    /** Group labels, one per observation. Omitted: one group. */
    group?: readonly (GroupLabel | null)[];
    /** Stratification labels for Gray's test; curves remain group-specific. */
    strata?: readonly (GroupLabel | null)[];
    /** Power of the Gray test's weight, G(t-)^rho. Default 0. */
    rho?: number;
    /** Censoring code. Default 0. */
    cencode?: GroupLabel;
    /**
     * The order of the groups and of the causes, as R's `factor(x, levels = ...)` (values matched by their text, so `1`
     * and `"1"` are one value; the empty string is missing): `group: [...]` the order of the groups, `status: [...]` the
     * order of the status values (the censoring code `cencode` may be among them), which sets the order of the causes.
     * Every value must be listed (any other is an error). Without it, both are sorted.
     */
    levels?: LevelsOption;
}
/** Result of {@link cuminc}.
 * @category Survival analysis
 */
export interface CumincResult extends DataUsageResult {
    /** One curve for each group and cause. */
    curves: CumincCurve[];
    /** Gray's test for each cause; present only when there are two or more groups. */
    tests?: CumincTest[];
    /** Warnings raised by the fit. */
    warnings: string[];
}
/** Result of {@link timepoints}.
 * @category Survival analysis
 */
export interface TimepointsResult extends DataUsageResult {
    /** The names of the curves, one per row of `est` and `var`. */
    curveNames: string[];
    /** The requested times, sorted, without repeats or missing values. */
    times: number[];
    /** The estimated cumulative incidence, one row per curve and one column per time (NaN outside the curve's range). */
    est: number[][];
    /** The estimated variance of `est`, laid out the same way. */
    var: number[][];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the cuminc result.
     * timepoints gives none of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * Cumulative incidence functions and Gray's tests for competing risks. Equivalent to `cmprsk::cuminc()` in R.
 * Uses the Aalen-Johansen cumulative-incidence estimator and Gray's weighted test; tied-time
 * variance applies the target-cause and competing-cause finite-sample corrections.
 *
 * @param time Follow-up times (finite and non-negative).
 * @param status Event codes; every code other than `cencode` is a competing event cause.
 * @param options See {@link CumincOptions}.
 * @returns One step-function curve for each group and cause, optional Gray tests, and warnings.
 *
 * @example
 * ```ts
 * const fit = cuminc([1, 2, 3, 4], [1, 0, 2, 1]);
 * fit.curves[0]!.est;
 * ```
 *
 * @category Survival analysis
 */
export declare function cuminc(time: readonly number[], status: readonly GroupLabel[], options?: CumincOptions): CumincResult;
/**
 * Evaluate cumulative-incidence curves at requested times. Equivalent to `cmprsk::timepoints()` in R.
 * At a requested time the last corner at or before it is used; values before zero or after a
 * group's final follow-up are NaN.
 *
 * @param fit Result of {@link cuminc}.
 * @param times Evaluation times.
 * @returns Matrices with one row per curve and one column per sorted unique requested time.
 *
 * @example
 * ```ts
 * const fit = cuminc([1, 2, 3], [1, 0, 1]);
 * timepoints(fit, [1, 2]).est;
 * ```
 *
 * @category Survival analysis
 */
export declare function timepoints(fit: CumincResult, times: readonly number[]): TimepointsResult;
/** Time-dependent covariate transformation for {@link crr}.
 * @category Survival analysis
 */
export type CrrTimeFunction = (times: readonly number[]) => readonly (readonly number[])[];
/** Options for {@link crr}.
 * @category Survival analysis
 */
export interface CrrOptions {
    /** Time-dependent covariate matrix, one row per observation. */
    cov2?: readonly (readonly number[])[];
    /** Transform the unique failure times to a matrix with one row per time. Required with cov2. */
    tf?: CrrTimeFunction;
    /** Cause whose subdistribution hazard is modelled. Default 1. */
    failcode?: GroupLabel;
    /** Censoring code. Default 0. */
    cencode?: GroupLabel;
    /** Convergence tolerance. Default 1e-6. */
    gtol?: number;
    /** Maximum Newton iterations. Default 10. */
    maxiter?: number;
    /** Initial coefficient vector. Default all zero. */
    init?: readonly number[];
    /** Whether to compute the sandwich variance and residuals. Default true. */
    variance?: boolean;
    /** Confidence level for exponentiated coefficient intervals. Default 0.95. */
    confLevel?: number;
    /** Coefficient names, in the order of cov1 then cov2 interactions. */
    names?: readonly string[];
    /**
     * Censoring groups, one label per observation (R's `cengroup`): the censoring distribution is estimated separately
     * within each group, and a competing event's weight uses its own group's curve (0 after the group's last time).
     * The variance's censoring term is that of each group, with the failures of every group in its risk-set means
     * (cmprsk counts only the group's own failures there, a difference from R). Default: one group.
     */
    cengroup?: readonly GroupLabel[];
}
/** Fine-Gray regression fit.
 * @category Survival analysis
 */
export interface CrrResult extends DataUsageResult {
    /** The estimated coefficients (log subdistribution hazard ratios), baseline covariates first. */
    coefficients: number[];
    /** The coefficient names. */
    names: string[];
    /** The sandwich variance matrix of the coefficients (zeros when `variance` is false). */
    var: number[][];
    /** The standard errors; absent when `variance` is false. */
    se?: number[];
    /** The Wald statistics, coefficient / se; absent when `variance` is false. */
    z?: number[];
    /** The two-sided normal p-values of `z`; absent when `variance` is false. */
    pValue?: number[];
    /** The lower confidence limits of the exponentiated coefficients; absent when `variance` is false. */
    lower?: number[];
    /** The upper confidence limits of the exponentiated coefficients; absent when `variance` is false. */
    upper?: number[];
    /** The exponentiated coefficients (subdistribution hazard ratios); absent when `variance` is false. */
    expCoef?: number[];
    /** The log pseudo-likelihood at the estimate. */
    loglik: number;
    /** The log pseudo-likelihood with all coefficients zero. */
    loglikNull: number;
    /** The likelihood-ratio test of all coefficients being zero. */
    logtest: {
        /** Twice the difference of `loglik` and `loglikNull`. */
        statistic: number;
        /** The degrees of freedom, the number of coefficients. */
        df: number;
    };
    /** The score vector at the estimate. */
    score: number[];
    /** The information matrix at the estimate (NaN when `variance` is false). */
    inf: number[][];
    /** The inverse of `inf` (NaN when `variance` is false). */
    invinf: number[][];
    /** Whether the Newton iterations met the convergence tolerance. */
    converged: boolean;
    /** The number of Newton iterations used. */
    iterations: number;
    /** The number of observations used. */
    n: number;
    /** The number of observations dropped for missing values. */
    nMissing: number;
    /** The unique failure times of the modelled cause, sorted. */
    uftime: number[];
    /** The baseline subdistribution hazard increment at each time in `uftime`. */
    bfitj: number[];
    /**
     * The logarithms of `bfitj`, kept only where an increment leaves the range of a double (a covariate far from 0, such
     * as a date): `predictCrr` then works from these. Not in R's `crr`.
     */
    logBfitj?: number[];
    /** The score contribution at each time in `uftime` (one row per time, one column per coefficient); `null` when `variance` is false. */
    res: number[][] | null;
    /** The time functions of `cov2` evaluated at `uftime`, one row per time (`[[0]]` without `cov2`). */
    tfs: number[][];
    /** Warnings raised by the fit. */
    warnings: string[];
    /** Number of baseline and time-varying covariates. */
    covariateDimensions: [number, number];
}
/**
 * Fine-Gray proportional subdistribution hazards regression. Equivalent to `cmprsk::crr()` in R.
 * The censoring distribution is estimated by the verified {@link survfit}; Newton-Raphson
 * solves the weighted estimating equations and the variance is the subject-level sandwich.
 *
 * @param time Follow-up times (finite; negative values are allowed).
 * @param status Event codes.
 * @param cov1 Baseline covariate matrix (rows are observations); pass undefined when using only cov2.
 * @param options See {@link CrrOptions}.
 * @returns Coefficients, information, sandwich variance, baseline subdistribution hazard and diagnostics.
 *
 * @example
 * ```ts
 * const fit = crr([1, 2, 3, 4, 5, 6], [1, 0, 1, 2, 0, 1], [[0], [1], [2], [1], [0], [2]]);
 * fit.coefficients;
 * ```
 *
 * @category Survival analysis
 */
export declare function crr(time: readonly number[], status: readonly GroupLabel[], cov1: readonly (readonly number[])[] | undefined, options?: CrrOptions): CrrResult;
/**
 * Predict cumulative incidence from a Fine-Gray fit. Equivalent to `cmprsk::predict.crr()` in R.
 *
 * @param fit Result of {@link crr}.
 * @param cov1 New baseline covariate matrix.
 * @param cov2 New time-varying covariate matrix, when the fit used cov2.
 * @returns A matrix whose first column is failure time and remaining columns are predicted incidences.
 *
 * @example
 * ```ts
 * const fit = crr([1, 2, 3, 4, 5, 6], [1, 0, 1, 2, 0, 1], [[0], [1], [2], [1], [0], [2]]);
 * predictCrr(fit, [[0], [1]]);
 * ```
 *
 * @category Survival analysis
 */
export declare function predictCrr(fit: CrrResult, cov1: readonly (readonly number[])[] | undefined, cov2?: readonly (readonly number[])[]): number[][];
