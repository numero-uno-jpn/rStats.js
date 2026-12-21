import type { Sample } from "../htest/types.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import { type DesignContrast } from "./modelMatrix.js";
import type { DataFrame } from "./modelFrame.js";
import { type FixedEffectsDescription, type HypothesisType } from "./lmerHypotheses.js";
import { type ClmLink, type ClmProblem, type ClmThreshold } from "./clmCore.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
export type { ClmLink, ClmThreshold } from "./clmCore.js";
/**
 * Options for {@link clm}.
 *
 * @category Regression
 */
export interface ClmOptions extends NaActionOptions {
    /** The scale model, a one-sided formula such as `"~ temp"` (an `offset()` allowed): σ_i = exp(z_iᵀζ). */
    scale?: string;
    /** The nominal effects, a one-sided formula such as `"~ contact"`: thresholds that depend on these variables (partial proportional odds). */
    nominal?: string;
    /** The link. Default `"logit"` (the proportional odds model). */
    link?: ClmLink;
    /** The structure of the thresholds. Default `"flexible"`. */
    threshold?: ClmThreshold;
    /** Non-negative case weights, or the name of a data column. */
    weights?: Sample | string;
    /** Starting values c(alpha, beta, zeta), the aliased coefficients left out (R's order). */
    start?: Sample;
    /** Contrasts for factors (all three formulas). */
    contrasts?: Record<string, DesignContrast>;
    /** Explicit level orders (the response's too: the order of its categories). */
    levels?: LevelsOption;
    /**
     * Maximum Newton iterations, counted as R's `clm.control(maxIter)` (experiments/check134-final-clm.R). Default 199
     * (the same fit as before 1.34.0); 0 evaluates the model at `start` without a step (R takes one Newton step). A fit
     * stopped by it with max|gradient| above 1e-6 has R's code -1 and warning. A negative or fractional value is an error.
     */
    maxIter?: number;
}
/**
 * A fitted cumulative link model: R's `clm` object.
 *
 * @category Regression
 */
export interface ClmResult extends NaActionResult {
    /** The formula. */
    formula: string;
    /** The scale formula, if any. */
    scale?: string;
    /** The nominal formula, if any. */
    nominal?: string;
    /** The link used. */
    link: ClmLink;
    /** The structure of the thresholds used. */
    threshold: ClmThreshold;
    /** The coefficients c(alpha, beta, zeta) as R's `coef()` (aliased ones NaN); names may repeat between beta and zeta. */
    coefficients: number[];
    /** Their names (R's `names(coef(fit))`). */
    coefNames: string[];
    /** The threshold parameters (with nominal effects: one set per column of the nominal model matrix). */
    alpha: Record<string, number>;
    /** The location coefficients (aliased ones NaN). */
    beta: Record<string, number>;
    /** The scale coefficients (aliased ones NaN). */
    zeta: Record<string, number>;
    /** Which coefficients are aliased (not estimable from the model matrices). */
    aliased: {
        /** Flags for the threshold parameters. */
        alpha: boolean[];
        /** Flags for the location coefficients. */
        beta: boolean[];
        /** Flags for the scale coefficients. */
        zeta: boolean[];
    };
    /** The Jacobian of the threshold structure (R's `tJac`): rows the thresholds, columns the threshold parameters. */
    tJac: number[][];
    /** The thresholds for each combination of the levels of the factors of `nominal` (numeric variables at 0): R's `Theta`. */
    Theta: {
        /** The level of each factor of `nominal` for each combination (one array of levels per row of `values`). */
        rows: string[][];
        /** The names of the thresholds. */
        columns: string[];
        /** The names of the factors of `nominal`. */
        factors: string[];
        /** The thresholds: one row per combination, one column per threshold. */
        values: number[][];
    };
    /** With nominal effects, the threshold parameters by row of the nominal model matrix (R's `alpha.mat`). */
    alphaMat?: {
        /** The names of the columns of the nominal model matrix. */
        rows: string[];
        /** The names of the thresholds. */
        columns: string[];
        /** The threshold parameters: one row per row of `rows`, one column per threshold. */
        values: number[][];
    };
    /** The categories used (levels with positive weight), in order (R's `y.levels`). */
    yLevels: string[];
    /** The maximised log-likelihood. */
    logLik: number;
    /** The number of estimated parameters. */
    edf: number;
    /** The sum of the weights (R's `nobs`). */
    nobs: number;
    /** The number of rows used (R's `n`). */
    n: number;
    /** Akaike's information criterion, -2 logLik + 2 edf. */
    aic: number;
    /** The Bayesian information criterion, -2 logLik + log(nobs) edf. */
    bic: number;
    /** The fitted probabilities of the observed categories, of the rows of positive weight (as R). */
    fittedValues: number[];
    /** The gradient of the log-likelihood at the estimates (R's order, aliased left out). */
    gradient: number[];
    /** max |gradient|. */
    maxGradient: number;
    /** The condition number of the Hessian (largest over smallest eigenvalue, in R's parameters). */
    condH: number;
    /** Newton iterations and step halvings. */
    niter: [number, number];
    /** R's convergence code (0 success; 1 the Hessian singular; −1, −2, −3 failures) and its message. */
    convergence: {
        /** The code: 0 success, 1 the Hessian singular, -1, -2, -3 failures. */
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
     * The fit in its own coordinates (the problem, the estimates, the covariance, the scaling, the designs): the
     * functions on the fit (`clmSummary`, `clmPredict`, `clmAnova`, `emmeans`, ...) use it. Plain data, so a copy of the
     * fit (a spread or JSON) works as the fit. R has no such element.
     */
    clmState?: ClmState;
}
/**
 * The state of a {@link clm} fit that the functions on it use (the result's field `clmState`).
 *
 * @category Regression
 */
interface ClmState {
    problem: ClmProblem;
    /** The estimates in the fit's coordinates (the free parameters) */
    psi: number[];
    /** Which of R's parameters (alpha, beta, zeta, full length) are free */
    free: boolean[];
    /** The covariance of the free parameters in the fit's coordinates (inverse Hessian / weight scale), or NaN */
    vInternal: number[][];
    /** R's parameters = 2^−e (M ψ): the exponents and the matrix M (free × free) */
    exps: number[];
    M: number[][];
    /** The covariance in R's parameters, as 2^(−e_a − e_b) cov_ab (free parameters) */
    cov: number[][];
    /** The scaling of the model matrices: centres and exponents of X, exponents of N's and S's columns */
    xCentre: number[];
    xExp: number[];
    nExp: number[];
    sExp: number[];
    /** The common shift of the thresholds used by the centring (tJac v = 1), if any */
    shift?: number[];
    /** The weight scale (a power of 2) */
    wExp: number;
    location: FormulaModelInfo;
    scaleInfo?: FormulaModelInfo;
    nominalInfo?: FormulaModelInfo;
    /** The kept columns of each part (indices into the designs' columns without the intercept for X and S) */
    xKeep: number[];
    nKeep: number[];
    sKeep: number[];
    xNames: string[];
    nNames: string[];
    sNames: string[];
    thresholdNames: string[];
    data: DataFrame;
    options: ClmOptions;
    response: string;
    responseLevels: string[];
    /** The location design's description for the Type I-III tables */
    description: FixedEffectsDescription;
    hasIntercept: boolean;
}
/** The internal state of a clm fit (for emmeans), or undefined */
export declare function clmState(fit: object): ClmState | undefined;
export type { ClmState };
/**
 * Columns of `cols` (n × k, by columns) that are not in the span of `basis0` and the earlier kept ones: modified
 * Gram-Schmidt twice, tolerance 1e−7 relative to the column's norm (R's QR tolerance). The norm is that of the column
 * as it is, its mean included, as R's clm judges: x1 = c + x is kept up to c = 1e6 and dropped from c = 1e7 (spread 1),
 * 1 + s x from s = 1e-7 (1.35.1 BUG-reg-8, experiments/check1351-p3b-rankprobe1.txt; before, the norm about the mean
 * kept x1 = 1e8 + x, which R drops)
 */
export declare function independentColumns(cols: readonly (readonly number[])[], basis0: readonly (readonly number[])[]): number[];
/**
 * Fit a cumulative link model: the proportional odds model and its extensions with the links logit, probit, cloglog,
 * loglog and cauchit, structured thresholds, nominal effects (partial proportional odds) and scale effects.
 * Equivalent to R's `ordinal::clm()`.
 *
 * The estimates are iterated to the optimum (Newton steps below 1e−10 relative, where R stops at |gradient| < 1e−6),
 * on model matrices scaled by powers of 2 (and the location columns centred when the threshold structure has a common
 * shift), so that covariates of 1e±300, weights of 1e±200 and large common values do not change the fit.
 *
 * @param formula A formula such as `"rating ~ temp + contact"`; the response a factor (its levels in order).
 * @param data The data frame: an object of columns.
 * @param options The scale and nominal formulas, link, threshold structure, weights, start, contrasts and levels.
 * @returns The fit (R's `clm` object).
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * const fit = clm("y ~ x + g", d, { levels });
 * fit.beta; // { x: 0.76687, gb: 1.6181 }
 * fit.alpha; // { "lo|mid": 2.5593, "mid|hi": 6.6216 }
 * ```
 *
 * @category Regression
 */
export declare function clm(formula: string, data: DataFrame, options?: ClmOptions): ClmResult;
/**
 * Table of the coefficients of a cumulative link model.
 *
 * @category Regression
 */
export interface ClmSummaryResult extends DataUsageResult {
    /** Coefficient names (R's order: alpha, beta, zeta; aliased rows included, NaN). */
    rows: string[];
    /** The column labels. */
    columns: ["Estimate", "Std. Error", "z value", "Pr(>|z|)"];
    /** The table, one row per name in `rows`, columns as in `columns`; NaN for aliased coefficients. */
    values: number[][];
    /** The number of thresholds (the first rows), the location and the scale rows. */
    parts: {
        /** The number of threshold rows. */
        alpha: number;
        /** The number of location rows. */
        beta: number;
        /** The number of scale rows. */
        zeta: number;
    };
    /** R's convergence code and message. */
    convergence: {
        /** The code, as in {@link ClmResult}. */
        code: number;
        /** The message belonging to the code. */
        message: string;
    };
    /** Warnings of the fit. */
    warnings: string[];
}
/**
 * Summary of a cumulative link model: estimates, standard errors (observed information), Wald z statistics and
 * p-values (R's `coef(summary(fit))`). Equivalent to R's `ordinal::summary.clm()`.
 *
 * @param fit A fit returned by {@link clm}.
 * @returns The coefficient table.
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmSummary(clm("y ~ x + g", d, { levels })).values[2]; // [0.76687, 0.23532, 3.2589, 0.0011185]
 * ```
 *
 * @category Regression
 */
export declare function clmSummary(fit: ClmResult): ClmSummaryResult;
/**
 * Covariance matrix of the estimated coefficients of a cumulative link model (aliased ones left out).
 *
 * @category Regression
 */
export interface ClmVcovResult extends DataUsageResult {
    /** The names of the estimated coefficients (the rows). */
    rows: string[];
    /** The same names (the columns). */
    columns: string[];
    /** The covariance matrix. */
    values: number[][];
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/**
 * Covariance of the estimated coefficients (the inverse of the observed information). Equivalent to R's `ordinal::vcov.clm()`.
 *
 * @param fit A fit returned by {@link clm}.
 * @returns The covariance matrix, aliased coefficients left out (entries beyond the double range overflow to ±Infinity).
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmVcov(clm("y ~ x + g", d, { levels })).values[0][0]; // 1.4255
 * ```
 *
 * @category Regression
 */
export declare function clmVcov(fit: ClmResult): ClmVcovResult;
/**
 * Options for {@link clmPredict}.
 *
 * @category Regression
 */
export interface ClmPredictOptions {
    /** New data; omitted for the fitted rows. With the response in it, the predictions are for its categories. */
    newdata?: DataFrame;
    /** `"prob"` (default), `"class"`, `"cum.prob"` or `"linear.predictor"`. */
    type?: "prob" | "class" | "cum.prob" | "linear.predictor";
    /** Standard errors (delta method). Default false. */
    seFit?: boolean;
    /** Confidence intervals. Default false. */
    interval?: boolean;
    /** Confidence level. Default 0.95. */
    level?: number;
}
/**
 * Predictions of a cumulative link model: R's list. Vectors for the fitted rows and for new data with the response,
 * matrices (rows × categories) for new data without it.
 *
 * @category Regression
 */
export interface ClmPredictResult extends DataUsageResult {
    /** `prob`: the probabilities; `class`: the most likely categories. */
    fit?: number[] | number[][] | (string | null)[];
    /** `prob`: the standard errors of `fit`, when `seFit` is asked. */
    seFit?: number[] | number[][];
    /** `prob`: the lower confidence limits of `fit`, when `interval` is asked. */
    lwr?: number[] | number[][];
    /** `prob`: the upper confidence limits of `fit`, when `interval` is asked. */
    upr?: number[] | number[][];
    /** `cum.prob`: P(Y ≤ j). */
    cprob1?: number[] | number[][];
    /** `cum.prob`: P(Y ≤ j − 1). */
    cprob2?: number[] | number[][];
    /** `cum.prob`: the standard errors of `cprob1`, when `seFit` is asked. */
    seCprob1?: number[] | number[][];
    /** `cum.prob`: the standard errors of `cprob2`, when `seFit` is asked. */
    seCprob2?: number[] | number[][];
    /** `linear.predictor`: η_j (±Infinity at the outer categories). */
    eta1?: number[] | number[][];
    /** `linear.predictor`: η_{j−1} (±Infinity at the outer categories). */
    eta2?: number[] | number[][];
    /** `linear.predictor`: the standard errors of `eta1`, when `seFit` is asked. */
    seEta1?: number[] | number[][];
    /** `linear.predictor`: the standard errors of `eta2`, when `seFit` is asked. */
    seEta2?: number[] | number[][];
    /**
     * `cum.prob` or `linear.predictor`: the lower confidence limits of `cprob1` or `eta1`, when `interval` is asked (Wald
     * limits, value − z se, on the probability scale for `cum.prob` as R, so they can leave [0, 1]).
     */
    lwr1?: number[] | number[][];
    /** `cum.prob` or `linear.predictor`: the lower confidence limits of `cprob2` or `eta2`, when `interval` is asked. */
    lwr2?: number[] | number[][];
    /** `cum.prob` or `linear.predictor`: the upper confidence limits of `cprob1` or `eta1`, when `interval` is asked. */
    upr1?: number[] | number[][];
    /** `cum.prob` or `linear.predictor`: the upper confidence limits of `cprob2` or `eta2`, when `interval` is asked. */
    upr2?: number[] | number[][];
    /** Warnings raised by the prediction. */
    warnings: string[];
}
/**
 * Predict from a cumulative link model: category probabilities, classes, cumulative probabilities or linear
 * predictors, with standard errors (delta method) and confidence intervals. Equivalent to R's `ordinal::predict.clm()`.
 *
 * Differences from R (docs/differences-from-r.md): with the response in `newdata` the predictions are for its
 * categories as documented (R 4.6.2 with ordinal 2026.7.26 fails with "non-conformable arguments"); the outer
 * linear predictors are ±Infinity (R: ±1e5 − xβ); the intervals of `cum.prob` are formed on the logit scale as those
 * of `prob` (R's are symmetric on the probability scale and can leave [0, 1]).
 *
 * @param fit A fit returned by {@link clm}.
 * @param options New data, the type, standard errors, intervals and level.
 * @returns R's list of predictions.
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * const fit = clm("y ~ x + g", d, { levels });
 * clmPredict(fit, { newdata: { x: [5], g: ["b"] } }).fit; // [[0.052498, 0.71050, 0.23700]]
 * ```
 *
 * @category Regression
 */
export declare function clmPredict(fit: ClmResult, options?: ClmPredictOptions): ClmPredictResult;
/** clmPredict without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function clmPredictRows(fit: ClmResult, options?: ClmPredictOptions): ClmPredictResult;
/**
 * Options for {@link clmAnova} with one fit.
 *
 * @category Regression
 */
export interface ClmAnovaOptions {
    /** The type of the Wald tests of the location terms: `"I"`, `"II"` or `"III"` (default), or 1, 2, 3. */
    type?: "I" | "II" | "III" | 1 | 2 | 3 | "1" | "2" | "3";
}
/**
 * An analysis-of-deviance table: Wald χ² tests of the location terms (one fit) or likelihood-ratio tests (several).
 *
 * @category Regression
 */
export interface ClmAnovaResult extends DataUsageResult {
    /** The terms (one fit) or the model labels (several fits). */
    rows: string[];
    /** One fit: Df, Chisq, Pr(>Chisq); several: no.par, AIC, logLik, LR.stat, df, Pr(>Chisq). */
    columns: string[];
    /** The table (NaN where R prints NA). */
    values: number[][];
    /** The heading lines of the table. */
    heading: string[];
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/**
 * A clm or clmm fit's likelihood summary, for the likelihood-ratio table
 *
 * @category Regression
 */
export interface OrdinalLikelihoodFit {
    /** The maximised log-likelihood. */
    logLik: number;
    /** The number of estimated parameters. */
    edf: number;
    /** The sum of the weights. */
    nobs: number;
    /** The model's formula. */
    formula: string;
}
/** The Wald table of the location terms of one clm fit (Types I, II, III: lmerTest's SAS definitions) */
export declare function clmWaldTable(desc: FixedEffectsDescription, beta: readonly number[], vBeta: readonly (readonly number[])[], type: HypothesisType): ClmAnovaResult;
/** The likelihood-ratio table of several ordinal fits (R's anova.clm with several models: sorted by no.par) */
export declare function ordinalLrTable(fits: readonly OrdinalLikelihoodFit[], labels: readonly string[]): ClmAnovaResult;
declare const isClmFit: (x: unknown) => x is ClmResult;
/**
 * Analysis of deviance for cumulative link models: with one fit, the Type I, II or III table of Wald χ² tests of the
 * location terms (SAS definitions, as lmerTest); with several fits (clm or clmm), likelihood-ratio tests sorted by the
 * number of parameters. Equivalent to R's `ordinal::anova.clm()`.
 *
 * @param fit A fit returned by {@link clm}.
 * @param rest More fits (likelihood-ratio tests), or the options of the one-fit table.
 * @returns The table.
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * const fit = clm("y ~ x + g", d, { levels });
 * clmAnova(fit, { type: "II" }).values; // [[1, 10.620, 0.0011185], [1, 2.4566, 0.11704]]
 * clmAnova(clm("y ~ x", d, { levels }), fit).values[1]; // [4, 37.453, -14.726, 2.7579, 1, 0.096775]
 * ```
 *
 * @category Regression
 */
export declare function clmAnova(fit: ClmResult, ...rest: (OrdinalLikelihoodFit | ClmAnovaOptions)[]): ClmAnovaResult;
/**
 * Options for {@link clmConfint}.
 *
 * @category Regression
 */
export interface ClmConfintOptions {
    /** `"profile"` (default: the location and scale coefficients) or `"wald"` (all). */
    method?: "profile" | "wald";
    /** Confidence level. Default 0.95. */
    level?: number;
    /** Coefficient names or 1-based positions among those of the method; omitted for all. */
    parm?: string | number | readonly (string | number)[];
}
/**
 * Confidence intervals of a cumulative link model.
 *
 * @category Regression
 */
export interface ClmConfintResult extends DataUsageResult {
    /** The coefficient names. */
    rows: string[];
    /** The column labels (the lower and upper limits, as percentages). */
    columns: string[];
    /** The limits, one row per coefficient. */
    values: number[][];
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/**
 * Confidence intervals of a cumulative link model: profile likelihood (the exact limits of the signed root of the
 * likelihood-ratio statistic, for the location and scale coefficients) or Wald. Equivalent to R's `ordinal::confint.clm()`.
 * R interpolates a spline through about 8 profile steps (off by about 1e−5) and ignores `parm`.
 *
 * @param fit A fit returned by {@link clm}.
 * @param options The method, level and coefficients.
 * @returns The limits, one row per coefficient (scale coefficients named `sca.<name>` in the profile intervals, as R).
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmConfint(clm("y ~ x + g", d, { levels })).values; // [[0.38183, 1.3404], [-0.27917, 3.8915]]
 * ```
 *
 * @category Regression
 */
export declare function clmConfint(fit: ClmResult, options?: ClmConfintOptions): ClmConfintResult;
/**
 * Options for {@link clmNominalTest} and {@link clmScaleTest}.
 *
 * @category Regression
 */
export interface ClmTestOptions {
    /** The terms to test (labels of the location formula's terms); omitted for all. */
    scope?: readonly string[];
}
/**
 * Likelihood-ratio tests of terms added to the nominal or scale part of a cumulative link model.
 *
 * @category Regression
 */
export interface ClmTestResult extends DataUsageResult {
    /** `"<none>"` (the fit as it is), then each term tested. */
    rows: string[];
    /** The column labels. */
    columns: ["Df", "logLik", "AIC", "LRT", "Pr(>Chi)"];
    /** The table, one row per entry of `rows`, columns as in `columns`. */
    values: number[][];
    /** The heading lines of the table. */
    heading: string[];
    /** Warnings raised by the calculation. */
    warnings: string[];
}
/**
 * Likelihood-ratio tests of the proportional odds assumption: each term of the location formula moved to the nominal
 * part (and each term of the scale part copied to it), one at a time. Equivalent to R's `ordinal::nominal_test()`.
 *
 * @param fit A fit returned by {@link clm}.
 * @param options The terms to test.
 * @returns The table: Df, logLik, AIC, LRT, Pr(>Chi) (NaN on the `<none>` row and for a refit that fails).
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmNominalTest(clm("y ~ x + g", d, { levels })).values[1]; // [1, -14.663, 39.327, 0.12561, 0.72303]
 * ```
 *
 * @category Regression
 */
export declare function clmNominalTest(fit: ClmResult, options?: ClmTestOptions): ClmTestResult;
/**
 * Likelihood-ratio tests of scale effects: each term of the location formula added to the scale part, one at a time.
 * Equivalent to R's `ordinal::scale_test()`.
 *
 * @param fit A fit returned by {@link clm}.
 * @param options The terms to test.
 * @returns The table: Df, logLik, AIC, LRT, Pr(>Chi).
 *
 * @example
 * ```ts
 * const d = { y: ["lo","lo","mid","lo","mid","mid","lo","mid","hi","mid","hi","hi","lo","mid","lo","mid","mid","hi","mid","hi","mid","hi","hi","hi"], x: [0,1,2,3,4,5,6,7,8,9,10,11,0,1,2,3,4,5,6,7,8,9,10,11], g: ["a","a","a","a","a","a","a","a","a","a","a","a","b","b","b","b","b","b","b","b","b","b","b","b"] };
 * const levels = { y: ["lo", "mid", "hi"] };
 * clmScaleTest(clm("y ~ x + g", d, { levels })).values[1]; // [1, -14.724, 39.448, 0.0048310, 0.94459]
 * ```
 *
 * @category Regression
 */
export declare function clmScaleTest(fit: ClmResult, options?: ClmTestOptions): ClmTestResult;
export { isClmFit };
