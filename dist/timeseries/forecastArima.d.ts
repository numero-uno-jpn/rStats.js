import { type ArimaResult } from "./arima.js";
/**
 * The Box-Cox transformation: log(x) for lambda = 0, (sign(x) |x|^lambda - 1) / lambda otherwise. Equivalent to
 * `forecast::BoxCox()` in R.
 *
 * @param x Numeric values to transform.
 * @param lambda Box-Cox power parameter; zero selects the logarithm.
 * @category Time series
 */
export declare function boxCox(x: readonly number[], lambda: number): number[];
/** A warning where the transformation of `x`, giving `z`, left out observed values (the models take them as missing) */
export declare function boxCoxDropped(x: readonly number[], z: readonly number[]): string[];
/**
 * The inverse Box-Cox transformation, with forecast's bias adjustment when `biasadj` is true (`fvar`, the forecast
 * variances on the transformed scale, is then required, as R's). Where lambda z + 1 < 0 the transformation is
 * sign-preserving for lambda > 0 and NaN for lambda < 0 (R's NA). The bias adjustment is
 * b (1 + fvar (1 - lambda) / (2 (lambda z + 1)^2)) for the back-transformed value b; it departs from R where
 * lambda z + 1 < 0: R's adjustment there divides by b^(2 lambda), whose sign (or NaN) is wrong.
 * Equivalent to `forecast::InvBoxCox()` in R.
 *
 * @param z Values on the Box-Cox transformed scale.
 * @param lambda Box-Cox transformation parameter.
 * @param options See {@link InvBoxCoxOptions}.
 * @category Time series
 */
export declare function invBoxCox(z: readonly number[], lambda: number, options?: InvBoxCoxOptions): number[];
/** Options for choosing a Box-Cox transformation parameter. */
interface BoxCoxLambdaOptions {
    /** Selection method: Guerrero's coefficient-of-variation criterion or profile log-likelihood. */
    method?: "guerrero" | "loglik";
    /** Lower bound of the lambda search interval. */
    lower?: number;
    /** Upper bound of the lambda search interval. */
    upper?: number;
    /** Seasonal frequency used to form subseries for Guerrero's method. */
    frequency?: number;
}
/**
 * Chooses the Box-Cox lambda of a time series by Guerrero's method (default) or the profile log-likelihood. `x` is
 * always treated as a time series: both methods depend on the order of its values (Guerrero's groups consecutive values;
 * "loglik" is the likelihood of a regression on a linear trend, with seasonal dummies for a frequency above 1), and
 * "loglik" lies on a grid of 0.05. For the maximum likelihood lambda of an ordinary sample, which is continuous and does
 * not depend on the order, use {@link powerTransform}. Guerrero's search of data
 * that are not strictly positive (R's warning) starts at 0 at the lowest, as R's. A series of at most two
 * periods (missing values included) gives 1, as R's; `lower` above `upper` is an error (R's Guerrero search returns
 * a value there), as is a frequency of 0 or below.
 * Equivalent to `forecast::BoxCox.lambda()` in R.
 *
 * @param x Positive observations of a time series, in order of time.
 * @param options Selection method, lambda search bounds, and seasonal frequency.
 * @category Time series
 */
export declare function boxCoxLambda(x: readonly number[], options?: BoxCoxLambdaOptions): number;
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
    /**
     * Fitted values on the original scale: the series less `residuals`, as R's. The residuals are divided by the square
     * root of their variance factor, so after a missing value (and at the start of a series) these are not quite the
     * one-step predictions.
     */
    fitted: number[];
    /** The series on the original scale. */
    series: number[];
    /** Whether a drift column was added (the first regressor, before the caller's, as R's). */
    drift: boolean;
}
/**
 * Fits an ARIMA model as forecast's `Arima()`: stats' arima on the Box-Cox transformed series, with a drift, and
 * forecast's innovations variance, AICc and BIC.
 * Equivalent to `forecast::Arima()` in R. It differs for a differenced model of a series far from 0: R's variance then
 * grows with the level, through the residuals of the first d + D * period values, and here it does not depend on it. Those
 * residuals are R's while they are at most 1% of the sum of squares, and those of the series without its level beyond
 * that; for the estimates see {@link arima}.
 *
 * @param y Numeric time series to fit.
 * @param options See {@link ForecastArimaOptions}; specifies ARIMA orders, seasonal orders, drift, and transformation settings.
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
/** Options for forecasts from an ARIMA fit. */
interface ForecastFromArimaOptions {
    /** Number of future observations to forecast. */
    h?: number;
    /** Prediction-interval confidence levels in percent (levels all inside (0, 1) are read as fractions, as forecast does; below 0 or above 99.99 is an error). */
    level?: readonly number[];
    /** Future values for each external regressor used when fitting the model. */
    xreg?: readonly (readonly number[])[];
    /** Whether to bias-adjust the inverse Box-Cox transformation of the point forecast. */
    biasadj?: boolean;
}
/**
 * Point forecasts and prediction intervals from a {@link forecastArima} or stats {@link arima} fit. A horizon
 * `h` below 1 is an error (as R's) and a fractional one is truncated.
 * Equivalent to `forecast::forecast()` in R.
 *
 * @param fit Fitted ARIMA result returned by {@link forecastArima} or {@link arima}.
 * @param options Forecast horizon, interval levels, future external regressors, and Box-Cox bias adjustment.
 * @category Time series
 */
export declare function forecastFromArima(fit: ForecastArimaResult | ArimaResult, options?: ForecastFromArimaOptions): ForecastResult;
/**
 * The KPSS statistic with a given truncation lag (residuals on 1, or on 1 and t). Not an R function.
 *
 * @param x Time-series observations.
 * @param type Deterministic component in the KPSS regression: level or level plus trend.
 * @param lag Truncation lag used in the long-run variance estimate.
 * @category Time series
 */
export declare function kpssStatistic(x: readonly number[], type: "level" | "trend", lag: number): number;
/**
 * The KPSS table's p-value, linear in the statistic between the 10%, 5%, 2.5%, 1% points, clamped to [0.01, 0.10]. Not an R function.
 *
 * @param stat KPSS test statistic.
 * @param type Deterministic component used for the level or trend critical-value table.
 * @category Time series
 */
export declare function kpssPValue(stat: number, type: "level" | "trend"): number;
/**
 * The Phillips-Perron Z(t_alpha) with a constant (y_t on 1, y_{t-1}), lag trunc(4 (n/100)^0.25). Phillips and Perron's
 * form with the lagged level in the sum of squares and det(X'X). R's ndiffs uses urca's ur.pp, which takes the current
 * y_t there (an implementation error, log 88, 90; the user's policy: not imitated), up to 0.05 off in the statistic.
 */
export declare function ppStatisticConst(y: readonly number[], type: "level" | "trend"): number;
/** Options of {@link ndiffs}. */
interface NdiffsOptions {
    /** Significance level for the unit-root test. Default 0.05 (clamped to the supported table range). */
    alpha?: number;
    /** Unit-root test: KPSS (default), ADF or Phillips-Perron. */
    test?: "kpss" | "adf" | "pp";
    /** Deterministic component used by the KPSS test: level (default) or trend. */
    type?: "level" | "trend";
    /** Maximum number of differences. Default 2. */
    maxD?: number;
}
/** Options of {@link invBoxCox}. */
interface InvBoxCoxOptions {
    /** Apply forecast bias adjustment. Default false; requires fvar when true. */
    biasadj?: boolean;
    /** Forecast variance on the transformed scale, as one value or one per observation.
   */
    fvar?: number | readonly number[];
}
/**
 * The number of first differences needed for stationarity by a unit root test. Equivalent to `forecast::ndiffs()` in R.
 * As forecast, alpha is limited to [0.01, 0.1] (the tables' range) with a warning.
 *
 * @param x Numeric time series to difference until the selected stationarity test no longer rejects.
 * @param options See {@link NdiffsOptions}.
 * @category Time series
 */
export declare function ndiffs(x: readonly number[], options?: NdiffsOptions): number;
export {};
