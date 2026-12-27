import type { Vectorizable } from "../internal/vectorize.js";
/** One Poisson variate (mean mu) */
export declare function rpois1(mu: number): number;
/**
 * Random numbers from the Poisson distribution. Equivalent to R's `rpois()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param lambda Mean.
 * @returns An array of `n` values; `NaN` for invalid parameters.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rpois(5, 3); // [2, 2, 3, 5, 2]
 * ```
 *
 * @category Random numbers
 */
export declare function rpois(n: number, lambda: Vectorizable): number[];
/**
 * Random numbers from the geometric distribution (number of failures before the first
 * success). Equivalent to R's `rgeom()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param prob Probability of success in each trial, in (0, 1].
 * @returns An array of `n` values; `NaN` for invalid parameters.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rgeom(5, 0.3); // [1, 1, 7, 0, 3]
 * ```
 *
 * @category Random numbers
 */
export declare function rgeom(n: number, prob: Vectorizable): number[];
/**
 * Random numbers from the negative binomial distribution. Equivalent to R's `rnbinom()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param size Target number of successes (dispersion parameter; need not be an integer).
 * @param options.prob Probability of success in each trial. Give exactly one of `prob` and `mu`.
 * @param options.mu Mean (alternative parametrization). Give exactly one of `prob` and `mu`.
 * @param options Choose the `prob` or `mu` parameterization.
 * @returns An array of `n` values; `NaN` for invalid parameters.
 * @throws TypeError unless exactly one of `prob` and `mu` is given.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rnbinom(5, 3, { prob: 0.5 }); // [3, 2, 2, 2, 2]
 * rnbinom(5, 3, { mu: 2 });
 * ```
 *
 * @category Random numbers
 */
export declare function rnbinom(n: number, size: Vectorizable, options: {
    prob?: Vectorizable; /** Mean (alternative parameterization). Give exactly one of `prob` and `mu`. */
    mu?: Vectorizable;
}): number[];
