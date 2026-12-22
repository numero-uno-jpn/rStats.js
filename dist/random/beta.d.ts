import type { Vectorizable } from "../internal/vectorize.js";
/** One beta variate (shape1 aa, shape2 bb) */
export declare function rbeta1(aa: number, bb: number): number;
/**
 * Random numbers from the beta distribution. Equivalent to R's `rbeta()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param shape1 First shape parameter.
 * @param shape2 Second shape parameter.
 * @param options.ncp Non-centrality parameter. If omitted, the central distribution is used.
 * @param options Non-centrality settings; omit `ncp` for the central distribution.
 * @returns An array of `n` values; `NaN` for invalid parameters.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rbeta(2, 2, 3); // [0.2550998, 0.4468707]
 * ```
 *
 * @category Random numbers
 */
export declare function rbeta(n: number, shape1: Vectorizable, shape2: Vectorizable, options?: {
    ncp?: Vectorizable;
}): number[];
