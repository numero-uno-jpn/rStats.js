import { type OptimControl } from "../optim/optim.js";
import { type StateSpaceModel } from "./kalman.js";
import type { ArimaResult } from "./arima.js";
/**
 * Options for {@link structTS}.
 *
 * @category Time series
 */
export interface StructTSOptions {
    /** "level", "trend" or "BSM". Default: "BSM" when the frequency is above 1, else "trend". */
    type?: "level" | "trend" | "BSM";
    /** The number of observations per unit of time (positive, as R's ts(); the seasonal period of "BSM"). Default `1`. */
    frequency?: number;
    /** The starting values of the variances (all of them, in the order of the coefficients; positive). */
    init?: readonly number[];
    /** Fixed variances, NaN for those to estimate (all of them, in the order of the coefficients). */
    fixed?: readonly number[];
    /** The control of {@link optim} (L-BFGS-B). */
    optimControl?: OptimControl;
}
/**
 * Result of {@link structTS}.
 *
 * @category Time series
 */
export interface StructTSResult {
    /** The variances: level, (slope), (seas), epsilon. */
    coef: Record<string, number>;
    /** The Gaussian log-likelihood (with missing values not R's: Decisions 11). */
    loglik: number;
    /** R's loglik0 (the constant used before R 3.0.0): -0.5 (sum log F + sum v^2 / F) + n log(2 pi). */
    loglik0: number;
    /** optim's convergence code (0 success). */
    code: number;
    /** The standardised innovations (the first is 0; NaN at missing values). */
    residuals: number[];
    /** The filtered states: level, (slope), (sea), one array each. */
    fitted: Record<string, number[]>;
    /** The model at the start, with the fitted variances. */
    model0: StateSpaceModel;
    /** The model at the end of the series (the filtered state). */
    model: StateSpaceModel;
    /** The series. */
    data: number[];
    /** The type fitted. */
    type: "level" | "trend" | "BSM";
    /** R's warnings (a convergence problem of optim). */
    warnings: string[];
}
/**
 * Fits a basic structural model (local level, local linear trend, or with a dummy seasonal) by maximum likelihood.
 * Equivalent to R's `StructTS()`. The variances agree with R's to about 1e-6 relative (R's default start and optimiser;
 * other starts can end at other local optima, as R's).
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * structTS(y, { type: "level" }).coef; // { level: 0.76340, epsilon: 0.28491 }
 * ```
 *
 * @throws RangeError for a missing first value, fewer than 2 values, a constant series, a "BSM" frequency that is not
 *   an integer of at least 2, or `init` / `fixed` of the wrong length or with invalid values.
 * @param x Numeric time series to decompose into structural components.
 * @param options See {@link StructTSOptions}; selects the structural model and optimization controls.
 * @category Time series
 */
export declare function structTS(x: readonly number[], options?: StructTSOptions): StructTSResult;
/**
 * The smoothed states of a structural model fit: level, (slope), (sea), from all observations (the fixed-interval
 * smoother on the model at the start, predicting before every observation, as R). Equivalent to R's
 * `tsSmooth()`. For StructTS fits.
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * tsSmooth(structTS(y, { type: "level" })).level.length; // 12
 * ```
 *
 * @param fit Result returned by {@link structTS}.
 * @category Time series
 */
export declare function tsSmooth(fit: StructTSResult): Record<string, number[]>;
/**
 * Result of {@link tsdiag}.
 *
 * @category Time series
 */
export interface TsdiagResult {
    /** The standardised residuals. */
    stdResiduals: number[];
    /** Their autocorrelations at lags 0..10 log10(n). */
    acf: number[];
    /** The 95% band of a white noise, qnorm(0.975) / sqrt(n) (n the length, missing values included, as R's). */
    acfBand: number;
    /** The Ljung-Box p-values at lags 1..gofLag (fitdf 0, as R; R's 1:gofLag: one lag for a gofLag in (0, 1), the whole part above). */
    pValues: number[];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fit. tsdiag gives none
     * of its own (experiments/check134-C2-misc.json).
     */
    warnings: string[];
}
/**
 * The three panels of R's diagnostic plot of a time series fit, as numbers: the standardised residuals, their
 * autocorrelations with the white-noise band, and the Ljung-Box p-values at lags 1..gofLag (with fitdf 0, as R).
 * Equivalent to R's `tsdiag()`. For StructTS and arima fits; nothing is drawn.
 *
 * @example
 * ```ts
 * const y = [10.2, 11.1, 10.8, 12.5, 12.1, 13.4, 13.0, 14.8, 14.1, 15.9, 15.2, 16.8];
 * tsdiag(structTS(y, { type: "level" }), { gofLag: 3 }).pValues.length; // 3
 * ```
 *
 * @param fit Result returned by {@link structTS} or an ARIMA fitting function.
 * @param options Optional goodness-of-fit diagnostic lag (`gofLag`).
 * @category Time series
 */
export declare function tsdiag(fit: StructTSResult | ArimaResult, options?: {
    gofLag?: number;
}): TsdiagResult;
