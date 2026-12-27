import { type GlmerResult } from "./glmer.js";
import { type LmerResult } from "./lmer.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Options of {@link bootMerLmer} and {@link bootMerGlmer}.
 *
 * @category Mixed models
 */
export interface MixedBootOptions {
    /** The number of bootstrap replicates (R's `nsim`, its B). Default 1, as R's. */
    nsim?: number;
    /** Set the shared R-compatible random stream before the simulations (R's `seed`). Null or omitted uses its current state. */
    seed?: number | null;
    /**
     * Keep the fitted random effects and simulate only the responses (`true`), or draw new random effects (`false`,
     * the default). Ignored when `reForm` is given (as R's bootMer). As in {@link simulateLmer}.
     */
    useU?: boolean | number;
    /** The random-effects terms to condition on, as in {@link simulateLmer}: null (all), "NA" or "~0" (none), or a formula. */
    reForm?: string | null;
    /**
     * The bootstrap (R's `type`): `"parametric"` (default), responses simulated from the fit, or `"semiparametric"`
     * (lmer only, with `useU: true`, as lme4): the fitted values (with the random effects) plus residuals drawn with
     * replacement, R's `sample(n, replace = TRUE)` in R's stream, so that the replicates are R's. For a weighted fit the
     * Pearson residuals √w r are drawn and divided by √w of their new row (lme4 draws the raw residuals: D1573), a row
     * of weight 0 gets NaN.
     */
    type?: "parametric" | "semiparametric";
}
/** The statistic of a bootstrap: a function of a fit returning numbers (an array, or an object whose keys name them).
 *
 * @category Mixed models
 */
export type MixedBootStatistic<F> = (fit: F) => readonly number[] | Readonly<Record<string, number>>;
/** Result of {@link bootMerLmer} and {@link bootMerGlmer} (R's `boot` object, its parts that matter here).
 *
 * @category Mixed models
 */
export interface MixedBootResult extends DataUsageResult {
    /** The statistic of the fit (R's `t0`). */
    t0: number[];
    /** The statistic of each refit, one row per replicate (R's `t`); a replicate whose refit failed is a row of NaN. */
    t: number[][];
    /** The names of the statistic (the keys of an object returned by the statistic; empty for an array). */
    names: string[];
    /** The number of replicates whose refit or statistic threw (R's `attr(, "bootFail")`). */
    failures: number;
    /** The messages of those errors, each once (R's `attr(, "boot.fail.msgs")`). */
    failureMessages: string[];
    /** The messages of the refits with their counts, as R prints them: `"4 message(s): boundary (singular) fit: ..."`. */
    messages: string[];
    /**
     * R's warning `"some bootstrap runs failed (k/nsim)"` when refits failed, then the warnings of the refits with their
     * counts (`"2 warning(s): ..."`).
     */
    warnings: string[];
}
/** Refit an lmer fit to a simulated response (lme4's `refit(fit, y)`; the result is an ordinary lmer fit). */
export declare function refitLmer(fit: LmerResult, y: readonly number[]): LmerResult;
/**
 * Refit a glmer fit to a simulated response (lme4's `refit(fit, y)`): a vector, or the pairs [successes, failures] of a
 * cbind() response.
 */
export declare function refitGlmer(fit: GlmerResult, y: readonly number[] | readonly (readonly [number, number])[]): GlmerResult;
/**
 * The parametric bootstrap of a linear mixed-model fit: `nsim` responses simulated from the fit (as
 * {@link simulateLmer}, R's random stream), the model refitted to each, and the statistic of every refit.
 * Equivalent to R's `lme4::bootMer()`.
 *
 * The bootstrap is R's `type = "parametric"` by default, or `type: "semiparametric"` with `useU: true` (the fitted
 * values plus resampled residuals, R's replicates for the same seed). The statistic is a JavaScript function of a fit (R's `FUN`); it may
 * return an array or an object of numbers. A replicate whose refit or statistic throws is a row of NaN, counted in
 * `failures`. The refits are exact optima (as {@link lmer}'s), so the rows differ from R's by lme4's optimisation
 * tolerance.
 *
 * @param fit A fit returned by {@link lmer}.
 * @param statistic The statistic of a fit (R's `FUN`).
 * @param options `nsim`, `seed`, `useU`, `reForm` and `type` (R's `nsim`, `seed`, `use.u`, `re.form`, `type`).
 * @returns `t0`, `t` (one row per replicate), `names`, the failures and the refits' messages and warnings.
 *
 * @example
 * ```ts
 * const fit = lmer("y ~ 1 + (1 | g)", { y: [1.2, 2.3, 1.9, 4.1, 3.6, 4.4, 2.2, 2.8, 3.1], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] }, { REML: false });
 * const b = bootMerLmer(fit, (f) => ({ sigma: f.sigma, sd: f.varCorr[0].sd[0] }), { nsim: 20, seed: 1 });
 * b.t.length; // 20
 * ```
 *
 * @category Mixed models
 */
export declare function bootMerLmer(fit: LmerResult, statistic: MixedBootStatistic<LmerResult>, options?: MixedBootOptions): MixedBootResult;
/**
 * The parametric bootstrap of a generalized linear mixed-model fit: `nsim` responses simulated from the fit (as
 * {@link simulateGlmer}, R's random stream), the model refitted to each (with the fit's family, link, weights,
 * offset and nAGQ), and the statistic of every refit (R's `type = "parametric"`). Equivalent to R's `lme4::bootMer()`.
 *
 * @param fit A fit returned by {@link glmer}.
 * @param statistic The statistic of a fit (R's `FUN`).
 * @param options `nsim`, `seed`, `useU` and `reForm` (R's `nsim`, `seed`, `use.u`, `re.form`).
 * @returns `t0`, `t` (one row per replicate), `names`, the failures and the refits' messages and warnings.
 *
 * @example
 * ```ts
 * const data = { y: [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] };
 * const fit = glmer("y ~ 1 + (1 | g)", data, { family: "binomial" });
 * const b = bootMerGlmer(fit, (f) => f.fixef, { nsim: 10, seed: 2 });
 * b.t.length; // 10
 * ```
 *
 * @category Mixed models
 */
export declare function bootMerGlmer(fit: GlmerResult, statistic: MixedBootStatistic<GlmerResult>, options?: MixedBootOptions): MixedBootResult;
/** The kinds of bootstrap interval of confint (R's `boot.type`).
 *
 * @category Mixed models
 */
export type MixedBootType = "perc" | "basic" | "norm";
export declare const EXTREME_ORDER_WARNING = "extreme order statistics used as endpoints";
/**
 * A bootstrap interval of one statistic (internal; confintLmer and confintGlmer with `method: "boot"`): the replicates
 * that are not finite are left out.
 */
export declare function bootInterval(t0: number, replicates: readonly number[], level: number, type: MixedBootType, warnings: string[]): [number, number];
