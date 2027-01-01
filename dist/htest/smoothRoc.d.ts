import type { RocDirection, RocResult } from "./roc.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Whether all values are one: points of a curve at one sensitivity or one specificity, through which no line falls */
export declare const onOneLine: (v: readonly number[]) => boolean;
/**
 * Options for {@link smoothRoc}.
 *
 * @category Hypothesis tests
 */
export interface SmoothRocOptions {
    /** `"binormal"` (default), `"density"` or `"fitdistr"`; abbreviations are accepted. */
    method?: "binormal" | "density" | "fitdistr" | (string & {});
    /** The number of points of the smoothed curve (besides its two ends). Default `512`. */
    n?: number;
    /**
     * `"density"`: the bandwidth, a positive number or the rule `"nrd0"` (default) or `"nrd"`, applied to all the
     * observations together (as pROC).
     */
    bw?: number | "nrd0" | "nrd" | (string & {});
    /** `"density"`: the bandwidth is multiplied by `adjust` (R's density). Default `1`. */
    adjust?: number;
    /** `"density"`: the kernel of R's density (default `"gaussian"`). */
    kernel?: string;
    /**
     * `"fitdistr"`: the density fitted by maximum likelihood to the controls and to the cases, as MASS's `fitdistr`'s
     * `densfun`: `"normal"` (default), `"logistic"`, `"lognormal"`, `"exponential"`, `"gamma"`, `"weibull"`, `"cauchy"`,
     * `"geometric"` or `"poisson"`.
     */
    density?: string;
    /** `"fitdistr"`: the density of the controls (default `density`). */
    densityControls?: string;
    /** `"fitdistr"`: the density of the cases (default `density`). */
    densityCases?: string;
}
/**
 * Result of {@link smoothRoc}.
 *
 * @category Hypothesis tests
 */
export interface SmoothRocResult extends DataUsageResult {
    /** The smoothed sensitivities, from 1 to 0 (as pROC stores them: by increasing specificity). */
    sensitivities: number[];
    /** The smoothed specificities, from 0 to 1. */
    specificities: number[];
    /**
     * The area under the smoothed curve: binormal Φ(a/√(1 + b²)), density the trapezoidal area of the smoothed points
     * (as pROC).
     */
    auc: number;
    /** The method, in full. */
    method: "binormal" | "density" | "fitdistr";
    /** The direction of the curve smoothed. */
    direction: RocDirection;
    /** `"binormal"`: the intercept a and slope b of the line qnorm(sp) = a + b qnorm(se) fitted to the curve's points. */
    coefficients?: [number, number];
    /** `"density"`: the bandwidth used (before `adjust`). */
    bw?: number;
    /**
     * Warnings (an empty array when there are none): with `"fitdistr"`, that a fitted density falls on one point of the
     * curve, as beside an observation far from the others, so that the area means nothing (pROC does not warn).
     */
    warnings: string[];
}
/**
 * A smoothed ROC curve: binormal or by kernel densities. Equivalent to `pROC::smooth()` in R.
 *
 * `"binormal"` fits the straight line qnorm(sp) = a + b qnorm(se) by least squares to the curve's points whose
 * sensitivity and specificity are both strictly between 0 and 1 (at least two are needed), and gives the curve se =
 * Φ(z), sp = Φ(a + b z) at z = qnorm of `n` equally spaced values from 0 to 1, with the area Φ(a/√(1 + b²)).
 * `"density"` estimates the densities of the controls and of the cases with R's density on a common grid of `n`
 * points from the smallest value minus three (adjusted) bandwidths to the largest plus three (the bandwidth from all
 * the observations), and cumulates them from the top: se = the share of the cases' density at or above each grid point,
 * sp = 1 − the controls' (for direction `">"` from the bottom); the area is that of the trapezoids. Both curves start
 * at (se, sp) = (1, 0) and end at (0, 1).
 *
 * @param curve A curve from {@link roc}.
 * @param options See {@link SmoothRocOptions}.
 * @throws Error `ROC curve not smoothable (not enough points).` (pROC's) for a binormal fit with fewer than two
 * points inside the unit square, or whose points have no line of positive slope; RangeError for an `n` below 2 or not an
 * integer, an invalid bandwidth, or a fitted density that is infinite at a value of the data (a gamma density of shape
 * below 1 at 0).
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7], cases: [2, 4, 5, 5, 8, 9, 10] });
 * smoothRoc(r).auc;                          // 0.7629296084408869
 * smoothRoc(r, { method: "density" }).auc;   // 0.7510536972706078
 * ```
 *
 * @category Hypothesis tests
 */
export declare function smoothRoc(curve: RocResult, options?: SmoothRocOptions): SmoothRocResult;
