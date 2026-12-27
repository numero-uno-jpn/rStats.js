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
    /** Time points (needs phi); of the first condition when time2 is given. */
    time1?: readonly number[];
    /**
     * The time points of the second condition of contrast-type estimates (with time1, grp1, grp2 and phi): the estimate
     * is the contrast of the conditions (grp1, time1) and (grp2, time2), within-subjects when the groups are the same.
     */
    time2?: readonly number[];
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
    /**
     * The correlation matrices of the clusters given row by row, as R's `rvars`: an array of columns (each of length k,
     * NaN or null where not used), as many as the rows of the largest cluster. The a-th row of a cluster holds in its
     * first a columns the lower triangle of the cluster's matrix (its diagonal included); the rows of each cluster (and
     * subgroup) must be consecutive. The other arguments except cluster and subgroup are then ignored (R's warning).
     */
    rvars?: readonly (readonly (number | null)[])[];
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
 * weights w1, w2; time points of both conditions with time2), or from the clusters' correlation matrices (rvars). Equivalent to `metafor::vcalc()` in R.
 *
 * @param vi The sampling variances.
 * @param options The clusters, the structure and the correlations.
 * @returns The matrix and the warnings for blocks that are not positive definite.
 * @example
 * ```ts
 * vcalc([0.1, 0.2, 0.3], { cluster: [1, 1, 2], obs: [1, 2, 1], rho: 0.6 }).V[0][1]; // 0.08485281374238572 (0.6 * sqrt(0.1 * 0.2))
 * ```
 * @category Meta-analysis
 */
export declare function vcalc(vi: readonly number[], options: VcalcOptions): VcalcResult;
