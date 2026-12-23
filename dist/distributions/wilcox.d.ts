import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import { type Recycled, type RecycledOut, type RecycledParam } from "../internal/recycle.js";
import { type DensityOptions, type TailOptions } from "../internal/dpq.js";
export declare function dwilcox1(x: number, m: number, n: number, log: boolean): number;
export declare function pwilcox1(q: number, m: number, n: number, lowerTail: boolean, logP: boolean): number;
export declare function qwilcox1(p: number, m: number, n: number, lowerTail: boolean, logP: boolean): number;
/**
 * Probability mass function of the distribution of the Wilcoxon rank sum statistic (Mann-Whitney U). Equivalent to R's `dwilcox(x, m, n, log = FALSE)`.
 *
 * Unlike R, memory use grows only with the range of the statistic (at most `m * n / 2`), so large samples such as `m = n = 500` work.
 *
 * @throws RangeError if `m` and `n` are so large that the required table cannot be allocated or would take more than
 * 2^29 steps to build (min(m, n) times its length; about 6 to 8 s), or that the table loses its accuracy (near the
 * center for m = n >= 550 or so; the tails stay available).
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param x - Value(s) at which to evaluate: a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Size of the first sample.
 * @param n - Size of the second sample.
 * @param options - `log` (see {@link DensityOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * dwilcox(5, 4, 6);        // 0.02857142857142857
 * dwilcox([0, 1, 2], 3, 4); // [0.02857142857142857, 0.02857142857142857, 0.05714285714285714]
 * ```
 *
 * @category Distributions
 */
export declare function dwilcox<T extends Vectorizable>(x: T, m: number, n: number, options?: DensityOptions): VectorResult<T>;
/** @hidden */
export declare function dwilcox<T extends Vectorizable>(x: T, m: RecycledParam, n: RecycledParam, options?: Recycled<DensityOptions>): RecycledOut<T>;
/**
 * Distribution function of the distribution of the Wilcoxon rank sum statistic (Mann-Whitney U). Equivalent to R's `pwilcox(q, m, n, lower.tail = TRUE, log.p = FALSE)`.
 *
 * Unlike R, memory use grows only with the range of the statistic (at most `m * n / 2`), so large samples such as `m = n = 500` work.
 *
 * @throws RangeError if `m` and `n` are so large that the required table cannot be allocated or would take more than
 * 2^29 steps to build (min(m, n) times its length; about 6 to 8 s), or that the table loses its accuracy (near the
 * center for m = n >= 550 or so; the tails stay available).
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param q - Quantile(s): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Size of the first sample.
 * @param n - Size of the second sample.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * pwilcox(5, 4, 6);                       // 0.08571428571428572
 * pwilcox(18, 4, 6, { lowerTail: false }); // 0.08571428571428572
 * ```
 *
 * @category Distributions
 */
export declare function pwilcox<T extends Vectorizable>(q: T, m: number, n: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function pwilcox<T extends Vectorizable>(q: T, m: RecycledParam, n: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
/**
 * Quantile function of the distribution of the Wilcoxon rank sum statistic (Mann-Whitney U). Equivalent to R's `qwilcox(p, m, n, lower.tail = TRUE, log.p = FALSE)`.
 *
 * Unlike R, memory use grows only with the range of the statistic (at most `m * n / 2`), so large samples such as `m = n = 500` work.
 *
 * @throws RangeError if `m` and `n` are so large that the required table cannot be allocated or would take more than
 * 2^29 steps to build (min(m, n) times its length; about 6 to 8 s), or that the table loses its accuracy (near the
 * center for m = n >= 550 or so; the tails stay available).
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param p - Probability (or log probability with `logP`): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Size of the first sample.
 * @param n - Size of the second sample.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The quantile(s).
 *
 * @example
 * ```ts
 * qwilcox(0.025, 4, 6);         // 3
 * qwilcox([0.25, 0.75], 4, 6);  // [9, 15]
 * ```
 *
 * @category Distributions
 */
export declare function qwilcox<T extends Vectorizable>(p: T, m: number, n: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function qwilcox<T extends Vectorizable>(p: T, m: RecycledParam, n: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
