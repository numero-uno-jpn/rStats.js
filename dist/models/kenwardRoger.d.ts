import { type LmerResult } from "./lmer.js";
import type { MixedModelStructure } from "./mixedStructure.js";
import { type Mat } from "./emmLinalg.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The Kenward-Roger quantities of a fit, on the standardised scale
 *
 * @category Estimated marginal means
 */
export interface KenwardRoger extends DataUsageResult {
    /** The adjusted covariance of the fixed effects (R's vcovAdj), one row per fixed effect */
    vcovAdj: number[][];
    /** The unadjusted covariance Φ (equal to the fit's vcov) */
    vcov: number[][];
    /** The covariance of the variance parameters (pbkrtest's W), in the order: each term's Σ_k by columns, then σ² */
    W: number[][];
    /** The denominator df for the rows of L (ℓ = rank of L); NaN when they cannot be computed */
    ddf: (L: readonly (readonly number[])[]) => number;
    /**
     * Kenward and Roger's scaling λ of the F statistic of the rows of L (pbkrtest's `F.scaling`, by which lmerTest's
     * `ddf = "Kenward-Roger"` multiplies the Wald F of the adjusted covariance); 1 for one row, NaN when it cannot be
     * computed
     */
    fScaling: (L: readonly (readonly number[])[]) => number;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit, then those of its
     * REML refit (an ML fit). pbkrtest gives none of its own here (experiments/emmeans123-lmer.json).
     */
    warnings: string[];
}
/**
 * The Kenward-Roger approximation of an lmer fit: the adjusted covariance of the fixed effects (`vcovAdj`), the
 * covariance of the variance parameters (`W`) and the denominator df of a hypothesis L β = 0 (`ddf(L)`), which
 * emmeans uses for lmer fits by default. An ML fit is refitted by REML for the variance parameters, its own
 * covariance kept in the df (as pbkrtest). V is n × n: the cost grows as n² times the number of random effects.
 * The values do not depend on the units of the data. pbkrtest's do where the information of the variance parameters
 * is nearly singular in the units of the data (a random slope of a covariate near 1e-4 or 1000, say): it then takes a
 * generalised inverse (its smallest absolute eigenvalue at most 1e-10), which drops that variance, or fails ("system
 * is computationally singular"); rStats.js's values are R's with the covariate in units near 1.
 * Equivalent to `pbkrtest::vcovAdj()` and `pbkrtest::get_Lb_ddf()` in R.
 *
 * @param fit The object returned by lmer (not a copy).
 * @returns The adjusted covariance, W and the df function.
 *
 * @example
 * ```ts
 * const d = {
 *   y: [9.1, 10.2, 11.0, 8.7, 9.9, 11.4, 10.3, 11.1, 12.6, 9.5, 10.8, 11.9],
 *   t: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2],
 *   s: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const kr = kenwardRoger(lmer("y ~ t + (1 | s)", d));
 * kr.ddf([[0, 1]]); // the df of the slope
 * ```
 *
 * @category Estimated marginal means
 */
export declare function kenwardRoger(fit: LmerResult): KenwardRoger;
/**
 * The Kenward-Roger quantities at θ and σ of a REML fit's structure; `phiForDf` replaces Φ in the df (an ML fit's
 * covariance, with P and W of its REML refit, as pbkrtest's get_Lb_ddf; log, implementation 1). Internal: the tests evaluate it at
 * lme4's optimum too, and with `informationInverse` (W from the information ½ tr(Π G_i Π G_j) on the standardised
 * scale and the factors σ_i / σ_i(standardised)) in place of its inverse: R's rule in the test that explains R's values
 * where the information is nearly singular in the units of the data (1.35.0, NEW-emmixed-3; not used by the fits).
 */
export declare function kenwardRogerAt(s: MixedModelStructure, theta: readonly number[], sigma: number, phiForDf?: readonly (readonly number[])[], informationInverse?: (info: Mat, toReal: readonly number[]) => Mat): KenwardRoger;
/**
 * Kenward and Roger's scaling λ of the Wald F statistic from A1, A2 and the rank ℓ (pbkrtest's `F.scaling`): λ = m /
 * (E* (m − 2)) with m the denominator df and E* = 1 / (1 − A2 / ℓ); 1 for one row (the F test is then the t-test of
 * the adjusted covariance)
 */
export declare function krScaling(ell: number, A1: number, A2: number): number;
/** Kenward and Roger's denominator df from A1, A2 and the rank ℓ */
export declare function krDf(ell: number, A1: number, A2: number): number;
