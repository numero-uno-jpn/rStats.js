import type { DataFrame } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import { type SurvFormulaInfo } from "./survivalFormula.js";
import { type LevelsOption } from "../internal/levels.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
/** Built-in parametric distributions supported by {@link survreg}.
 * @category Survival analysis
 */
export type SurvregDistribution = "extreme" | "logistic" | "gaussian" | "weibull" | "exponential" | "rayleigh" | "loggaussian" | "lognormal" | "loglogistic" | "t";
/** Censoring representation accepted by {@link survreg}.
 * @category Survival analysis
 */
export type SurvregType = "right" | "left" | "interval" | "interval2";
/** Iteration controls for {@link survreg}.
 * @category Survival analysis
 */
export interface SurvregControl {
    /** Maximum number of iterations. Default `30`. */
    maxiter?: number;
    /** Relative tolerance for convergence. Default `1e-9`. */
    relTolerance?: number;
    /** Tolerance for the Cholesky decomposition of the information matrix. Default `1e-10`. */
    tolerChol?: number;
}
/** Options for {@link survreg}.
 * @category Survival analysis
 */
export interface SurvregOptions {
    /** The coding of the response. Default `"right"`. */
    type?: SurvregType;
    /**
     * The values of the inputs in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing). Arrays (right and left censoring): `event: [<censored value>, <event
     * value>]` codes the event (R's `Surv(time, event == <event value>)`; any value not listed and not missing is an
     * error). Formula: the keys are columns; the event column of `Surv()` takes `[<censored value>, <event value>]`
     * (exactly two; a value not listed is missing, its row dropped, as in R), a factor or `strata()` column the order
     * of its levels. Without it, the event is read by Surv()'s codings and factor levels are sorted.
     */
    levels?: LevelsOption;
    /** The end of each interval, for `"interval"` and `"interval2"` data. */
    time2?: readonly number[];
    /** The distribution of the response. Default `"weibull"`. */
    dist?: SurvregDistribution;
    /** Case weights, one per observation (positive). Default all 1. */
    weights?: readonly number[];
    /** An offset added to the linear predictor, one per observation. Default all 0. */
    offset?: readonly number[];
    /** Strata, one per observation; each stratum gets its own scale. */
    strata?: readonly (string | number | boolean)[];
    /** A fixed scale (positive). Default: estimated. It is not valid with several strata. */
    scale?: number;
    /** Starting values: one per coefficient, or one per coefficient and log scale. */
    init?: readonly number[];
    /** Degrees of freedom of the t distribution (default 4, at least 3); `parms` is the same, as R names it (give one). */
    df?: number;
    /** R's name for `df`: the degrees of freedom of the t distribution (give one of the two). */
    parms?: number;
    /** Iteration controls. */
    control?: SurvregControl;
    /**
     * The robust (sandwich) variance (R's `robust`): `var` becomes the sum over the observations (or over the `cluster`s)
     * of the weighted dfbeta residuals' cross-product (the model-based one is kept as `naiveVar`) and the table's
     * standard errors, z and p follow it. Default `false`, or `true` with a `cluster`.
     */
    robust?: boolean;
    /**
     * The cluster of each observation (R's `cluster()`); with it the variance is the robust one summed over the clusters.
     * In the formula form, a `cluster(id)` term. A row whose label is missing (null or NaN) is left out.
     */
    cluster?: readonly (string | number | boolean | null)[];
    /** Whether to fit an intercept. Default `true`. */
    intercept?: boolean;
    /** A confidence level. Not used by the fit, whose table has no intervals. */
    confLevel?: number;
}
/** Coefficient and log-scale summary table.
 * @category Survival analysis
 */
export interface SurvregTable {
    /** The coefficients, followed by the log scale (or one entry per stratum). */
    value: number[];
    /** Their standard errors. */
    se: number[];
    /** The Wald statistics, value / se. */
    z: number[];
    /** The two-sided normal p-values of `z`. */
    p: number[];
}
/** Result of {@link survreg}, including the fitted model data needed by diagnostics.
 * @category Survival analysis
 */
export interface SurvregResult extends NaActionResult {
    /** The regression coefficients (intercept first when present). */
    coefficients: number[];
    /** Their names. */
    coefNames: string[];
    /** The scale of each stratum (fixed or estimated). */
    scale: number[];
    /** The summary table: coefficients and log scales with standard errors, z and p. */
    table: SurvregTable;
    /** The levels of the strata. */
    strataLevels: (string | number | boolean)[];
    /** Whether an offset was given. */
    hasOffset: boolean;
    /** The intercept-only model's intercept and log scale. */
    icoef: number[];
    /** Covariance of the coefficients and log scales (the robust one when `usedRobust`). */
    var: number[][];
    /** Whether `var` is the robust variance (a `cluster` or `robust: true`; R's `robust`). */
    usedRobust?: boolean;
    /** The model-based variance (R's `naive.var`), only when `usedRobust`. */
    naiveVar?: number[][];
    /** The number of clusters, only with a `cluster`. */
    nCluster?: number;
    /** Log-likelihoods of the intercept-only model and of the model. */
    loglik: [number, number];
    /** Iterations. */
    iter: number;
    /** Degrees of freedom of the model (coefficients and estimated scales). */
    df: number;
    /** Degrees of freedom of the intercept-only model. */
    idf: number;
    /** Residual degrees of freedom. */
    dfResidual: number;
    /** Observations used. */
    n: number;
    /** Linear predictors of the observations used. */
    linearPredictors: number[];
    /** Means of the columns of the model matrix. */
    means: number[];
    /** The score at the estimates. */
    score: number[];
    /** Row names of the table: the coefficients, then Log(scale) or the strata. */
    tableRowNames: string[];
    /** Estimates of the table's rows. */
    value: number[];
    /** Their standard errors. */
    se: number[];
    /** Their z statistics. */
    z: number[];
    /** Their p-values. */
    p: number[];
    /** Likelihood-ratio statistic of the model against the intercept-only model. */
    chi: number;
    /** Its degrees of freedom. */
    chiDf: number;
    /** Its p-value. */
    chiP: number;
    /** The distribution. */
    dist: SurvregDistribution;
    /** Degrees of freedom of the t distribution. */
    distributionDf: number;
    /** The distribution's parameter (R's `parms`). */
    parms: number;
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** The model matrix of the observations used. */
    x: number[][];
    /** Offsets of the observations used. */
    offset: number[];
    /** 0-based indices of the observations used. */
    rows: number[];
    /** Weights of the observations used. */
    weights: number[];
    /** Stratum of each observation used (0-based). */
    strata: number[];
    /** Response on the scale of the distribution (log time for the log distributions). */
    y: number[];
    /** Lower ends of the observations on that scale. */
    lower: number[];
    /** Upper ends. */
    upper: number[];
    /** Censoring status (0 right, 1 exact, 2 left, 3 interval). */
    status: number[];
    /** The type of the survival data. */
    type: SurvregType;
    /** Warnings. */
    warnings: string[];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /** The formula's coefficient names, terms and strata, for the predictions on new data. R has no such element. */
    survInfo?: SurvFormulaInfo;
    /**
     * The covariance in the fit's scaled coordinates (coefficient j times 2^xExponent[j]): `survregPredict`,
     * `survregResiduals` and `tobitSummary` use it for covariates far from 1 in size. R has no such element.
     */
    numericState?: SurvregNumericState;
}
/**
 * The covariance of a survreg fit in its scaled coordinates (coefficient j times 2^xExponent[j]; the result's field
 * `numericState`).
 *
 * @category Survival analysis
 */
export interface SurvregNumericState {
    V: number[][];
    xExponent: number[];
    /**
     * The robust variance in the same coordinates (a fit with `robust` or `cluster`); `survregPredict` takes its standard
     * errors from it. `V` stays the model-based one, which the dfbeta and ld residuals use
     */
    robustV?: number[][];
    /**
     * For a response of extreme size (2^e, |e| above 300, a location-scale distribution): `V` and `robustV` are those of
     * the response divided by 2^e, whose squares would over- or underflow
     */
    yExponent?: number;
    /**
     * For a design whose columns are nearly collinear (`x + I(x^2)` or `x * z` with x far from 0): the coordinates of the
     * fit. With X the design in the scaled units, X = Q R (Q orthogonal, R upper triangular), `b` = R times the
     * coefficients and `V` (`robustV`) their covariance, the log scales after them. The variances of predictions and the
     * residuals are formed from these: the entries of the covariance in the units of the design cancel
     */
    basis?: {
        r: number[][];
        b: number[];
        V: number[][];
        robustV?: number[][];
    };
}
/** Prediction options for {@link survregPredict}.
 * @category Survival analysis
 */
export interface SurvregPredictOptions {
    /**
     * `"lp"` (default, also `"linear"` and `"link"`): the linear predictor; `"response"`: the predicted time; `"quantile"`:
     * quantiles of the time; `"uquantile"`: quantiles on the model's scale. R's default is `"response"`; rStats.js keeps
     * `"lp"` so that existing code does not change (see the differences from R).
     */
    type?: "lp" | "linear" | "link" | "response" | "quantile" | "uquantile";
    /** The probabilities of the quantile types. Default `[0.1, 0.9]`. */
    p?: number | readonly number[];
    /** New covariates, one row per case, without the intercept column. Default: the fit's own rows. */
    newX?: readonly (readonly number[])[];
    /** The stratum of each new case; needed for a fit with several strata when `newX` is given. */
    newStrata?: readonly (string | number | boolean)[];
    /** The offset of each new case (used when the fit had an offset). */
    newOffset?: readonly number[];
    /** Also return the standard errors of the predictions. Default `false`. */
    seFit?: boolean;
    /** For a fit from a formula: new data with the formula's variables (instead of newX and newStrata). */
    newdata?: DataFrame;
}
/** Predictions and their standard errors.
 * @category Survival analysis
 */
export interface SurvregPredictionResult {
    /** The predictions; a matrix (one row per case, one column per probability) for several quantiles. */
    fit: number[] | number[][];
    /** The standard errors of `fit`, laid out the same way. */
    seFit?: number[] | number[][];
    /** Warnings raised by the prediction. */
    warnings: string[];
}
/** Residual options for {@link survregResiduals}.
 * @category Survival analysis
 */
export interface SurvregResidualsOptions {
    /** The kind of residual. Default `"response"`. */
    type?: "response" | "deviance" | "working" | "dfbeta" | "dfbetas" | "ldcase" | "ldresp" | "ldshape" | "matrix";
    /** Multiply the residuals by the case weights. Default `false`. */
    weighted?: boolean;
}
/**
 * The covariance in the fit's scaled coordinates (coefficient j times 2^xExponent[j], the field `numericState`), for
 * statistics of covariates far from 1 in size
 */
export declare function survregScaledState(fit: SurvregResult): SurvregNumericState | undefined;
/**
 * Fit a parametric survival regression model. Equivalent to R's `survival::survreg()`.
 *
 * Supports right, left and interval censoring, separate log-scales by stratum, case weights, offsets and the
 * extreme-value, logistic, Gaussian and t families (including their log-time forms).
 *
 * @param time Observed time or lower interval endpoint.
 * @param event The event indicator. Right and left censoring: coded as R's `Surv()` reads it, 0/1 (1 an event), 1/2 (2 an
 *   event; the coding when the largest value is 2) or true/false (true an event), any other value an error; with
 *   `levels.event`, any two values. Interval data: 0 = right, 1 = exact, 2 = left, 3 = interval censored.
 * @param x Predictor matrix (one row per observation); the intercept is added by default.
 * @param options Distribution, censoring, weights, strata, scale, starting values and iteration controls.
 * @returns The fitted coefficients, covariance, likelihoods, score, summary table and data needed for predictions/residuals.
 *
 * @example
 * ```ts
 * const fit = survreg([1, 2, 3, 4, 5, 6], [1, 1, 0, 1, 0, 1], [[0], [1], [0], [1], [0], [1]], { dist: "weibull" });
 * fit.coefficients.length; // 2
 * ```
 *
 * @category Survival analysis
 */
export declare function survreg(time: readonly number[], event?: readonly (number | string | boolean | null)[], x?: readonly (readonly number[])[], options?: SurvregOptions): SurvregResult;
/**
 * Fit a parametric survival regression from a formula. The call followed is `survreg(Surv(time, status) ~ ..., data)`:
 * the response `Surv(time, status)` (status 0/1, 1/2 or logical, or an expression); on the right, any terms of a
 * model formula (calls, factors, interactions, `.`) and `strata(g)` (one scale per stratum, named as R: `"sex=1"`).
 * Rows with a missing value are dropped (`rows` lists those used).
 *
 * @param formula - a `Surv(time, status) ~ predictors` model formula.
 * @param data - the columns referenced by the response and predictor terms.
 * @param options - distribution, censoring, weights, strata, scale, and fitting controls.
 *
 * @example
 * ```ts
 * const d = { time: [1, 2, 3, 4, 5, 6], status: [1, 1, 0, 1, 0, 1], x: [0, 1, 0, 1, 0, 1] };
 * survreg("Surv(time, status) ~ x", d).coefNames; // ["(Intercept)", "x"]
 * ```
 */
export declare function survreg(formula: string, data: DataFrame, options?: SurvregFormulaOptions): SurvregResult;
/**
 * Options of {@link survreg} with a formula: those of the matrix form without the arrays the formula gives, weights
 * as an array parallel to the rows of `data` or a column name, and the coding of factors.
 *
 * @category Survival analysis
 */
export interface SurvregFormulaOptions extends Omit<SurvregOptions, "type" | "time2" | "strata" | "weights" | "offset" | "intercept" | "cluster">, NaActionOptions {
    /** Case weights: an array parallel to the rows of `data`, or the name of a column. */
    weights?: readonly (number | null)[] | Float64Array | string;
    /** A contrast per factor (default `"contr.treatment"`). */
    contrasts?: Record<string, ContrastName>;
}
/**
 * Predictions from a parametric survival regression fit. Equivalent to R's `predict.survreg()`.
 * @param fit A fit returned by {@link survreg}.
 * @param options Prediction type, quantile probabilities and optional new covariates.
 * @returns Predictions; a matrix is returned for multiple quantiles.
 * @example
 * ```ts
 * const fit = survreg([1, 2, 3, 4, 5], [1, 1, 0, 1, 0], [[0], [1], [0], [1], [0]]);
 * survregPredict(fit, { type: "response" });
 * ```
 * @category Survival analysis
 */
export declare function survregPredict(fit: SurvregResult, options?: SurvregPredictOptions): number[] | number[][] | SurvregPredictionResult;
/**
 * Residuals from a parametric survival regression fit. Equivalent to R's `residuals.survreg()`.
 * @param fit A fit returned by {@link survreg}.
 * @param options Residual type and whether to multiply by case weights.
 * @returns A vector or matrix of residual diagnostics.
 * @example
 * ```ts
 * const fit = survreg([1, 2, 3, 4, 5], [1, 1, 0, 1, 0]);
 * survregResiduals(fit, { type: "working" });
 * ```
 * @category Survival analysis
 */
export declare function survregResiduals(fit: SurvregResult, options?: SurvregResidualsOptions): number[] | number[][];
/**
 * survregResiduals without the padding of naAction "exclude" (one value per row used), for the internal callers.
 * `inBasis`: the dfbeta of the coefficients of `numericState.basis`, for a fit that has one
 */
export declare function survregResidualsRows(fit: SurvregResult, options?: SurvregResidualsOptions, inBasis?: boolean): number[] | number[][];
