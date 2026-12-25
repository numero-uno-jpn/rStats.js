import { type FormulaModelInfo } from "./formulaPredict.js";
import type { FormulaState } from "./formulaExpr.js";
import { type DesignContrast } from "./modelMatrix.js";
import type { DataFrame } from "./modelFrame.js";
import type { Sample } from "../htest/types.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Algorithm used to fit a quantile-regression model.
 *
 * @category Regression
 */
export type RqMethod = "br" | "fn";
/** Options for {@link rq}.
 *
 * @category Regression
 */
export interface RqOptions extends NaActionOptions {
    /** Quantile probability or probabilities to fit. */
    tau?: number | Sample;
    /** Quantile-regression optimization method. */
    method?: RqMethod;
    /** Nonnegative prior observation weights. */
    weights?: Sample | string;
    /** Contrast coding specifications for factor predictors. */
    contrasts?: Record<string, DesignContrast>;
    /** Explicit level order for factor predictors. */
    levels?: LevelsOption;
    /** Maximum number of optimization iterations. */
    maxit?: number;
    /** Convergence tolerance for the optimization. */
    eps?: number;
}
/** Model data retained by a quantile-regression fit.
 *
 * @category Regression
 */
export interface RqModel {
    /** Model formula used to define the response and predictors. */
    formula: string;
    /** Numeric model matrix used by the fit. */
    x: number[][];
    /** Observed response values. */
    y: number[];
    /** Nonnegative prior observation weights. */
    weights: number[];
    /** Original data-row indices retained in the model frame. */
    rows: number[];
    /** Names of the columns in the model matrix. */
    columnNames: string[];
    /** Quantile probability or probabilities to fit. */
    tau: number[];
    /** Quantile-regression optimization method. */
    method: RqMethod;
}
/** Result returned by {@link rq}.
 *
 * @category Regression
 */
export interface RqResult extends NaActionResult {
    /** Estimated regression coefficients. */
    coefficients: Record<string, number | number[]>;
    /** Fitted conditional quantiles for the rows of the model frame (the complete rows, those of weight 0 included). */
    fittedValues: number[] | number[][];
    /** Response residuals for the rows of the model frame (the complete rows, those of weight 0 included). */
    residuals: number[] | number[][];
    /** Quantile check-loss objective value. */
    rho: number | number[];
    /** Whether the numerical fitting procedure met its convergence criterion. */
    converged: boolean;
    /** Number of iterations used by the fitting procedure. */
    iterations: number;
    /** Warnings recorded while fitting or summarizing the model. */
    warnings: string[];
    /** Model-frame and design information retained for downstream methods. */
    model: RqModel;
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /**
     * The state of the formula's data-dependent calls (`poly()`, `scale()`, `ns()`, `bs()`, ...), with which the
     * predictions on new data and `emmeans` rebuild the design (R's safe prediction). Absent without such calls. R has
     * no such element.
     */
    formulaState?: FormulaState;
}
/**
 * Fit a linear conditional quantile model. Equivalent to `quantreg::rq()` in R.
 * Uses the formula/model-matrix interface of other regression models.
 *
 * @param formula A formula such as `y ~ x`.
 * @param data A data frame of columns.
 * @param options Quantile, algorithm, and prior weights.
 * @example
 * ```ts
 * rq("y ~ x", { x: [1, 2, 3, 4], y: [2, 1, 4, 3] }, { tau: 0.5 });
 * ```
 * @category Regression
 */
export declare function rq(formula: string, data: DataFrame, options?: RqOptions): RqResult;
/**
 * Predict conditional quantiles for new observations. Equivalent to `quantreg::predict.rq()` in R.
 *
 * @param fit A fitted quantile-regression model returned by {@link rq}.
 * @param newdata Data frame of predictor values for the observations to predict.
 * @category Regression
 */
export declare function rqPredict(fit: RqResult, newdata: DataFrame): number[] | number[][];
/** Options for rqSummary.
 * @category Regression
 */
export interface RqSummaryOptions {
    /** Standard-error or interval method used for the summary. */
    se?: "nid" | "rank" | "ker" | "boot";
    /**
     * Number of bootstrap replicates for `se: "boot"` (R's `R`, default 200). The resampling draws from the package's random
     * stream, so `setSeed(s)` before the call gives R's result after `set.seed(s)`.
     */
    R?: number;
    /** Bootstrap method for `se: "boot"`. Only `"xy"` (the pairs bootstrap, R's default) is supported. */
    bsmethod?: "xy";
    /** Estimated coefficient covariance matrix or matrices. */
    covariance?: boolean;
    /**
     * Confidence level of the rank intervals (`se: "rank"`, default 0.9). The `"nid"` standard errors do not depend on it:
     * their bandwidth is that of level 0.95, as R's (whose `alpha` changes the rank intervals only).
     */
    level?: number;
    /** The iid form of the rank test (R's `iid`). Only `true` (the default) is supported with `se: "rank"`; `"nid"` does not use it. */
    iid?: boolean;
}
/** A coefficient row in an rq summary.
 * @category Regression
 */
export interface RqCoefficientSummary {
    /** Quantile probability or probabilities to fit. */
    tau: number;
    /** Model term represented by this coefficient row. */
    term: string;
    /** Estimated coefficient value. */
    estimate: number;
    /**
     * NaN for `se = "rank"`, which gives an interval (`lower`, `upper`) instead. NaN, with a warning, also where double
     * precision cannot tell the columns of the design apart (x and x^2 with x = 1e9 + 0..20); the limits too
     */
    stdError: number;
    /** Wald test statistic for the coefficient. */
    statistic: number;
    /** Two-sided p-value associated with the coefficient statistic. */
    pValue: number;
    /**
     * The confidence limits of `se = "rank"` (R's `lower bd` and `upper bd`); an unbounded limit (few rows) is
     * `-Infinity`, where R reports `-.Machine$double.xmax`.
     * With tied residuals the limit is the one the same path gives when the ties are taken apart by a very small noise (the
     * middle one of nine such paths, always the same ones), where the solution is unique whatever the order of the rows.
     * With whole-number data the limits of y at tau and of -y at 1 - tau differ in 2 to 3 % of the data sets: the rule of
     * quantreg that is followed takes the two directions of the test differently where its start is not unique.
     */
    lower?: number;
    /** Upper confidence limit of `se = "rank"`; an unbounded limit is `Infinity`, where R reports `.Machine$double.xmax`. */
    upper?: number;
}
/** Result of rqSummary.
 * @category Regression
 */
export interface RqSummaryResult extends DataUsageResult {
    /** Estimated regression coefficients. */
    coefficients: RqCoefficientSummary[];
    /** Estimated coefficient covariance matrix or matrices. */
    covariance?: number[][][];
    /** Standard-error or interval method used for the summary. */
    se: string;
    /** Warnings recorded while fitting or summarizing the model. */
    warnings: string[];
}
/** Options for confidence prediction intervals.
 * @category Regression
 */
export interface RqPredictOptions {
    /** Whether prediction output includes confidence intervals. */
    interval?: "none" | "confidence";
    /** Prediction scale or confidence-interval construction method. */
    type?: "none" | "direct" | "percentile";
    /**
     * Confidence level of the intervals (default 0.95). With `type: "none"` it sets the t quantile only: the nid
     * covariance is that of {@link rqSummary} (its bandwidth that of level 0.95), as R's.
     */
    level?: number;
}
/** Result of confidence prediction.
 * @category Regression
 */
export interface RqPredictResult extends DataUsageResult {
    /** Predicted conditional quantiles or fitted values. */
    fit: number[] | number[][];
    /** Lower confidence limit for the coefficient. */
    lower?: number[] | number[][];
    /** Upper confidence limit for the coefficient. */
    upper?: number[] | number[][];
    /** Confidence level for reported intervals. */
    level: number;
    /** Prediction scale or confidence-interval construction method. */
    type: string;
}
/** Coefficient summary with Hall–Sheather bandwidth and the nid sandwich covariance. Equivalent to R's `summary.rq()`.
 *
 * @param fit A fitted quantile-regression model returned by {@link rq}.
 * @param options See {@link RqSummaryOptions}; selects the standard-error method and confidence level.
 * @category Regression
 */
export declare function rqSummary(fit: RqResult, options?: RqSummaryOptions): RqSummaryResult;
/** Confidence intervals for conditional quantile predictions using nid or direct quantile refits. Equivalent to R's `predict.rq()`.
 *
 * @param fit A fitted quantile-regression model returned by {@link rq}.
 * @param newdata Data frame of predictor values for the observations to predict.
 * @param options See {@link RqPredictOptions}; controls interval type and confidence level.
 * @category Regression
 */
export declare function rqPredictInterval(fit: RqResult, newdata: DataFrame, options?: RqPredictOptions): RqPredictResult;
/** Test equality of slopes across quantiles in a multiple-tau fit. Equivalent to R's `anova.rq()`.
 * @param fit A fitted quantile-regression model returned by {@link rq}.
 * @category Regression
 */
export declare function rqAnova(fit: RqResult): RqWaldResult;
/** Return the joint Wald test of equality of slopes across quantiles.
 * @param fit A fitted multiple-tau quantile-regression model returned by {@link rq}.
 * @param joint Set to `true` to request the joint test.
 */
export declare function rqAnova(fit: RqResult, joint: true): RqWaldResult;
/** Return a separate Wald test for each quantile slope.
 * @param fit A fitted multiple-tau quantile-regression model returned by {@link rq}.
 * @param joint Set to `false` to request separate tests.
 */
export declare function rqAnova(fit: RqResult, joint: false): RqWaldResult[];
/** Select joint or separate Wald tests at runtime.
 * @param fit A fitted multiple-tau quantile-regression model returned by {@link rq}.
 * @param joint Whether to test the slopes jointly or separately.
 */
export declare function rqAnova(fit: RqResult, joint: boolean): RqWaldResult | RqWaldResult[];
/** Compare nested single-quantile models with a Wald test.
 * @param fit The larger fitted quantile-regression model returned by {@link rq}.
 * @param reduced The nested reduced model, fitted to the same observations and weights.
 */
export declare function rqAnova(fit: RqResult, reduced: RqResult): RqWaldResult;
/** Result of a quantile-regression Wald comparison.
 * @category Regression
 */
export interface RqWaldResult extends DataUsageResult {
    /** Joint Wald statistic for the tested slope restrictions across quantiles. */
    statistic: number;
    /** Numerator degrees of freedom for the Wald test. */
    df: number;
    /** Residual degrees of freedom used for the reference distribution. */
    dfResidual: number;
    /** P-value for the joint Wald comparison. */
    pValue: number;
    /** Wald comparison method used for the multi-quantile test. */
    method: "Wald";
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the fits, then anova.rq's
     * "n non-positive fis" (experiments/check134-C2-misc2.json; R then stops where its covariance is singular).
     */
    warnings: string[];
}
