import type { DataUsage } from "../internal/dataUsage.js";
import { type GlmResult } from "./glm.js";
/**
 * Options for {@link glmConfint}.
 *
 * @category Generalized linear models
 */
export interface GlmConfintOptions {
    /** Indices of the coefficients (0-based, intercept first). Default: all. */
    parm?: readonly number[];
    /** Confidence level. Default `0.95`. */
    level?: number;
    /** `"LRT"` (default; the likelihood ratio) or `"Rao"` (the score statistic). */
    test?: "LRT" | "Rao";
}
/**
 * Score statistic of residuals r with weights v regressed on the columns of x (rows of weight 0 left out): the
 * weighted sum of squares of r about its weighted mean (about 0 without intercept) minus the residual sum of squares.
 */
export declare function scoreStatistic(x: number[][], r: number[], v: number[], intercept: boolean, tol?: number): number;
/**
 * Profile likelihood confidence intervals for the coefficients of a generalized linear model (NaN for aliased
 * columns, for a limit that the profile does not reach, and for one beyond where its fits can be computed in double
 * precision, as with prior weights far below 1 under a fixed dispersion), for a `glm` fit. Every limit is checked to be
 * a root of the profile (1.47.0): where the profile is flat up to where its fits leave the double range (separated or
 * saturated binomial data), or levels off below the cutoff (an inverse Gaussian group whose mean grows), the limit is
 * infinite; where the computed profile jumps over the cutoff (restricted fits
 * that reach other maxima) NaN; for an exact fit (an estimated dispersion of rounding residue) the Wald limit, which
 * the profile's tends to. Equivalent to R's `confint()`. With
 * the exact solutions of the profile equations, where R interpolates a spline through a grid of profile points (and
 * is up to about 5e-4 standard errors from them).
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmConfint(fit); // { lower: [-15.124, -0.065819], upper: [0.57792, 4.1592] }
 * ```
 *
 * @param given Result returned by {@link glm}.
 * @param options See {@link GlmConfintOptions}; selects coefficients, confidence level, and likelihood-ratio or score inference.
 * @category Generalized linear models
 */
export declare function glmConfint(given: GlmResult, options?: GlmConfintOptions): {
    /** Lower limits, one per coefficient (R's first column, `2.5 %` by default). */
    lower: number[];
    /** Upper limits, one per coefficient (R's second column, `97.5 %` by default). */
    upper: number[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
