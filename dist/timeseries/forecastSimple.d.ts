import { type EtsResult } from "./ets.js";
/**
 * A forecast with intervals and the in-sample fit.
 *
 * @category Time series
 */
export interface SimpleForecast {
    /** The point forecasts. */
    mean: number[];
    /** The lower limits: one row per horizon, one column per level. */
    lower: number[][];
    /** The upper limits: one row per horizon, one column per level. */
    upper: number[][];
    /** The confidence levels of the intervals, in percent. */
    level: number[];
    /** The in-sample one-step fitted values. */
    fitted: number[];
    /** The residuals: the series minus the fitted values. */
    residuals: number[];
    /** The name of the method. */
    method: string;
    /** The ets model behind ses / holt / hw / stlf. */
    model?: EtsResult;
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the ets fit behind it. */
    warnings: string[];
}
/**
 * Forecasts by the mean (forecast's `meanf()`): intervals mean +- qt(level, n - 1) sd(y) sqrt(1 + 1/n). A horizon `h`
 * below 1 is an error (as R's) and a fractional one is truncated.
 * Equivalent to `forecast::meanf()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link SimpleForecastOptions}.
 *
 * @category Time series
 */
export declare function meanf(y: readonly number[], options?: SimpleForecastOptions): SimpleForecast;
/** Options of {@link rwf}. */
interface RwfOptions {
    /** Number of future observations to forecast. Default 10. */
    h?: number;
    /** Include a drift estimated from the observed steps. Default false. */
    drift?: boolean;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
    /** Seasonal lag used to find the previous value. Default 1. */
    lag?: number;
}
/** Options of {@link ses}. */
interface SesOptions {
    /** Number of future observations to forecast. Default 10. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
    /** Initialization method: optimize the initial level (default) or start it at the first observation. */
    initial?: "optimal" | "simple";
    /** Fixed smoothing parameter; estimated when omitted. */
    alpha?: number;
}
/** Options of {@link croston}. */
interface CrostonOptions {
    /** Number of future observations to forecast. Default 10. */
    h?: number;
    /** Smoothing parameter for non-zero demand sizes and inter-demand intervals. Default 0.1. */
    alpha?: number;
    /** Forecast variant: "croston" (default), bias-adjusted "sba", or "sbj". */
    type?: "croston" | "sba" | "sbj";
}
/** Options of {@link snaive}. */
interface SnaiveOptions {
    /** Seasonal period; required. */
    frequency: number;
    /** Number of future observations to forecast. Default twice the seasonal period. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
}
/** Options of {@link stlf}. */
interface StlfOptions {
    /** Seasonal period; must exceed 1. */
    frequency: number;
    /** Number of future observations to forecast. Default twice the seasonal period. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
}
/** Options of {@link meanf} and {@link naive}. */
interface SimpleForecastOptions {
    /** Number of future observations to forecast. Default 10. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95].
   *
   */
    level?: readonly number[];
}
/**
 * Random walk forecasts (forecast's `rwf()`), with a drift (y_n - y_1)/(n - 1) when `drift`. sigma = sqrt(mean(res^2))
 * without a drift, sd(res) with one; se_h = sigma sqrt(h) or sigma sqrt(h (1 + h/(n - 1))). The forecasts start from
 * the last observed value (of the same season for a `lag` above 1), as R's for a series that ends in missing values; a
 * horizon `h` below 1 is an error (as R's) and a fractional one is truncated.
 * Equivalent to `forecast::rwf()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link RwfOptions}.
 * @category Time series
 */
export declare function rwf(y: readonly number[], options?: RwfOptions): SimpleForecast;
/**
 * Naive forecasts (forecast's `naive()`): {@link rwf} without a drift. Equivalent to `forecast::naive()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link SimpleForecastOptions}.
 *
 * @category Time series
 */
export declare function naive(y: readonly number[], options?: SimpleForecastOptions): SimpleForecast;
/**
 * Seasonal naive forecasts (forecast's `snaive()`): y_{n - m + ...}, se_h = sigma sqrt(floor((h - 1)/m) + 1). The
 * `frequency` is required and must be at least 1 (R takes the series' and, below 1, warns and returns NA).
 * Equivalent to `forecast::snaive()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link SnaiveOptions}.
 *
 * @category Time series
 */
export declare function snaive(y: readonly number[], options: SnaiveOptions): SimpleForecast;
/**
 * Simple exponential smoothing (forecast's `ses()`): ets(y, "ANN"), or with `initial: "simple"` the level started at
 * y_1 and alpha minimising the one-step SSE.
 * Equivalent to `forecast::ses()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link SesOptions}.
 *
 * @category Time series
 */
export declare function ses(y: readonly number[], options?: SesOptions): SimpleForecast;
/** Options for Holt's linear-trend forecasting method. */
interface HoltOptions {
    /** Number of future observations to forecast. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). */
    level?: readonly number[];
    /** Whether to damp the trend component. */
    damped?: boolean;
    /** Whether to use an exponential rather than additive trend. */
    exponential?: boolean;
    /** Optimal or simple initialization of the level and trend states. */
    initial?: "optimal" | "simple";
}
/**
 * Holt's linear trend method (forecast's `holt()`): ets AAN (AAdN damped, MMN exponential); `initial: "simple"`
 * starts at l = y_1, b = y_2 - y_1 (from the first two observed values where one of them is missing; not with `damped`,
 * which takes the optimal start with a warning, as R).
 * Equivalent to `forecast::holt()` in R.
 *
 * @param y Time-series observations used to estimate the level and trend components.
 * @param options Forecast horizon, interval levels, trend damping, trend form, and initialization method.
 * @category Time series
 */
export declare function holt(y: readonly number[], options?: HoltOptions): SimpleForecast;
/**
 * Options for Holt-Winters seasonal forecasting.
 */
interface HwOptions {
    /** Seasonal period of the observed series. */
    frequency: number;
    /** Number of future observations to forecast. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). */
    level?: readonly number[];
    /** Additive or multiplicative seasonal component. */
    seasonal?: "additive" | "multiplicative";
    /** Whether to damp the trend component. */
    damped?: boolean;
    /** Optimal or simple initialization of the level, trend, and seasonal states. */
    initial?: "optimal" | "simple";
}
/**
 * Holt-Winters seasonal method (forecast's `hw()`): ets AAA or MAM (damped: AAdA, MAdM); `initial: "simple"` starts at
 * l = mean(y[1:m]), b = (mean(y[m+1:2m]) - mean(y[1:m]))/m, s = y[1:m] - l (or / l).
 * Equivalent to `forecast::hw()` in R.
 *
 * @param y Seasonal time-series observations used to estimate the level, trend, and seasonal components.
 * @param options Seasonal period, forecast horizon, interval levels, seasonal form, trend damping, and initialization method.
 * @category Time series
 */
export declare function hw(y: readonly number[], options: HwOptions): SimpleForecast;
/** Options of {@link thetaf}. */
interface ThetafOptions {
    /** Seasonal period. Default 1 (non-seasonal). */
    frequency?: number;
    /** Number of future observations to forecast. Defaults to twice the period when seasonal, otherwise 10. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
}
/** Options of {@link tslm}. */
interface TslmOptions {
    /** Seasonal period. Default 1. */
    frequency?: number;
    /** Include a linear time trend. Default true. */
    trend?: boolean;
    /** Include seasonal indicator variables when frequency exceeds 1. Default true for seasonal data.
   */
    season?: boolean;
}
/**
 * The theta method (forecast's `thetaf()`): a seasonality test |r_m| > qnorm(0.95) sqrt((1 + 2 sum_{i<m} r_i^2)/n), a
 * multiplicative decompose when seasonal (additive, with a warning, where a value is 0 or below: R divides by seasonal
 * factors that mean nothing there), ses by MSE, mean = ses mean + b/2 (h - 1 + 1/alpha - (1 - alpha)^n / alpha) with b the slope of lm(y ~ t), reseasonalised. Departs from R when seasonal: the interval bounds are reseasonalised
 * (R adds the adjusted-scale width to the reseasonalised mean) and the residuals are y - fitted (R's are on the
 * adjusted scale); the user's decision, log 91-92. Missing values are accepted without a seasonal period (ets skips them,
 * the slope leaves them out, with R's warning "n missing values deleted"; 1.47.0), an error with one, as R's.
 * Equivalent to `forecast::thetaf()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link ThetafOptions}.
 * @category Time series
 */
export declare function thetaf(y: readonly number[], options?: ThetafOptions): SimpleForecast;
/**
 * Croston's method for intermittent demand (forecast's `croston()`): SES with alpha on the non-zero demands and on the
 * intervals between them (counted from time 0), each started at its first value; forecast k z / p with k = 1 (croston),
 * 1 - alpha/2 (sba) or 1 - alpha/(2 - alpha) (sbj). No intervals. The forecast is that of the state after the last
 * observation, and the fitted values are missing (NaN) up to and including the first demand, before the smoothing
 * starts, as forecast 9.1.0 (9.0.2 forecast from the state before the last observation and fitted 0 before the
 * first demand).
 * Equivalent to `forecast::croston()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link CrostonOptions}.
 *
 * @category Time series
 */
export declare function croston(y: readonly number[], options?: CrostonOptions): {
    /** The point forecast, the same value for every horizon. */
    mean: number[];
    /** The in-sample fitted values (NaN up to and including the first demand). */
    fitted: number[];
    /** The name of the method. */
    method: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
};
/**
 * STL + ETS forecasts (forecast's `stlf()`): mstl(y), forecast(ets(seasonally adjusted, "ZZN")), plus the last cycle of
 * the seasonal component repeated. A frequency of 1 or below, or a series of two periods or less, is an error (as R's).
 * Missing values, as R's: the seasonally adjusted series is interpolated ({@link naInterp} with the series' frequency)
 * before the ETS fit; the fitted values and residuals stay missing there.
 * Equivalent to `forecast::stlf()` in R.
 *
 * @param y Numeric time-series observations.
 * @param options See {@link StlfOptions}.
 *
 * @category Time series
 */
export declare function stlf(y: readonly number[], options: StlfOptions): SimpleForecast;
/**
 * Result of {@link tslm}.
 *
 * @category Time series
 */
export interface TslmResult {
    /** The regression coefficients. */
    coefficients: number[];
    /** The names of the coefficients: "(Intercept)", "trend", "season2", ... */
    coefficientNames: string[];
    /** The fitted values. */
    fitted: number[];
    /** The residuals. */
    residuals: number[];
    /** Forecasts with t intervals from the regression. */
    forecast: (h: number, level?: readonly number[]) => {
        /** The point forecasts. */
        mean: number[];
        /** The lower limits: one row per horizon, one column per level. */
        lower: number[][];
        /** The upper limits: one row per horizon, one column per level. */
        upper: number[][];
        /** The confidence levels, in percent. */
        level: number[];
    };
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the regression. */
    warnings: string[];
}
/**
 * Linear regression on a trend (1..n) and seasonal dummies (forecast's `tslm(y ~ trend + season)`), the first season
 * the baseline. `season` defaults to true for a seasonal series (frequency above 1) and to false otherwise; `season:
 * true` with a frequency of 1 or below is an error, as R's ("Non-seasonal data can't be modelled using a seasonal
 * factor."). The frequency must be positive.
 * Equivalent to `forecast::tslm()` in R.
 *
 * @param y Numeric time-series observations; missing values are omitted from the regression fit.
 * @param options See {@link TslmOptions}.
 * @category Time series
 */
export declare function tslm(y: readonly number[], options?: TslmOptions): TslmResult;
export {};
