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
 * STL decomposition with a model of the seasonally adjusted series (forecast's `stlm()`): mstl of the series (Box-Cox
 * transformed with `lambda`), then `ets(adjusted, etsModel)` (default "ZZN") or, with `method: "arima"`,
 * `auto.arima(adjusted, seasonal = FALSE)` (log 93: R's model has no seasonal part). A frequency of 1 or below, or a
 * series of two periods or less, is an error (as R's).
 * Equivalent to `forecast::stlm()` in R.
 *
 * @category Time series
 */
export declare function stlm(y: readonly number[], options: {
    frequency: number;
    method?: "ets" | "arima";
    etsModel?: string;
    sWindow?: number | "periodic";
    robust?: boolean;
    lambda?: number;
    biasadj?: boolean;
}): StlmResult;
/**
 * Forecasts from an {@link stlm} fit (forecast's `forecast.stlm()`): the model's forecasts of the seasonally adjusted
 * series plus the last cycle of the seasonal component, back-transformed with the fit's lambda.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @category Time series
 */
export declare function forecastStlm(fit: StlmResult, options?: {
    h?: number;
    level?: readonly number[];
}): ForecastOutput;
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
 * @category Time series
 */
export declare function forecast(object: readonly number[] | EtsResult | ForecastArimaResult | ArimaResult | StlmResult | HoltWintersResult | ArResult, options?: {
    h?: number;
    level?: readonly number[];
    frequency?: number;
}): ForecastOutput;
