import { type GivenModerators } from "../internal/newmods.js";
import { type LmResult } from "./lm.js";
import type { MatrixInput } from "../linalg/matrix.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import type { DataFrame } from "./modelFrame.js";
import type { DataUsage, DataUsageResult } from "../internal/dataUsage.js";
/**
 * metafor's `level` (its help page misc-options): values of 1 and above are percentages, values in (0.5, 1) proportions
 * and values in (0, 0.5] two-sided alpha levels, so 95, 0.95 and 0.05 are the same level; the result is the percentage
 * (1.35.1: earlier versions took every value as a percentage, so 0.95 was a 0.95% interval). 0 and other values in
 * [0, 100] are returned as they are (checked by the caller); a number outside [0, 100] is an error. @internal
 */
export declare function metaforLevel(level: number): number;
/** Estimator for the between-study variance. "PMM" is the median-unbiased Paule-Mandel estimator, "GENQ" the
 * generalized Q-statistic estimator and "GENQM" its median-unbiased version (the last two need `weights`; 1.35.0).
 * @category Meta-analysis
 */
export type MetaMethod = "EE" | "FE" | "DL" | "HE" | "HS" | "HSk" | "SJ" | "ML" | "REML" | "EB" | "PM" | "PMM" | "GENQ" | "GENQM";
/** Inference method for model coefficients.
 * @category Meta-analysis
 */
export type MetaTest = "z" | "t" | "knha";
/** Effect-size measure supported by {@link escalc}: from 2x2 tables RR, OR, RD and PETO (Peto's log odds ratio), from
 * event counts and person-times IRR and IRD, from single groups PLO (log odds of a proportion), PLN (log proportion),
 * PR (raw proportion; PLN and PR 1.35.0) and IRLN (log incidence rate), and MD, SMD and ZCOR.
 * @category Meta-analysis
 */
export type EscalcMeasure = "RR" | "OR" | "RD" | "PETO" | "IRR" | "IRD" | "PLO" | "PLN" | "PR" | "IRLN" | "MD" | "SMD" | "ZCOR";
/** Options for {@link escalc}.
 * @category Meta-analysis
 */
export interface EscalcOptions {
    /** The 2x2 tables (RR, OR, RD, PETO): events of group 1. */
    ai?: readonly number[];
    /** The 2x2 tables: non-events of group 1. */
    bi?: readonly number[];
    /** The 2x2 tables: events of group 2. */
    ci?: readonly number[];
    /** The 2x2 tables: non-events of group 2. */
    di?: readonly number[];
    /** The means of group 1 (MD, SMD). */
    m1i?: readonly number[];
    /** The standard deviations of group 1 (MD, SMD). */
    sd1i?: readonly number[];
    /** The sizes of group 1 (MD, SMD). */
    n1i?: readonly number[];
    /** The means of group 2 (MD, SMD). */
    m2i?: readonly number[];
    /** The standard deviations of group 2 (MD, SMD). */
    sd2i?: readonly number[];
    /** The sizes of group 2 (MD, SMD). */
    n2i?: readonly number[];
    /** The correlations (ZCOR). */
    ri?: readonly number[];
    /** The sample sizes (ZCOR), or the group sizes of single groups (PLO; an alternative to `mi`). */
    ni?: readonly number[];
    /** Events of group 1 (IRR, IRD). */
    x1i?: readonly number[];
    /** Person-times of group 1 (IRR, IRD). */
    t1i?: readonly number[];
    /** Events of group 2 (IRR, IRD). */
    x2i?: readonly number[];
    /** Person-times of group 2 (IRR, IRD). */
    t2i?: readonly number[];
    /** Events of single groups (PLO, IRLN). */
    xi?: readonly number[];
    /** Non-events of single groups (PLO; or give `ni`, the group sizes). */
    mi?: readonly number[];
    /** Person-times of single groups (IRLN). */
    ti?: readonly number[];
    /** The amount added to the cells of the tables (default 1/2). */
    add?: number;
    /** When `add` is added: to the tables with a zero cell, to all, to all if any has one, or never (default "only0"). */
    to?: "only0" | "all" | "if0all" | "none";
    /** Drop the tables with no events (or only events) in both groups (default false, as metafor). */
    drop00?: boolean;
}
/** Study-level estimates returned by {@link escalc}.
 * @category Meta-analysis
 */
export interface EscalcResult {
    /** The study estimates (on the log scale for ratio measures). */
    yi: number[];
    /** The sampling variances of the estimates. */
    vi: number[];
    /** The measure that was computed. */
    measure: EscalcMeasure;
    /** The warnings of the call. */
    warnings: string[];
}
/** Iteration controls for {@link rma}.
 * @category Meta-analysis
 */
export interface RmaControl {
    /**
     * The starting value of tau^2 for the iterative estimators (ML, REML; default: the Hedges estimate). Without it, the
     * larger maximum is taken where the likelihood has two (metafor gives the one near its start).
     */
    tau2Init?: number;
    /**
     * The convergence threshold: the iteration stops when tau^2 changes by less than this (default 1e-5). Without it, a
     * stop where the log-likelihood is more than 1e-5 below the maximum goes on to the maximum (with estimates in small
     * units a change of 1e-5 is a large one; metafor stops there).
     */
    threshold?: number;
    /** The maximum number of iterations (default 100). */
    maxiter?: number;
    /** The multiplier of each Fisher scoring step (default 1). */
    stepadj?: number;
    /** The relative tolerance of the root search of the PM and PMM estimators (default 1e-14). */
    tol?: number;
    /** The upper end of the root search for tau^2 of the PM and PMM estimators (not EB's, as metafor). */
    tau2Max?: number;
}
/** A moderator matrix with optional column and row names.
 * @category Meta-analysis
 */
export interface ModeratorMatrix extends Record<string, unknown> {
    /** The matrix as an array of rows. */
    rows?: readonly (readonly number[])[];
    /** The matrix as an array of columns. */
    columns?: readonly (readonly number[])[];
    /** The dimensions: [number of rows, number of columns]. */
    dim?: readonly number[];
    /** The names of the rows (null: none). */
    rowNames?: readonly string[] | string | null;
    /** The names of the columns (null: none). */
    colNames?: readonly string[] | string | null;
}
/** Options for {@link rma}.
 * @category Meta-analysis
 */
export interface RmaOptions {
    /** The estimator of tau^2 (default "REML"). */
    method?: MetaMethod;
    /** Moderators: a one-sided formula (with `data`), a vector or a matrix. */
    mods?: MatrixInput | readonly number[] | string | ModeratorMatrix;
    /** The data frame that the formula of `mods` refers to. */
    data?: DataFrame;
    /**
     * Whether the model has an intercept (default true; without moderators it has one whatever this says, as metafor). An
     * own column of 1 among the moderators is the intercept and becomes the first coefficient, as in metafor.
     */
    intercept?: boolean;
    /** The tests and intervals of the coefficients: "z", "t" or "knha" (default "z"). */
    test?: MetaTest;
    /** Confidence level in percent (default 95); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
    /** Iteration controls. */
    control?: RmaControl;
    /**
     * User-defined weights of the estimates (non-negative, one per estimate): the coefficients are their weighted least
     * squares estimates with the covariance (X'AX)^-1 X'A M A X (X'AX)^-1, M = diag(vi + tau^2), A = diag(weights)
     * (metafor's `weights`). The estimators GENQ and GENQM use them for tau^2 and require them; the other estimators of
     * tau^2 do not depend on them. Default: the inverse-variance weights 1/(vi + tau^2).
     */
    weights?: readonly number[];
}
/** A numeric matrix with its dimensions and dimnames.
 * @category Meta-analysis
 */
export interface NumericMatrix extends Record<string, unknown> {
    /** The dimensions: [number of rows, number of columns]. */
    dim: number[];
    /** The names of the rows (null: none). */
    rowNames: string | string[] | null;
    /** The names of the columns (null: none). */
    colNames: string | string[] | null;
    /** The matrix as an array of rows. */
    rows: number[][];
}
/** Fitted meta-analysis model returned by {@link rma}.
 * @category Meta-analysis
 */
export interface RmaResult extends DataUsageResult {
    /** The coefficient estimates, as a column matrix. */
    beta: NumericMatrix;
    /** The standard errors of the coefficients (a number when there is one coefficient). */
    se: number | number[];
    /** The test statistics of the coefficients. */
    zval: number | number[];
    /** The two-sided p-values of the coefficient tests. */
    pval: number | number[];
    /** The lower bounds of the confidence intervals of the coefficients. */
    "ci.lb": number | number[];
    /** The upper bounds of the confidence intervals of the coefficients. */
    "ci.ub": number | number[];
    /** The estimate of the between-study variance (0 for equal effects). */
    tau2: number;
    /** The standard error of tau2 (NaN for equal effects). */
    "se.tau2": number;
    /** The test statistic of (residual) heterogeneity. */
    QE: number;
    /** The p-value of the test of (residual) heterogeneity. */
    QEp: number;
    /** The omnibus test statistic of the moderator coefficients. */
    QM: number;
    /** The p-value of the omnibus test. */
    QMp: number;
    /** The percentage of heterogeneity explained by the moderators (null without moderators). */
    R2: number | null;
    /** The number of coefficients. */
    p: number;
    /** The number of coefficients tested by the omnibus test. */
    m: number;
    /** The I^2 statistic in percent. */
    I2: number;
    /** The H^2 statistic. */
    H2: number;
    /** The number of estimates. */
    k: number;
    /** The study estimates. */
    yi: number[];
    /** The sampling variances. */
    vi: number[];
    /** The model matrix (one row per estimate, with the intercept column when there is one). */
    mods: number[][];
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** The estimator of tau^2. */
    method: MetaMethod;
    /** The kind of test of the coefficients. */
    test: MetaTest;
    /** The confidence level in percent. */
    level: number;
    /** The warnings of the call. */
    warnings: string[];
    /** The variance-covariance matrix of the coefficients (scaled for the Knapp-Hartung test). */
    covariance: number[][];
    /** The estimate of tau^2 of the model without moderators. */
    tau2Null: number;
    /** The user-defined weights (`weights`), or null when the fit used the inverse-variance weights (1.35.0). */
    weights: number[] | null;
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /** The measure of the escalc result given (for the back-transformation of `emmprep` and `emmeans`). R has no such element. */
    escalcMeasure?: EscalcMeasure;
    /**
     * The moderators as given, where the model moved a constant column to the front or dropped redundant ones: `newmods`
     * is matched to them. R has no such element.
     */
    modsGiven?: GivenModerators;
}
/** Options for {@link confintRma}.
 * @category Meta-analysis
 */
export interface ConfintRmaOptions {
    /**
     * The interval: "QP" (from the Q-profile), "GENQ" (the generalized Q-statistic interval of Jackson 2013 with the
     * fit's weights; for fits by GENQ and GENQM), "PL" (profile likelihood) or "HT" (the test-based method, method III of
     * Higgins and Thompson 2002, for models without moderators; too narrow when the heterogeneity is large). Default:
     * "GENQ" for the estimators GENQ and GENQM, otherwise "QP".
     */
    type?: "QP" | "GENQ" | "PL" | "HT";
    /** Confidence level in percent (default: the fit's); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
}
/** Options for {@link predictRma}.
 * @category Meta-analysis
 */
export interface PredictRmaOptions {
    /**
     * The moderator values to predict at (one row per prediction, without the intercept column). A vector is one value
     * per prediction for a model with one moderator, and one row for a model with two or more (as metafor). Where the
     * model moved a constant column of the moderators to the front or dropped redundant ones, a row with a value for every
     * column given is read in their order, one with a value for each moderator kept as those; any other is an error. A
     * vector is one row there if it has a value for every column given and agrees with their redundancy (`[1, 2]` for the
     * columns x and 2 x), else one value per prediction where one moderator was kept; give rows to be independent of that.
     */
    newmods?: MatrixInput | readonly number[];
    /** The prediction interval: "default" or "riley" (a t critical value on k - p - 1 degrees of freedom). */
    predtype?: "default" | "riley";
    /** Confidence level in percent (default: the fit's); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
}
/** Options for {@link regtest}.
 * @category Meta-analysis
 */
export interface RegtestOptions {
    /** The regression model: "rma" (default, a meta-regression) or "lm" (a weighted linear regression). */
    model?: "rma" | "lm";
    /**
     * The predictor: the standard error "sei" (default), the variance "vi", or from the sample sizes `ni`: "ni", "ninv"
     * (1 / ni), "sqrtni" (the square root of ni) or "sqrtninv" (1 / sqrt(ni)).
     */
    predictor?: "sei" | "vi" | "ni" | "ninv" | "sqrtni" | "sqrtninv";
    /** The sample sizes of the studies, for the predictors "ni", "ninv", "sqrtni" and "sqrtninv" (as metafor's `ni`). */
    ni?: readonly number[];
    /** Return the fitted model in the result's `fit`: the meta-regression (model "rma") or, since 1.48.0, the weighted lm (model "lm", columns: the intercept, the fit's moderators, the predictor). */
    retFit?: boolean;
    /** Confidence level in percent (default 95); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
}
/**
 * Internal: a key of rma's control under which a fit keeps the last iterate instead of the error of an iteration that
 * did not converge (metagen's and metaSubgroup's fits to the maximum, whose threshold may be below the rounding of the
 * score, as on effects near 1e15)
 */
export declare const LAST_ITERATE: unique symbol;
export declare function buildDesign(k: number, mods: RmaOptions["mods"], intercept: boolean, data?: DataFrame, dropFirst?: boolean, powers?: boolean): {
    x: number[][];
    names: string[];
    warnings: string[];
    info?: FormulaModelInfo;
    dropped?: boolean;
    modsGiven?: GivenModerators;
};
/**
 * Computes study-level effect sizes and sampling variances. A missing value (NaN) gives NaN in the yi and vi it enters,
 * as metafor's NA (before 1.47.0 the measures MD and SMD stopped on it).
 * Equivalent to `metafor::escalc()` in R.
 *
 * @param measure One of RR, OR, RD, MD, SMD or ZCOR.
 * @param options Study-level counts, means, standard deviations, sample sizes or correlations.
 * @returns The estimates yi and sampling variances vi.
 * @category Meta-analysis
 */
export declare function escalc(measure: EscalcMeasure, options: EscalcOptions): EscalcResult;
/** The measure of an rma fit of an escalc result (its field `escalcMeasure`: emmprep's back-transformation). @internal */
export declare function rmaMeasureOf(fit: object): EscalcMeasure | undefined;
/**
 * The fit with its moderators' formula information kept (emmprep), when the moderators were a formula, and the record of
 * the columns given where the model moved or dropped some
 */
export declare function withFormula<T extends object>(built: {
    info?: FormulaModelInfo;
    dropped?: boolean;
    modsGiven?: GivenModerators;
}, fit: T): T;
/** A power of two near the scale of the effects (max |y| and sqrt v) when it is beyond 2^+-200, else 1 (log 110). */
export declare function extremeEffectScale(y: readonly number[], sd: readonly number[]): number;
/** An rma fit of y / c, v / c^2 expressed on the scale of y (log 110). */
export declare function rescaleRma(r: RmaResult, c: number, yi: readonly number[], vi: readonly number[]): RmaResult;
/**
 * Fits an equal-effects or random-effects meta-analysis, including meta-regression. Equivalent to `metafor::rma.uni()` in R.
 *
 * @param yi Study effect estimates, or the result of {@link escalc}.
 * @param viOrOptions Sampling variances, or the options when yi is an escalc result.
 * @param maybeOptions Estimator, moderators, inference and iteration controls (when the variances are given).
 * @returns Coefficients, heterogeneity statistics, tests and model metadata.
 * @category Meta-analysis
 */
export declare function rma(yi: readonly number[] | EscalcResult, viOrOptions?: readonly number[] | RmaOptions, maybeOptions?: RmaOptions): RmaResult;
/** Computes heterogeneity confidence intervals. Equivalent to `metafor::confint.rma()` in R.
 * @param object A fitted meta-analysis model returned by {@link rma}.
 * @param options See {@link ConfintRmaOptions}.
 * @category Meta-analysis
 */
export declare function confintRma(object: RmaResult, options?: ConfintRmaOptions): {
    /** The estimates and intervals of tau^2, tau, I^2 (%) and H^2, as a 4 x 3 matrix with names. */
    random: {
        /** The dimensions [4, 3]. */
        dim: number[];
        /** The names of the rows: tau^2, tau, I^2(%) and H^2. */
        rowNames: string[];
        /** The names of the columns: estimate, ci.lb, ci.ub. */
        colNames: string[];
        /** The rows of the matrix, in the order of rowNames. */
        rows: {
            /** The estimate. */
            estimate: number;
            /** The lower bound of the confidence interval. */
            "ci.lb": number;
            /** The upper bound of the confidence interval. */
            "ci.ub": number;
        }[];
    };
    /** Fixed display settings: the number of digits for each kind of output. */
    digits: Record<string, string>;
    /**
     * True when the Q-profile confidence set is empty (both bounds below 0, reported as [0, 0]), as metafor; otherwise
     * false (before 1.34.1 always false).
     */
    "ci.null": boolean;
    /** The display sign of the lower bound: "<" for an empty Q-profile set (as metafor), otherwise the empty string. */
    "lb.sign": string;
    /** The display sign of the upper bound: "<" for an empty Q-profile set (as metafor), otherwise the empty string. */
    "ub.sign": string;
    /** A fixed setting for the smallest tau^2, always "0". */
    "tau2.min": string;
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit. confint gives none of its own (experiments/check134-C2-rma.json). */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/** Predicts the mean effect and its prediction interval at moderator values. Equivalent to `metafor::predict.rma()` in R.
 * @param object A fitted meta-analysis model returned by {@link rma}.
 * @param options See {@link PredictRmaOptions}; `newmods` supplies moderator values for prediction.
 * @category Meta-analysis
 */
export declare function predictRma(object: RmaResult, options?: PredictRmaOptions): {
    /** The predicted values. */
    pred: number | number[];
    /** The standard errors of the predicted values. */
    se: number | number[];
    /** The lower bounds of the confidence intervals. */
    "ci.lb": number | number[];
    /** The upper bounds of the confidence intervals. */
    "ci.ub": number | number[];
    /** The lower bounds of the prediction intervals. */
    "pi.lb": number | number[];
    /** The upper bounds of the prediction intervals. */
    "pi.ub": number | number[];
    /** R's warnings, each once, in R's order (an empty array when there are none): those of the fit. predict gives none of its own (experiments/check134-C2-rma.json). */
    warnings: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
/** Tests for funnel-plot asymmetry using a regression model. Equivalent to `metafor::regtest()` in R.
 * @param x Study effect estimates or a fitted meta-analysis model.
 * @param viOrOptions Sampling variances, or the options when `x` is a fitted model.
 * @param maybeOptions Regression-test options when sampling variances are supplied.
 * @category Meta-analysis
 */
export declare function regtest(x: readonly number[] | RmaResult, viOrOptions?: readonly number[] | RegtestOptions, maybeOptions?: RegtestOptions): {
    /** The regression model used. */
    model: string;
    /** The predictor used. */
    predictor: string;
    /** The test statistic of the asymmetry test (the predictor's coefficient for "rma", the intercept for "lm"). */
    zval: number;
    /** The p-value of the asymmetry test. */
    pval: number;
    /** The degrees of freedom of the test (NaN for model "rma" with the z test). */
    dfs: number;
    /**
     * The estimated effect at predictor value 0 (the limit estimate). NaN (R's NULL) for the predictors "ni" and "sqrtni"
     * and for a fit with moderators.
     */
    est: number;
    /** The lower bound of the confidence interval of est (NaN where est is). */
    "ci.lb": number;
    /** The upper bound of the confidence interval of est (NaN where est is). */
    "ci.ub": number;
    /** The warnings of the call. */
    warnings: string[];
    /** The fitted model with retFit: the meta-regression (model "rma") or the weighted linear regression (model "lm", 1.48.0). */
    fit?: RmaResult | LmResult;
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
