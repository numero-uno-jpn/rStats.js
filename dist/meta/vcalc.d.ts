/** Options for {@link vcalc}.
 * @category Meta-analysis
 */
export interface VcalcOptions {
    /** The cluster of each estimate (e.g. the study). */
    cluster: readonly (number | string)[];
    /** Independent subgroups within the clusters. */
    subgroup?: readonly (number | string)[];
    /** Different observations of the same construct (needs rho). */
    obs?: readonly (number | string)[];
    /** Different types of constructs (needs rho; with obs, rho is [within, between]). */
    type?: readonly (number | string)[];
    /** Time points (needs phi). */
    time1?: readonly number[];
    /** The group of the first condition of contrast-type estimates (needs grp2). */
    grp1?: readonly (number | string)[];
    /** The group of the second condition of contrast-type estimates (needs grp1). */
    grp2?: readonly (number | string)[];
    /** The size (or inverse-variance weight) of the first condition's group; default 1 for every estimate. */
    w1?: readonly number[];
    /** The size (or inverse-variance weight) of the second condition's group; default 1 for every estimate. */
    w2?: readonly number[];
    /** The correlation of observations or types: a number, or [within, between] with obs and type together. */
    rho?: number | readonly number[];
    /** The autocorrelation for one unit of time. */
    phi?: number;
    /** Check that the blocks are positive definite (warning otherwise; default true). */
    checkpd?: boolean;
}
/** Result of {@link vcalc}: the k x k matrix (rows) and R's warnings.
 * @category Meta-analysis
 */
export interface VcalcResult {
    /** The k x k variance-covariance matrix as an array of rows. */
    V: number[][];
    /** Warnings for clusters whose block is not positive definite. */
    warnings: string[];
}
/**
 * The variance-covariance matrix of the sampling errors of dependent estimates (the V of {@link rmaMv}) from their
 * variances and the structure of the dependence: clusters and subgroups, observations and types of constructs
 * (correlation rho), time points (autocorrelation phi), and contrasts sharing a condition (groups grp1, grp2 with the
 * weights w1, w2). Equivalent to `metafor::vcalc()` in R. The arguments time2 and rvars are not offered.
 *
 * @param vi The sampling variances.
 * @param options The clusters, the structure and the correlations.
 * @returns The matrix and the warnings for blocks that are not positive definite.
 * @example
 * vcalc([0.1, 0.2, 0.3], { cluster: [1, 1, 2], obs: [1, 2, 1], rho: 0.6 }).V[0][1]; // 0.6 * sqrt(0.1 * 0.2)
 * @category Meta-analysis
 */
export declare function vcalc(vi: readonly number[], options: VcalcOptions): VcalcResult;
