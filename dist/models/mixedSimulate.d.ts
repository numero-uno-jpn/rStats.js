import { type DataFrame } from "./modelFrame.js";
import { type LmerResult } from "./lmer.js";
import { type GlmerResult } from "./glmer.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Options of {@link simulateLmer} and {@link simulateGlmer}.
 *
 * @category Mixed models
 */
export interface MixedSimulateOptions {
    /** Number of simulated response vectors. Default 1. */
    nsim?: number;
    /** Set the shared R-compatible random stream before simulation. Null or omitted uses its current state. */
    seed?: number | null;
    /** Condition on all fitted random effects, or generate new effects. Cannot be combined with reForm. */
    useU?: boolean | number;
    /** Random-effects terms to condition on: null (all), "NA" or "~0" (none), or a formula selecting whole terms. */
    reForm?: string | null;
    /**
     * New rows to simulate (R's `newdata`): a data frame with the variables of the fixed and the random parts (as for
     * {@link lmerPredict}). New effects are drawn for the levels present in it; a conditioned term uses the fitted
     * conditional modes of its levels. For a binomial fit, the numbers of trials are newdata's: the sum of the two
     * columns of a `cbind()` response, or the column of the weights when the fit's weights were given as a column name
     * (otherwise 1). The prior weights of other fits, lmer's too, are taken in the same way.
     */
    newdata?: DataFrame;
    /**
     * Parameters in place of the fit's (R's `newparams`): `theta` (the covariance parameters, as the fit's `theta`),
     * `beta` (the fixed effects) and `sigma` (the residual standard deviation of lmer, the dispersion's square root of
     * the glmer families that have one). A part left out is the fit's; leaving out theta or beta gives R's warning
     * (sigma: none). A conditioned term keeps the fit's spherical conditional modes u, so its effects are Λ(θ) u.
     */
    newparams?: {
        /** The covariance parameters θ. */
        theta?: readonly number[];
        /** The fixed effects β. */
        beta?: readonly number[];
        /**
         * The residual standard deviation (lmer) or the square root of the dispersion (glmer Gamma, inverse.gaussian,
         * gaussian). A negative value is an error (R simulates with it); given for a binomial or poisson fit, R's error.
         */
        sigma?: number;
    };
    /**
     * Allow levels of the grouping factors that the fit does not have, and missing grouping values, in newdata (R's
     * `allow.new.levels`; default false, R's error otherwise): a conditioned term adds 0 for them, an unconditioned term
     * draws new effects for a new level.
     */
    allowNewLevels?: boolean | number;
}
/** Simulations from a mixed-model fit: one response vector per simulation, with R's simulation column names.
 *
 * @category Mixed models
 */
export interface MixedSimulations extends Array<number[] | [number, number][]>, DataUsageResult {
    /** Names of the simulation columns, "sim_1", ... */
    names: string[];
    /** R's warnings (newparams that leave parameters out). */
    warnings: string[];
}
/**
 * Simulations from a linear mixed-model fit. Equivalent to R's `lme4::simulate.merMod()`.
 *
 * @example
 * ```ts
 * const fit = lmer("y ~ 1 + (1 | g)", { y: [1.2, 2.3, 1.9, 4.1, 3.6, 4.4, 2.2, 2.8, 3.1], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] });
 * simulateLmer(fit, { nsim: 2, seed: 1 }).names; // ["sim_1", "sim_2"]
 * simulateLmer(fit, { seed: 1, newdata: { g: ["a", "d"] }, allowNewLevels: true, reForm: null })[0].length; // 2
 * ```
 *
 * @param fit Result returned by {@link lmer}.
 * @param options See {@link MixedSimulateOptions}; controls simulation count, random seed, new data, and conditional random effects.
 * @category Mixed models
 */
export declare function simulateLmer(fit: LmerResult, options?: MixedSimulateOptions): MixedSimulations;
/**
 * Simulations from a generalized linear mixed-model fit. Equivalent to R's `lme4::simulate.merMod()`.
 *
 * @example
 * ```ts
 * const data = { y: [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] };
 * const fit = glmer("y ~ 1 + (1 | g)", data, { family: "binomial" });
 * simulateGlmer(fit, { nsim: 3, seed: 1 }).length; // 3
 * simulateGlmer(fit, { seed: 1, newparams: { theta: [0.5], beta: [0] } }).warnings; // []
 * ```
 *
 * @param fit Result returned by {@link glmer}.
 * @param options See {@link MixedSimulateOptions}; controls simulation count, random seed, new data, and conditional random effects.
 * @category Mixed models
 */
export declare function simulateGlmer(fit: GlmerResult, options?: MixedSimulateOptions): MixedSimulations;
