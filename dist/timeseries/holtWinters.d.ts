/**
 * Options of {@link holtWinters}.
 *
 * @category Time series
 */
export interface HoltWintersOptions {
    /** The seasonal period. Default 1 (no seasonal component). */
    frequency?: number;
    /** Given, or estimated when undefined; `false` for beta / gamma leaves that component out. */
    alpha?: number;
    /** The trend smoothing parameter, or `false` for no trend. Estimated when undefined. */
    beta?: number | false;
    /** The seasonal smoothing parameter, or `false` for no seasonal component. Estimated when undefined. */
    gamma?: number | false;
    /** The kind of seasonal component. Default `"additive"`. */
    seasonal?: "additive" | "multiplicative";
    /** The number of periods at the start used for the start values. Default 2. */
    startPeriods?: number;
    /** The start value of the level. */
    lStart?: number;
    /** The start value of the trend. */
    bStart?: number;
    /** The start values of the seasonal component, one per position in the period. */
    sStart?: readonly number[];
}
/**
 * Result of {@link holtWinters}.
 *
 * @category Time series
 */
export interface HoltWintersResult {
    /** The level smoothing parameter. */
    alpha: number;
    /** The trend smoothing parameter, or `false` when there is no trend. */
    beta: number | false;
    /** The seasonal smoothing parameter, or `false` when there is no seasonal component. */
    gamma: number | false;
    /** a, b, s1..sf (R's coefficients). */
    coefficients: number[];
    /** The names of the coefficients: "a", "b" (with a trend), "s1", "s2", ... */
    coefficientNames: string[];
    /** The sum of squared one-step prediction errors. */
    SSE: number;
    /** One-step fitted values from the first fitted time (R's fitted xhat). */
    fitted: number[];
    /** The time index (0-based) of the first fitted value. */
    start: number;
    /** The kind of seasonal component. */
    seasonal: "additive" | "multiplicative";
    /** The seasonal period. */
    frequency: number;
    /** The series. */
    x: number[];
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Holt-Winters filtering (stats' `HoltWinters()`): exponential smoothing with optional trend and seasonal components,
 * the start values from decompose() of the first start.periods periods, the parameters minimising the SSE. As R's, a
 * seasonal fit (gamma not `false`) needs a frequency above 1 and a frequency of 0 or below is an error. The SSE can have
 * several minima: the smallest is sought from a grid of the parameters, where R stays at the one beside its start.
 * Equivalent to R's `HoltWinters()`.
 *
 * @param x Numeric time series to smooth.
 * @param options See {@link HoltWintersOptions}; controls trend and seasonal components, initialization, and smoothing parameters.
 * @category Time series
 */
export declare function holtWinters(x: readonly number[], options?: HoltWintersOptions): HoltWintersResult;
/** Options of {@link predictHoltWinters}. */
interface PredictHoltWintersOptions {
    /** Number of future observations to predict. Default 1. */
    nAhead?: number;
    /** Include prediction intervals. Default false. */
    predictionInterval?: boolean;
    /** Confidence level of the prediction intervals. Default 0.95.
   */
    level?: number;
}
/**
 * Predictions from a {@link holtWinters} fit with intervals (stats' `predict.HoltWinters()`): additive and
 * non-seasonal models var(residuals) (1 + sum_{j<h} psi_j^2), psi_j = alpha (1 + j beta) + gamma (1 - alpha) [j mod f
 * = 0]; multiplicative models var(residuals) sum_{j=0}^{h-1} (psi_j s_h / s_{h-j})^2 with psi_0 = 1 (R takes
 * alpha + gamma (1 - alpha) there, so its intervals are too narrow) and cyclic seasonal indices (R reads the seasonal factors at fixed positions of its coefficient vector instead: R bug 19369; equal for h < f with
 * a trend).
 * Equivalent to R's `predict()`.
 *
 * @param fit A fitted Holt-Winters model returned by {@link holtWinters}.
 * @param options See {@link PredictHoltWintersOptions}.
 * @category Time series
 */
export declare function predictHoltWinters(fit: HoltWintersResult, options?: PredictHoltWintersOptions): {
    /** The point predictions. */
    fit: number[];
    /** The upper limits of the prediction intervals (with `predictionInterval`). */
    upr?: number[];
    /** The lower limits of the prediction intervals (with `predictionInterval`). */
    lwr?: number[];
};
export {};
