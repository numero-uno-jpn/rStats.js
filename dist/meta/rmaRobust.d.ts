import type { RmaResult } from "../models/metaAnalysis.js";
import { type RmaMvResult } from "./rmaMv.js";
/** Options for {@link robustRma}.
 * @category Meta-analysis
 */
export interface RobustRmaOptions {
    /** Multiply the sandwich by n / (n - p), n the number of clusters (CR1; default true). */
    adjust?: boolean;
}
/** Result of {@link robustRma}.
 * @category Meta-analysis
 */
export interface RobustRmaResult {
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
    /** The degrees of freedom of the omnibus F test: (m, n - p). */
    QMdf: [number, number];
    /** The degrees of freedom of the t tests of the coefficients (n - p for each). */
    ddf: number[];
    /** Number of clusters. */
    n: number;
    /** The number of estimates per cluster (smallest and largest). */
    "cluster.sizes": [number, number];
    /** Whether the sandwich was multiplied by n / (n - p). */
    adjust: boolean;
    /** The confidence level in percent. */
    level: number;
    /** The warnings of the call. */
    warnings: string[];
}
/**
 * Cluster-robust tests and confidence intervals of the coefficients of an {@link rma} or {@link rmaMv} fit (the
 * sandwich estimator, CR1 by default). Equivalent to `metafor::robust()` in R. The clubSandwich option (CR2) is not offered.
 *
 * @param fit A fit of {@link rma} or {@link rmaMv}.
 * @param cluster The cluster of each estimate (of the estimates the fit used).
 * @param options `adjust`: the small-sample factor n / (n - p).
 * @returns The coefficients with the robust standard errors, t tests on n - p degrees of freedom and the F test.
 * @example
 * const f = rma([0.1, 0.3, -0.2, 0.4, 0.2, 0.0], [0.02, 0.03, 0.04, 0.02, 0.05, 0.03]);
 * robustRma(f, [1, 1, 2, 2, 3, 3]).se;
 * @category Meta-analysis
 */
export declare function robustRma(fit: RmaResult | RmaMvResult, cluster: readonly (number | string)[], options?: RobustRmaOptions): RobustRmaResult;
/** Options for {@link predictRmaMv}.
 * @category Meta-analysis
 */
export interface PredictRmaMvOptions {
    /** The moderators of the predictions (one row per prediction, without the intercept column). */
    newmods?: readonly number[] | readonly (readonly number[])[];
    /** The levels of the first inner | outer term's tau^2 for the prediction intervals (one per prediction; 1-based or names). */
    tau2Levels?: readonly (number | string)[];
    /** As tau2Levels, for the second term's gamma^2. */
    gamma2Levels?: readonly (number | string)[];
    /** Confidence level in percent (default: the fit's). */
    level?: number;
    /** Cluster-robust predictions from {@link robustRma}'s covariance. */
    robust?: RobustRmaResult;
}
/**
 * Predicted values of an {@link rmaMv} fit with confidence and prediction intervals. Equivalent to `metafor::predict.rma()` in R.
 * The prediction intervals add the sum of the sigma^2 components and the tau^2 (gamma^2) of the given inner levels (or
 * of the only one).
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
};
