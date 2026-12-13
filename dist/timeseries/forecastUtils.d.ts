import { type ArResult } from "./statsTs.js";
import { type MstlResult } from "./stl.js";
import type { ArimaResult } from "./arima.js";
/**
 * One row of {@link accuracy}.
 *
 * @category Time series
 */
export interface AccuracyRow {
    /** The mean error. */
    ME: number;
    /** The root mean squared error. */
    RMSE: number;
    /** The mean absolute error. */
    MAE: number;
    /** The mean percentage error. */
    MPE: number;
    /** The mean absolute percentage error. */
    MAPE: number;
    /** The mean absolute scaled error: MAE over the training data's mean |y_t - y_{t-m}|. */
    MASE: number;
    /** The lag-1 autocorrelation of the errors. */
    ACF1: number;
    /** Theil's U (only for the test set). */
    TheilU?: number;
}
/**
 * Accuracy measures (forecast's `accuracy()`): ME, RMSE, MAE, MPE, MAPE, MASE (scaled by the training data's mean
 * |y_t - y_{t-m}|), ACF1 of the errors; for a test set also Theil's U. The seasonal lag m is the `frequency` rounded
 * (half to even, as R's); a frequency below 1 is an error (R's ts() stops at 0 and below, and R's lag rounds 0.5 to 0),
 * as is a row without an observed error (R stops).
 * Equivalent to `forecast::accuracy()` in R.
 *
 * @category Time series
 */
export declare function accuracy(training: {
    y: readonly number[];
    fitted: readonly number[];
}, options?: {
    frequency?: number;
    test?: {
        y: readonly number[];
        forecast: readonly number[];
    };
}): {
    /** The measures on the training data. */
    training: AccuracyRow;
    /** The measures on the test set (when `test` is given). */
    test?: AccuracyRow;
};
/**
 * Moving-average smoother (forecast's `ma()`): order k, centred (a 2 x k average) for even k when `centre`. Equivalent to `forecast::ma()` in R.
 *
 * @category Time series
 */
export declare function ma(x: readonly number[], order: number, options?: {
    centre?: boolean;
}): number[];
/**
 * Fourier terms (forecast's `fourier()`): S_k = sin(2 pi k t / m), C_k = cos(2 pi k t / m) for k = 1..K, t = 1..n (or
 * n + 1..n + h), the sine dropped at k = m / 2; columns named "S1-12", "C1-12", ... `K` is required and must be at
 * least 1, `n` at least 1 and `h` (when given) at least 1, a fraction truncated (R stops for K and n below 1; for h
 * below 1 its rows n + 1, n, ... count down); a frequency of 0 or below is an error (R's ts() stops).
 * Equivalent to `forecast::fourier()` in R.
 *
 * @category Time series
 */
export declare function fourier(options: {
    frequency: number;
    K: number;
    n: number;
    h?: number;
}): {
    /** The column names, "S1-12", "C1-12", ... */
    names: string[];
    /** The columns, one array of values per name. */
    columns: number[][];
};
/**
 * Seasonal dummies (forecast's `seasonaldummy()`): m - 1 columns, the last period omitted; `start` the cycle position
 * (1-based; 0 is the last period of the cycle before, as R's start c(1, 0)) of the first row. The frequency must be
 * above 1 ("Non-seasonal time series"), `n` at least 1 and `h` (when given) at least 1, as R's.
 * Equivalent to `forecast::seasonaldummy()` in R.
 *
 * @category Time series
 */
export declare function seasonaldummy(options: {
    frequency: number;
    n: number;
    start?: number;
    h?: number;
}): number[][];
/**
 * Days in each month or quarter (forecast's `monthdays()`). Equivalent to `forecast::monthdays()` in R.
 *
 * @category Time series
 */
export declare function monthdays(options: {
    startYear: number;
    startPeriod?: number;
    n: number;
    frequency?: 12 | 4;
}): number[];
/**
 * Easter Sunday of year Y (anonymous Gregorian algorithm) as [month, day]. Not an R function.
 *
 * @category Time series
 */
export declare function easterSunday(Y: number): [number, number];
/**
 * The Easter holidays in each month or quarter (forecast's `easter()`): the share of Good Friday .. Easter Sunday (..
 * Monday with `easterMon`) falling in the period, rounded to two decimals (as R). Departs from R for quarterly data
 * with `easterMon` when the holidays span two quarters: R's shares are shifted there (it warns about a replacement
 * length; log 91), rStats.js gives each quarter its share.
 * Equivalent to `forecast::easter()` in R.
 *
 * @category Time series
 */
export declare function easter(options: {
    startYear: number;
    startPeriod?: number;
    n: number;
    frequency?: 12 | 4;
    easterMon?: boolean;
}): number[];
/**
 * Trading days in each month or quarter (forecast's `bizdays()`): weekdays minus the holidays of the financial centre
 * ("New York" (NYSE, default), "London", "NERC", "Toronto", "Zurich"; the rules of log 30-32).
 * Equivalent to `forecast::bizdays()` in R.
 *
 * @category Time series
 */
export declare function bizdays(options: {
    startYear: number;
    startPeriod?: number;
    n: number;
    frequency?: 12 | 4;
    finCenter?: "New York" | "London" | "NERC" | "Toronto" | "Zurich";
}): number[];
/**
 * The Diebold-Mariano test with the Harvey-Leybourne-Newbold correction (forecast's `dm.test()`): d = |e1|^power -
 * |e2|^power, its variance from the autocovariances up to h - 1 (over n), t(n - 1). As forecast, h below 1 or above the
 * number of errors is an error, missing differences at the ends are dropped (an internal one is an error, as R's
 * na.omit of a series), and a variance of 0 or below with h > 1 gives the warning "Variance is negative. Try varestimator = bartlett. Proceeding
 * with horizon h=1." and the test with h = 1. Unlike R (whose parameter is c(h, power)), `parameter` is the t's degrees
 * of freedom.
 * Equivalent to `forecast::dm.test()` in R.
 *
 * @category Time series
 */
export declare function dmTest(e1: readonly number[], e2: readonly number[], options?: {
    alternative?: "two.sided" | "less" | "greater";
    h?: number;
    power?: number;
}): {
    /** The test statistic. */
    statistic: number;
    /** The degrees of freedom of the t distribution (n - 1). */
    parameter: number;
    /** The p-value. */
    pValue: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
};
/**
 * Cross-validation and information criteria of a linear model (forecast's `CV()`): CV = mean((e / (1 - h_ii))^2), AIC =
 * n log(SSE/n) + 2(k + 2), AICc, BIC, adjusted R^2 (k = the number of predictors). Rows with a missing value are
 * left out (as lm's na.omit). A constant response is fitted exactly (CV 0, the criteria -Inf, adjusted R^2 NaN, with
 * summary.lm's warning "essentially perfect fit: summary may be unreliable"); CV is NaN for a model with as many
 * coefficients as rows, and the adjusted R^2 NaN without residual degrees of freedom.
 * Equivalent to `forecast::CV()` in R.
 *
 * @category Time series
 */
export declare function cvLm(x: readonly (readonly number[])[], y0: readonly number[]): {
    /** The cross-validation statistic: the mean of the squared leave-one-out errors. */
    CV: number;
    /** Akaike's information criterion. */
    AIC: number;
    /** The corrected Akaike criterion. */
    AICc: number;
    /** The Bayesian information criterion. */
    BIC: number;
    /** The adjusted R^2. */
    AdjR2: number;
};
/**
 * The Ljung-Box test of a model's residuals (forecast's `checkresiduals()`, without the plots): lag = min(2m, n/5) for
 * seasonal data or min(10, n/5), at least df + 3, df = the number of ARMA coefficients (0 for plain residuals; R's
 * checkresiduals of a series ignores its df, so `df` stands for the model R would be given). Missing residuals at the
 * ends are dropped and those inside interpolated ({@link naInterp}), as R's. A frequency of 0 or below and a negative `df` are errors.
 * Equivalent to `forecast::checkresiduals()` in R.
 *
 * @category Time series
 */
export declare function checkresiduals(residuals: readonly number[], options?: {
    frequency?: number;
    df?: number;
}): {
    /** The Ljung-Box statistic. */
    statistic: number;
    /** The degrees of freedom (lag - df). */
    parameter: number;
    /** The p-value. */
    pValue: number;
    /** The lag used. */
    lag: number;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
};
/** The number of ARMA coefficients of a fit (for checkresiduals' df). */
export declare function armaCoefficients(fit: ArimaResult): number;
/**
 * Time series cross-validation (forecast's `tsCV()`): for each origin t the forecast errors of y_{t+1..t+h} from the fit
 * to y_1..y_t, stored in row t (NaN where unavailable).
 * Equivalent to `forecast::tsCV()` in R.
 *
 * @category Time series
 */
export declare function tsCV(y: readonly number[], forecastFun: (y: number[], h: number) => readonly number[], options?: {
    h?: number;
}): number[][];
/**
 * The (p, d, q) or (p, d, q, P, D, Q, frequency) of an ARIMA fit (forecast's `arimaorder()`). Equivalent to `forecast::arimaorder()` in R.
 *
 * @category Time series
 */
export declare function arimaorder(fit: ArimaResult): Record<string, number>;
/**
 * Options for {@link specAr}.
 *
 * @category Time series
 */
export interface SpecArOptions {
    /** The number of frequencies from 0 to 0.5 (cycles per observation; a fraction rounded up, as R). Default `500`. */
    nFreq?: number;
    /**
     * The order of the autoregression (truncated to an integer, as R; 0, the white noise, for the methods "ols" and
     * "mle", an error for the others, as R). Default: chosen by AIC.
     */
    order?: number;
    /** The fitting method of {@link ar}. Default `"yule-walker"`. */
    method?: "yule-walker" | "burg" | "ols" | "mle";
    /** The number of observations per unit of time (positive, as R's ts(); the frequencies are multiplied by it, the density divided). Default `1`. */
    frequency?: number;
}
/**
 * Result of {@link specAr}.
 *
 * @category Time series
 */
export interface SpecArResult {
    /** The frequencies, from 0 to frequency / 2. */
    freq: number[];
    /** The spectral density of the fitted autoregression. */
    spec: number[];
    /** The order of the fit. */
    order: number;
    /** R's method label, such as "AR (3) spectrum " (with R's trailing space). */
    method: string;
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the {@link ar} fit (made
     * here or given). spec.ar gives none of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * The spectral density of an autoregression fitted to x (or of an {@link ar} fit): var.pred / |1 - sum a_k
 * e^{-2 pi i f k}|^2 / frequency at nFreq frequencies from 0 to frequency / 2. Equivalent to R's `spec.ar()`. Only the
 * numbers: nothing is drawn.
 *
 * @example
 * ```ts
 * const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9,
 *   1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1,
 *   3.4, 3.0, 2.9];
 * const s = specAr(lh, { nFreq: 3 });
 * [s.order, ...s.spec]; // [3, 0.48246, 0.11858, 0.088215]
 * ```
 *
 * @throws RangeError for a negative order or one not below the length, nFreq below 1, a frequency of 0 or below, or the
 *   errors of {@link ar}.
 * @category Time series
 */
export declare function specAr(x: readonly number[] | ArResult, options?: SpecArOptions): SpecArResult;
/**
 * The dominant period of a series (forecast's `findfrequency()`): 1 unless the maximum of the AR spectrum of the
 * detrended series exceeds 10; then round(1 / f) at the maximum, or, when the maximum is at the lowest frequency, at
 * the largest value after the spectrum first rises (1 if that is the last frequency).
 * Equivalent to `forecast::findfrequency()` in R.
 *
 * @category Time series
 */
export declare function findfrequency(x: readonly number[]): number;
/**
 * Interpolation of missing values (forecast's `na.interp()`): linear for non-seasonal series (or at most two periods
 * observed); for seasonal series the seasonal component of a robust mstl of a first filling (lm on Fourier terms K =
 * min(5, floor(m/2)) and a polynomial of degree min(6, floor(n/10))), the seasonally adjusted series interpolated
 * linearly.
 * Equivalent to `forecast::na.interp()` in R. A frequency of 0 or below is an error (R's ts()).
 *
 * @category Time series
 */
export declare function naInterp(x: readonly number[], options?: {
    frequency?: number;
}): number[];
/**
 * Outliers and their replacements (forecast's `tsoutliers()`): the remainder of seasadj(robust mstl) minus supsmu where the
 * strength of seasonality of the robust mstl is at least 0.6 (else x minus supsmu), points outside [Q1 - 3 IQR, Q3 + 3 IQR], replaced by na.interp with them removed; `iterate` passes
 * (default 2; below 1 one pass, as R), the union of the flags.
 * Equivalent to `forecast::tsoutliers()` in R. As forecast, fewer than two observed values with missing ones are an error,
 * as is a frequency of 0 or below (R's ts()).
 *
 * @category Time series
 */
export declare function tsoutliers(x: readonly number[], options?: {
    frequency?: number;
    iterate?: number;
}): {
    /** The 0-based positions of the outliers, increasing. */
    index: number[];
    /** The values that replace them, in the same order. */
    replacements: number[];
};
/**
 * The series with missing values interpolated and outliers replaced (forecast's `tsclean()`).
 * Equivalent to `forecast::tsclean()` in R.
 *
 * @category Time series
 */
export declare function tsclean(x: readonly number[], options?: {
    frequency?: number;
    replaceMissing?: boolean;
    iterate?: number;
}): number[];
/**
 * The seasonal component of an {@link mstl} decomposition (forecast's `seasonal()`; zeros without one). Equivalent to `forecast::seasonal()` in R.
 *
 * @category Time series
 */
export declare function seasonalComponent(dec: MstlResult): number[];
/**
 * The trend-cycle component of an {@link mstl} decomposition (forecast's `trendcycle()`). Equivalent to `forecast::trendcycle()` in R.
 *
 * @category Time series
 */
export declare function trendcycle(dec: MstlResult): number[];
/**
 * The remainder component of an {@link mstl} decomposition (forecast's `remainder()`). Equivalent to `forecast::remainder()` in R.
 *
 * @category Time series
 */
export declare function remainder(dec: MstlResult): number[];
