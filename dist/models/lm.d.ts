import type { DataUsage } from "../internal/dataUsage.js";
import { type MatrixInput } from "../linalg/matrix.js";
import { type QR } from "../linalg/qr.js";
import type { Sample } from "../htest/types.js";
import type { DataFrame } from "./modelFrame.js";
import { type Design, type ModelMatrixOptions } from "./modelMatrix.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
/**
 * Options for {@link lm}.
 *
 * @category Linear models and ANOVA
 */
export interface LmOptions extends NaActionOptions {
    /** Include an intercept (a column of ones before the columns of `x`). Default `true`. */
    intercept?: boolean;
    /** Weights for weighted least squares (non-negative; rows of weight 0 are left out of the fit). */
    weights?: Sample;
}
/**
 * Result of {@link lm}: the fit and the quantities of R's `summary(lm)`.
 *
 * @category Linear models and ANOVA
 */
export interface LmResult extends NaActionResult {
    /** Coefficients (intercept first); NaN for aliased columns. */
    coefficients: number[];
    /** Residuals y - fitted (rows with a missing value dropped; rows of weight 0 included). */
    residuals: number[];
    /** Fitted values, one per residual (R's `fitted.values`). */
    fittedValues: number[];
    /** Numerical rank of the model matrix. */
    rank: number;
    /** Residual degrees of freedom, n - rank (n counts the rows of non-zero weight). */
    dfResidual: number;
    /** The coefficient table of the columns that are not aliased, in their order. */
    coefTable: {
        /** Estimates (R's `Estimate`). */
        estimate: number[];
        /** Standard errors (R's `Std. Error`). */
        stdError: number[];
        /** t statistics (R's `t value`). */
        tValue: number[];
        /** Two-sided p-values (R's `Pr(>|t|)`). */
        pValue: number[];
    };
    /** Residual standard error. */
    sigma: number;
    /** R^2; 0 for a model with nothing beyond the intercept, as in R. */
    rSquared: number;
    /** Adjusted R^2; 0 for a model with nothing beyond the intercept, as in R. */
    adjRSquared: number;
    /**
     * Overall F statistic with its degrees of freedom. Absent (as is `fPValue`) when the model has nothing beyond the
     * intercept, where R's `summary(lm)` has no `fstatistic`.
     */
    fStatistic?: {
        /** The F statistic. */
        value: number;
        /** Numerator degrees of freedom (rank minus the intercept). */
        numdf: number;
        /** Denominator degrees of freedom (the residual degrees of freedom). */
        dendf: number;
    };
    /** p-value of the overall F test; absent with `fStatistic`. */
    fPValue?: number;
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** The QR decomposition of the (weighted) model matrix. */
    qr: QR;
    /** The model matrix (with the column of ones when there is an intercept) of the rows used, unweighted. */
    x: number[][];
    /** 0-based indices of the input rows used (the rows without a missing value; rows of weight 0 included). */
    rows: number[];
    /** The weights of the rows used, if any. */
    weights?: number[];
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
    /**
     * The number of input rows given, before the rows with a missing value were dropped (`vcovCL` uses it for a cluster
     * given per input row). R has no such element.
     */
    inputRowCount?: number;
    /** The sum of the formula's offset() terms (rows used), in a formula fit that has any: the least squares are those of y - offset. */
    offset?: number[];
}
/**
 * Options of {@link lm} with a formula.
 *
 * @category Linear models and ANOVA
 */
export interface LmFormulaOptions extends ModelMatrixOptions, NaActionOptions {
    /** Weights: an array parallel to the rows of `data`, or the name of a numeric column. */
    weights?: Sample | string;
}
/**
 * Result of {@link lm} with a formula: the fit of the model matrix, with the formula's terms.
 *
 * @category Linear models and ANOVA
 */
export interface LmFormulaResult extends LmResult {
    /** The formula. */
    formula: string;
    /** The response's name. */
    response: string;
    /** Names of the coefficients (the model matrix's column names). */
    coefNames: string[];
    /** The term of each coefficient (0 for the intercept). */
    assign: number[];
    /** Labels of the terms. */
    termLabels: string[];
    /** Degree of each term. */
    order: number[];
    /** The variables of the formula, the response first. */
    variables: string[];
    /** R's factors attribute of the terms (one array per variable, one code per term). */
    factors: number[][];
    /** 0-based indices of the rows of `data` used. */
    rows: number[];
    /** The model matrix (rows used). */
    x: number[][];
    /** The response (rows used). */
    y: number[];
    /** The weights (rows used), if any. */
    weights?: number[];
    /** The effects Q'y of the (weighted) fit, one per row of non-zero weight. */
    effects: number[];
    /** The weighted residual sum of squares. */
    rss: number;
    /** Number of rows of non-zero weight. */
    nObs: number;
    /** Whether this is an `aov` fit. */
    aov: boolean;
    /** R's warnings (from the model matrix and from `summary()`). */
    warnings: string[];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): `predict`, `emmeans` and the analyses of variance use it. Plain data, so a
     * copy of the fit (a spread or JSON) works as the fit. R keeps the like in `terms`, `xlevels` and `contrasts`.
     */
    formulaInfo?: FormulaModelInfo;
    /** The options given to `lm` (a frozen shallow copy), for the refits of `step`, `drop1`, `add1` and `mediate`. R has no such element. */
    fitOptions?: Readonly<LmFormulaOptions>;
}
/** summary.lm's warning of a residual variance negligible against the fitted values */
export declare const PERFECT_FIT = "essentially perfect fit: summary may be unreliable";
/** The formula fit (lm, and aov without Error()) */
export declare function lmFormulaFit(formula: string, d: Design, aov: boolean): LmFormulaResult;
/**
 * Fit a linear model from a formula. Equivalent to R's `lm(formula, data)`. With `weights` and `contrasts`, and the
 * quantities of `summary()`.
 *
 * The model matrix is that of {@link modelMatrix} (but the levels given by `levels` that have no row left are
 * dropped, as R's `drop.unused.levels`; a boolean column keeps both levels FALSE and TRUE); the fit is that of the matrix form (same pivoting and tolerance), its sums of squares computed
 * in double-double so that data with a large mean keep their accuracy. Rows with a missing value in a variable of the
 * formula or in the weights are dropped (`rows` lists those used).
 *
 * @param formula A formula such as `"y ~ A * B + x"`.
 * @param data The data frame: an object of columns.
 *
 * @param options See {@link LmFormulaOptions}.
 *
 * @example
 * ```ts
 * const fit = lm("y ~ g", { y: [2.1, 3.9, 6.2, 7.8, 10.1, 11.8], g: ["a", "a", "b", "b", "c", "c"] });
 * fit.coefNames;    // ["(Intercept)", "gb", "gc"]
 * fit.coefficients; // [3, 4, 7.95]
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function lm(formula: string, data: DataFrame, options?: LmFormulaOptions): LmFormulaResult;
/**
 * Fit a linear model by least squares, the predictors given as a matrix: R's `lm(y ~ x)` (or `y ~ x - 1` without
 * intercept, with `weights` for weighted least squares) together with `summary()`. Rows with a missing value in `x`,
 * `y` or the weights are dropped.
 *
 * @param x Predictors: a matrix (array of rows, one column per predictor) or a vector (one predictor).
 * @param y Response.
 *
 * @param options See {@link LmOptions}.
 *
 * @example
 * ```ts
 * const fit = lm([1, 2, 3, 4, 5], [2.1, 3.9, 6.2, 7.8, 10.1]);
 * fit.coefficients; // [0.05, 1.99]
 * fit.rSquared;     // 0.99731
 * ```
 */
export declare function lm(x: MatrixInput | Sample, y: Sample, options?: LmOptions): LmResult;
/** The quantities of a fit that the formula interface and the analyses of variance need besides the result */
export interface LmCore {
    result: LmResult;
    /** The rows of non-zero weight (indices into the rows given) */
    fitRows: number[];
    /** The effects Q'y of the (weighted) fit, one per row of non-zero weight (only for a precise fit) */
    effects: number[];
    /** The weighted residual sum of squares */
    rss: number;
    /** k when the response was fitted scaled by 2^-k, and the residual sum of squares of that scaled fit */
    yScale?: number;
    rssScaled?: number;
}
/**
 * Least squares on a full model matrix (the column of ones included when `intercept` is true). Rows of weight 0 are
 * left out of the fit and of the counts.
 *
 * The response is scaled by a power of 2, 2^-k, before the fit (exact; see src/internal/summary.ts), so that its sums
 * of squares stay in range: t, F, R^2 and the p-values come from the scaled fit, and the coefficients, residuals,
 * fitted values, effects, sigma and standard errors are multiplied by 2^k, the residual sum of squares by 2^2k.
 */
export declare function fitLm(Xall: number[][], Yall: number[], Wall: number[] | undefined, intercept: boolean, precise?: boolean): LmCore;
/**
 * The exponent qw of the weights of an lm fit's decomposition (#199): the field `weightExponent` of a decomposition of
 * the model matrix with the weights divided by 2^qw, 0 for the decomposition with the weights given
 */
export declare function qrWeightExponent(q: QR): number;
/**
 * Options for {@link confint}.
 *
 * @category Linear models and ANOVA
 */
export interface ConfintOptions {
    /** Confidence level. Default `0.95`. */
    level?: number;
}
/**
 * Confidence intervals for the coefficients of a linear model (NaN for aliased columns), for an `lm` fit.
 * Equivalent to R's `confint()`.
 *
 * @param fit The fitted linear model.
 * @param options See {@link ConfintOptions}.
 *
 * @example
 * ```ts
 * const fit = lm([1, 2, 3, 4, 5], [2.1, 3.9, 6.2, 7.8, 10.1]);
 * confint(fit); // { lower: [-0.58036, 1.79994], upper: [0.68036, 2.18006] }
 * confint(fit, { level: 0.9 }).lower; // [-0.41614, 1.84945]
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function confint(fit: LmResult, options?: ConfintOptions): {
    /** Lower limits, one per coefficient (R's first column, `2.5 %` by default). */
    lower: number[];
    /** Upper limits, one per coefficient (R's second column, `97.5 %` by default). */
    upper: number[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/**
 * Options for {@link predict}.
 *
 * @category Linear models and ANOVA
 */
export interface PredictOptions {
    /** `"none"` (default), `"confidence"` (for the mean response) or `"prediction"` (for a new observation). */
    interval?: "none" | "confidence" | "prediction";
    /** Confidence level of the interval. Default `0.95`. */
    level?: number;
}
/**
 * Predictions of a linear model at new values of the predictors, with standard errors and optionally intervals, for
 * an `lm` fit (`se.fit = TRUE`). Equivalent to R's `predict()`. Aliased columns are left out, as R does.
 *
 * @param newdata New predictor values, with the columns of `x` (no column of ones); for a fit from a formula, a data
 *   frame with the columns of the formula's variables, whose calls (`log(x)`, `poly(x, 2)`, `scale(x)`, `ns(x)`,
 *   `factor(g)`, ...) reuse what they learned in the fit (R's safe prediction) and whose `offset()` terms are added;
 *   rows with a missing value give NaN. The empty string "" of an empty cell is a missing value here, and in the new
 *   data of the other predictions, unless it is a level of the factor in the fit.
 *
 * @param fit The fitted linear model.
 * @param options See {@link PredictOptions}; `interval` selects confidence or prediction intervals.
 *
 * @example
 * ```ts
 * const fit = lm([1, 2, 3, 4, 5], [2.1, 3.9, 6.2, 7.8, 10.1]);
 * predict(fit, [6, 7]); // { fit: [11.99, 13.98], seFit: [0.19807, 0.25338] }
 * predict(fit, [6], { interval: "prediction" }); // { lwr: [11.119], upr: [12.861] }
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function predict(fit: LmResult, newdata: MatrixInput | Sample | DataFrame, options?: PredictOptions): {
    /** Predicted values, one per row of `newdata`. */
    fit: number[];
    /** Standard errors of the predicted means (R's `se.fit`). */
    seFit: number[];
    /** Lower limits of the intervals (absent with `interval: "none"`). */
    lwr?: number[];
    /** Upper limits of the intervals (absent with `interval: "none"`). */
    upr?: number[];
    /** 0-based rows of `newdata` whose prediction is not estimable from a rank-deficient fit (R's `attr(, "non-estim")`); present only when there are some. */
    nonEstimable?: number[];
    /** R's warning for those rows; present only when there are some. */
    warnings?: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
