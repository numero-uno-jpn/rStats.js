import type { MatrixInput } from "../linalg/matrix.js";
import { type QR } from "../linalg/qr.js";
import type { Sample } from "../htest/types.js";
import { type Family, type GlmFamilyName, type GlmFamilySpec, type GlmLink } from "./glmFamily.js";
import { Warnings } from "../internal/warnings.js";
import { type NaActionOptions, type NaActionResult } from "./naAction.js";
import { type ModelMatrixOptions } from "./modelMatrix.js";
import { type FormulaModelInfo } from "./formulaPredict.js";
import type { DataFrame } from "./modelFrame.js";
import { type LevelsOption } from "../internal/levels.js";
import type { DataUsage, DataUsageResult } from "../internal/dataUsage.js";
export type { GlmFamilyName, GlmFamilySpec, GlmLink, GlmLinkName, QuasiVariance } from "./glmFamily.js";
/**
 * Options for {@link glm}.
 *
 * @category Generalized linear models
 */
export interface GlmOptions extends NaActionOptions {
    /**
     * The family: a name (`"gaussian"`, the default, `"binomial"`, `"quasibinomial"`, `"poisson"`, `"quasipoisson"`,
     * `"Gamma"`, `"inverse.gaussian"`, `"quasi"`) or an object with the link and, for `quasi`, the variance function,
     * as R's `quasi(link = "log", variance = "mu^2")`.
     */
    family?: GlmFamilyName | GlmFamilySpec;
    /**
     * Matrix form: the values of a binomial response in order, `{ y: [<failure value>, <success value>] }`, as R's
     * `glm(factor(y, levels = ...) ~ x, family = binomial)` (values matched by their text, so `1` and `"1"` are one
     * value; the empty string is missing); `y` may then hold strings or booleans. Any value not listed and not missing
     * is an error. The binomial and quasibinomial families only. Formula form: see {@link GlmFormulaOptions}.
     */
    levels?: LevelsOption;
    /**
     * The link (overrides the family object's): a name such as `"logit"` or `{ power: lambda }` (the quasi and
     * negative.binomial families only). As in R, any named link may be used with any family except `quasi`, which takes
     * only its own list.
     */
    link?: GlmLink;
    /** Prior weights (non-negative). */
    weights?: Sample;
    /** Offset added to the linear predictor. */
    offset?: Sample;
    /**
     * Starting coefficients (intercept first). By default the fit starts from the responses, as in R; where the first step
     * from them leaves the range of the link (R's error "no valid set of coefficients has been found"), it starts again
     * from the constant linear predictor of the intercept-only fit; the error stays where that does not reach a maximum
     * inside the range (often with binomial and the identity link).
     */
    start?: Sample;
    /** Convergence tolerance on the relative change of the deviance (R's `glm.control(epsilon)`). Default `1e-8`. */
    epsilon?: number;
    /** Maximum number of iterations. Default `25`. */
    maxit?: number;
    /** Include an intercept (a column of ones before the columns of `x`). Default `true`. */
    intercept?: boolean;
}
/**
 * Options for {@link glm} with a formula: those of the matrix form (the intercept is the formula's), the weights and
 * the offset as arrays parallel to the rows of `data` or as column names, and the coding of factors.
 *
 * @category Generalized linear models
 */
export interface GlmFormulaOptions extends Omit<GlmOptions, "weights" | "offset" | "intercept"> {
    /** Prior weights: an array parallel to the rows of `data` (null for missing), or the name of a numeric column. */
    weights?: readonly (number | null)[] | Float64Array | string;
    /** Offset added to the linear predictor: an array parallel to the rows of `data`, or the name of a numeric column. */
    offset?: readonly (number | null)[] | Float64Array | string;
    /** Contrast per factor, as in {@link modelMatrix}. */
    contrasts?: ModelMatrixOptions["contrasts"];
    /**
     * Levels per factor, as in {@link modelMatrix}: the keys are columns, the values in order (numbers and booleans may
     * be given; values not listed are missing, their rows dropped, as in R). On a binomial response the first level is
     * the failure (R's `factor(y, levels = ...)`).
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link glm} with a formula: the fit of the model matrix, with the formula's terms.
 *
 * @category Generalized linear models
 */
export interface GlmFormulaResult extends GlmResult {
    /** The formula. */
    formula: string;
    /** The response's name (the first column of `cbind(a, b)`). */
    response: string;
    /** Names of the coefficients (the model matrix's column names). */
    coefNames: string[];
    /** The term of each coefficient (0 for the intercept). */
    assign: number[];
    /** Labels of the terms. */
    termLabels: string[];
    /** Degree of each term. */
    order: number[];
    /** The variables of the formula, the response first (both columns of `cbind(a, b)`). */
    variables: string[];
    /** R's factors attribute of the terms (one array per variable, one code per term). */
    factors: number[][];
    /**
     * What the fit's design is rebuilt from on new data (the terms, factor levels, contrasts, the state of calls such as
     * `poly()`, the data and the rows used): `predict`, `emmeans` and the analyses of variance use it. Plain data, so a
     * copy of the fit (a spread or JSON) works as the fit. R keeps the like in `terms`, `xlevels` and `contrasts`.
     */
    formulaInfo?: FormulaModelInfo;
    /** The options given to `glm` (a frozen shallow copy), for the refits of `step`, `drop1`, `add1` and `mediate`. R has no such element. */
    fitOptions?: Readonly<GlmFormulaOptions>;
}
/**
 * The data and settings of a fit, kept for the refits of {@link glmConfint} and {@link glmAnova}.
 *
 * @category Generalized linear models
 */
export interface GlmModel {
    /** Model matrix (with the column of ones), rows with a missing value dropped. */
    x: number[][];
    /** Column names: `"(Intercept)"`, `"x1"`, `"x2"`, ... */
    columnNames: string[];
    /** Response as given (a vector, or rows of successes and failures), rows with a missing value dropped. */
    yGiven: number[] | number[][];
    /** Prior weights as given (1 when not given). */
    priorGiven: number[];
    /** Offset, one per row (0 when not given). */
    offset: number[];
    /** Whether an offset was given. */
    hasOffset: boolean;
    /** Whether the model has an intercept. */
    intercept: boolean;
    /** The family and link of the fit. */
    familySpec: GlmFamilySpec;
    /** Convergence tolerance (R's `glm.control(epsilon)`). */
    epsilon: number;
    /** Maximum number of iterations (R's `glm.control(maxit)`). */
    maxit: number;
    /** Starting coefficients, if given. */
    start: number[] | undefined;
    /** k when the fit was computed on the response scaled by 2^-k (gaussian on the identity link; see scaledView). */
    yScale?: number;
    /** 0-based indices of the input rows used (the rows without a missing value; rows of weight 0 included). */
    rows: number[];
}
/**
 * Result of {@link glm}: R's `glm` object.
 *
 * @category Generalized linear models
 */
export interface GlmResult extends NaActionResult {
    /** Coefficients (intercept first); NaN for aliased columns. */
    coefficients: number[];
    /** Fitted means, one per row (rows with a missing value dropped). */
    fittedValues: number[];
    /** Linear predictors, one per row, offset included (R's `linear.predictors`). */
    linearPredictors: number[];
    /** Residual deviance. */
    deviance: number;
    /** Deviance of the model with the intercept only, or of the empty model without intercept (R's `null.deviance`). */
    nullDeviance: number;
    /** AIC; NaN for the quasi families. */
    aic: number;
    /** Numerical rank of the model matrix. */
    rank: number;
    /** Residual degrees of freedom (R's `df.residual`). */
    dfResidual: number;
    /** Degrees of freedom of the null deviance (R's `df.null`). */
    dfNull: number;
    /** Number of iterations. */
    iter: number;
    /** Whether the iterations converged. */
    converged: boolean;
    /** Whether the step was truncated (halved) in the last iteration. */
    boundary: boolean;
    /** The response as the family reads it (proportions for a two-column binomial response). */
    y: number[];
    /** Prior weights after the response was read (multiplied by the sizes for a two-column binomial response). */
    priorWeights: number[];
    /** Working weights of the last least squares step (0 for rows not used). */
    weights: number[];
    /** Working residuals. */
    residuals: number[];
    /** The family's name. */
    family: GlmFamilyName;
    /** The link's name, such as `"logit"` (`"mu^0.333"` for a power link). */
    link: string;
    /** R's warnings, each once, in order of first appearance. */
    warnings: string[];
    /** QR decomposition of the last weighted least squares problem (undefined for a model without columns). */
    qr: QR | undefined;
    /** The data and settings of the fit, for the refits of {@link glmConfint} and {@link glmAnova}. */
    model: GlmModel;
    /**
     * The rows (of those given to the last weighted least squares step, in order) that step used: `glmHatvalues` and the
     * sandwich variances use it, as the working weights cannot tell (they may underflow to 0 in a row used). R has no
     * such element.
     */
    usedRows?: boolean[];
    /**
     * The number of input rows given, before the rows with a missing value were dropped (`vcovCL` uses it for a cluster
     * given per input row). R has no such element.
     */
    inputRowCount?: number;
}
/** Input of the iteratively reweighted least squares (after the response has been read) */
interface IrlsInput {
    x: number[][];
    p: number;
    y: number[];
    w: number[];
    offset: number[];
    fam: Family;
    epsilon: number;
    maxit: number;
    columnNames: string[];
    start?: number[] | undefined;
    etastart?: number[] | undefined;
    mustart: number[];
    /**
     * Stop when the coefficients stop changing (max |change| <= 8 eps max |b|) instead of R's rule on the deviance,
     * which is stationary at the estimate (used by the profile fits of glmConfint)
     */
    untilCoefficients?: boolean | undefined;
    /**
     * The tolerance of the QR decomposition (default min(1e-7, epsilon / 1000), R's): the profile fits of glmConfint,
     * whose epsilon is 1e-300, keep that of the fit (columns nearly aliased in it gave "exact singularity in qrCoef")
     */
    qrTol?: number | undefined;
}
/** Result of the iterations */
export interface IrlsFit {
    coefficients: number[];
    eta: number[];
    mu: number[];
    deviance: number;
    iter: number;
    converged: boolean;
    boundary: boolean;
    /** Whether the last step was halved: the fit may then have stopped short of the maximum */
    halved?: boolean;
    rank: number;
    qr: QR | undefined;
    /** Rows used in the last least squares step */
    used: boolean[];
    workingWeights: number[];
    workingResiduals: number[];
}
export declare function irls(inp: IrlsInput, warnings: Warnings): IrlsFit;
/**
 * The columns that a fit leaves out (a coefficient of NaN) and that are combinations of the columns before them in every
 * row of positive weight, not only under its working weights
 */
export declare function combinedColumns(fit: {
    coefficients: readonly number[];
    priorWeights: readonly number[];
    model: {
        x: readonly number[][];
    };
}): Set<number>;
/** Fits a model from its stored data, with the columns `cols` of the model matrix (all by default) */
export declare function refit(model: GlmModel, cols: number[], warnings: Warnings, control?: {
    epsilon?: number;
    maxit?: number;
    etastart?: number[];
    start?: number[] | undefined;
    extraOffset?: number[];
    untilCoefficients?: boolean;
    qrTol?: number;
}): {
    fit: IrlsFit;
    fam: Family;
    y: number[];
    w: number[];
    size: number[] | undefined;
    offset: number[];
};
/**
 * Fit a generalized linear model by iteratively reweighted least squares, from a formula and a data frame. Equivalent
 * to R's `glm(formula, family, data, weights, offset)`.
 * The model matrix is that of {@link lm} with a formula (factors, interactions, contrasts, levels). The response
 * is numeric; for the binomial families also `cbind(successes, failures)` with two column names, proportions with
 * the numbers of trials as `weights`, a boolean column (FALSE 0, TRUE 1) or strings (the first level is failure,
 * the others success). The weights and the offset are arrays or column names. Rows with a missing value in a
 * variable of the formula, the weights or the offset are dropped (`model.rows` lists those used). The result is the
 * matrix form's with the formula's terms, and the methods of {@link glm} apply to it.
 *
 * @param formula A formula such as `"y ~ x1 * f"` or `"cbind(s, f) ~ dose"`.
 * @param data The data frame: an object of columns.
 *
 * @param options See {@link GlmFormulaOptions}.
 *
 * @example
 * ```ts
 * const data = { y: [0, 0, 1, 0, 1, 1, 1, 0], dose: [1, 2, 3, 4, 5, 6, 7, 8], g: ["a", "b", "a", "b", "a", "b", "a", "b"] };
 * const fit = glm("y ~ dose + g", data, { family: "binomial" });
 * fit.coefNames; // ["(Intercept)", "dose", "gb"]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glm(formula: string, data: DataFrame, options?: GlmFormulaOptions): GlmFormulaResult;
/**
 * Fit a generalized linear model by iteratively reweighted least squares, the predictors given as a matrix: R's
 * `glm(y ~ x, family = ...)`, or `y ~ x - 1` without intercept. Rows with a missing value (NaN) in `x`, `y`, the weights or the offset are dropped. Every family and link
 * of R's `stats` is available; R's warnings are returned in `warnings`. See {@link glmSummary}, {@link glmResiduals},
 * {@link glmPredict}, {@link glmConfint} and {@link glmAnova} for the methods.
 *
 * @param x Predictors: a matrix (array of rows, one column per predictor; rows of length 0 for a model with the
 *   intercept only) or a vector (one predictor).
 * @param y Response: a vector, or for the binomial families rows of (successes, failures); with `levels.y` (binomial),
 *   a vector of any two labels.
 *
 * @param options See {@link GlmOptions}.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * fit.coefficients; // [-4.2491, 1.214]
 * glmSummary(fit).pValue; // [0.20976, 0.18341]
 * ```

 */
export declare function glm(x: MatrixInput | Sample, y: Sample | MatrixInput | readonly (number | string | boolean | null)[], options?: GlmOptions): GlmResult;
/**
 * The response of a binomial model of the matrix forms (glm, svyglm) coded 0/1 by `levels.y` ([the failure value, the
 * success value], 1.46.0), and the options without `levels`; unchanged without it
 */
export declare function binomialLevels<O extends {
    levels?: LevelsOption;
    family?: GlmOptions["family"];
}>(y: unknown, options: O, fn: string): {
    y: Sample;
    options: O;
};
/** The fit of a model (the part of glm after its checks); `etastart`: starting linear predictors (glmNb's alternation) */
export declare function fitModel(model: GlmModel, earlier?: readonly string[], etastart?: number[]): GlmResult;
/**
 * The fit to compute with and its scale k: for a fit of a response scaled by 2^-k (see glm), that scaled fit, whose
 * quantities with units are 2^-k (or 2^-2k) times the fit's; otherwise the fit itself with k = 0. The functions on a
 * fit compute on it (statistics without units unchanged) and scale back only what has units
 */
export declare function scaledView(fit: GlmResult): {
    fit: GlmResult;
    k: number;
};
/** The family object of a fit */
export declare function familyOf(fit: GlmResult): Family;
/** Pearson dispersion of summary.glm (1 for binomial and poisson) */
export declare function glmDispersion(fit: GlmResult, warnings?: Warnings): number;
/**
 * Options for {@link glmSummary}.
 *
 * @category Generalized linear models
 */
export interface GlmSummaryOptions {
    /** Dispersion to use instead of the estimate (or 1 for binomial and poisson). */
    dispersion?: number;
}
/**
 * Result of {@link glmSummary}: the quantities of R's `summary(glm)`.
 *
 * @category Generalized linear models
 */
export interface GlmSummary extends DataUsageResult {
    /** The fitted family's name. */
    family: GlmFamilyName;
    /** Deviance of the null model, copied from the fit. */
    nullDeviance: number;
    /** Degrees of freedom of the null deviance. */
    dfNull: number;
    /** Residual deviance, copied from the fit. */
    deviance: number;
    /** AIC of the fit (NaN for quasi families). */
    aic: number;
    /** Number of iterations used by the fit. */
    iter: number;
    /** Names of the model-matrix columns represented by the coefficient table, in its pivot order. */
    coefNames: string[];
    /** The dispersion used (estimated, given, or 1 for binomial and poisson). */
    dispersion: number;
    /** The coefficient table of the columns that are not aliased, in their order. */
    estimate: number[];
    /** Standard errors (R's `Std. Error`). */
    stdError: number[];
    /** z or t statistics (see `statisticName`). */
    statistic: number[];
    /** Two-sided p-values (R's `Pr(>|z|)` or `Pr(>|t|)`). */
    pValue: number[];
    /**
     * `"z value"` when the dispersion is not estimated (fixed by the family: binomial, poisson; or given as
     * `options.dispersion`), else `"t value"`.
     */
    statisticName: "z value" | "t value";
    /** (R'R)^-1 of the columns that are not aliased. */
    covUnscaled: number[][];
    /** covUnscaled times the dispersion. */
    covScaled: number[][];
    /** Residual degrees of freedom (R's `df.residual`). */
    dfResidual: number;
    /** Warnings (such as "observations with zero weight not used for calculating dispersion"). */
    warnings: string[];
}
/**
 * A dispersion given by the user: a non-negative finite number (a negative one gave NaN standard errors, as R's with a
 * warning; 0 gives standard errors of 0, as R)
 */
export declare function checkDispersion(d: number): number;
/**
 * A dispersion d given by the user, in the units of a fit computed on the response scaled by 2^-k (scaledView), as
 * m 4^s: d 2^-2k with s = 0 where that is 0 or in the normal range (the old value, the same bits); where it underflows
 * or overflows although d does not (k = 1023 for a response of 1e308, where d = 1 gave 0 and standard errors 0,
 * #349), m is d brought to [1, 4) by an even power of 2, 4^h, and s = h - k, for the callers to apply 2^s and 4^s
 * where the result is in range
 */
export declare function scaledDispersion(d: number, k: number): {
    m: number;
    s: number;
};
/**
 * Summary of a generalized linear model: the dispersion, the coefficient table and the covariance of the estimates,
 * for a `glm` fit. Equivalent to R's `summary()`.
 *
 * @param given The fitted generalized linear model.
 * @param options See {@link GlmSummaryOptions}; `dispersion` overrides the estimated (or fixed) dispersion.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * const s = glmSummary(fit);
 * s.estimate; // [-4.2491, 1.214]
 * s.stdError; // [3.3878, 0.91258]
 * s.statisticName; // "z value"
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmSummary(given: GlmResult, options?: GlmSummaryOptions): GlmSummary;
/**
 * Kinds of residuals of {@link glmResiduals}.
 *
 * @category Generalized linear models
 */
export type GlmResidualType = "deviance" | "pearson" | "working" | "response";
/**
 * Options for {@link glmResiduals}.
 *
 * @category Generalized linear models
 */
export interface GlmResidualsOptions {
    /** Kind of residuals. Default `"deviance"`. */
    type?: GlmResidualType;
}
/**
 * Residuals of a generalized linear model, one per row, for a `glm` fit (default `"deviance"`). Equivalent to R's
 * `residuals(fit, type)`. The kind is the second argument or the option `type` (giving both is a RangeError).
 *
 * @param fit A fitted generalized linear model.
 * @param type Residual kind: deviance (default), Pearson, working, or response.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmResiduals(fit); // [-0.30644, -0.54776, 1.4436, -1.4436, 0.54776, 0.30644]
 * glmResiduals(fit, "pearson"); // [-0.21925, -0.40231, 1.3546, -1.3546, 0.40231, 0.21925]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmResiduals(fit: GlmResult, type?: GlmResidualType): number[];
/**
 * Residuals of a generalized linear model, with the kind in the options: `glmResiduals(fit, { type: "pearson" })`.
 *
 * @param fit A fitted generalized linear model.
 * @param options See {@link GlmResidualsOptions}.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmResiduals(fit, { type: "pearson" }); // [-0.21925, -0.40231, 1.3546, -1.3546, 0.40231, 0.21925]
 * ```
 */
export declare function glmResiduals(fit: GlmResult, options: GlmResidualsOptions): number[];
/** glmResiduals without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmResidualsRows(fit: GlmResult, ...args: unknown[]): number[];
/**
 * Diagonal of the hat matrix of the last weighted least squares step, for the rows of non-zero prior weight, for a
 * `glm` fit. Equivalent to R's `hatvalues()`.
 *
 * @param fit A fitted generalized linear model.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmHatvalues(fit); // [0.28361, 0.37762, 0.33877, 0.33877, 0.37762, 0.28361]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmHatvalues(fit: GlmResult): number[];
/**
 * glmHatvalues without the padding of naAction "exclude" (one value per row used), for the internal callers; `rowsOfQ`:
 * the rows of Q (the first `rank` columns) where the caller has them
 */
export declare function glmHatvaluesRows(fit: GlmResult, rowsOfQ?: readonly number[][]): number[];
/**
 * For each row of non-zero prior weight (in order, as glmHatvalues), its row in the fit's QR decomposition, or -1 for
 * a row the last least squares step left out
 */
export declare function glmQrRows(fit: GlmResult): number[];
/**
 * Options for {@link glmRstandard}.
 *
 * @category Generalized linear models
 */
export interface GlmRstandardOptions extends GlmSummaryOptions {
    /** `"pearson"` (default, as R 4.6) or `"deviance"` (R's default before 4.6): the residuals that are standardized. */
    type?: "pearson" | "deviance";
}
/**
 * Standardized Pearson (default) or deviance residuals, for the rows of non-zero prior weight, for a `glm` fit.
 * Equivalent to R's `rstandard()`. The residuals are divided by sigma sqrt(1 - h), sigma the square root of the
 * dispersion, as R 4.6, whose default type is `"pearson"` (R before 4.6: `"deviance"`).
 *
 * @param given The fitted generalized linear model.
 * @param options See {@link GlmRstandardOptions}.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmRstandard(fit); // [-0.25904, -0.50996, 1.6658, -1.6658, 0.50996, 0.25904]
 * glmRstandard(fit, { type: "deviance" }); // [-0.36205, -0.69432, 1.7753, -1.7753, 0.69432, 0.36205]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmRstandard(given: GlmResult, options?: GlmRstandardOptions): number[];
/** glmRstandard without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmRstandardRows(given: GlmResult, options?: GlmRstandardOptions): number[];
/**
 * Cook's distances, for the rows of non-zero prior weight, for a `glm` fit. Equivalent to R's `cooks.distance()`.
 *
 * @param given A fitted generalized linear model.
 * @param options See {@link GlmSummaryOptions}.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmCooksDistance(fit); // [0.013283, 0.078894, 0.71087, 0.71087, 0.078894, 0.013283]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmCooksDistance(given: GlmResult, options?: GlmSummaryOptions): number[];
/** glmCooksDistance without the padding of naAction "exclude" (one value per row used), for the internal callers */
export declare function glmCooksDistanceRows(given: GlmResult, options?: GlmSummaryOptions): number[];
/**
 * Options for {@link glmPredict}.
 *
 * @category Generalized linear models
 */
export interface GlmPredictOptions {
    /** New predictor values, with the columns of `x` (no column of ones). Default: the data of the fit. */
    /**
     * New predictor values: a matrix with the columns of `x` (no column of ones), or for a fit from a formula a data
     * frame with the formula's variables (its calls reuse what they learned in the fit; its offset() terms, and the
     * offset column if the fit's offset named one, are evaluated on it).
     */
    newdata?: MatrixInput | Sample | DataFrame;
    /**
     * Offset for `newdata` (added to the formula's offsets for a data frame). Default 0; required when the fit's offset was
     * given as an array other than 0, or when a fit with an offset is given a matrix (a RangeError without it). RangeError without `newdata`.
     */
    newoffset?: Sample;
    /** `"link"` (default; the linear predictor) or `"response"` (the mean). */
    type?: "link" | "response";
    /** Dispersion for the standard errors instead of the summary's. */
    dispersion?: number;
}
/**
 * Predictions of a generalized linear model with their standard errors, for a `glm` fit. Equivalent to R's
 * `predict(fit, newdata, type, se.fit = TRUE)`. Aliased columns are left out, as R does.
 *
 * @param given The fitted generalized linear model.
 * @param options See {@link GlmPredictOptions}; includes new predictor values and the prediction scale.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmPredict(fit, { newdata: [7] }); // { fit: [4.2491], seFit: [3.3878] }
 * glmPredict(fit, { newdata: [7], type: "response" }).fit; // [0.98592]
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmPredict(given: GlmResult, options?: GlmPredictOptions): {
    /** Predictions on the scale of `type`, one per row. */
    fit: number[];
    /** Their standard errors (R's `se.fit`). */
    seFit: number[];
    /** 0-based rows of `newdata` whose prediction is not estimable from a rank-deficient fit (R's `attr(, "non-estim")`); present only when there are some. */
    nonEstimable?: number[];
    /** R's warning for those rows; present only when there are some. */
    warnings?: string[];
    /** The observations used and left out (1.46.0). */
    dataUsage?: DataUsage;
};
