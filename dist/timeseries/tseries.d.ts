import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * A test result of the tseries functions.
 *
 * @category Time series
 */
export interface TseriesTest extends DataUsageResult {
    /** The test statistic. */
    statistic: number;
    /** The parameter of the test: a lag order, or the degrees of freedom (two for an F test; empty for the runs test). */
    parameter: number | number[];
    /** The p-value. */
    pValue: number;
    /** The name of the test. */
    method: string;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /** The alternative, when one other than the default was asked ("explosive"; "less" or "greater" of runsTest). */
    alternative?: "explosive" | "less" | "greater";
}
/** Options of {@link adfTest}. */
interface AdfTestOptions {
    /** Alternative hypothesis: stationary (default) or explosive. */
    alternative?: "stationary" | "explosive";
    /** Number of lagged differences; defaults to trunc((n - 1)^(1/3)). */
    k?: number;
}
/** Options of {@link kpssTest}. */
interface KpssTestOptions {
    /** Null hypothesis: level stationarity (default) or trend stationarity. */
    null?: "Level" | "Trend";
    /** Use the short truncation-lag rule. Default true. */
    lshort?: boolean;
}
/** Options of {@link ppTest}. */
interface PpTestOptions {
    /** Alternative hypothesis: stationary (default) or explosive. */
    alternative?: "stationary" | "explosive";
    /** Phillips-Perron statistic: Z(alpha) (default) or Z(t_alpha). */
    type?: "Z(alpha)" | "Z(t_alpha)";
    /** Use the short truncation-lag rule. Default true.
   */
    lshort?: boolean;
}
/**
 * The augmented Dickey-Fuller test (tseries' `adf.test()`): Delta y_t on 1, t, y_{t-1} and k lagged differences
 * (default k = trunc((n - 1)^(1/3))), the t value of y_{t-1}; p from Fuller's tau_tau table at n - 1 (clamped to
 * [0.01, 0.99]); "explosive" gives 1 - p.
 * Equivalent to `tseries::adf.test()` in R.
 *
 * @param x Numeric observations of the time series.
 * @param options See {@link AdfTestOptions}.
 * @category Time series
 */
export declare function adfTest(x: readonly number[], options?: AdfTestOptions): TseriesTest;
/**
 * The KPSS test (tseries' `kpss.test()`): the null "Level" or "Trend", truncation lag trunc(4 (n/100)^0.25) (`lshort`)
 * or trunc(12 (n/100)^0.25); p interpolated in the KPSS table (clamped to [0.01, 0.10]).
 * Equivalent to `tseries::kpss.test()` in R. A constant series gives NaN.
 *
 * @param x Numeric observations of the time series.
 * @param options See {@link KpssTestOptions}.
 * @category Time series
 */
export declare function kpssTest(x: readonly number[], options?: KpssTestOptions): TseriesTest;
/**
 * The Phillips-Perron test (tseries' `pp.test()`): y_t on 1, t, y_{t-1}; Phillips and Perron's closed forms with
 * det(X'X) (log 8), type "Z(alpha)" (default, as R) or "Z(t_alpha)", truncation lag trunc(4 (n/100)^0.25) (`lshort`)
 * or trunc(12 (n/100)^0.25); p from Fuller's n(rho - 1) or tau_tau table at n - 1; "explosive" gives 1 - p. One missing
 * value at the end is accepted, as tseries': its regression row is left out and n is the length (1.47.0); other
 * missing values are an error, as R's.
 * Equivalent to `tseries::pp.test()` in R.
 *
 * @param x Numeric observations of the time series.
 * @param options See {@link PpTestOptions}.
 * @category Time series
 */
export declare function ppTest(x: readonly number[], options?: PpTestOptions): TseriesTest;
/** Options of {@link poTest}. */
interface PoTestOptions {
    /** Include an intercept when regressing the first series on the remaining series. Default true. */
    demean?: boolean;
    /** Use the short lag-truncation rule (division by 100); false uses division by 30. Default true. */
    lshort?: boolean;
}
/** Options of {@link terasvirtaTest}. */
interface TerasvirtaTestOptions {
    /** Number of autoregressive lags. Default 1. */
    lag?: number;
    /** Reference distribution for the test statistic: chi-squared (default) or F. */
    type?: "Chisq" | "F";
    /** Center and scale the series before constructing lag products. Default true.
   */
    scale?: boolean;
}
/**
 * The Phillips-Ouliaris cointegration test (tseries' `po.test()`): x has 2 to 6 columns (variables) as rows of
 * observations; u = the residuals of the first column on the others (with an intercept when `demean`, default),
 * Z = (n - 1)(rho - 1) - (lambda^2 - s^2) / (2 sum u_{t-1}^2 / (n - 1)^2) from u_t on u_{t-1}; lag trunc((n - 1)/100)
 * (`lshort`) or trunc((n - 1)/30); p from Table Ib / Ia (clamped to [0.01, 0.15]).
 * Equivalent to `tseries::po.test()` in R.
 *
 * @param x Multivariate time series as a matrix of observations by variables (2 to 6 columns).
 * @param options See {@link PoTestOptions}.
 * @category Time series
 */
export declare function poTest(x: readonly (readonly number[])[], options?: PoTestOptions): TseriesTest;
/**
 * The Jarque-Bera test for normality (tseries' `jarque.bera.test()`): n (S^2/6 + (K - 3)^2/24) with the moments over n,
 * chi-squared with 2 df.
 * Equivalent to `tseries::jarque.bera.test()` in R.
 *
 * @param x Numeric time-series observations to test for normality.
 * @category Time series
 */
export declare function jarqueBeraTest(x: readonly number[]): TseriesTest;
/**
 * The Wald-Wolfowitz runs test (tseries' `runs.test()`) of a two-valued sequence: z = (R - mean) / sd with mean 1 +
 * 2 n1 n2 / n and variance 2 n1 n2 (2 n1 n2 - n) / (n^2 (n - 1)), normal p for "two.sided" (default), "less" or
 * "greater".
 * Equivalent to `tseries::runs.test()` in R. A missing value is an error, as R.
 *
 * @param x Two-valued sequence (boolean, numeric, or string labels) whose runs are counted.
 * @param options Select the alternative hypothesis: two-sided (default), less, or greater.
 * @category Time series
 */
export declare function runsTest(x: readonly (boolean | number | string)[], options?: {
    alternative?: "two.sided" | "less" | "greater";
}): TseriesTest;
/**
 * Teraesvirta's neural network test for neglected nonlinearity (tseries' `terasvirta.test()`): y_t on 1 and its lags,
 * then also on the second and third order products of the lags; Chisq = n log(SSR0 / SSR1) (n the series length) or
 * F on (df, n - 2 lag - 1 - df), the residual degrees of freedom of the larger regression (tseries takes n - lag - df).
 * The series is standardised when `scale` (default).
 * Equivalent to `tseries::terasvirta.test()` in R. A lag below 1 is an error and a constant series gives NaN, as R.
 *
 * @param x Numeric univariate time series.
 * @param options See {@link TerasvirtaTestOptions}.
 * @category Time series
 */
export declare function terasvirtaTest(x: readonly number[], options?: TerasvirtaTestOptions): TseriesTest;
/**
 * Options for White's neural-network test of neglected nonlinearity.
 */
interface WhiteTestOptions {
    /** Number of autoregressive lags included in the null model. */
    lag?: number;
    /** Number of principal components of the hidden-unit outputs retained in the auxiliary model. */
    qstar?: number;
    /** Number of logistic hidden units generated for the auxiliary model. */
    q?: number;
    /** Width of the uniform interval used to initialize hidden-unit weights. */
    range?: number;
    /** Reference statistic: chi-squared or F. */
    type?: "Chisq" | "F";
    /** Whether the input series is centered and standardized before constructing the test. */
    scale?: boolean;
    /** Optional seed for reproducible hidden-unit weights. */
    seed?: number;
}
/**
 * White's neural network test for neglected nonlinearity (tseries' `white.test()`): q logistic hidden units with
 * weights runif((lag + 1) q, -range/2, range/2) (by columns, the first row on the constant), their principal components
 * 2..qstar + 1 (standardised), then the statistic as {@link terasvirtaTest} (log 15). The weights come from rStats.js's
 * R-compatible generator: with `seed` (R's `set.seed`) the value equals R's; without, the current stream is used.
 * Equivalent to `tseries::white.test()` in R.
 *
 * @param x Time-series observations tested for neglected nonlinear structure.
 * @param options Lag order, hidden-unit and principal-component counts, weight initialization range, statistic type, scaling, and optional random seed.
 * @category Time series
 */
export declare function whiteTest(x: readonly number[], options?: WhiteTestOptions): TseriesTest;
export {};
