import type { ArimaResult } from "./arima.js";
import { type EtsResult } from "./ets.js";
import { type ForecastArimaResult } from "./forecastArima.js";
import { type HoltWintersResult } from "./holtWinters.js";
import { type ArResult } from "./statsTs.js";
import { type MstlResult } from "./stl.js";
/**
 * Result of {@link stlm}.
 *
 * @category Time series
 */
export interface StlmResult {
    /** The kind of result, always `"stlm"`. */
    kind: "stlm";
    /** The decomposition of the (Box-Cox transformed) series. */
    stl: MstlResult;
    /** The model of the seasonally adjusted series. */
    model: EtsResult | ForecastArimaResult;
    /** The seasonally adjusted series (transformed scale). */
    adjusted: number[];
    /**
     * The in-sample fit on the original scale; with `biasadj` (and a lambda), bias-adjusted with the variance of the
     * observed residuals, as R's (whose fitted values are all NA when a value is missing).
     */
    fitted: number[];
    /**
     * The residuals of the model of the seasonally adjusted series, as R's `residuals()`: on the Box-Cox scale when a
     * lambda is given, and relative errors for an ets model with multiplicative errors.
     */
    residuals: number[];
    /** The seasonal period. */
    frequency: number;
    /** The Box-Cox lambda used, or null for none. */
    lambda: number | null;
    /** Whether the back-transformation was bias-adjusted. */
    biasadj: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the decomposition and the model. */
    warnings: string[];
}
/**
 * A forecast of {@link forecast}.
 *
 * @category Time series
 */
export interface ForecastOutput {
    /** The point forecasts. */
    mean: number[];
    /** The lower limits: one row per horizon, one column per level. */
    lower: number[][];
    /** The upper limits: one row per horizon, one column per level. */
    upper: number[][];
    /** The confidence levels of the intervals, in percent. */
    level: number[];
    /** The name of the model. */
    method: string;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit given, or of the one
     * made from a series (ets's or stlm's). The forecasts give none of their own (experiments/check134-C-log.md, 3).
     */
    warnings: string[];
}
/**
 * Options for an STL decomposition with a fitted model for the seasonally adjusted series.
 * @category Time series
 */
interface StlmOptions {
    /** Seasonal period of the input series; must exceed 1. */
    frequency: number;
    /** Model used for the seasonally adjusted series. */
    method?: "ets" | "arima";
    /** ETS model specification when `method` is `ets`. */
    etsModel?: string;
    /** Seasonal smoothing window, or `"periodic"` for a fixed seasonal pattern. */
    sWindow?: number | "periodic";
    /** Whether robust STL decomposition is used. */
    robust?: boolean;
    /** Box-Cox transformation parameter; omitted means no transformation. */
    lambda?: number;
    /** Whether to apply bias adjustment when back-transforming fitted values. */
    biasadj?: boolean;
}
/**
 * STL decomposition with a model of the seasonally adjusted series (forecast's `stlm()`): mstl of the series (Box-Cox
 * transformed with `lambda`), then `ets(adjusted, etsModel)` (default "ZZN") or, with `method: "arima"`,
 * `auto.arima(adjusted, seasonal = FALSE)` (log 93: R's model has no seasonal part). A frequency of 1 or below, or a
 * series of two periods or less, is an error (as R's). An `etsModel` whose third letter is not "N" is made non-seasonal
 * with forecast's warning ("AAA" is fitted as "AAN").
 * Equivalent to `forecast::stlm()` in R.
 *
 * @param y Seasonal time-series observations to decompose and model.
 * @param options Seasonal period and STL, ETS/ARIMA, and Box-Cox settings.
 * @category Time series
 */
export declare function stlm(y: readonly number[], options: StlmOptions): StlmResult;
/** Options of {@link forecastStlm}. */
interface ForecastStlmOptions {
    /** Number of future observations to forecast. Default twice the fitted seasonal period. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
}
/**
 * Forecasts from an {@link stlm} fit (forecast's `forecast.stlm()`): the model's forecasts of the seasonally adjusted
 * series plus the last cycle of the seasonal component, back-transformed with the fit's lambda.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @param fit An STL decomposition with a fitted seasonal-adjusted model, returned by {@link stlm}.
 * @param options See {@link ForecastStlmOptions}.
 * @category Time series
 */
export declare function forecastStlm(fit: StlmResult, options?: ForecastStlmOptions): ForecastOutput;
/** Options of {@link forecast}. */
interface ForecastOptions {
    /** Number of future observations to forecast. Defaults to twice the seasonal period, or 10 for non-seasonal data. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). Default [80, 95]. */
    level?: readonly number[];
    /** Seasonal period when the input is a raw series. Default 1.
   */
    frequency?: number;
}
/**
 * Forecasts from a series or a fitted model (forecast's `forecast()`):
 * - a series (`frequency` in the options): ets, or stlf when the period is 13 or more and the series is longer than
 *   two periods (forecast's help; log 93), and {@link meanf} for a series of at most three values (as R's);
 * - an {@link ets} fit, a {@link forecastArima} / {@link autoArima} fit, a stats {@link arima} fit (with its MLE
 *   innovations variance), an {@link stlm} fit, a {@link holtWinters} fit (stats' prediction intervals) or an
 *   {@link ar} fit (normal intervals from the prediction standard errors).
 * `h` defaults to twice the period for seasonal data, else 10.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @param object Numeric time series or a supported fitted time-series model.
 * @param options See {@link ForecastOptions}.
 * @category Time series
 */
export declare function forecast(object: readonly number[] | EtsResult | ForecastArimaResult | ArimaResult | StlmResult | HoltWintersResult | ArResult, options?: ForecastOptions): ForecastOutput;
export {};
