// Silhouette widths of a clustering (Rousseeuw 1987, "Silhouettes: a graphical aid to the interpretation and validation
// of cluster analysis", J. Comput. Appl. Math. 20, 53-65): for each observation i of cluster A, a(i) the mean
// dissimilarity to the other members of A, b(i) the smallest mean dissimilarity to the members of another cluster
// (that cluster is i's neighbour), and s(i) = (b(i) - a(i)) / max(a(i), b(i)); 0 for an observation alone in its
// cluster. The width rules of cluster's silhouette where the definition leaves them open (0 when a = b = 0, NA for one
// cluster or as many clusters as observations, the summary's order of the clusters) come from experiments
// (experiments/cluster138-log.md). Written for rStats.js (no ported code).
// generated: na-normalize.mjs (import)
import { naNumbers } from "../internal/missing.js";
import type { DistResult } from "./dist.js";
import { mean as meanOf } from "../internal/summary.js";
import { quantile } from "../descriptive/quantile.js";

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
  readonly siSummary: { readonly min: number; readonly q1: number; readonly median: number; readonly mean: number; readonly q3: number; readonly max: number };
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
export function silhouette(clusters: readonly number[], d: DistResult): SilhouetteResult | null {
  clusters = naNumbers(clusters); // generated: na-normalize.mjs
  if (!Array.isArray(clusters) && !ArrayBuffer.isView(clusters)) throw new TypeError("clusters must be an array of integer codes");
  const n = clusters.length;
  if (d === null || typeof d !== "object" || !Array.isArray(d.values) || typeof d.size !== "number") {
    throw new TypeError("d must be the result of dist()");
  }
  if (d.size !== n) throw new RangeError("clusters and d are incompatible: the clustering has a different number of observations");
  const cl = Array.from(clusters, Number);
  for (const c of cl) {
    // (R: "missing value where TRUE/FALSE needed" for NA, "'x' must only have integer codes" for fractions)
    if (Number.isNaN(c)) throw new RangeError("clusters must not have missing values");
    if (!Number.isInteger(c)) throw new RangeError("clusters must be integer codes");
  }
  const codes = [...new Set(cl)].sort((a, b) => a - b);
  const k = codes.length;
  // cluster's silhouette: NA (null here) for one cluster, or one cluster per observation
  if (k < 2 || k >= n) return null;
  const index = new Map(codes.map((c, i) => [c, i]));
  const g = cl.map((c) => index.get(c)!);
  const size = new Array<number>(k).fill(0);
  for (const j of g) size[j]!++;
  const dv = d.values;
  // the dissimilarity of i < j in R's dist order (by columns of the lower triangle)
  const at = (i: number, j: number): number => (i < j ? dv[n * i - (i * (i + 1)) / 2 + j - i - 1]! : dv[n * j - (j * (j + 1)) / 2 + i - j - 1]!);
  const neighbor = new Array<number>(n);
  const width = new Array<number>(n);
  const sums = new Array<number>(k);
  for (let i = 0; i < n; i++) {
    sums.fill(0);
    for (let j = 0; j < n; j++) if (j !== i) sums[g[j]!]! += at(i, j);
    const own = g[i]!;
    let b = Infinity;
    let nb = -1;
    for (let c = 0; c < k; c++) {
      if (c === own) continue;
      const m = sums[c]! / size[c]!;
      if (m < b) {
        b = m;
        nb = c;
      }
    }
    neighbor[i] = codes[nb]!;
    if (size[own] === 1) {
      width[i] = 0;
      continue;
    }
    const a = sums[own]! / (size[own]! - 1);
    // (a = b = 0, coincident points: 0 in cluster's silhouette rather than 0 / 0)
    width[i] = a === b ? 0 : (b - a) / Math.max(a, b);
  }
  const clusAvgWidths = codes.map((_, c) => meanOf(width.filter((_, i) => g[i] === c)));
  const q = quantile(width, [0, 0.25, 0.5, 0.75, 1]);
  const avg = meanOf(width);
  return {
    cluster: cl,
    neighbor,
    silWidth: width,
    clusters: codes,
    clusAvgWidths,
    clusSizes: size,
    avgWidth: avg,
    siSummary: { min: q[0]!, q1: q[1]!, median: q[2]!, mean: avg, q3: q[3]!, max: q[4]! },
  };
}
