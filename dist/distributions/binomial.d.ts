import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import { type Recycled, type RecycledOut, type RecycledParam } from "../internal/recycle.js";
import { type DensityOptions, type TailOptions } from "../internal/dpq.js";
export declare function dbinom1(x: number, size: number, prob: number, log: boolean): number;
export declare function pbinom1(q: number, size: number, prob: number, lowerTail: boolean, logP: boolean): number;
export declare function qbinom1(p: number, size: number, prob: number, lowerTail: boolean, logP: boolean): number;
/**
 * Probability mass function of the binomial distribution. Equivalent to R's `dbinom(x, size, prob, log = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param x - Value(s) at which to evaluate: a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param size - Number of trials.
 * @param prob - Probability of success on each trial.
 * @param options - `log` (see {@link DensityOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * dbinom(3, 10, 0.5);      // 0.1171875
 * dbinom([0, 5], 10, 0.5); // [0.0009765625, 0.24609375]
 * ```
 *
 * @category Distributions
 */
export declare function dbinom<T extends Vectorizable>(x: T, size: number, prob: number, options?: DensityOptions): VectorResult<T>;
/** @hidden */
export declare function dbinom<T extends Vectorizable>(x: T, size: RecycledParam, prob: RecycledParam, options?: Recycled<DensityOptions>): RecycledOut<T>;
/**
 * Distribution function of the binomial distribution. Equivalent to R's `pbinom(q, size, prob, lower.tail = TRUE, log.p = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param q - Quantile(s): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param size - Number of trials.
 * @param prob - Probability of success on each trial.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * pbinom(3, 10, 0.5);      // 0.171875
 * pbinom([3, 5], 10, 0.5); // [0.171875, 0.623046875]
 * ```
 *
 * @category Distributions
 */
export declare function pbinom<T extends Vectorizable>(q: T, size: number, prob: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function pbinom<T extends Vectorizable>(q: T, size: RecycledParam, prob: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
/**
 * Quantile function of the binomial distribution. Equivalent to R's `qbinom(p, size, prob, lower.tail = TRUE, log.p = FALSE)`.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param p - Probability (or log probability with `logP`): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param size - Number of trials.
 * @param prob - Probability of success on each trial.
 * @param options - `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The quantile(s).
 *
 * @example
 * ```ts
 * qbinom(0.5, 10, 0.3);          // 3
 * qbinom([0.025, 0.975], 10, 0.3); // [0, 6]
 * ```
 *
 * @category Distributions
 */
export declare function qbinom<T extends Vectorizable>(p: T, size: number, prob: number, options?: TailOptions): VectorResult<T>;
/** @hidden */
export declare function qbinom<T extends Vectorizable>(p: T, size: RecycledParam, prob: RecycledParam, options?: Recycled<TailOptions>): RecycledOut<T>;
