import { type GlmerResult } from "./glmer.js";
import { type LmerResult } from "./lmer.js";
import { type MixedBootType } from "./mixedBoot.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Options of {@link confintLmer} and {@link confintGlmer}.
 *
 * @category Mixed models
 */
export interface MixedConfintOptions {
    /** Two-sided confidence level. Default 0.95. */
    level?: number;
    /**
     * "profile" (default), "Wald" (fixed effects only) or "boot" (the parametric bootstrap: `nsim` refits to responses
     * simulated from the fit, as {@link bootMerLmer}).
     */
    method?: "profile" | "Wald" | "boot";
    /** Parameter names, one-based positions, "theta_" (variance parameters), or "beta_" (fixed effects). */
    parm?: string | number | readonly (string | number)[];
    /** Use lme4's .sig01 names (default), or descriptive standard-deviation and correlation names. */
    signames?: boolean | number;
    /** The number of bootstrap replicates (`method: "boot"`; R's `nsim`). Default 500, as R's. */
    nsim?: number;
    /**
     * The bootstrap interval (`method: "boot"`; R's `boot.type`): "perc" (default; the percentile interval), "basic"
     * (2 t0 minus the percentiles) or "norm" (the normal interval with the bootstrap's bias correction).
     */
    bootType?: MixedBootType;
    /** Set the shared R-compatible random stream before the bootstrap (`method: "boot"`; R's `seed` passed to bootMer). */
    seed?: number | null;
}
/** Confidence intervals from a mixed-model fit. Missing limits are NaN.
 *
 * @category Mixed models
 */
export interface MixedConfintResult extends DataUsageResult {
    /** Parameter names in the same order as the limits. */
    names: string[];
    /** Lower confidence limits. */
    lower: number[];
    /** Upper confidence limits. */
    upper: number[];
    /** Warnings from profiling or parameter selection. */
    warnings: string[];
}
/**
 * Confidence intervals for a linear mixed-model fit. Equivalent to `lme4::confint.merMod()` in R.
 *
 * With `method: "boot"` the intervals are those of the parametric bootstrap (as {@link bootMerLmer}: `nsim` responses
 * simulated with R's random stream and refitted), by Davison & Hinkley's percentile, basic or normal interval
 * (`bootType`).
 *
 * A point of a profile is the maximum likelihood fit with that parameter fixed, looked for as {@link lmer} looks for the
 * estimate; a limit is where its deviance crosses the level. A standard deviation whose profile stays below the level
 * down to 0 has the limit 0, a correlation -1 or 1.
 *
 * @param fit Result returned by {@link lmer}.
 * @param options See {@link MixedConfintOptions}; selects confidence level, method, and bootstrap settings.
 * @category Mixed models
 */
export declare function confintLmer(fit: LmerResult, options?: MixedConfintOptions): MixedConfintResult;
/**
 * Confidence intervals for a generalized linear mixed-model fit. Equivalent to R's `lme4::confint.merMod()`.
 *
 * The profile intervals are those of the deviance the fit minimised: the Laplace approximation (`nAGQ = 1`) or the
 * adaptive Gauss-Hermite quadrature (`nAGQ > 1`); a fit with `nAGQ = 0` has none. With `method: "boot"` they are
 * those of the parametric bootstrap (as {@link bootMerGlmer}). A point of a profile is the fit with that parameter fixed
 * (a fixed effect as an offset), looked for as {@link glmer} looks for the estimate.
 *
 * @param fit Result returned by {@link glmer}.
 * @param options See {@link MixedConfintOptions}; selects confidence level, method, and bootstrap settings.
 * @category Mixed models
 */
export declare function confintGlmer(fit: GlmerResult, options?: MixedConfintOptions): MixedConfintResult;
