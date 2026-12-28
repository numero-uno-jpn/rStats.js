/**
 * Seasonal part of an ARIMA model.
 *
 * @category Time series
 */
export interface ArimaSeasonal {
    /** (P, D, Q). Default [0, 0, 0]. */
    order?: readonly [number, number, number];
    /** The period (at least 1 when the order is not (0, 0, 0)). Default the series' frequency. */
    period?: number;
}
/**
 * Options of {@link arima}.
 *
 * @category Time series
 */
export interface ArimaOptions {
    /** (p, d, q). Default [0, 0, 0]. */
    order?: readonly [number, number, number];
    /** The seasonal part (an order, or an order and a period; an object without `order` is an error, as R's). */
    seasonal?: ArimaSeasonal | readonly [number, number, number];
    /** The series' frequency (positive, as R's ts(); the seasonal period by default). Default 1. */
    frequency?: number;
    /** Regressors: one array per regressor, each of the series' length. */
    xreg?: readonly (readonly number[])[];
    /** Names of the regressors, one per column of `xreg` (an error otherwise). Default "xreg1", "xreg2", ... (or "xreg" for one). */
    xregNames?: readonly string[];
    /** Include a mean (ignored when differenced). Default true. */
    includeMean?: boolean;
    /** Transform the AR parameters to stationarity during the ML optimisation. Default true. */
    transformPars?: boolean;
    /** Fixed values (NaN for the free ones), in the order of the coefficients. */
    fixed?: readonly number[];
    /** Starting values (NaN filled by defaults). */
    init?: readonly number[];
    /** "CSS-ML" (default), "ML" or "CSS". Where the CSS estimates are not stationary (R's error "non-stationary AR part from CSS"), "CSS-ML" starts ML from points inside. */
    method?: "CSS-ML" | "ML" | "CSS";
    /** Initial observations ignored by CSS (at least the AR lags). */
    nCond?: number;
    /** Prior variance multiple of the presample values in a differenced model. Default 1e6. */
    kappa?: number;
    /** "R" (default): the variance matrix from R's numerical Hessian (agrees with R); "exact": a converged Hessian. */
    hessian?: "R" | "exact";
}
/**
 * The state space model behind a fit, for forecasting.
 *
 * @category Time series
 */
export interface ArimaStateModel {
    /** The coefficients of the autoregressive part (including the seasonal one, expanded). */
    phi: number[];
    /** The coefficients of the moving-average part (including the seasonal one, expanded). */
    theta: number[];
    /** The coefficients of the lags 1.. of the differencing, (1 - B)^d (1 - B^s)^D. */
    delta: number[];
    /** Filtered state and covariance at the end of the series (in units of sigma2). */
    a: number[];
    /** The covariance of the state (in units of sigma2). */
    P: number[][];
}
/**
 * Result of {@link arima}.
 *
 * @category Time series
 */
export interface ArimaResult {
    /** The coefficients (AR, MA, seasonal AR, seasonal MA, intercept, regressors). */
    coef: number[];
    /** Their names (ar1, ma1, sar1, sma1, intercept, regressor names). */
    coefNames: string[];
    /** The MLE of the innovations variance (CSS: the mean of the squared CSS residuals). */
    sigma2: number;
    /** The variance matrix of the free coefficients (rows and columns as `coefNames` of the free ones). */
    varCoef: number[][];
    /** The maximised log-likelihood of the differenced data (CSS: R's approximation). */
    loglik: number;
    /** -2 loglik + 2 (free coefficients + 1); NaN for CSS. */
    aic: number;
    /** (p, q, P, Q, period, d, D); the period as an integer (truncated, as R's). */
    arma: [number, number, number, number, number, number, number];
    /** The fitted innovations (standardised one-step errors; NaN at missing values). */
    residuals: number[];
    /** "CSS-ML", "ML" or "CSS". */
    method: "CSS-ML" | "ML" | "CSS";
    /** Initial observations not used by CSS. */
    nCond: number;
    /** The number of observations used in the likelihood. */
    nobs: number;
    /** The optimiser's convergence code (0 = converged). */
    code: number;
    /** Mask of the free coefficients. */
    mask: boolean[];
    /** The state space model at the end of the series. */
    model: ArimaStateModel;
    /** The series (as given). */
    x: number[];
    /** The regressors (as given), including no intercept column. */
    xreg: number[][];
    /** Whether a mean was included. */
    includeMean: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /** The scaled fit of an arima fit far from unit scale (the fit of x / c, c a power of two): `predictArima` and `forecast` forecast from it. R has no such element. */
    scaledFit?: ArimaScaledFit;
}
/** The full AR and MA coefficients (lags 1..) from the non-seasonal and seasonal ones. */
export declare function expandArma(ar: readonly number[], ma: readonly number[], sar: readonly number[], sma: readonly number[], s: number): {
    phi: number[];
    theta: number[];
};
/**
 * The roots' smallest modulus of 1 + c_1 z + ... + c_k z^k (Infinity for a constant). As R's
 * `min(Mod(polyroot(c(1, c))))`, a multiple root (to working precision) counts with the modulus of its centre, which
 * is accurate where the computed roots of a double root spread by about 1e-8; two roots closer than about 1e-7 count
 * as one, as in R. Not an R function.
 *
 * @param c Coefficients after the constant term of the polynomial `1 + c[0] z + c[1] z² + ...`.
 * @category Time series
 */
export declare function minRootModulus(c: readonly number[]): number;
export declare function stationaryCovariance(phi: readonly number[], theta: readonly number[], r: number): number[][];
/**
 * Fits an ARIMA model by exact maximum likelihood (Kalman filter) or conditional sum of squares. Equivalent to R's
 * `arima()`. The estimates are taken to the optimum, where R's optimiser may stop slightly short.
 *
 * A differenced model does not depend on the level of the series nor on the origin of a regressor. R's likelihood does,
 * through the prior of its past levels (variance `kappa` about 0). Here the result is R's as long as that changes the
 * log-likelihood by at most 0.01 (and the level is below 10000 times the steps), and that of the series without its level
 * otherwise; with `kappa` given the level always stays in. The likelihood is that of the differences: the d + D s
 * observations that determine the past levels are not counted, where R leaves out those whose prediction variance is
 * 10000 or more, one too few for some models with d + D of 3 or more, and one too many after a long gap with d = 2.
 *
 * The likelihood of a differenced model is searched from the starting values and, for method "ML", from the estimates by
 * the conditional sum of squares, and again from points well inside if a search ends beside a unit root of the AR part,
 * where R's can stop some units below the maximum. A maximum there has a warning. The likelihood of a model
 * with MA terms often has several maxima: with up to 5 of them (3 beside a seasonal part, P and Q up to 1), no fixed values
 * and no `init`, the higher ones are sought by a search over the MA part (R stays at the one beside its start). Method "CSS" uses every difference
 * whose values are observed.
 *
 * @param xIn Numeric time series; missing observations are represented by `NaN`.
 * @param options See {@link ArimaOptions}.
 *
 * @example
 * ```ts
 * // R's lh (48 luteinizing hormone measurements)
 * const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0,
 *   2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
 * const fit = arima(lh, { order: [1, 0, 0] });
 * fit.coef; // [0.5739243884, 2.413285608] (ar1, intercept; the last digits differ between platforms' math libraries)
 * ```
 *
 * @category Time series
 */
export declare function arima(xIn: readonly number[], options?: ArimaOptions): ArimaResult;
/**
 * The scaled fit of an arima fit far from unit scale (its field `scaledFit`): the fit of x / c, c a power of two.
 *
 * @category Time series
 */
export interface ArimaScaledFit {
    /** The fit of x / c. */
    fit: ArimaResult;
    /** The scale c. */
    c: number;
}
/** The fit of x / c on the scale of x (the regression coefficients, the state, sigma2 and the likelihood). */
export declare function unscaleArima(fs: ArimaResult, c: number, x: number[]): ArimaResult;
/** Records that `r` is the fit `fs` (of the series / c) mapped back: forecasts are then made from `fs`. */
export declare function registerScaledArima(r: ArimaResult, fs: ArimaResult, c: number): void;
/** The standardised fit behind `r`, when there is one. */
export declare function scaledArima(r: ArimaResult): ArimaScaledFit | undefined;
/** The fields of an arima fit without its scaled fit (a new result made from a fit, which forecasts from itself) */
export declare function arimaFields<T extends ArimaResult>(r: T): Omit<T, "scaledFit">;
/**
 * Result of {@link predictArima}.
 *
 * @category Time series
 */
export interface PredictArimaResult {
    /** The point predictions. */
    pred: number[];
    /** Their standard errors. */
    se: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. The forecasts
     * give none of their own (experiments/check134-C-log.md, 3).
     */
    warnings: string[];
}
/**
 * Forecasts from an {@link arima} fit by the Kalman filter (the exact predictor from the finite past). Equivalent to
 * R's `predict.Arima()`.
 *
 * @category Time series
 * @param fit An ARIMA fit returned by {@link arima}.
 * @param nAhead Number of steps to forecast (default `1`).
 * @param options `newxreg` supplies future regressor values; `sigma2` overrides the innovation variance.
 */
export declare function predictArima(fit: ArimaResult, nAhead?: number, options?: {
    newxreg?: readonly (readonly number[])[]; /** Innovation variance used for prediction instead of the fit's estimate. */
    sigma2?: number;
}): PredictArimaResult;
