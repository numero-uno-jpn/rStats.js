import type { LmResult } from "./lm.js";
import { type GlmNbResult } from "./glmNb.js";
import type { GlmResult } from "./glm.js";
/**
 * Options for {@link simulateLm} and {@link simulateGlm}.
 *
 * @category Linear models and ANOVA
 */
export interface SimulateFitOptions {
    /** Number of simulated responses. Default `1`. */
    nsim?: number;
    /**
     * A seed: `setSeed(seed)` before the draws, and the generator's state before the call restored afterwards, as R's
     * `simulate(seed = )`. Default: the current stream.
     */
    seed?: number | null;
}
/**
 * Simulated responses of a fit, one array per replicate (R's data frame `sim_1`, `sim_2`, ...).
 *
 * @category Linear models and ANOVA
 */
export interface FitSimulations extends Array<number[]> {
    /** Names of the replicates, `"sim_1"`, ... */
    names: string[];
    /** R's warnings (prior weights ignored by the Poisson and negative binomial families). */
    warnings: string[];
}
/**
 * Simulated responses from a linear model fit: the fitted values plus normal errors with the residual variance (divided
 * by the weights of a weighted fit). Equivalent to R's `simulate.lm()`.
 *
 * @param fit Result returned by {@link lm}.
 * @param options See {@link SimulateFitOptions}.
 * @returns An array of `nsim` responses (and their names `sim_1`, ...). A row of weight 0 is `NaN`.
 *
 * @example
 * ```ts
 * const fit = lm("y ~ x", { x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y: [1.1, 2.3, 2.8, 4.5, 4.9, 6.2, 7.1, 7.8, 9.4, 9.9] });
 * simulateLm(fit, { nsim: 2, seed: 1 }).names; // ["sim_1", "sim_2"]
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function simulateLm(fit: LmResult, options?: SimulateFitOptions): FitSimulations;
/**
 * Simulated responses from a generalized linear model fit, also of {@link glmNb}'s (at its theta). Equivalent to R's `simulate.lm()`.
 * R's `simulate()` of a `glm` is this function. Supported families: gaussian (normal errors with the dispersion divided
 * by the prior weights), poisson (prior weights ignored, with a warning), binomial (sizes = the prior weights; the
 * result is the proportion of successes, also for a two-column response, where R returns the two columns) and the
 * negative binomial of {@link glmNb} (`rnegbin` at the fitted theta).
 *
 * @param fit Result returned by {@link glm} or {@link glmNb}.
 * @param options See {@link SimulateFitOptions}.
 * @returns An array of `nsim` responses (and their names `sim_1`, ...).
 * @throws Error for the Gamma, inverse Gaussian and quasi families (R needs `MASS::gamma.shape` or another package
 *   there; not offered), and for non-integer prior weights with the binomial family.
 *
 * @example
 * ```ts
 * const fit = glm("y ~ x", { x: [1, 2, 3, 4, 5, 6], y: [0, 1, 1, 3, 4, 8] }, { family: "poisson" });
 * simulateGlm(fit, { nsim: 2, seed: 1 }).length; // 2
 * ```
 *
 * @category Generalized linear models
 */
export declare function simulateGlm(fit: GlmResult | GlmNbResult, options?: SimulateFitOptions): FitSimulations;
