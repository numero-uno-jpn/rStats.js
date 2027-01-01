import type { Sample } from "../htest/types.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import { type MixedModelStructure } from "./mixedStructure.js";
import type { DesignContrast } from "./modelMatrix.js";
import type { DataFrame } from "./modelFrame.js";
import { type ClmLink, type ClmProblem, type ClmThreshold } from "./clmCore.js";
import { type ClmAnovaResult, type OrdinalLikelihoodFit } from "./clm.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link clmm}.
 *
 * @category Mixed models
 */
export interface ClmmOptions extends NaActionOptions {
    /** The link. Default `"logit"`. */
    link?: ClmLink;
    /** The structure of the thresholds. Default `"flexible"`. */
    threshold?: ClmThreshold;
    /** Non-negative case weights, or the name of a data column. */
    weights?: Sample | string;
    /**
     * 1 (default): the Laplace approximation; K > 1: adaptive Gauss-Hermite quadrature with K points; K < −1:
     * non-adaptive with |K| points (one scalar random-effects term only). Rounded to an integer as R's (half to even:
     * 0.5 is 0, 1.5 is 2); 0 is the Laplace approximation, as in R. −1 (after rounding) is a RangeError: R's
     * non-adaptive rule with one point does not depend on the variance, which stays at its start.
     */
    nAGQ?: number;
    /** Starting values c(alpha, beta, tau): tau as R's (log standard deviation for one scalar term, else the Cholesky factors' entries). */
    start?: Sample;
    /** Contrasts for factors of the fixed effects. */
    contrasts?: Record<string, DesignContrast>;
    /** Explicit level orders (the response's too: the order of its categories). */
    levels?: LevelsOption;
}
/**
 * The variance and correlation of one random-effects term (R's `VarCorr()` entry).
 *
 * @category Mixed models
 */
export interface ClmmVarCorr {
    /** The grouping factor. */
    group: string;
    /** The columns of the term (`"(Intercept)"`, `"tempwarm"`, ...). */
    names: string[];
    /** The covariance matrix. */
    covariance: number[][];
    /** The standard deviations. */
    stdDev: number[];
    /** The correlation matrix. */
    correlation: number[][];
}
/**
 * The conditional modes of the random effects of one grouping factor (R's `ranef()` entry) and their conditional
 * variances (R's `condVar()`).
 *
 * @category Mixed models
 */
export interface ClmmRanef {
    /** The grouping factor. */
    group: string;
    /** The levels of the grouping factor, one per row of `values`. */
    levels: string[];
    /** The columns of the term (`"(Intercept)"`, ...). */
    columns: string[];
    /** One row per level. */
    values: number[][];
    /** The conditional variances, as `values`. */
    condVar: number[][];
}
/**
 * A fitted cumulative link mixed model: R's `clmm` object.
 *
 * @category Mixed models
 */
export interface ClmmResult extends NaActionResult {
    /** The formula. */
    formula: string;
    /** The link used. */
    link: ClmLink;
    /** The structure of the thresholds used. */
    threshold: ClmThreshold;
    /** The number of quadrature points asked for (1: the Laplace approximation). */
    nAGQ: number;
    /** c(alpha, beta) (R's `coef()` without tau). */
    coefficients: number[];
    /** The names of `coefficients`: the thresholds, then the location coefficients. */
    coefNames: string[];
    /** The threshold parameters, by name. */
    alpha: Record<string, number>;
    /** The location coefficients, by name. */
    beta: Record<string, number>;
    /** The variance parameters as R optimises them (`ST` in R's vcov): log standard deviation for one scalar term, else the entries of the Cholesky factors (diagonals, then the entries below). */
    tau: number[];
    /** The standard deviations of the random effects, by term. */
    stDev: number[];
    /** The variance and correlation of each random-effects term. */
    varCorr: ClmmVarCorr[];
    /** The conditional modes of the random effects, one entry per grouping factor. */
    ranef: ClmmRanef[];
    /** The Jacobian of the threshold structure: rows the thresholds, columns the threshold parameters. */
    tJac: number[][];
    /** The categories used, in order. */
    yLevels: string[];
    /** The maximised log-likelihood. */
    logLik: number;
    /** Number of parameters: alpha, beta and the variance parameters. */
    edf: number;
    /** The sum of the weights. */
    nobs: number;
    /** The number of rows used. */
    n: number;
    /** Akaike's information criterion, -2 logLik + 2 edf. */
    aic: number;
    /** The Bayesian information criterion, -2 logLik + log(nobs) edf. */
    bic: number;
    /** The fitted probabilities of the observed categories, the random effects at their conditional modes. */
    fittedValues: number[];
    /** The gradient of the log-likelihood at the estimates (numerical, R's parameters). */
    gradient: number[];
    /** max |gradient|. */
    maxGradient: number;
    /** The condition number of the Hessian (largest over smallest eigenvalue). */
    condH: number;
    /** 0: converged; 1: the Hessian is singular or not positive definite (a variance at 0 or not identified). */
    convergence: {
        /** The code: 0 converged, 1 the Hessian singular or not positive definite. */
        code: number;
        /** The message belonging to the code. */
        message: string;
    };
    /** 0-based indices of the rows of `data` used. */
    rows: number[];
    /** Warnings raised by the fit. */
    warnings: string[];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): the predictions on new data and `emmeans` use it. Plain data, so a copy of
     * the fit (a spread or JSON) works as the fit. R has no such element (R keeps the like in `terms` and `xlevels`).
     */
    formulaInfo?: FormulaModelInfo;
    /**
     * The fit in its own coordinates (the problem, the estimates, the covariance, the scaling, the random-effects
     * structure, the modes): the functions on the fit (`clmmSummary`, `clmmPredict`, `emmeans`, ...) use it. Plain data,
     * so a copy of the fit (a spread or JSON) works as the fit. R has no such element.
     */
    clmmState?: ClmmState;
}
/**
 * The state of a {@link clmm} fit that the functions on it use (the result's field `clmmState`).
 *
 * @category Regression
 */
interface ClmmState {
    problem: ClmProblem;
    A: {
        cols: number[];
        vals: number[];
    }[];
    q: number;
    psi: number[];
    cov: number[][];
    exps: number[];
    nFixed: number;
    covNames: string[];
    location: FormulaModelInfo;
    xKeep: number[];
    xNames: string[];
    xCentre: number[];
    xExp: number[];
    structure: MixedModelStructure;
    u: number[];
    /**
     * With nearly collinear columns or one far from 0: the estimates and covariance of the thresholds and coefficients in
     * the coordinates of the fit, where a row of `X` is `X T`
     */
    own?: {
        T: number[][];
        psi: number[];
        cov: number[][];
    };
}
/** The state of a clmm fit (its field `clmmState`), or undefined */
export declare function clmmState(fit: object): ClmmState | undefined;
export type { ClmmState };
/**
 * Fit a cumulative link mixed model: a cumulative link model with random effects `(lhs | group)` (intercepts and
 * slopes, several terms crossed or nested), by the Laplace approximation (nAGQ = 1) or Gauss-Hermite quadrature
 * (one scalar term: adaptive for nAGQ > 1, non-adaptive for nAGQ < −1, R's rule). Equivalent to R's `ordinal::clmm()`.
 *
 * The conditional modes are found to |gradient| < 1e−13 (R's inner tolerance is 1e−4) and the parameters by L-BFGS-B
 * and Newton steps on a numerical Hessian (R: nlminb, stopping near 1e−5 relative); the covariance comes from a
 * Richardson-extrapolated numerical Hessian at the optimum (R's from a cruder one at its stopping point: its standard
 * errors move in the second digit with its tolerance).
 *
 * The columns of a random slope that lie far from 0 for their spread (a year, a temperature in kelvin), or whose size is
 * far from 1, are centred (where the term has an intercept) and scaled for the search, and the variances, correlations,
 * modes and covariance are given for the columns as they are in the formula: the fit does not depend on the origin or the
 * unit of the covariate (R stops there with "optimizer nlminb failed to converge"). A product (`x:z`) or square of a covariate
 * away from 0 is fitted on the residuals of the columns on each other, for the same reason. Where a variance or a correlation
 * ends at its bound in a term of several columns, the search is repeated from strong correlations of either sign, and the
 * highest maximum is taken. A `convergence` of 1 is also in
 * `warnings`.
 *
 * With the cauchit link the Laplace approximation and the adaptive quadrature can have a peak that the likelihood does not
 * have. Where the search ends on one, the fit uses the expected information in place of the observed one, and `warnings`
 * says so.
 *
 * @param formula A formula such as `"rating ~ temp + contact + (1 | judge)"`.
 * @param data The data frame: an object of columns.
 * @param options The link, threshold structure, weights, quadrature, start, contrasts and levels.
 * @returns The fit (R's `clmm` object).
 *
 * @example
 * ```ts
 * const d = { y: ["mid","lo","mid","lo","hi","mid","lo","lo","hi","mid","hi","mid","mid","mid","lo","lo","hi","hi","mid","mid","hi","hi","hi","mid"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], s: ["s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * const fit = clmm("y ~ x + (1 | s)", d, { levels });
 * fit.beta; // { x: 0.60410 }
 * fit.stDev; // [2.4797]
 * ```
 *
 * @category Mixed models
 */
export declare function clmm(formula: string, data: DataFrame, options?: ClmmOptions): ClmmResult;
/**
 * Table of the coefficients of a cumulative link mixed model.
 *
 * @category Mixed models
 */
export interface ClmmSummaryResult extends DataUsageResult {
    /** The coefficient names: the thresholds, then the location coefficients. */
    rows: string[];
    /** The column labels. */
    columns: ["Estimate", "Std. Error", "z value", "Pr(>|z|)"];
    /** The table, one row per name in `rows`, columns as in `columns`. */
    values: number[][];
    /** The variance and correlation of each random-effects term. */
    varCorr: ClmmVarCorr[];
    /** Warnings of the fit. */
    warnings: string[];
}
/**
 * Summary of a cumulative link mixed model: the thresholds and location coefficients with standard errors, Wald z and
 * p-values, and the variance components. Equivalent to R's `ordinal::summary.clmm()`.
 *
 * @param fit A fit returned by {@link clmm}.
 * @returns The coefficient table and VarCorr.
 *
 * @example
 * ```ts
 * const d = { y: ["mid","lo","mid","lo","hi","mid","lo","lo","hi","mid","hi","mid","mid","mid","lo","lo","hi","hi","mid","mid","hi","hi","hi","mid"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], s: ["s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmmSummary(clmm("y ~ x + (1 | s)", d, { levels })).values[2]; // [0.60410, 0.22493, 2.6857, 0.0072381]
 * ```
 *
 * @category Mixed models
 */
export declare function clmmSummary(fit: ClmmResult): ClmmSummaryResult;
/**
 * Covariance of the estimates of a cumulative link mixed model, the variance parameters (`ST1`, ...) in R's
 * parameterisation included (those at the bound 0 left out).
 *
 * @category Mixed models
 */
export interface ClmmVcovResult extends DataUsageResult {
    /** The names of the parameters (the rows). */
    rows: string[];
    /** The same names (the columns). */
    columns: string[];
    /** The covariance matrix. */
    values: number[][];
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/**
 * Covariance of the estimates (the inverse of the numerical Hessian of −logLik). Equivalent to R's `ordinal::vcov.clmm()`.
 *
 * @param fit A fit returned by {@link clmm}.
 * @returns The covariance matrix.
 *
 * @example
 * ```ts
 * const d = { y: ["mid","lo","mid","lo","hi","mid","lo","lo","hi","mid","hi","mid","mid","mid","lo","lo","hi","hi","mid","mid","hi","hi","hi","mid"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], s: ["s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmmVcov(clmm("y ~ x + (1 | s)", d, { levels })).rows; // ["lo|mid", "mid|hi", "x", "ST1"]
 * ```
 *
 * @category Mixed models
 */
export declare function clmmVcov(fit: ClmmResult): ClmmVcovResult;
/**
 * Options for {@link clmmPredict}.
 *
 * @category Mixed models
 */
export interface ClmmPredictOptions {
    /** New data; omitted for the fitted rows. */
    newdata?: DataFrame;
    /** `"prob"` (default), `"class"`, `"cum.prob"` or `"linear.predictor"`. */
    type?: "prob" | "class" | "cum.prob" | "linear.predictor";
    /** Include the conditional modes of the random effects (levels not in the fit get 0; the grouping factors must be in `newdata`). Default false: the population predictions (random effects 0). */
    conditional?: boolean;
}
/**
 * Predictions of a cumulative link mixed model: one row per row of the data, one column per category (for `class`,
 * the most likely categories).
 *
 * @category Mixed models
 */
export interface ClmmPredictResult extends DataUsageResult {
    /** The number of rows predicted. */
    rows: number;
    /** The categories (one column each), or `["class"]` for the type `class`. */
    columns: string[];
    /** prob: P(Y = j); cum.prob: P(Y ≤ j); linear.predictor: θ_j − η (Infinity for the last category); class: one column. */
    values: (number | string | null)[][];
    /** Warnings raised by the prediction. */
    warnings: string[];
}
/**
 * Predict from a cumulative link mixed model: the probabilities at the random effects 0 (the population, as emmeans
 * uses) or at their conditional modes. Not an R function. R's ordinal has no predict method for clmm fits.
 *
 * @param fit A fit returned by {@link clmm}.
 * @param options New data, the type and whether to include the random effects.
 * @returns The predictions.
 *
 * @example
 * ```ts
 * const d = { y: ["mid","lo","mid","lo","hi","mid","lo","lo","hi","mid","hi","mid","mid","mid","lo","lo","hi","hi","mid","mid","hi","hi","hi","mid"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], s: ["s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * const fit = clmm("y ~ x + (1 | s)", d, { levels });
 * clmmPredict(fit, { newdata: { x: [5] } }).values; // [[0.11877, 0.73133, 0.14990]]
 * ```
 *
 * @category Mixed models
 */
export declare function clmmPredict(fit: ClmmResult, options?: ClmmPredictOptions): ClmmPredictResult;
/** clmmPredict without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function clmmPredictRows(fit: ClmmResult, options?: ClmmPredictOptions): ClmmPredictResult;
/**
 * Likelihood-ratio tests of nested cumulative link (mixed) models, sorted by the number of parameters. Equivalent to
 * R's `ordinal::anova.clmm()`.
 *
 * @param fits Two or more fits of {@link clmm} or clm.
 * @returns The table: no.par, AIC, logLik, LR.stat, df, Pr(>Chisq).
 *
 * @example
 * ```ts
 * const d = { y: ["mid","lo","mid","lo","hi","mid","lo","lo","hi","mid","hi","mid","mid","mid","lo","lo","hi","hi","mid","mid","hi","hi","hi","mid"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], s: ["s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4","s1","s2","s3","s4"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmmAnova(clmm("y ~ 1 + (1 | s)", d, { levels }), clmm("y ~ x + (1 | s)", d, { levels })).values[1]; // [4, 46.820, -19.410, 11.947, 1, 0.00054725]
 * ```
 *
 * @category Mixed models
 */
export declare function clmmAnova(...fits: OrdinalLikelihoodFit[]): ClmAnovaResult;
/** @internal The approximate log-likelihood at the parameters `start` (R's c(alpha, beta, tau)), for the tests */
export declare function __clmmLogLikAt(formula: string, data: DataFrame, options: ClmmOptions): {
    logLik: number;
    u: number[];
};
