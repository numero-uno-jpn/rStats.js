import type { LmResult } from "./lm.js";
/**
 * The leverages with 1 where they are 1 but for the rounding of Q: within 10 eps, as R, or within 1e-13 where the
 * residual is 0 beside (1 - h) s. (A row whose leverage is truly 1 - 1e-14 has a deletion residual r / (1 - h) with a
 * standard deviation of 1e7 s; one below 0.001 s is that of a row alone in its level, whose Cook's distance came out as
 * 5e-36 for NaN: 1.52.1, influence#2400000993)
 */
export declare function wholeLeverages(h: readonly number[], r: readonly number[], s: number): number[];
/** A glm fit has its own measures: on the working scale the lm formulas gave NaN */
export declare function checkLmFit(fit: LmResult): void;
/**
 * The leverages (the diagonal of the hat matrix) of a linear model, one per row of non-zero weight. Equivalent to R's
 * `hatvalues()`. For an `lm` fit.
 *
 * @example
 * ```ts
 * const fit = lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]);
 * lmHatvalues(fit); // the last point has the largest leverage
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmHatvalues(fit: LmResult): number[];
/** lmHatvalues without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmHatvaluesRows(fit: LmResult): number[];
/**
 * Options for {@link lmRstandard}.
 *
 * @category Linear models and ANOVA
 */
export interface LmRstandardOptions {
    /**
     * `"sd.1"` (default): the internally studentized residuals r / (s sqrt(1 - h)); `"predictive"`: the leave-one-out
     * prediction errors r / (1 - h) (r the residual times the square root of the weight) (as R's `type`).
     */
    type?: "sd.1" | "predictive";
}
/**
 * The standardized residuals of a linear model, one per row of non-zero weight. Equivalent to R's `rstandard()`. For
 * an `lm` fit; NaN for a row of leverage 1.
 *
 * @example
 * ```ts
 * lmRstandard(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @throws RangeError for an unknown `type`.
 * @param fit Result returned by {@link lm}.
 * @param options See {@link LmRstandardOptions}; selects the standardized-residual type.
 * @category Linear models and ANOVA
 */
export declare function lmRstandard(fit: LmResult, options?: LmRstandardOptions): number[];
/** lmRstandard without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmRstandardRows(fit: LmResult, options?: LmRstandardOptions): number[];
/**
 * sigma(i) / s, for d residual degrees of freedom, the residual u in units of s and the leverage h: 0 where the other
 * rows are fitted exactly, that is where the difference is at the level of its own rounding (the residual is then
 * infinite; the difference was NaN, 0 or 1e-8 as the rounding fell, as R's is: experiments/fix1492/J10/03-metafor.txt)
 */
export declare function leftOutRatio(d: number, u: number, h: number): number;
/**
 * The externally studentized residuals of a linear model (each scaled by the residual standard error of the fit
 * without that row), one per row of non-zero weight. Equivalent to R's `rstudent()`. For an `lm` fit; NaN for a row of
 * leverage 1, and where the deleted fit has no residual degrees of freedom.
 *
 * @example
 * ```ts
 * lmRstudent(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmRstudent(fit: LmResult): number[];
/** lmRstudent without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmRstudentRows(fit: LmResult): number[];
/**
 * Cook's distances of a linear model, one per row of non-zero weight. Equivalent to R's `cooks.distance()`. For an
 * `lm` fit; NaN for a row of leverage 1.
 *
 * @example
 * ```ts
 * lmCooksDistance(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export declare function lmCooksDistance(fit: LmResult): number[];
/** lmCooksDistance without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function lmCooksDistanceRows(fit: LmResult): number[];
