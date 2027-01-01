import { type GlmFamilyName, type GlmFamilySpec, type GlmLink } from "./glmFamily.js";
import type { FormulaState } from "./formulaExpr.js";
import type { DataFrame } from "./modelFrame.js";
import type { Sample } from "../htest/types.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Working-correlation structures supported by geeglm.
 * @category Regression
 */
/**
 * Working correlation structures supported by a GEE fit.
 * @category Regression
 */
export type GeeCorrelation = "independence" | "exchangeable" | "ar1" | "unstructured" | "userdefined" | "fixed";
/** Cluster identifiers may be numeric, character, or logical.
 * @category Regression
 */
export type GeeId = readonly (number | string | boolean)[];
/** Coefficient covariance estimators.
 * @category Regression
 */
export type GeeStdErr = "san.se" | "jack" | "j1s" | "fij";
/** Options for a marginal generalized estimating equation fit.
 * @category Regression
 */
export interface GeeOptions extends NaActionOptions {
    /** Cluster identifier column or values. */
    id: string | GeeId;
    /** Within-cluster observation order or wave values; they enter by their rank among the distinct values (as geepack's: the AR(1) distance of waves 1, 2, 4, 5 is that of 1, 2, 3, 4). */
    waves?: string | Sample;
    /** Response distribution used by the estimating equations. */
    family?: GlmFamilyName | GlmFamilySpec;
    /**
     * The values of columns in order, as R's `factor(x, levels = ...)` (values matched by their text, so `1` and `"1"`
     * are one value; the empty string is missing; a value not listed is missing, its row dropped, as in R): the
     * response of a binomial model `{ y: [<0 value>, <1 value>] }` (exactly two, R's `geeglm(factor(y, levels = ...) ~
     * ...)`), a factor of the mean model the order of its levels (the first the reference).
     */
    levels?: LevelsOption;
    /** Link function for the response mean. */
    link?: GlmLink;
    /** Working correlation structure. */
    corstr?: GeeCorrelation;
    /** Standard-error estimator requested for the coefficient covariance. */
    "std.err"?: GeeStdErr;
    /** User-supplied or fixed pairwise working-correlation values. */
    zcor?: readonly (readonly number[])[] | Sample;
    /** Prior observation weights. */
    weights?: string | Sample;
    /** Known contribution to the linear predictor. */
    offset?: string | Sample;
    /** Whether to hold the scale parameter fixed at scale.value. */
    "scale.fix"?: boolean;
    /** Fixed scale parameter value when scale.fix is enabled. */
    "scale.value"?: number;
    /** Convergence tolerance: the iterations stop when every change of the coefficients, the correlation parameters and the scale is at most epsilon (absolute, as geepack's). */
    epsilon?: number;
    /** Maximum number of fitting iterations. */
    maxit?: number;
}
/** A fitted generalized estimating equation model.
 * @category Regression
 */
export interface GeeResult extends NaActionResult {
    /** Estimated marginal-model coefficients. */
    coefficients: number[];
    /**
     * Fitted marginal means, one per row of the model frame: the input rows without a missing value, the rows of weight 0
     * included, as geepack's (before 1.47.0 one per input row, NaN at the rows left out). {@link geePredict} without new
     * data pads them with NaN at the rows left out under `naAction: "exclude"`, and `naResid` pads any of these fields.
     */
    fittedValues: number[];
    /** Fitted linear predictors, one per row of the model frame (as `fittedValues`). */
    linearPredictors: number[];
    /** Response residuals, one per row of the model frame (as `fittedValues`). */
    residuals: number[];
    /** Pearson residuals, one per row of the model frame (as `fittedValues`; 0 at the rows of weight 0). */
    pearsonResiduals: number[];
    /** Robust sandwich covariance matrix of the coefficient estimates. */
    covariance: number[][];
    /** Model-based covariance matrix under the working correlation. */
    modelCovariance: number[][];
    /** Model-based covariance matrix under independence working correlation. */
    independenceCovariance: number[][];
    /** Estimated working-correlation parameter values. */
    alpha: number[];
    /** Scale or dispersion parameter. */
    scale: number;
    /** Number of coefficient-update iterations performed. */
    iterations: number;
    /** Whether the coefficient iteration met its convergence criterion. */
    converged: boolean;
    /** Response distribution used by the estimating equations. */
    family: GlmFamilyName;
    /** Link function for the response mean. */
    link: string;
    /** Working correlation structure. */
    corstr: GeeCorrelation;
    /** Standard-error estimator used by the fit. */
    stdErr: GeeStdErr;
    /** Names of the model-matrix columns. */
    columnNames: string[];
    /** Original data-row indices retained in the model frame. */
    rows: number[];
    /** Cluster identifiers corresponding to retained rows. */
    clusterIds: (number | string | boolean)[];
    /** Within-cluster observation order (0-based), or the rank of each given wave among the distinct wave values. */
    waves: number[];
    /** Warnings recorded while fitting or summarizing the model. */
    warnings: string[];
    /** Model-frame, design, and cluster information retained for downstream methods. */
    model: {
        /** Original model formula. */
        formula: string;
        /** The mean model's formula (the given one, offset() terms included). */
        meanFormula: string;
        /** The formula's offset() terms as written, e.g. "offset(log(t))". */
        offsetTerms: string[];
        /** Name of the data column supplied through the offset option, if any. */
        offsetOptionColumn: string | undefined;
        /** Whether an offset was supplied outside the formula. */
        hasExternalOffset: boolean;
        /** Model-matrix column to formula-term assignment. */
        termAssign: number[];
        /** Labels of the formula terms. */
        termLabels: string[];
        /** Name of the response variable. */
        responseVariable: string;
        /** Whether the mean model includes an intercept. */
        intercept: boolean;
        /** Model matrix for retained observations. */
        x: number[][];
        /** Response values for retained observations. */
        y: number[];
        /** Cluster identifiers for retained observations. */
        ids: (number | string | boolean)[];
        /** Within-cluster observation order (0-based), or the rank of each given wave among the distinct wave values. */
        waves: number[];
        /** Prior observation weights. */
        weights: number[];
        /** Known contribution to the linear predictor. */
        offset: number[];
        /** Response distribution used by the estimating equations. */
        family: GlmFamilyName | GlmFamilySpec;
        /** Link function for the response mean. */
        link: GlmLink | undefined;
        /** Working correlation structure. */
        corstr: GeeCorrelation;
        /** Whether the scale parameter is fixed. */
        scaleFix: boolean;
        /** Scale value used when scale is fixed. */
        scaleValue: number;
        /** Convergence tolerance for coefficient updates. */
        epsilon: number;
        /** Maximum number of fitting iterations. */
        maxit: number;
        /** User-supplied or fixed pairwise working-correlation values. */
        zcor: number[][] | undefined;
        /** Correlation information criterion of the fit, the CIC of geeQIC. */
        cic: number;
        /** Data frame retained for prediction and model comparisons. */
        data: DataFrame;
        /** The levels of the factors of the fit, by variable, for the predictions on new data (1.43.0). */
        factorLevels?: Record<string, readonly string[]>;
    };
    /**
     * The state of the formula's data-dependent calls (`poly()`, `scale()`, `ns()`, `bs()`, ...), with which the
     * predictions on new data and `emmeans` rebuild the design (R's safe prediction). Absent without such calls. R has
     * no such element.
     */
    formulaState?: FormulaState;
}
/** Coefficient and nuisance-parameter summary of a GEE fit.
 * @category Regression
 */
export interface GeeSummaryResult extends DataUsageResult {
    /** Original data-row indices retained in the model frame. */
    rows: string[];
    /** Column labels for the returned summary table. */
    columns: ["Estimate", "Std. Error", "Wald", "Pr(>|W|)"];
    /** Numeric values in the returned summary table. */
    values: number[][];
    /** Scale or dispersion parameter. */
    scale: number;
    /** Estimated working-correlation summary. */
    correlation: {
        /** Labels for the reported working-correlation rows. */
        rows: string[];
        /** Estimated working-correlation values. */
        estimate: number[];
    };
    /** Warnings recorded while fitting or summarizing the model. */
    warnings: string[];
}
/** A GEE coefficient covariance matrix.
 * @category Regression
 */
export interface GeeVcovResult extends DataUsageResult {
    /** Original data-row indices retained in the model frame. */
    rows: string[];
    /** Column labels for the returned summary table. */
    columns: string[];
    /** Numeric values in the returned summary table. */
    values: number[][];
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit. */
    warnings: string[];
}
/** Prediction options for a GEE fit.
 * @category Regression
 */
export interface GeePredictOptions {
    /** Optional data frame used to construct predictions. */
    newdata?: DataFrame;
    /** Prediction scale or covariance selection. */
    type?: "link" | "response";
    /** Offset values for new observations. */
    newoffset?: Sample;
}
/** Wald comparison table for GEE models.
 * @category Regression
 */
export interface GeeAnovaResult extends DataUsageResult {
    /** Original data-row indices retained in the model frame. */
    rows: string[];
    /** Column labels for the returned summary table. */
    columns: ["Df", "X2", "Pr(>Chi)"];
    /** Numeric values in the returned summary table. */
    values: number[][];
    /**
     * R's warnings, each once, in R's order (an empty array when there are none): those of the refits of the smaller
     * models of a sequential table.
     */
    warnings: string[];
}
/**
 * Options for selecting the covariance matrix returned by geeVcov.
 * @category Regression
 */
export interface GeeVcovOptions {
    /** Covariance matrix to return: robust sandwich or model-based. */
    type?: "robust" | "naive";
}
/**
 * Options for a GEE Wald analysis of variance.
 * @category Regression
 */
export interface GeeAnovaOptions {
    /** Wald test used for the sequential term comparison. */
    test?: "Wald";
}
/**
 * Quasi-likelihood information criteria returned by geeQIC.
 * @category Regression
 */
export interface GeeQICResult extends DataUsageResult {
    /** Quasi-likelihood under the independence model criterion. */
    QIC: number;
    /** Uncorrected quasi-likelihood information criterion. */
    QICu: number;
    /** Quasi-likelihood component. */
    Q: number;
    /** Correlation information criterion. */
    CIC: number;
    /** Number of fitted mean-model parameters. */
    params: number;
    /** Finite-sample corrected QIC. */
    QICC: number;
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit. */
    warnings: string[];
}
/**
 * Fit a marginal generalized estimating equation model.
 * Equivalent to `geepack::geeglm()` in R.
 * @param formula Formula specifying the response and marginal mean predictors.
 * @param data Data frame containing the response, predictors, and any named cluster or wave columns.
 * @param options See {@link GeeOptions}; `id` identifies clusters and the remaining fields configure the working correlation, family, weights, offsets, and fitting controls.
 * @category Regression
 */
export declare function geeglm(formula: string, data: DataFrame, options: GeeOptions): GeeResult;
/**
 * Return robust or model-based coefficient covariance.
 * Equivalent to R's `vcov()`.
 * @param fit Result returned by {@link geeglm}.
 * @param options Selects robust or model-based coefficient covariance.
 * @category Regression
 */
export declare function geeVcov(fit: GeeResult, options?: GeeVcovOptions): GeeVcovResult;
/**
 * Summarize the coefficient estimates of a GEE fit.
 * Equivalent to R's `summary.geeglm()`.
 * @param fit Result returned by {@link geeglm}.
 * @param options Reserved empty options object; no summary options are currently supported.
 * @category Regression
 */
export declare function geeSummary(fit: GeeResult, options?: Record<string, never>): GeeSummaryResult;
/**
 * Predict marginal means on the link or response scale.
 * Equivalent to R's `predict.geeglm()`.
 * @param fit Result returned by {@link geeglm}.
 * @param options See {@link GeePredictOptions}; may provide new data, prediction scale, and a new offset.
 * @category Regression
 */
export declare function geePredict(fit: GeeResult, options?: GeePredictOptions): number[];
/** geePredict without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function geePredictRows(fit: GeeResult, options?: GeePredictOptions): number[];
/**
 * Compare GEE terms or nested models using Wald tests.
 * Equivalent to R's `anova()`.
 * @param fit Full GEE fit to summarize or compare.
 * @param options Either a reduced nested GEE fit using the same observations and clusters, or {@link GeeAnovaOptions} for a term-wise Wald test.
 * @category Regression
 */
export declare function geeAnova(fit: GeeResult, options?: GeeAnovaOptions | GeeResult): GeeAnovaResult;
/**
 * Calculate quasi-likelihood information criteria for a GEE fit (Pan, 2001).
 * Equivalent to `geepack::QIC()` in R.
 * Quasi families with constant variance, quasipoisson, quasibinomial and inverse.gaussian are handled; a RangeError
 * says when there is no quasi-likelihood for the variance function.
 * @param fit Result returned by {@link geeglm}.
 * @category Regression
 */
export declare function geeQIC(fit: GeeResult): GeeQICResult;
