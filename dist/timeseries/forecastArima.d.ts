import { type ArimaResult } from "./arima.js";
/**
 * The Box-Cox transformation: log(x) for lambda = 0, (sign(x) |x|^lambda - 1) / lambda otherwise. Equivalent to
 * `forecast::BoxCox()` in R.
 *
 * @category Time series
 */
export declare function boxCox(x: readonly number[], lambda: number): number[];
/**
 * The inverse Box-Cox transformation, with forecast's bias adjustment when `biasadj` is true (`fvar`, the forecast
 * variances on the transformed scale, is then required, as R's). Where lambda z + 1 < 0 the transformation is
 * sign-preserving for lambda > 0 and NaN for lambda < 0 (R's NA). The bias adjustment is
 * b (1 + fvar (1 - lambda) / (2 (lambda z + 1)^2)) for the back-transformed value b; it departs from R where
 * lambda z + 1 < 0: R's adjustment there divides by b^(2 lambda), whose sign (or NaN) is wrong.
 * Equivalent to `forecast::InvBoxCox()` in R.
 *
 * @category Time series
 */
export declare function invBoxCox(z: readonly number[], lambda: number, options?: {
    biasadj?: boolean;
    fvar?: number | readonly number[];
}): number[];
/**
 * Chooses the Box-Cox lambda by Guerrero's method (default) or the profile log-likelihood. Guerrero's search of data
 * that are not strictly positive (R's warning) starts at 0 at the lowest, as R's. A series of at most two
 * periods (missing values included) gives 1, as R's; `lower` above `upper` is an error (R's Guerrero search returns
 * a value there), as is a frequency of 0 or below.
 * Equivalent to `forecast::BoxCox.lambda()` in R.
 *
 * @category Time series
 */
export declare function boxCoxLambda(x: readonly number[], options?: {
    method?: "guerrero" | "loglik";
    lower?: number;
    upper?: number;
    frequency?: number;
}): number;
/**
 * Options of {@link forecastArima}.
 *
 * @category Time series
 */
export interface ForecastArimaOptions {
    /** The non-seasonal order (p, d, q). Default (0, 0, 0). */
    order?: readonly [number, number, number];
    /** The seasonal order (P, D, Q); ignored at a frequency of 1 or below, as forecast's. Default (0, 0, 0). */
    seasonal?: readonly [number, number, number];
    /** The seasonal period. Default 1. */
    frequency?: number;
    /** The external regressors, one array per column. */
    xreg?: readonly (readonly number[])[];
    /** The names of the regressors. Default "xreg" or "xreg1", "xreg2", ... */
    xregNames?: readonly string[];
    /** Include a mean (only without differencing). Default `true`. */
    includeMean?: boolean;
    /** Include a drift term (with one order of differencing). Default `false`. */
    includeDrift?: boolean;
    /** Include a constant: a mean without differencing, a drift with one difference; `false` drops both. */
    includeConstant?: boolean;
    /** A Box-Cox lambda, or "auto" for {@link boxCoxLambda} between -0.9 and 2 (as R's). */
    lambda?: number | "auto";
    /** Adjust the back-transformed forecasts for bias (with `lambda`). Default `false`. */
    biasadj?: boolean;
    /** The fitting method. Default `"CSS-ML"`. */
    method?: "CSS-ML" | "ML" | "CSS";
}
/**
 * Result of {@link forecastArima}: stats' fit plus forecast's quantities.
 *
 * @category Time series
 */
export interface ForecastArimaResult extends ArimaResult {
    /** forecast's innovations variance: sum of squared residuals / (nobs - number of coefficients). */
    sigma2: number;
    /** stats' MLE of the innovations variance. */
    sigma2Mle: number;
    /** The corrected Akaike criterion. */
    aicc: number;
    /** The Bayesian information criterion. */
    bic: number;
    /** The Box-Cox lambda used, or null for none. */
    lambda: number | null;
    /** Whether the back-transformation was bias-adjusted. */
    biasadj: boolean;
    /** Fitted values on the original scale. */
    fitted: number[];
    /** The series on the original scale. */
    series: number[];
    /** Whether a drift column was added (the first regressor, before the caller's, as R's). */
    drift: boolean;
}
/**
 * Fits an ARIMA model as forecast's `Arima()`: stats' arima on the Box-Cox transformed series, with a drift, and
 * forecast's innovations variance, AICc and BIC.
 * Equivalent to `forecast::Arima()` in R.
 *
 * @category Time series
 */
export declare function forecastArima(y: readonly number[], options?: ForecastArimaOptions): ForecastArimaResult;
/** forecastArima with all coefficients fixed (autoArima's exact fits, log 108). Not exported from the entries. */
export declare function forecastArimaFixed(y: readonly number[], options: ForecastArimaOptions, fixed: readonly number[]): ForecastArimaResult;
/**
 * Result of {@link forecast}.
 *
 * @category Time series
 */
export interface ForecastResult {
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
    /** Forecast standard errors on the transformed scale (where analytic). */
    se?: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. The forecasts
     * give none of their own (experiments/check134-C-log.md, 3).
     */
    warnings: string[];
}
/**
 * Point forecasts and prediction intervals from a {@link forecastArima} fit (forecast's `forecast.Arima()`). A horizon
 * `h` below 1 is an error (as R's) and a fractional one is truncated.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @category Time series
 */
export declare function forecastFromArima(fit: ForecastArimaResult, options?: {
    h?: number;
    level?: readonly number[];
    xreg?: readonly (readonly number[])[];
    biasadj?: boolean;
}): ForecastResult;
/**
 * The KPSS statistic with a given truncation lag (residuals on 1, or on 1 and t). Not an R function.
 *
 * @category Time series
 */
export declare function kpssStatistic(x: readonly number[], type: "level" | "trend", lag: number): number;
/**
 * The KPSS table's p-value, linear in the statistic between the 10%, 5%, 2.5%, 1% points, clamped to [0.01, 0.10]. Not an R function.
 *
 * @category Time series
 */
export declare function kpssPValue(stat: number, type: "level" | "trend"): number;
/**
 * The Phillips-Perron Z(t_alpha) with a constant (y_t on 1, y_{t-1}), lag trunc(4 (n/100)^0.25). Phillips and Perron's
 * form with the lagged level in the sum of squares and det(X'X). R's ndiffs uses urca's ur.pp, which takes the current
 * y_t there (an implementation error, log 88, 90; the user's policy: not imitated), up to 0.05 off in the statistic.
 */
export declare function ppStatisticConst(y: readonly number[], type: "level" | "trend"): number;
/**
 * The number of first differences needed for stationarity by a unit root test. Equivalent to `forecast::ndiffs()` in R.
 * As forecast, alpha is limited to [0.01, 0.1] (the tables' range) with a warning.
 *
 * @category Time series
 */
export declare function ndiffs(x: readonly number[], options?: {
    alpha?: number;
    test?: "kpss" | "adf" | "pp";
    type?: "level" | "trend";
    maxD?: number;
}): number;
