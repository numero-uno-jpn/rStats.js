import type { Vectorizable } from "../internal/vectorize.js";
/**
 * Random numbers from the negative binomial distribution with mean `mu` and variance `mu + mu^2 / theta`, made as in MASS:
 * a Poisson variate with mean `mu G / theta`, `G` a gamma variate of shape `theta`. Equivalent to `MASS::rnegbin()` in R.
 * (`rnbinom(n, size = theta, mu = mu)` is the same distribution drawn another way, so its numbers differ.)
 *
 * All the gamma variates are drawn first, then all the Poisson variates, as R does. `mu` and `theta` may be arrays,
 * recycled over the draws as in R; an empty array gives `NaN`. R's defaults (`mu = n`, `theta = runif(n)`) are not
 * offered: both are required.
 *
 * @param n Number of values to generate (fractions are truncated, as in R).
 * @param mu Mean. `NaN` for a negative `mu`.
 * @param theta Shape, positive. `NaN` for a `theta` that is not positive and finite.
 * @returns An array of `n` counts.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rnegbin(6, [2, 5], 3); // [2, 16, 3, 7, 8, 4]
 * // R: set.seed(1); MASS::rnegbin(6, mu = c(2, 5), theta = 3)
 * ```
 *
 * @category Random numbers
 */
export declare function rnegbin(n: number, mu: Vectorizable, theta: Vectorizable): number[];
