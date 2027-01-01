import { type RmaResult } from "../models/metaAnalysis.js";
import { type RmaMvResult } from "./rmaMv.js";
import type { DataUsage, DataUsageResult } from "../internal/dataUsage.js";
/** Options for {@link robustRma}.
 * @category Meta-analysis
 */
export interface RobustRmaOptions {
    /** Multiply the sandwich by n / (n - p), n the number of clusters (CR1; default true). Ignored with clubSandwich. */
    adjust?: boolean;
    /**
     * The CR2 estimator (Bell and McCaffrey's bias-reduced linearization in Pustejovsky and Tipton's 2018 form, the
     * working model the fit's marginal covariance) with Satterthwaite degrees of freedom for the t tests and the HTZ
     * test (Tipton and Pustejovsky 2015) for the coefficients in btt, as metafor's `clubSandwich = TRUE` (computed by
     * rStats.js, not by the clubSandwich package; default false).
     */
    clubSandwich?: boolean;
}
/** Result of {@link robustRma}.
 * @category Meta-analysis
 */
export interface RobustRmaResult extends DataUsageResult {
    /** The names of the coefficients. */
    names: string[];
    /** The coefficient estimates. */
    beta: number[];
    /** The cluster-robust standard errors of the coefficients. */
    se: number[];
    /** The test statistics of the coefficients (beta / se; compared with a t distribution on ddf degrees of freedom). */
    zval: number[];
    /** The two-sided p-values of the coefficient tests. */
    pval: number[];
    /** The lower bounds of the confidence intervals of the coefficients. */
    "ci.lb": number[];
    /** The upper bounds of the confidence intervals of the coefficients. */
    "ci.ub": number[];
    /** The cluster-robust variance-covariance matrix of the coefficients. */
    vb: number[][];
    /** The omnibus F test statistic of the coefficients in btt. */
    QM: number;
    /** The p-value of the omnibus F test. */
    QMp: number;
    /** The degrees of freedom of the omnibus F test: (m, n - p); with clubSandwich (m, eta - m + 1) of the HTZ test. */
    QMdf: [number, number];
    /** The degrees of freedom of the t tests of the coefficients (n - p for each; with clubSandwich Satterthwaite's). */
    ddf: number[];
    /** Number of clusters. */
    n: number;
    /** The number of estimates per cluster (smallest and largest). */
    "cluster.sizes": [number, number];
    /** Whether the sandwich was multiplied by n / (n - p) (false with clubSandwich). */
    adjust: boolean;
    /** The estimator: "CR0", "CR1" or "CR2" (clubSandwich) (1.35.0). */
    vcov: "CR0" | "CR1" | "CR2";
    /** The confidence level in percent. */
    level: number;
    /** The warnings of the call. */
    warnings: string[];
}
/**
 * Cluster-robust tests and confidence intervals of the coefficients of an {@link rma} or {@link rmaMv} fit (the
 * sandwich estimator, CR1 by default; CR2 with Satterthwaite and HTZ tests with `clubSandwich`). Equivalent to `metafor::robust()` in R.
 *
 * @param fit A fit of {@link rma} or {@link rmaMv}.
 * @param cluster The cluster of each estimate (of the estimates the fit used).
 * @param options `adjust`: the small-sample factor n / (n - p); `clubSandwich`: the CR2 estimator and its tests.
 * @returns The coefficients with the robust standard errors, t tests on n - p degrees of freedom and the F test.
 * @example
 * ```ts
 * const f = rma([0.1, 0.3, -0.2, 0.4, 0.2, 0.0], [0.02, 0.03, 0.04, 0.02, 0.05, 0.03]);
 * robustRma(f, [1, 1, 2, 2, 3, 3]).se;
 * ```
 * @category Meta-analysis
 */
export declare function robustRma(fit: RmaResult | RmaMvResult, cluster: readonly (number | string)[], options?: RobustRmaOptions): RobustRmaResult;
/** Options for {@link predictRmaMv}.
 * @category Meta-analysis
 */
export interface PredictRmaMvOptions {
    /**
     * The moderators of the predictions (one row per prediction, without the intercept column). Where the model moved a
     * constant column of the moderators to the front or dropped redundant ones, a row with a value for every column given
     * is read in their order, one with a value for each moderator kept as those; any other is an error. A vector is one
     * value per prediction for a model with one moderator, and one row for a model with two or more, or if it has a value
     * for every column given and agrees with their redundancy.
     */
    newmods?: readonly number[] | readonly (readonly number[])[];
    /** The levels of the first inner | outer term's tau^2 for the prediction intervals (one per prediction; 1-based or names). */
    tau2Levels?: readonly (number | string)[];
    /** As tau2Levels, for the second term's gamma^2. */
    gamma2Levels?: readonly (number | string)[];
    /** Confidence level in percent (default: the fit's); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
    /** Cluster-robust predictions from {@link robustRma}'s covariance. */
    robust?: RobustRmaResult;
}
/**
 * Predicted values of an {@link rmaMv} fit with confidence and prediction intervals. Equivalent to `metafor::predict.rma()` in R.
 * Without `newmods` a model with moderators gives its fitted values (one per row used; the inner levels are then
 * ignored, with metafor's warning, and an inner term with several tau^2 gives no prediction interval), and an
 * intercept-only model one prediction per given inner level (without levels, one for every level with a variance of its
 * own, and for every pair of them with two such terms).
 * The prediction intervals add the sum of the sigma^2 components and the tau^2 (gamma^2) of the given inner levels (or
 * of the only one: CAR and the spatial structures); a GEN term's variance depends on its columns, and its fits have no
 * prediction interval (NaN; R gives none).
 *
 * @param fit A fit of {@link rmaMv}.
 * @param options New moderator values, the inner levels of the prediction intervals and the level.
 * @returns For each prediction the value, its standard error, the confidence and the prediction interval.
 * @category Meta-analysis
 */
export declare function predictRmaMv(fit: RmaMvResult, options?: PredictRmaMvOptions): {
    /** The predicted values. */
    pred: number[];
    /** The standard errors of the predicted values. */
    se: number[];
    /** The lower bounds of the confidence intervals. */
    "ci.lb": number[];
    /** The upper bounds of the confidence intervals. */
    "ci.ub": number[];
    /** The lower bounds of the prediction intervals. */
    "pi.lb": number[];
    /** The upper bounds of the prediction intervals. */
    "pi.ub": number[];
    /** The inner level whose tau^2 entered each prediction interval (null when there is no level). */
    "tau2.level": (string | null)[];
    /** The inner level whose gamma^2 entered each prediction interval (null when there is no level). */
    "gamma2.level": (string | null)[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. metafor gives none
     * of its own here (experiments/check134-C2-rma.json).
     */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
