/**
 * Options of {@link ckmeans}.
 *
 * @category Multivariate analysis
 */
export interface CkmeansOptions {
    /** Weights of the values (Ckmeans.1d.dp's `y`): one per value, or one for all. Default 1 */
    y?: number | readonly number[];
    /**
     * Ckmeans.1d.dp's `method` ("linear", "loglinear", "quadratic"): the speed of its dynamic programming; the clusters
     * are the same. Accepted for compatibility (rStats.js always uses its divide and conquer)
     */
    method?: "linear" | "loglinear" | "quadratic";
    /**
     * How a range of k is chosen: "BIC" (the default: the normal mixture of the clusters) or "BIC 3.4.12" (each value in
     * its own cluster only, the criterion of Ckmeans.1d.dp 3.4.12)
     */
    estimateK?: "BIC" | "BIC 3.4.12";
}
/**
 * The result of {@link ckmeans}: the clusters as Ckmeans.1d.dp gives them, numbered by increasing center.
 *
 * @category Multivariate analysis
 */
export interface CkmeansFit {
    /** The cluster (1 to k) of each value, in the order given */
    readonly cluster: readonly number[];
    /** The (weighted) mean of each cluster, increasing */
    readonly centers: readonly number[];
    /** The (weighted) sum of squares within each cluster */
    readonly withinss: readonly number[];
    /** The size of each cluster: the number of its values, or the sum of their weights */
    readonly size: readonly number[];
    /** The (weighted) total sum of squares about the mean */
    readonly totss: number;
    /** The sum of `withinss` */
    readonly totWithinss: number;
    /** `totss - totWithinss` */
    readonly betweenss: number;
    /** The BIC of each k tried (one value for a fixed k), with its k */
    readonly bic: readonly {
        readonly k: number;
        readonly bic: number;
    }[];
    /** Warnings (k reduced to the number of distinct values, a choice at an end of the range of k) */
    readonly warnings: readonly string[];
}
/** The within sum of squares of the sorted values j..i (0-based, inclusive), and the largest sum of squares behind it */
export interface RunCosts {
    cost: (j: number, i: number) => number;
    size: number;
}
/** The costs of all runs of sorted values from running sums of the weights, the values and their squares */
export declare function runCosts(z: readonly number[], w?: readonly number[]): RunCosts;
/** {@link runCosts} with the sums in double-double numbers */
export declare function runCostsExact(z: readonly number[], w?: readonly number[]): RunCosts;
/**
 * Whether the rounding of the running sums is no longer small beside the least cost of the values in k runs, so that it
 * would choose the partition: values or groups far from the others, whose squares are lost beside the far ones (three
 * groups at -1e8, 0 and 1e8; 1.49.2)
 */
export declare function costsLost(z: readonly number[], w: readonly number[] | undefined, size: number, least: number, k: number): boolean;
/**
 * Optimal one-dimensional k-means: the split of the values into k clusters of consecutive values that minimises the
 * within-cluster sum of squares, by dynamic programming (no random start, unlike {@link kmeans}); with a range of k
 * (`[kmin, kmax]`), the k of the largest Bayesian information criterion. Weights give a weighted clustering.
 * Equivalent to `Ckmeans.1d.dp::Ckmeans.1d.dp()` in R.
 *
 * @param x - the values
 * @param k - the number of clusters, or the range `[kmin, kmax]` to choose from (default `[1, 9]`); in a range, the k
 * chosen is that without the values of weight 0
 * @param options - optional observation weights for weighted one-dimensional clustering
 * @category Multivariate analysis
 * @example
 * ```ts
 * const r = ckmeans([-1, 2, -1, 2, 4, 5, 6, -1, 2, -1], 3);
 * r.cluster;   // [1, 2, 1, 2, 3, 3, 3, 1, 2, 1]
 * r.centers;   // [-1, 2, 5]
 * ckmeans([1.1, 1.3, 0.9, 1.0, 5.2, 4.8, 5.0, 5.1, 9.9, 10.2, 10.0]).centers.length;   // 3 (chosen by BIC)
 * ```
 */
export declare function ckmeans(x: readonly number[], k?: number | readonly [number, number], options?: CkmeansOptions): CkmeansFit;
