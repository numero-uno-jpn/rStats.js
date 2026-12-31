/**
 * A distribution parameter of a d, p or q function that R recycles: a number or a vector.
 *
 * Recycling rule (R's, for every `d*`, `p*` and `q*` function whose parameters are given as vectors): the result has the
 * length of the longest of `x` and the vector parameters; a shorter one is repeated from its start; if any of them has
 * length 0 the result is empty. The result is a `number[]` (a `Float64Array` if `x` is one). `log`, `lowerTail` and
 * `logP` are never recycled. A call with only numbers for the parameters is unchanged and gives the shape of `x`.
 *
 * @category Distributions
 */
export type RecycledParam = number | readonly number[] | Float64Array;
/**
 * The options of a d, p or q function with every numeric entry also accepted as a vector (see {@link RecycledParam}).
 *
 * @category Distributions
 */
export type Recycled<O> = {
    [K in keyof O]: O[K] extends number | undefined ? O[K] | RecycledParam : O[K];
};
/**
 * The result of a recycled call (see {@link RecycledParam}): a `Float64Array` if `x` is one, else a `number[]`.
 *
 * @category Distributions
 */
export type RecycledOut<T> = T extends Float64Array ? Float64Array : number[];
/**
 * Evaluate the d, p or q function `impl` (a scalar-parameter implementation) with R's recycling of vector parameters.
 * Without a vector parameter this is exactly `impl(x, ...params, options)`.
 * @internal
 */
export declare function recycleDpq(impl: (...args: never[]) => unknown, x: unknown, params: readonly unknown[], options: unknown): number | number[] | Float64Array;
