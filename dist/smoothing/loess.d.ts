import { type NaActionOptions, type NaActionResult } from "../models/naAction.js";
import type { DataUsage, DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link loess}.
 *
 * @category Smoothing
 */
export interface LoessOptions extends NaActionOptions {
    /** The fraction of the data in each local fit (alpha). Default `0.75`. */
    span?: number;
    /** The equivalent number of parameters to aim at, instead of `span` (span = 1.2 k / enpTarget, k the local parameters). */
    enpTarget?: number;
    /** The degree of the local polynomials: 0, 1 or 2 (default). */
    degree?: 0 | 1 | 2;
    /** The predictors (0-based indices) that enter globally (conditionally parametric). */
    parametric?: readonly number[];
    /** The predictors (0-based indices) whose squares are left out of degree-2 fits. */
    dropSquare?: readonly number[];
    /** Divide each predictor by its 10%-trimmed standard deviation (with two or more predictors). Default `true`. */
    normalize?: boolean;
    /** `"gaussian"` (default, least squares) or `"symmetric"` (Tukey's biweight robustness iterations). */
    family?: "gaussian" | "symmetric";
    /** Prior weights of the observations. */
    weights?: readonly number[];
    /** `"interpolate"` (default; one predictor only, else `"direct"`) or `"direct"` (a local fit at every point). */
    surface?: "interpolate" | "direct";
    /** `"approximate"` (default) and `"exact"` both give the exact statistics; `"none"` skips them. */
    statistics?: "approximate" | "exact" | "none";
    /** Accepted for R's `trace.hat`; the trace is always exact. */
    traceHat?: "exact" | "approximate";
    /** The cells of the k-d tree hold at most floor(n span cell) points. Default `0.2`. */
    cell?: number;
    /** The number of iterations of the symmetric family (the Gaussian fit and iterations - 1 robust rounds; truncated, as R, and below 1 an error for either family). Default `4`. */
    iterations?: number;
}
/** The local fit's operator rows: its value at the point and (one predictor) its slope */
interface LocalOps {
    value: number[];
    slope: number[];
}
/** The model: data scaled for the distances, and the settings */
interface Model {
    x: number[][];
    xs: number[][];
    scale: number[];
    distVars: number[];
    w: number[];
    span: number;
    degree: number;
    dropSquare: Set<number>;
    n: number;
    p: number;
}
/**
 * Result of {@link loess}.
 *
 * @category Smoothing
 */
export interface LoessResult extends NaActionResult {
    /** The fitted values. */
    fitted: number[];
    /** The residuals y - fitted. */
    residuals: number[];
    /** The equivalent number of parameters, one.delta + 2 traceHat - n. */
    enp: number;
    /** The residual standard error. */
    s: number;
    /** tr((I - L)'(I - L)) (exact). */
    oneDelta: number;
    /** tr(((I - L)'(I - L))^2) (exact). */
    twoDelta: number;
    /** The trace of the hat matrix L. */
    traceHat: number;
    /** The span used. */
    span: number;
    /** The degree. */
    degree: number;
    /** The surface used (`"direct"` with two or more predictors). */
    surface: "interpolate" | "direct";
    /** The number of observations. */
    n: number;
    /** R's warnings. */
    warnings: string[];
    /** What `predictLoess` computes from (the data, the settings, the robustness weights, the interpolation vertices). R has no such element. */
    loessState?: LoessState;
}
/**
 * What {@link predictLoess} computes from (the result's field `loessState`): the model (the set of `dropSquare` as an
 * array), the response, the robustness weights, the interpolation vertices, the family and the centres.
 *
 * @category Smoothing
 */
export interface LoessState {
    model: Omit<Model, "dropSquare"> & {
        dropSquare: number[];
    };
    y: number[];
    robust: number[];
    vertices?: {
        v: number[];
        ops: LocalOps[];
    };
    family: string;
    centre: number[];
}
/**
 * Local polynomial regression (LOESS). Equivalent to R's `loess()`. With one predictor the default surface interpolates
 * the local fits at the vertices of a k-d tree as R does; with two to four predictors the surface is computed directly
 * at every point (R's two-dimensional interpolation is not reproduced). The statistics (trace of the hat matrix,
 * one.delta, two.delta and the residual standard error) are exact, where R's default approximates them. With a formula,
 * rows with a missing value are left out with their weights (R's na.omit); one observation is an error, as R.
 *
 * @param x Predictor vector or matrix, with one row per observation.
 * @param y Numeric response for each observation.
 * @param options See {@link LoessOptions}.
 *
 * @example
 * ```ts
 * const fit = loess([4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25], [2, 4, 16, 10, 18, 17, 24, 34, 26, 54, 32, 40, 42, 36, 48, 66, 54, 70, 85]);
 * fit.enp;
 * ```
 *
 * @throws RangeError for a span that is too small, a degree other than 0, 1 or 2, more than four predictors, or
 *   missing or infinite values.
 * @category Smoothing
 */
export declare function loess(x: readonly number[] | readonly (readonly number[])[], y: readonly number[], options?: LoessOptions): LoessResult;
/**
 * LOESS with a formula `"y ~ x"` or `"y ~ x1 + x2"` and a data frame (rows with a missing value left out).
 *
 * @param formula Formula with the numeric response on the left and predictors on the right.
 * @param data Data frame containing the formula variables.
 * @param options See {@link LoessOptions}.
 *
 * @example
 * ```ts
 * loess("dist ~ speed", { speed: [4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], dist: [2, 4, 16, 10, 18, 17, 24, 34, 26, 54, 32] }).s;
 * ```
 */
export declare function loess(formula: string, data: Record<string, readonly (number | null)[]>, options?: LoessOptions): LoessResult;
/**
 * Options for {@link predictLoess}.
 *
 * @category Smoothing
 */
export interface PredictLoessOptions {
    /** Also the standard errors. Default `false`. */
    se?: boolean;
}
/**
 * Predictions of a loess fit at new points (a number per point with one predictor, or rows). Equivalent to R's
 * `predict.loess()`. With the interpolated surface, NaN outside the range of the data (as R). With `se`, the standard
 * errors s ||l|| (l the operator row of the prediction), the residual scale and the degrees of freedom one.delta^2 /
 * two.delta.
 *
 * @example
 * ```ts
 * const fit = loess([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1, 3, 2, 5, 4, 6, 8, 7, 9, 12]);
 * predictLoess(fit, [2.5, 5.5], { se: true });
 * ```
 *
 * @category Smoothing
 * @param fit Loess model fit to evaluate.
 * @param newdata Predictor values at which to obtain predictions, as a vector for one predictor or rows for multiple predictors.
 * @param options Whether to return standard errors along with predictions.
 */
export declare function predictLoess(fit: LoessResult, newdata: readonly number[] | readonly (readonly number[])[], options?: PredictLoessOptions): {
    /** The predicted values. */
    fit: number[];
    /** The standard errors of the predictions (with `se`). */
    se?: number[];
    /** The residual scale s (with `se`). */
    residualScale?: number;
    /** The degrees of freedom one.delta^2 / two.delta (with `se`). */
    df?: number;
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/**
 * Result of {@link anovaLoess}.
 *
 * @category Smoothing
 */
export interface AnovaLoessResult extends DataUsageResult {
    /** The equivalent number of parameters of each model. */
    enp: number[];
    /** The residual sums of squares. */
    rss: number[];
    /** F of each model against the one before (NaN in the first row). */
    fValue: number[];
    /** The p-values. */
    pValue: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fits. anova.loess gives
     * none of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * Compares nested loess fits of the same data. Equivalent to R's `anova.loess()`. F = ((RSS_a - RSS_b) / (delta1_a -
 * delta1_b)) / (RSS_b / delta1_b), b the model with more parameters, with the degrees of freedom (delta1_a - delta1_b)^2
 * / (delta2_a - delta2_b) and delta1_b^2 / delta2_b.
 *
 * @example
 * ```ts
 * const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], y = [1, 3, 2, 5, 4, 6, 8, 7, 9, 12, 10, 13];
 * anovaLoess(loess(x, y, { span: 1 }), loess(x, y, { span: 0.5 })).pValue;
 * ```
 *
 * @throws RangeError for fewer than two fits.
 * @category Smoothing
 * @param fits Nested loess model fits of the same data to compare.
 */
export declare function anovaLoess(...fits: LoessResult[]): AnovaLoessResult;
/**
 * Options for {@link loessSmooth}.
 *
 * @category Smoothing
 */
export interface LoessSmoothOptions {
    /** Default `2/3`. */
    span?: number;
    /** Default `1`. */
    degree?: 0 | 1 | 2;
    /** Default `"symmetric"`. */
    family?: "gaussian" | "symmetric";
    /** The number of evaluation points. Default `50`. */
    evaluation?: number;
}
/**
 * The loess curve at evenly spaced points over the range of x (R's scatter.smooth curve). Equivalent to R's
 * `loess.smooth()`. A symmetric loess of degree 1 and span 2/3 by default, evaluated at 50 points. Pairs with a
 * missing or infinite value are left out, as R.
 *
 * @example
 * ```ts
 * loessSmooth([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1, 3, 2, 5, 4, 6, 8, 7, 9, 12], { evaluation: 5 });
 * ```
 *
 * @category Smoothing
 * @param x Predictor values of the observations.
 * @param y Response values corresponding to `x`.
 * @param options Loess span, degree, family, and number of evaluation points.
 */
export declare function loessSmooth(x: readonly number[], y: readonly number[], options?: LoessSmoothOptions): {
    /** The evaluation points, evenly spaced over the range of x. */
    x: number[];
    /** The fitted loess values at them. */
    y: number[];
};
export {};
