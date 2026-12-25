import { type Vectorizable, type VectorResult } from "../internal/vectorize.js";
import { type Recycled, type RecycledOut, type RecycledParam } from "../internal/recycle.js";
import { type DensityOptions, type TailOptions } from "../internal/dpq.js";
import type { NoncentralOption } from "../internal/noncentral.js";
export declare function dfDensity1(x: number, m: number, n: number, log: boolean): number;
/**
 * df1 infinite, or so large that χ²_m/m is 1 on the scale of the result: F = n / χ²_n. The limit moves a probability p
 * by about (1 + |log p|) n/m relative. The incomplete beta function forms r x - a with a = df1/2, and the 1e-32 of the
 * double-double ratios times a grows with m: its error, about 1e-35 m, was 6e-7 at m = 1e30 and made pf(0.8, 1e40, 60)
 * 0.886 for 0.092. The limit is taken where it is the closer of the two (experiments/fix1492/P7/f.mjs)
 */
export declare function hugeDf1(m: number, n: number): boolean;
export declare function pf1(q: number, m: number, n: number, lowerTail: boolean, logP: boolean): number;
export declare function qf1(p: number, m: number, n: number, lowerTail: boolean, logP: boolean): number;
/**
 * Density of the F distribution. Equivalent to R's `df(x, df1, df2, ncp, log = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral F distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param x - Value(s) at which to evaluate: a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df1 - Numerator degrees of freedom.
 * @param df2 - Denominator degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}) and `log` (see {@link DensityOptions}).
 * @returns The density (or log density).
 *
 * @example
 * ```ts
 * df(1, 3, 10); // 0.40412281148856277
 * df(1, 3, 10, { log: true }); // -0.9060364583831545
 * ```
 *
 * @category Distributions
 */
export declare function df<T extends Vectorizable>(x: T, df1: number, df2: number, options?: DensityOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function df<T extends Vectorizable>(x: T, df1: RecycledParam, df2: RecycledParam, options?: Recycled<DensityOptions & NoncentralOption>): RecycledOut<T>;
/**
 * Distribution function of the F distribution. Equivalent to R's `pf(q, df1, df2, ncp, lower.tail = TRUE, log.p = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral F distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param q - Quantile(s): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df1 - Numerator degrees of freedom.
 * @param df2 - Denominator degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}), `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The probability (or log probability).
 *
 * @example
 * ```ts
 * pf(4.1, 2, 20, { lowerTail: false }); // 0.03219651558603902
 * ```
 *
 * @category Distributions
 */
export declare function pf<T extends Vectorizable>(q: T, df1: number, df2: number, options?: TailOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function pf<T extends Vectorizable>(q: T, df1: RecycledParam, df2: RecycledParam, options?: Recycled<TailOptions & NoncentralOption>): RecycledOut<T>;
/**
 * Quantile function of the F distribution. Equivalent to R's `qf(p, df1, df2, ncp, lower.tail = TRUE, log.p = FALSE)`.
 *
 * If `ncp` is omitted the central distribution is used; otherwise the noncentral F distribution.
 *
 * The distribution parameters can also be vectors: they are recycled as in R (see {@link RecycledParam}).
 *
 * @param p - Probability (or log probability with `logP`): a number, `number[]` or `Float64Array`. The result has the same shape.
 * @param df1 - Numerator degrees of freedom.
 * @param df2 - Denominator degrees of freedom.
 * @param options - `ncp` (see {@link NoncentralOption}), `lowerTail` and `logP` (see {@link TailOptions}).
 * @returns The quantile(s).
 *
 * @example
 * ```ts
 * qf(0.95, 3, 10); // 3.708264819046843
 * qf(0.05, 2, 20, { lowerTail: false }); // 3.4928284767356335
 * ```
 *
 * @category Distributions
 */
export declare function qf<T extends Vectorizable>(p: T, df1: number, df2: number, options?: TailOptions & NoncentralOption): VectorResult<T>;
/** @hidden */
export declare function qf<T extends Vectorizable>(p: T, df1: RecycledParam, df2: RecycledParam, options?: Recycled<TailOptions & NoncentralOption>): RecycledOut<T>;
