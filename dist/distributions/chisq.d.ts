import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import { type Recycled, type RecycledOut, type RecycledParam } from "../internal/recycle.js";
import type { DensityOptions, TailOptions } from "../internal/dpq.js";
import type { NoncentralOption } from "../internal/noncentral.js";
/**
 * Density of the chi-squared distribution. Equivalent to R's `dchisq(x, df, ncp = 0, log = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral chi-squared distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param x - Value(s) at which to evaluate: a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df - Degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}) and `log` (see {@link DensityOptions}).
 * @returns The density (or log density).
 *
 * @example
 * ```ts
 * dchisq(1, 3);              // 0.24197072451914337
 * dchisq(1, 3, { ncp: 2 });  // 0.12180056753215114
 * ```
 *
 * @category Distributions
 */
export declare function dchisq<T extends Vectorizable>(x: T, df: number, options?: DensityOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function dchisq<T extends Vectorizable>(x: T, df: RecycledParam, options?: Recycled<DensityOptions & NoncentralOption>): RecycledOut<T>;
/**
 * Distribution function of the chi-squared distribution. Equivalent to R's `pchisq(q, df, ncp = 0, lower.tail = TRUE, log.p = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral chi-squared distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param q - Quantile(s): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df - Degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}), `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * pchisq(3.84, 1, { lowerTail: false }); // 0.05004352124870517
 * pchisq(5, 3, { ncp: 2 });              // 0.5934051800831556
 * ```
 *
 * @category Distributions
 */
export declare function pchisq<T extends Vectorizable>(q: T, df: number, options?: TailOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function pchisq<T extends Vectorizable>(q: T, df: RecycledParam, options?: Recycled<TailOptions & NoncentralOption>): RecycledOut<T>;
/**
 * Quantile function of the chi-squared distribution. Equivalent to R's `qchisq(p, df, ncp = 0, lower.tail = TRUE, log.p = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral chi-squared distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param p - Probability (or log probability with `logP`): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df - Degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}), `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The quantile(s).
 *
 * @example
 * ```ts
 * qchisq(0.95, 1);                   // 3.841458820694125
 * qchisq(0.05, 3, { lowerTail: false }); // 7.814727903251181
 * ```
 *
 * @category Distributions
 */
export declare function qchisq<T extends Vectorizable>(p: T, df: number, options?: TailOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function qchisq<T extends Vectorizable>(p: T, df: RecycledParam, options?: Recycled<TailOptions & NoncentralOption>): RecycledOut<T>;
