/**
 * A linear Gaussian state-space model (R's list of T, Z, h, V, a, P, Pn; matrices as arrays of rows).
 *
 * @category Time series
 */
export interface StateSpaceModel {
    /** The transition matrix. */
    T: number[][];
    /** The observation vector. */
    Z: number[];
    /** The observation variance. */
    h: number;
    /** The variance of the state innovations. */
    V: number[][];
    /** The current state. */
    a: number[];
    /** The variance of the current state. */
    P: number[][];
    /** The variance of the state predicted for the next observation. */
    Pn: number[][];
    /** makeArima's AR coefficients. */
    phi?: number[];
    /** makeArima's MA coefficients. */
    theta?: number[];
    /** makeArima's differencing polynomial (without its leading 1, signs as R's: Delta of d = 1 is [1]). */
    Delta?: number[];
}
/** The model with its typed arrays (and typed rows) as plain arrays; itself when it has none */
export declare function plainModel(mod: StateSpaceModel): StateSpaceModel;
/**
 * Options for the Kalman functions.
 *
 * @category Time series
 */
export interface KalmanOptions {
    /** -1 predicts before every observation (StructTS); 0 (default) uses the model's a and Pn for the first (arima). */
    nit?: -1 | 0;
    /** Also return the model advanced to the end of the series. Default `false`. */
    update?: boolean;
}
/**
 * Result of {@link kalmanLike}.
 *
 * @category Time series
 */
export interface KalmanLikeResult {
    /** 0.5 (log(s2) + sum log F / nu): minus the log-likelihood per observation, concentrated over the scale, less constants. */
    Lik: number;
    /** The estimate of the scale, sum v^2 / F / nu. */
    s2: number;
    /** With `update`: the model at the end (a, P filtered, Pn predicted at the last step). */
    mod?: StateSpaceModel;
}
/**
 * The likelihood of a series under a state-space model by the Kalman filter (missing values skipped). Equivalent to
 * R's `KalmanLike()`.
 *
 * @param y Observed time series; missing values are skipped by the filter.
 * @param mod State-space model containing transition, observation, and covariance matrices.
 * @param options See {@link KalmanOptions}; controls the diffuse-initialization mode.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanLike([1.2, 0.8, 1.9, 2.2, 1.7, 2.6, 3.1, 2.8], mod); // { Lik: -0.42361, s2: 0.35490 }
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @category Time series
 */
export declare function kalmanLike(y: readonly number[], mod: StateSpaceModel, options?: KalmanOptions): KalmanLikeResult;
/**
 * Result of {@link kalmanRun}.
 *
 * @category Time series
 */
export interface KalmanRunResult {
    /** Lik and s2 as {@link kalmanLike}. */
    values: [number, number];
    /** The standardised innovations v / sqrt(F) (NaN at missing values). */
    resid: number[];
    /** The filtered state after each observation (the predicted one at a missing value): one row per time. */
    states: number[][];
    /** With `update`: the model at the end. */
    mod?: StateSpaceModel;
}
/**
 * Runs the Kalman filter: the likelihood, the standardised innovations and the filtered states. Equivalent to R's
 * `KalmanRun()`.
 *
 * @param y Observed time series; missing values are skipped by the filter.
 * @param mod State-space model containing transition, observation, and covariance matrices.
 * @param options See {@link KalmanOptions}; controls the diffuse-initialization mode.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanRun([1.2, 0.8, 1.9], mod).states; // [[1.2], [0.96667], [1.4725]]
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @category Time series
 */
export declare function kalmanRun(y: readonly number[], mod: StateSpaceModel, options?: KalmanOptions): KalmanRunResult;
/**
 * Result of {@link kalmanSmooth}.
 *
 * @category Time series
 */
export interface KalmanSmoothResult {
    /** The smoothed states, one row per time. */
    smooth: number[][];
    /** Their variances, one matrix per time. */
    var: number[][][];
}
/**
 * The fixed-interval smoothed states and their variances (Durbin and Koopman's backward recursion). Equivalent to R's
 * `KalmanSmooth()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanSmooth([1.2, 0.8, 1.9, 2.2], mod).smooth.map((r) => r[0]); // [1.2610, 1.3068, 1.6566, 1.8604]
 * ```
 *
 * @throws RangeError for a model of inconsistent shapes or nit other than -1 and 0.
 * @param y Observed time series to smooth.
 * @param mod State-space model with transition, observation, and covariance matrices.
 * @param options `nit` selects the initialization / iteration mode (-1 or 0).
 * @category Time series
 */
export declare function kalmanSmooth(y: readonly number[], mod: StateSpaceModel, options?: {
    nit?: -1 | 0;
}): KalmanSmoothResult;
/**
 * Result of {@link kalmanForecast}.
 *
 * @category Time series
 */
export interface KalmanForecastResult {
    /** The predictions Z a of the observations. */
    pred: number[];
    /** Their variances Z P Z' + h (unscaled: multiply by s2 for the variance of a fitted model). */
    var: number[];
    /** With `update`: the model advanced by nAhead steps (a and P; Pn as given, as R's). */
    mod?: StateSpaceModel;
}
/**
 * Forecasts nAhead observations from the model's current (filtered) state. Equivalent to R's `KalmanForecast()`.
 *
 * @example
 * ```ts
 * const mod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
 * kalmanForecast(3, mod); // { pred: [1.2, 1.2, 1.2], var: [2.8, 3.1, 3.4] }
 * ```
 *
 * @throws RangeError for a negative nAhead or a model of inconsistent shapes.
 * @param nAhead Number of future observations to forecast.
 * @param mod State-space model containing the current filtered state and covariance.
 * @param options Set `update` to write the forecasted state back into the model.
 * @category Time series
 */
export declare function kalmanForecast(nAhead: number, mod: StateSpaceModel, options?: {
    update?: boolean;
}): KalmanForecastResult;
/**
 * Options for {@link makeArima}.
 *
 * @category Time series
 */
export interface MakeArimaOptions {
    /** The prior variance of the differencing states. Default `1e6`. */
    kappa?: number;
    /** The method for the stationary covariance: "Gardner1980" (default) or "Rossignol2011" (the same values here). */
    ssInit?: "Gardner1980" | "Rossignol2011";
}
/**
 * The state-space form of an ARIMA model (Harvey's, as R's arima): r = max(p, q + 1) ARMA states and d differencing
 * states; Pn is the stationary covariance of the ARMA part and kappa on the differencing states. Equivalent to R's
 * `makeARIMA()`. `delta` is the differencing polynomial as R's Delta (d = 1: [1]; d = 2: [2, -1]).
 *
 * @example
 * ```ts
 * makeArima([0.6], [0.3], []).Pn; // [[2.2656, 0.3], [0.3, 0.09]]
 * ```
 *
 * @throws RangeError for a non-stationary AR part, missing coefficients or an unknown ssInit.
 * @param phi Autoregressive coefficients.
 * @param theta Moving-average coefficients.
 * @param delta Differencing polynomial coefficients.
 * @param options See {@link MakeArimaOptions}; includes the state initialization method and diffuse variance.
 * @category Time series
 */
export declare function makeArima(phi: readonly number[], theta: readonly number[], delta: readonly number[], options?: MakeArimaOptions): StateSpaceModel;
