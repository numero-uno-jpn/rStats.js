/**
 * Error type of an ETS model: additive ("A") or multiplicative ("M").
 *
 * @category Time series
 */
export type EtsError = "A" | "M";
/**
 * Trend type of an ETS model: none ("N"), additive ("A") or multiplicative ("M").
 *
 * @category Time series
 */
export type EtsTrend = "N" | "A" | "M";
/**
 * Seasonal type of an ETS model: none ("N"), additive ("A") or multiplicative ("M").
 *
 * @category Time series
 */
export type EtsSeason = "N" | "A" | "M";
/**
 * A fully specified ETS model.
 *
 * @category Time series
 */
export interface EtsSpec {
    /** The type of the error. */
    error: EtsError;
    /** The type of the trend. */
    trend: EtsTrend;
    /** Whether the trend is damped. */
    damped: boolean;
    /** The type of the seasonal component. */
    season: EtsSeason;
    /** The seasonal period (1 without a seasonal component). */
    m: number;
}
/**
 * Parameters and initial states in R's order: alpha, beta, gamma, phi, l, b, s0 .. s_{m-2} (s0 the most recent).
 *
 * @category Time series
 */
export interface EtsParameters {
    /** The level smoothing parameter. */
    alpha: number;
    /** The trend smoothing parameter (with a trend). */
    beta?: number;
    /** The seasonal smoothing parameter (with a seasonal component). */
    gamma?: number;
    /** The damping parameter (with a damped trend). */
    phi?: number;
    /** The initial level. */
    l: number;
    /** The initial trend (with a trend). */
    b?: number;
    /** The initial seasonal states (with a seasonal component), the most recent first. */
    s?: number[];
}
interface FilterOut {
    e: number[];
    mu: number[];
    states: number[][];
    lik: number;
    sse: number;
}
/** The filter of table 2.3 given the parameters and initial states (states rows 0..n: l, b, s1..sm). */
export declare function etsFilter(y: readonly number[], spec: EtsSpec, par: EtsParameters): FilterOut;
/** The admissible region (Hyndman et al. 2008, ch. 10): the discount matrix F - g w' of the linear model is stable. */
export declare function admissible(spec: EtsSpec, al: number, be: number, ga: number, ph: number): boolean;
interface FitOut {
    spec: EtsSpec;
    par: EtsParameters;
    filter: FilterOut;
    nParams: number;
}
/**
 * Fits one model by minimising lik (= -2 loglik) within the usual bounds and the admissible region. `bounds: "simple"`
 * is forecast's initial = "simple" (its own Holt-Winters filter, log 91): alpha, beta* = beta / alpha and gamma in
 * [0, 1], no admissibility check. `rough`: without the last polish and the slow start, for a fit that only gives a start.
 */
export declare function fitModel(y: readonly number[], spec: EtsSpec, fixed?: Partial<Record<"alpha" | "beta" | "gamma" | "phi", number>>, fixedInit?: {
    l: number;
    b?: number;
    s?: number[];
}, optCrit?: "lik" | "mse", bounds?: "usual" | "simple", start?: Partial<Record<"alpha" | "beta" | "gamma" | "phi", number>>, rough?: boolean): FitOut | null;
/**
 * Options of {@link ets}.
 *
 * @category Time series
 */
export interface EtsOptions {
    /** The seasonal period. Default 1. */
    frequency?: number;
    /** Three letters (error, trend, season) of A, M, N and Z (chosen); default "ZZZ". */
    model?: string;
    /** true / false, or undefined to try both (for a trend given by its letter too, as R's). */
    damped?: boolean;
    /** A fixed value of the level smoothing parameter. Estimated when undefined. */
    alpha?: number;
    /** A fixed value of the trend smoothing parameter. Estimated when undefined. */
    beta?: number;
    /** A fixed value of the seasonal smoothing parameter. Estimated when undefined. */
    gamma?: number;
    /** A fixed value of the damping parameter. Estimated when undefined. */
    phi?: number;
    /** Consider only additive models when a letter is "Z". Default `false`. */
    additiveOnly?: boolean;
    /** Consider a multiplicative trend when the trend letter is "Z". Default `false`. */
    allowMultiplicativeTrend?: boolean;
    /** Skip the models with a multiplicative component and additive errors, and the M,M,A combination. Default `true`. */
    restrict?: boolean;
    /** The information criterion used to choose among models. Default `"aicc"`. */
    ic?: "aicc" | "aic" | "bic";
    /** A Box-Cox lambda. Default: no transformation. */
    lambda?: number;
    /** Adjust the back-transformed values for bias (with `lambda`). Default `false`. */
    biasadj?: boolean;
    /** The number of horizons averaged in `amse`. Default 3. */
    nmse?: number;
    /** The estimation criterion: the likelihood (default) or the mean squared one-step error. */
    optCrit?: "lik" | "mse";
}
/**
 * Result of {@link ets}.
 *
 * @category Time series
 */
export interface EtsResult {
    /** The model that was fitted. */
    spec: EtsSpec;
    /** "ETS(M,Ad,M)" etc. */
    method: string;
    /** The estimated parameters and initial states. */
    par: EtsParameters;
    /** Number of estimated parameters (smoothing parameters and initial states). */
    nParams: number;
    /** The log-likelihood (NaN for the simple fits of very short series). */
    loglik: number;
    /** Akaike's information criterion. */
    aic: number;
    /** The Bayesian information criterion. */
    bic: number;
    /** The corrected Akaike criterion. */
    aicc: number;
    /** The variance of the errors: the sum of squared errors over (the observed values less `nParams`). */
    sigma2: number;
    /** The mean squared one-step error. */
    mse: number;
    /** The average over horizons 1..nmse of the mean squared h-step error. */
    amse: number;
    /** The one-step fitted values on the original scale. */
    fitted: number[];
    /** The one-step errors (relative errors with multiplicative errors). */
    residuals: number[];
    /** The states: one row per time 0..n, with the level, the trend (if any) and the seasonal states. */
    states: number[][];
    /** The series. */
    x: number[];
    /** The Box-Cox lambda used, or null for none. */
    lambda: number | null;
    /** Whether the back-transformation was bias-adjusted. */
    biasadj: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /** The fit of the standardised series (x - sh) / c: `forecastEts` forecasts from it. R has no such element. */
    scaledFit?: EtsScaledFit;
}
/**
 * The fit of the standardised series (x - sh) / c of an ets fit (its field `scaledFit`).
 *
 * @category Time series
 */
export interface EtsScaledFit {
    /** The fit of the standardised series. */
    fit: EtsResult;
    /** The scale c. */
    c: number;
    /** The shift sh. */
    sh: number;
}
/**
 * Exponential smoothing state space model (forecast's `ets()`): one model, or the smallest information criterion
 * among the allowed models for the letters given as "Z". The parameters are estimated to the optimum of the
 * likelihood within the usual bounds and the admissible region (R's optimiser can stop earlier). As R's, a constant
 * series without missing values and with no model given is simple exponential smoothing (method "Simple exponential
 * smoothing", alpha 0.99999, the criteria NaN), and fixed smoothing parameters outside the usual bounds are an error
 * whether the model has the component or not. Missing values are skipped by the filter (the states move on without a
 * correction); the log-likelihood counts them as R's: n is the length of the series, and for multiplicative errors
 * log|mu| at the missing times is included.
 * Equivalent to `forecast::ets()` in R.
 *
 * @category Time series
 * @param y Numeric time series; missing observations are represented by `NaN`.
 * @param options See {@link EtsOptions}.
 */
export declare function ets(y: readonly number[], options?: EtsOptions): EtsResult;
/** Fits a given model with given smoothing parameters and initial states (no estimation): for ses/holt/hw "simple". */
export declare function etsFixedInitial(y: readonly number[], spec: EtsSpec, init: {
    l: number;
    b?: number;
    s?: number[];
}, fixed?: Partial<Record<"alpha" | "beta" | "gamma" | "phi", number>>, optCrit?: "lik" | "mse", bounds?: "usual" | "simple"): EtsResult;
/** The fit at given parameters (no estimation; for checks against R's own estimates). */
export declare function etsAt(y: readonly number[], spec: EtsSpec, par: EtsParameters, nParams: number): EtsResult;
/**
 * Result of {@link forecastEts}.
 *
 * @category Time series
 */
export interface EtsForecast {
    /** The point forecasts. */
    mean: number[];
    /** The lower limits: one row per horizon, one column per level. */
    lower: number[][];
    /** The upper limits: one row per horizon, one column per level. */
    upper: number[][];
    /** The confidence levels of the intervals, in percent. */
    level: number[];
    /** The name of the model, for example "ETS(M,Ad,M)". */
    method: string;
    /** The forecast variances, one per horizon (when they are analytic). */
    variance?: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. The forecasts
     * give none of their own (experiments/check134-C-log.md, 3).
     */
    warnings: string[];
}
/** Options for forecasts from an ETS model fit. */
interface ForecastEtsOptions {
    /** Number of future observations to forecast. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). */
    level?: readonly number[];
    /** Number of simulated paths used when analytic forecast variances are unavailable. */
    npaths?: number;
    /** Seed for reproducible simulation paths. */
    seed?: number;
    /** Whether to bias-adjust the inverse Box-Cox transformation of the point forecast. */
    biasadj?: boolean;
}
/**
 * Point forecasts and prediction intervals from an {@link ets} fit (forecast's `forecast.ets()`): the analytic
 * variances of classes 1 and 2, the exact moments of class 3 (MNM, MAM, MAdM), and simulation otherwise (npaths
 * paths with rStats.js's R-compatible generator, seeded by `seed`: the same draws as R after `set.seed(seed)`, and
 * the intervals the type 8 quantiles of the paths, as forecast). Two departures from R's forecast.ets (the
 * model's formulas are used): damped class 3 forecasts use l + phi b at h = 1, and ANA / MNA put the seasonal term
 * of c_j at j mod m = 0.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @param fit Fitted exponential-smoothing model returned by {@link ets}.
 * @param options Forecast horizon, interval levels, simulation count and seed, and Box-Cox bias adjustment.
 * @category Time series
 */
export declare function forecastEts(fit: EtsResult, options?: ForecastEtsOptions): EtsForecast;
export {};
