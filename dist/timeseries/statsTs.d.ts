import type { DataUsage } from "../internal/dataUsage.js";
import { type ArimaResult } from "./arima.js";
/** Options for linear filtering of a time series. */
interface TsFilterOptions {
    /** Filtering method: finite convolution or recursive filtering. */
    method?: "convolution" | "recursive";
    /** For convolution, 1 is one-sided and 2 is centered. */
    sides?: 1 | 2;
    /** Whether convolution wraps values around the ends of the series. */
    circular?: boolean;
    /** Initial past outputs for recursive filtering, most recent value first. */
    init?: readonly number[];
}
/**
 * Linear filtering of a series (stats' `filter()`): convolution, y_i = sum_j f_j x_{i + o - (j - 1)} with o = 0 for
 * `sides: 1` and floor(p / 2) for `sides: 2` (NaN where an index falls outside, or wrapped with `circular`), or
 * recursive, y_i = x_i + sum_j f_j y_{i - j} with `init` (the most recent value first, as R).
 * Equivalent to R's `filter()`.
 *
 * @param x Input time-series observations.
 * @param f Filter coefficients, applied in the order described by the selected filtering method.
 * @param options Convolution or recursive method, one-sided/centered alignment, circular boundaries, and recursive initial values.
 * @category Time series
 */
export declare function tsFilter(x: readonly number[], f: readonly number[], options?: TsFilterOptions): number[];
/** Options of {@link boxTest}. */
interface BoxTestOptions {
    /** Number of autocorrelation lags included. Default 1. */
    lag?: number;
    /** Test statistic: Box-Pierce (default) or Ljung-Box. */
    type?: "Box-Pierce" | "Ljung-Box";
    /** Degrees of freedom consumed by fitted model parameters. Default 0. */
    fitdf?: number;
}
/** Options of {@link decompose}. */
interface DecomposeOptions {
    /** Seasonal period; required and must exceed 1. */
    frequency: number;
    /** Decomposition type: additive (default) or multiplicative. */
    type?: "additive" | "multiplicative";
    /** Symmetric moving-average filter; defaults to the classical frequency-dependent filter.
   */
    filter?: readonly number[];
}
/**
 * Box-Pierce or Ljung-Box test of white noise (stats' `Box.test()`): r_k the autocorrelations (mean removed, divided by
 * n), Q = n sum r_k^2 or n (n + 2) sum r_k^2 / (n - k), chi-squared on lag - fitdf degrees of freedom.
 * Equivalent to R's `Box.test()`. As R, `lag` is truncated toward zero, a negative lag is an error, and lag 0 or a lag of
 * n or more (one observation, too) gives a statistic and p-value of NaN (R's NA). With `fitdf` equal to `lag` no degrees
 * of freedom are left and the p-value is 0 whatever the series, as R's: take a larger lag.
 *
 * @param x Numeric time-series observations.
 * @param options See {@link BoxTestOptions}.
 * @category Time series
 */
export declare function boxTest(x: readonly number[], options?: BoxTestOptions): {
    /** The test statistic Q. */
    statistic: number;
    /** The degrees of freedom of the chi-squared distribution (lag - fitdf). */
    parameter: number;
    /** The p-value. */
    pValue: number;
    /** The name of the test. */
    method: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/** Options of {@link diffinv}. */
interface DiffInvOptions {
    /** Lag of the differencing operation. Default 1. */
    lag?: number;
    /** Number of times differencing was applied. Default 1. */
    differences?: number;
    /** Initial values for the inverse operation; length must equal lag * differences. Default all zeros.
   */
    xi?: readonly number[];
}
/**
 * The inverse of differencing (stats' `diffinv()`): the cumulative sums at the given lag, repeated `differences`
 * times, starting from `xi` (zeros by default).
 * Equivalent to R's `diffinv()`. As R, a lag or a number of differences below 1 is an error.
 *
 * @param x Differenced time-series values.
 * @param options See {@link DiffInvOptions}.
 * @category Time series
 */
export declare function diffinv(x: readonly number[], options?: DiffInvOptions): number[];
/**
 * Result of {@link decompose}.
 *
 * @category Time series
 */
export interface DecomposeResult {
    /** The series. */
    x: number[];
    /** The seasonal component, the figure repeated over the series. */
    seasonal: number[];
    /** The trend, a moving average (NaN where the filter does not fit). */
    trend: number[];
    /** The remainder after removing the trend and the seasonal component. */
    random: number[];
    /** The seasonal figure: one value per position in the cycle. */
    figure: number[];
    /** The kind of decomposition. */
    type: "additive" | "multiplicative";
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Classical seasonal decomposition by moving averages (stats' `decompose()`). `start` is the position (1..frequency)
 * of the first observation in the cycle; `figure` starts at that position, as R's. Missing values at the start or the
 * end of the series are accepted, as R's (they propagate through the moving average and are left out of the figure's
 * means; 1.47.0); an internal one is R's error.
 * Equivalent to R's `decompose()`.
 *
 * @param x Numeric seasonal time series with at least two complete periods.
 * @param options See {@link DecomposeOptions}.
 * @category Time series
 */
export declare function decompose(x: readonly number[], options: DecomposeOptions): DecomposeResult;
/**
 * Result of {@link ar}.
 *
 * @category Time series
 */
export interface ArResult {
    /** The chosen order. */
    order: number;
    /** The coefficients of the autoregression, of length `order`. */
    ar: number[];
    /** The estimated variance of the prediction error (the innovations). */
    varPred: number;
    /** The mean subtracted from the series (0 without `demean`). */
    xMean: number;
    /** ar.ols's intercept (of the demeaned series). */
    xIntercept?: number;
    /** aic minus its minimum, for orders 0..orderMax. */
    aic: number[];
    /** The partial autocorrelations (Yule-Walker and Burg only). */
    partialacf?: number[];
    /** The residuals (NaN for the first `order` values). */
    residuals: number[];
    /** The name of the fitting method. */
    method: string;
    /** The largest order considered. */
    orderMax: number;
    /** The series (for predictions). */
    x: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): for "mle", those of the arima0 fits
     * of the orders.
     */
    warnings: string[];
    /** The variance of the innovations of the standardised series and its scale c (a fit far from unit scale): `predictAr` uses it. R has no such element. */
    arScale?: {
        varPred: number;
        c: number;
    };
}
/** Options for autoregressive model fitting. */
interface ArOptions {
    /** Estimation method: Yule-Walker, Burg, ordinary least squares, or maximum likelihood. */
    method?: "yule-walker" | "burg" | "ols" | "mle";
    /** Largest autoregressive order considered when selecting by AIC. */
    orderMax?: number;
    /** Whether to choose the order by AIC; false fits the maximum order. */
    aic?: boolean;
    /** Whether to subtract the sample mean before estimating autoregressive coefficients. */
    demean?: boolean;
    /** Autocovariance denominator convention used by Yule-Walker estimation. */
    varMethod?: 1 | 2;
}
/**
 * Fits an autoregressive model with the order chosen by AIC (stats' `ar()`): Yule-Walker (default), Burg, OLS or MLE
 * (arima0 for each order; OLS and MLE with `aic: false` fit the order `orderMax` alone). As R's, a given `orderMax` is truncated and
 * must be below the number of values, and OLS fits an intercept only with `demean`.
 * Equivalent to R's `ar()`.
 *
 * @param x Univariate time-series observations used to fit the autoregressive process.
 * @param options Estimation method, maximum candidate order, AIC selection, centering, and autocovariance convention.
 * @category Time series
 */
export declare function ar(x: readonly number[], options?: ArOptions): ArResult;
/**
 * Predictions from an {@link ar} fit (stats' `predict.ar`): the AR recursion about the mean, se = sqrt(var.pred cumsum(psi^2)). Equivalent to R's `predict()`.
 *
 * @param fit Result returned by {@link ar}.
 * @param nAhead Number of future observations to predict (default 1).
 * @category Time series
 */
export declare function predictAr(fit: ArResult, nAhead?: number): {
    /** The point predictions. */
    pred: number[];
    /** Their standard errors. */
    se: number[];
};
/** Options for the conditional-likelihood ARIMA fit. */
interface Arima0Options {
    /** Nonseasonal ARIMA orders [p, d, q]. */
    order?: readonly [number, number, number];
    /** Seasonal ARIMA orders [P, D, Q]. */
    seasonal?: readonly [number, number, number];
    /** Seasonal period of the time series. */
    frequency?: number;
    /** Whether to include a mean when no differencing is applied. */
    includeMean?: boolean;
    /** Prediction-variance convergence threshold; a negative value requests the exact likelihood. */
    delta?: number;
}
/**
 * stats' `arima0()`: an ARIMA model by maximum likelihood of the differenced series (no diffuse prior; the mean with
 * `includeMean` when d + D = 0), with R's fast recursions once the prediction variance is within `delta` of its limit
 * (default 0.01, as R; a negative delta gives the exact likelihood, equal to arima's). Log 84, 87.
 * Equivalent to R's `arima0()`.
 *
 * @param x Time-series observations; missing values trigger the exact-likelihood fallback when the fast recursion is requested.
 * @param options Nonseasonal and seasonal orders, seasonal period, mean inclusion, and the fast-recursion threshold.
 * @category Time series
 */
export declare function arima0(x: readonly number[], options?: Arima0Options): ArimaResult;
export {};
