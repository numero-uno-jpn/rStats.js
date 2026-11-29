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
    names: string[];
    beta: number[];
    se: number[];
    zval: number[];
    pval: number[];
    "ci.lb": number[];
    "ci.ub": number[];
    vb: number[][];
    /** The omnibus F test of the coefficients in btt, with (m, n - p) degrees of freedom. */
    QM: number;
    QMp: number;
    QMdf: [number, number];
    ddf: number[];
    /** Number of clusters, and the number of estimates per cluster (smallest and largest). */
    n: number;
    "cluster.sizes": [number, number];
    adjust: boolean;
    level: number;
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
    pred: number[];
    se: number[];
    "ci.lb": number[];
    "ci.ub": number[];
    "pi.lb": number[];
    "pi.ub": number[];
    "tau2.level": (string | null)[];
    "gamma2.level": (string | null)[];
};
