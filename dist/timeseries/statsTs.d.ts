import { type ArimaResult } from "./arima.js";
/**
 * Linear filtering of a series (stats' `filter()`): convolution, y_i = sum_j f_j x_{i + o - (j - 1)} with o = 0 for
 * `sides: 1` and floor(p / 2) for `sides: 2` (NaN where an index falls outside, or wrapped with `circular`), or
 * recursive, y_i = x_i + sum_j f_j y_{i - j} with `init` (the most recent value first, as R).
 * Equivalent to R's `filter()`.
 *
 * @category Time series
 */
export declare function tsFilter(x: readonly number[], f: readonly number[], options?: {
    method?: "convolution" | "recursive";
    sides?: 1 | 2;
    circular?: boolean;
    init?: readonly number[];
}): number[];
/**
 * Box-Pierce or Ljung-Box test of white noise (stats' `Box.test()`): r_k the autocorrelations (mean removed, divided by
 * n), Q = n sum r_k^2 or n (n + 2) sum r_k^2 / (n - k), chi-squared on lag - fitdf degrees of freedom.
 * Equivalent to R's `Box.test()`. As R, `lag` is truncated toward zero, a negative lag is an error, and lag 0 or a lag of
 * n or more (one observation, too) gives a statistic and p-value of NaN (R's NA).
 *
 * @category Time series
 */
export declare function boxTest(x: readonly number[], options?: {
    lag?: number;
    type?: "Box-Pierce" | "Ljung-Box";
    fitdf?: number;
}): {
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
};
/**
 * The inverse of differencing (stats' `diffinv()`): the cumulative sums at the given lag, repeated `differences`
 * times, starting from `xi` (zeros by default).
 * Equivalent to R's `diffinv()`. As R, a lag or a number of differences below 1 is an error.
 *
 * @category Time series
 */
export declare function diffinv(x: readonly number[], options?: {
    lag?: number;
    differences?: number;
    xi?: readonly number[];
}): number[];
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
 * of the first observation in the cycle; `figure` starts at that position, as R's.
 * Equivalent to R's `decompose()`.
 *
 * @category Time series
 */
export declare function decompose(x: readonly number[], options: {
    frequency: number;
    type?: "additive" | "multiplicative";
    filter?: readonly number[];
}): DecomposeResult;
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
/**
 * Fits an autoregressive model with the order chosen by AIC (stats' `ar()`): Yule-Walker (default), Burg, OLS or MLE
 * (arima0 for each order; OLS and MLE with `aic: false` fit the order `orderMax` alone). As R's, a given `orderMax` is truncated and
 * must be below the number of values, and OLS fits an intercept only with `demean`.
 * Equivalent to R's `ar()`.
 *
 * @category Time series
 */
export declare function ar(x: readonly number[], options?: {
    method?: "yule-walker" | "burg" | "ols" | "mle";
    orderMax?: number;
    aic?: boolean;
    demean?: boolean;
    varMethod?: 1 | 2;
}): ArResult;
/**
 * Predictions from an {@link ar} fit (stats' `predict.ar`): the AR recursion about the mean, se = sqrt(var.pred cumsum(psi^2)). Equivalent to R's `predict()`.
 *
 * @category Time series
 */
export declare function predictAr(fit: ArResult, nAhead?: number): {
    /** The point predictions. */
    pred: number[];
    /** Their standard errors. */
    se: number[];
};
/**
 * stats' `arima0()`: an ARIMA model by maximum likelihood of the differenced series (no diffuse prior; the mean with
 * `includeMean` when d + D = 0), with R's fast recursions once the prediction variance is within `delta` of its limit
 * (default 0.01, as R; a negative delta gives the exact likelihood, equal to arima's). Log 84, 87.
 * Equivalent to R's `arima0()`.
 *
 * @category Time series
 */
export declare function arima0(x: readonly number[], options?: {
    order?: readonly [number, number, number];
    seasonal?: readonly [number, number, number];
    frequency?: number;
    includeMean?: boolean;
    delta?: number;
}): ArimaResult;
