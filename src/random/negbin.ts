// MASS's rnegbin: negative binomial variates as a Poisson variate with a gamma distributed mean.
//
// The definition (mean mu, variance mu + mu^2 / theta, from a gamma mixture of Poisson variates) is that of MASS's help
// page (Venables and Ripley, Modern Applied Statistics with S); the order of the draws (all the gamma variates, then the
// Poisson ones) was checked against R's output (experiments/w148/b1/04-simulate.txt). No R source was read.

// generated: na-normalize.mjs (import)
import { naNumber, naNumbers } from "../internal/missing.js";
import { rgamma } from "./gamma.js";
import { rpois } from "./poisson.js";
import { generate, recycledAt, type RecycledParam } from "./common.js";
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
export function rnegbin(n: number, mu: Vectorizable, theta: Vectorizable): number[] {
  n = naNumber(n); // generated: na-normalize.mjs
  mu = naNumbers(naNumber(mu)); // generated: na-normalize.mjs
  theta = naNumbers(naNumber(theta)); // generated: na-normalize.mjs
  const empty = (p: RecycledParam): boolean => typeof p !== "number" && p.length === 0;
  if (empty(mu) || empty(theta)) return generate(n, () => NaN);
  const g = rgamma(n, theta);
  return rpois(n, g.map((gi, i) => (recycledAt(mu, i) * gi) / recycledAt(theta, i)));
}
