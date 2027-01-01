import type { DataFrame } from "../models/modelFrame.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link ppr}.
 *
 * @category Smoothing
 */
export interface PprOptions {
    /** The number of terms of the final model. */
    nterms: number;
    /** The number of terms to build before removing them down to nterms. Default `nterms`. */
    maxTerms?: number;
    /** How thoroughly the terms are refitted: 0 (not), 1 (the ridge functions and coefficients), 2 (default) or 3 (also the directions). */
    optlevel?: number;
    /** The smoother of the ridge functions: "supsmu" (default), "spline" (with `df`) or "gcvspline". */
    smMethod?: "supsmu" | "spline" | "gcvspline";
    /** supsmu's bass (0 to 10; outside that range 0, as R). Default `0`. */
    bass?: number;
    /** supsmu's span: 0 (default) for its cross-validation, or a value up to 1 (larger values 1, as R). */
    span?: number;
    /** The equivalent degrees of freedom of each ridge function for "spline". Default `5`. */
    df?: number;
    /** The penalty of each degree of freedom in GCV for "gcvspline". Default `1`. */
    gcvpen?: number;
    /** Case weights (non-negative). Default: equal. */
    weights?: readonly number[];
    /** The unit of `beta` in the result: "response" (default), that of the response, as R; "standardized", that of the response divided by `ys`, as up to 1.52.2. The fit is the same. */
    betaScale?: "response" | "standardized";
}
/**
 * Result of {@link ppr}.
 *
 * @category Smoothing
 */
export interface PprResult extends DataUsageResult {
    /** The directions: one column of unit length per term (variables x terms). */
    alpha: number[][];
    /** The coefficients of the terms, in the unit of the response as R's (see `betaScale`). */
    beta: number[];
    /** The unit of `beta`. A fit without it (saved by 1.52.2 or earlier) has "standardized" ones. */
    betaScale?: "response" | "standardized";
    /** The weighted residual sum of squares of the model. */
    gof: number;
    /** The weighted residual sum of squares for 1, 2, ..., maxTerms terms (0 below nterms). */
    gofn: number[];
    /** The weighted mean of the response. */
    yb: number;
    /** The root mean square of the response about yb. */
    ys: number;
    /** The equivalent degrees of freedom of each ridge function (the spline methods; 0 for supsmu). */
    edf: number[];
    /** The fitted values. */
    fitted: number[];
    /** The residuals y - fitted. */
    residuals: number[];
    /** The names of the variables. */
    xNames: string[];
    /** The number of terms (`nterms`). */
    mu: number;
    /** The maximum number of terms (`maxTerms`). */
    ml: number;
    /** R's warnings. */
    warnings: string[];
    /** Each term's ridge function as sorted (z, value) for predictions @internal */
    ridge: {
        z: number[];
        f: number[];
    }[];
}
/**
 * Projection pursuit regression of one response: y = yb + sum_m beta_m f_m(alpha_m' x). Equivalent to R's `ppr()`.
 * Built from Friedman's SMART with rStats.js's smoothers: R's fits come from SMART's Fortran search, which depends on
 * the data's order, ties and the compiler, so rStats.js's directions and gof agree with R's only roughly (within a few
 * per cent on smooth data without ties). A matrix of predictors (rows) with the response, or a formula with a data
 * frame.
 *
 * @param x Predictor matrix, with one row per observation.
 * @param y Numeric response for each observation.
 * @param options See {@link PprOptions}; `nterms` is required.
 *
 * @example
 * ```ts
 * const x = [[0.1, 0.4], [0.5, 0.2], [0.9, 0.8], [0.3, 0.9], [0.7, 0.1], [0.2, 0.6], [0.8, 0.5], [0.6, 0.3], [0.4, 0.7], [1, 0.9]];
 * const y = x.map(([a, b]) => Math.sin(2 * (a! + b!)));
 * ppr(x, y, { nterms: 1 }).gof;
 * ```
 *
 * @throws RangeError for missing values, weights of the wrong length or negative, nterms < 1 or nterms > maxTerms.
 * @category Smoothing
 */
export declare function ppr(x: readonly (readonly number[])[], y: readonly number[], options: PprOptions): PprResult;
/**
 * Projection pursuit regression with a formula and a data frame (numeric predictors; R's formula method).
 * @param formula Formula with the numeric response on the left and predictors on the right.
 * @param data Data frame containing the formula variables.
 * @param options See {@link PprOptions}; `nterms` is required.
 */
export declare function ppr(formula: string, data: DataFrame, options: PprOptions): PprResult;
/**
 * Predictions of a ppr fit at new rows of the predictors: each ridge function interpolated linearly between the fitted
 * cases and held constant beyond them. Equivalent to R's `predict.ppr()`.
 *
 * @example
 * ```ts
 * const x = [[0.1, 0.4], [0.5, 0.2], [0.9, 0.8], [0.3, 0.9], [0.7, 0.1], [0.2, 0.6], [0.8, 0.5], [0.6, 0.3], [0.4, 0.7], [1, 0.9]];
 * const fit = ppr(x, x.map(([a, b]) => Math.sin(2 * (a! + b!))), { nterms: 1 });
 * pprPredict(fit, [[0.5, 0.5]]);
 * ```
 *
 * @category Smoothing
 * @param fit Projection-pursuit regression fit returned by {@link ppr}.
 * @param newx New rows of predictor values at which to calculate predictions.
 */
export declare function pprPredict(fit: PprResult, newx: readonly (readonly number[])[]): number[];
