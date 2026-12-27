import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import { type Recycled, type RecycledOut, type RecycledParam } from "../internal/recycle.js";
import { type DensityOptions, type TailOptions } from "../internal/dpq.js";
export declare function dhyper1(x: number, m: number, n: number, k: number, log: boolean): number;
/** Check and round the parameters of phyper / qhyper. undefined if invalid */
/** m / (m + n) without forming m + n, which may overflow */
export declare function whiteFraction(m: number, n: number): number;
export declare function phyper1(q: number, m: number, n: number, k: number, lowerTail: boolean, logP: boolean): number;
/** (limitTime false: without the bound on sigma, for rhyper's inversion, which is unchanged) */
export declare function qhyper1(p: number, m: number, n: number, k: number, lowerTail: boolean, logP: boolean, limitTime?: boolean): number;
/**
 * Probability mass function of the hypergeometric distribution (number of white balls among `k` drawn without replacement from an urn of `m` white and `n` black balls). Equivalent to R's `dhyper(x, m, n, k, log = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param x - Value(s) at which to evaluate: a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Number of white balls in the urn.
 * @param n - Number of black balls in the urn.
 * @param k - Number of balls drawn.
 * @param options - `log` (see {@link DensityOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * dhyper(2, 10, 7, 8);          // 0.012957630604689432
 * dhyper([0, 1], 10, 7, 8);     // [0, 0.00041135335252982303]
 * ```
 *
 * @category Distributions
 */
export declare function dhyper<T extends Vectorizable>(x: T, m: number, n: number, k: number, options?: DensityOptions): VectorResult<T>;
/** @hidden */
export declare function dhyper<T extends Vectorizable>(x: T, m: RecycledParam, n: RecycledParam, k: RecycledParam, options?: Recycled<DensityOptions>): RecycledOut<T>;
/**
 * Distribution function of the hypergeometric distribution (number of white balls among `k` drawn without replacement from an urn of `m` white and `n` black balls). Equivalent to R's `phyper(q, m, n, k, lower.tail = TRUE, log.p = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param q - Quantile(s): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Number of white balls in the urn.
 * @param n - Number of black balls in the urn.
 * @param k - Number of balls drawn.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * phyper(2, 10, 7, 8);                       // 0.013368983957219256
 * phyper(5, 10, 7, 8, { lowerTail: false }); // 0.21781160016454126
 * ```
 *
 * @category Distributions
 */
export declare function phyper<T extends Vectorizable>(q: T, m: number, n: number, k: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function phyper<T extends Vectorizable>(q: T, m: RecycledParam, n: RecycledParam, k: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
/**
 * Quantile function of the hypergeometric distribution (number of white balls among `k` drawn without replacement from an urn of `m` white and `n` black balls). Equivalent to R's `qhyper(p, m, n, k, lower.tail = TRUE, log.p = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param p - Probability (or log probability with `logP`): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param m - Number of white balls in the urn.
 * @param n - Number of black balls in the urn.
 * @param k - Number of balls drawn.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The quantile(s).
 *
 * @example
 * ```ts
 * qhyper(0.5, 10, 7, 8);          // 5
 * qhyper([0.05, 0.95], 10, 7, 8); // [3, 6]
 * ```
 *
 * @category Distributions
 */
export declare function qhyper<T extends Vectorizable>(p: T, m: number, n: number, k: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function qhyper<T extends Vectorizable>(p: T, m: RecycledParam, n: RecycledParam, k: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
