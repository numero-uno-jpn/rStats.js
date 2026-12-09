import type { DistResult } from "./dist.js";
/**
 * The silhouette of a clustering: per observation its cluster, its neighbour (the nearest other cluster) and its
 * silhouette width, and the summary of cluster's `summary.silhouette`.
 *
 * @category Multivariate analysis
 */
export interface SilhouetteResult {
    /** The cluster of each observation (the codes given) */
    readonly cluster: readonly number[];
    /** The neighbour of each observation: the cluster, other than its own, at the smallest mean dissimilarity */
    readonly neighbor: readonly number[];
    /** The silhouette width of each observation, in [-1, 1] (R's sil_width) */
    readonly silWidth: readonly number[];
    /** The cluster codes in increasing order (the order of the next two) */
    readonly clusters: readonly number[];
    /** The mean silhouette width of each cluster (R's clus.avg.widths) */
    readonly clusAvgWidths: readonly number[];
    /** The number of observations of each cluster (R's clus.sizes) */
    readonly clusSizes: readonly number[];
    /** The mean silhouette width of all observations (R's avg.width) */
    readonly avgWidth: number;
    /** R's si.summary: the minimum, first quartile, median, mean, third quartile and maximum of the widths */
    readonly siSummary: {
        readonly min: number;
        readonly q1: number;
        readonly median: number;
        readonly mean: number;
        readonly q3: number;
        readonly max: number;
    };
}
/**
 * Silhouette widths of a clustering: for each observation, how much closer it is to its own cluster than to the
 * nearest other one (Rousseeuw 1987), with the summary of `summary.silhouette` (the mean width of each cluster and of
 * all). `clusters` are integer codes, one per observation (the `cluster` of {@link kmeans} or the result of
 * {@link cutree} can be given as they are); `d` the dissimilarities of the same observations ({@link dist}). Returns
 * null (R's NA) for a single cluster, or as many clusters as observations (with the `summary()` of R's result).
 * Equivalent to `cluster::silhouette()` in R.
 *
 * @param clusters - the cluster code of each observation (integers)
 * @param d - the dissimilarities between the observations
 * @category Multivariate analysis
 * @example
 * ```ts
 * const x = [1, 2, 3, 10, 11, 12, 30, 31, 40];
 * const s = silhouette([1, 1, 1, 2, 2, 2, 3, 3, 3], dist(x.map((v) => [v])))!;
 * s.silWidth[0];     // 0.85
 * s.avgWidth;        // 0.80397
 * s.clusAvgWidths;   // [0.85046, 0.85046, 0.71098]
 * ```
 */
export declare function silhouette(clusters: readonly number[], d: DistResult): SilhouetteResult | null;
