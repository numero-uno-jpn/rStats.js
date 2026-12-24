import type { Sample } from "../htest/types.js";
import type { MatrixInput } from "../linalg/matrix.js";
import { type GlmFormulaOptions, type GlmFormulaResult, type GlmOptions, type GlmResult } from "./glm.js";
import { type GlmFamilySpec, type GlmLink } from "./glmFamily.js";
import type { DataFrame } from "./modelFrame.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * The family of a negative binomial `glm` with a known shape. Equivalent to R's `MASS::negative.binomial(theta, link)`.
 * The variance is mu + mu^2 / theta. With it `glm` estimates the dispersion in its summary, as R does; {@link glmNb}
 * estimates theta and holds the dispersion at 1.
 *
 * @param theta The shape (positive; `Infinity` is the Poisson limit).
 * @param link The link: `"log"` (default), `"sqrt"`, `"identity"`, another named link or a power link
 *   `{ power: lambda }` (R's `power(lambda)`).
 * @returns The family, for the `family` option of `glm`.
 * @throws RangeError if `theta` is not positive.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 3, 1, 9, 4, 20], { family: negativeBinomial(2) });
 * fit.family; // "negative.binomial"
 * ```
 *
 * @category Generalized linear models
 */
export declare function negativeBinomial(theta: number, link?: GlmLink): GlmFamilySpec;
/**
 * Options for {@link thetaMl}, {@link thetaMd} and {@link thetaMm} with the data.
 *
 * @category Generalized linear models
 */
export interface ThetaOptions {
    /** Prior weights, one per observation (non-negative). Default: 1. */
    weights?: Sample;
}
/**
 * Result of {@link thetaMd} and {@link thetaMm}.
 *
 * @category Generalized linear models
 */
export interface ThetaResult {
    /**
     * The estimate of theta; `Infinity` where the data show no overdispersion (the Poisson limit), and 0 with the warning
     * "estimate truncated at zero" where it is below 1e-300 (R's words for an estimate at that end).
     */
    theta: number;
    /** Warnings. */
    warnings: string[];
}
/**
 * Result of {@link thetaMl}.
 *
 * @category Generalized linear models
 */
export interface ThetaMlResult extends ThetaResult {
    /** The standard error of theta: the inverse root of the observed information (R's attribute `SE`); NaN at the Poisson limit. */
    se: number;
}
/**
 * The maximum likelihood estimate of the shape theta of a negative binomial for given means, with its standard
 * error. Equivalent to R's `MASS::theta.ml(y, mu, weights = )`. A fitted `glm` in place of the data is `theta.ml(fit)`, with the fit's prior weights (R's takes the weights as 1 there).
 * The root of the score is found to the last digits (R's iteration stops within its `eps`, and its standard error is
 * one step behind). Where the data show no overdispersion the likelihood increases to the Poisson limit: the estimate
 * is `Infinity`, with a warning (R returns where its iteration limit stopped). With means that differ widely the
 * likelihood can have more than one local maximum, or one beside the Poisson limit: every one is found, and the one
 * of the largest likelihood is returned (R returns the one its iteration reaches from its start).
 *
 * @param fit A fitted `glm` whose response, means, and prior weights are used.
 * @throws RangeError if the lengths differ, a value is out of range, or all the counts are zero.
 *
 * @example
 * ```ts
 * const y = [0, 3, 1, 9, 4, 20, 2, 0];
 * const fit = glm([1, 2, 3, 4, 5, 6, 7, 8], y, { family: "poisson" });
 * thetaMl(fit); // { theta: 0.6766, se: 0.4166, warnings: [] }
 * ```
 *
 * @category Generalized linear models
 */
export declare function thetaMl(fit: GlmResult): ThetaMlResult;
/**
 * Estimate theta by maximum likelihood from counts and their fitted means.
 * @param y The observed non-negative counts.
 * @param mu The positive fitted means, one per count.
 * @param options See {@link ThetaOptions}; may supply observation weights.
 */
export declare function thetaMl(y: Sample, mu: Sample, options?: ThetaOptions): ThetaMlResult;
/**
 * The estimate of theta that makes the deviance equal to the residual degrees of freedom. Equivalent to R's
 * `MASS::theta.md(y, mu, dfr, weights = )`. A fitted `glm` in place of the data is `theta.md(fit)`, with the fit's prior weights (R's takes the weights as 1 there).
 * The deviance increases with theta up to the Poisson deviance: when that does not exceed `dfr` there is no root, and
 * the estimate is `Infinity` with a warning (R returns 0 with "estimate truncated at zero").
 *
 * @param fit A fitted `glm` whose response, means, and prior weights are used.
 * @throws RangeError if the lengths differ or a value is out of range.
 *
 * @example
 * ```ts
 * const y = [0, 3, 1, 9, 4, 20, 2, 0];
 * thetaMd(glm([1, 2, 3, 4, 5, 6, 7, 8], y, { family: "poisson" })).theta; // 0.3910
 * ```
 *
 * @category Generalized linear models
 */
export declare function thetaMd(fit: GlmResult): ThetaResult;
/**
 * Estimate theta by matching the deviance to the residual degrees of freedom.
 * @param y The observed counts.
 * @param mu The corresponding fitted means.
 * @param dfr The residual degrees of freedom.
 * @param options See {@link ThetaOptions}; may supply observation weights.
 */
export declare function thetaMd(y: Sample, mu: Sample, dfr: number, options?: ThetaOptions): ThetaResult;
/**
 * The moment estimate of theta: the value at which the Pearson statistic, the sum of w (y - mu)^2 / V with the
 * variance V = mu + mu^2 / theta, equals the residual degrees of freedom. Equivalent to R's `MASS::theta.mm(y, mu, dfr, weights = )`. A fitted `glm`
 * in place of the data is `theta.mm(fit)`, with the fit's prior weights (R's takes the weights as 1 there). `Infinity` when the Poisson statistic does not exceed `dfr`, as R.
 *
 * @param fit A fitted `glm` whose response, means, and prior weights are used.
 * @throws RangeError if the lengths differ or a value is out of range.
 *
 * @example
 * ```ts
 * const y = [0, 3, 1, 9, 4, 20, 2, 0];
 * thetaMm(glm([1, 2, 3, 4, 5, 6, 7, 8], y, { family: "poisson" })).theta; // 0.6270
 * ```
 *
 * @category Generalized linear models
 */
export declare function thetaMm(fit: GlmResult): ThetaResult;
/**
 * Estimate theta by matching the Pearson statistic to the residual degrees of freedom.
 * @param y The observed counts.
 * @param mu The corresponding fitted means.
 * @param dfr The residual degrees of freedom.
 * @param options See {@link ThetaOptions}; may supply observation weights.
 */
export declare function thetaMm(y: Sample, mu: Sample, dfr: number, options?: ThetaOptions): ThetaResult;
/**
 * What a negative binomial fit adds to a glm fit.
 *
 * @category Generalized linear models
 */
export interface GlmNbFields {
    /** The maximum likelihood estimate of theta; `Infinity` at the Poisson limit (no overdispersion). */
    theta: number;
    /** The standard error of theta (R's `SE.theta`); NaN at the Poisson limit. */
    seTheta: number;
    /** Twice the log-likelihood at the estimates (R's `twologlik`). */
    twoLogLik: number;
}
/**
 * Result of {@link glmNb} with a formula: a `glm` fit of the family `"negative.binomial"` at the estimated theta, with
 * theta, its standard error and the log-likelihood. `aic` counts theta as a parameter (-twoLogLik + 2 (rank + 1)), and
 * `iter` is the number of alternations between the coefficients and theta.
 *
 * @category Generalized linear models
 */
export type GlmNbFormulaResult = GlmFormulaResult & GlmNbFields;
/**
 * Result of {@link glmNb} with a matrix; see {@link GlmNbFormulaResult}.
 *
 * @category Generalized linear models
 */
export type GlmNbResult = GlmResult & GlmNbFields;
/** The options of glmNb that glm does not have */
interface GlmNbOwnOptions {
    /** A starting value of theta (R's `init.theta`). Default: {@link thetaMl} at the Poisson fit. */
    initTheta?: number;
    /** The maximum number of alternations between the coefficients and theta, and of iterations of each fit. Default `100`. */
    maxit?: number;
}
/**
 * Options for {@link glmNb} with a matrix.
 *
 * @category Generalized linear models
 */
export interface GlmNbOptions extends Omit<GlmOptions, "family" | "epsilon" | "maxit">, GlmNbOwnOptions {
}
/**
 * Options for {@link glmNb} with a formula.
 *
 * @category Generalized linear models
 */
export interface GlmNbFormulaOptions extends Omit<GlmFormulaOptions, "family" | "epsilon" | "maxit">, GlmNbOwnOptions {
}
/** Whether a fit is glmNb's (theta estimated, dispersion 1) */
export declare function isGlmNbFit(fit: GlmResult): fit is GlmNbResult;
/**
 * Fit a negative binomial regression, the shape theta estimated by maximum likelihood, from a formula and a data
 * frame. Equivalent to R's `MASS::glm.nb(formula, data, weights, link = , init.theta = )`.
 * The coefficients (a `glm` of the family `negative.binomial(theta)`) and theta (as {@link thetaMl}) are fitted in
 * turn until neither moves. The result is that `glm` fit with `theta`, `seTheta` and `twoLogLik`, and the functions on
 * a `glm` fit take it, the dispersion held at 1 as R's summary of a `negbin` fit does: `glmSummary` (z tests),
 * `glmConfint` (profile likelihood, theta held), `glmPredict`, `glmResiduals`, `glmAnova` (sequential, theta held; with
 * R's warning), `emmeans`, `drop1`, `add1`, `step`. Compare fits with {@link glmNbAnova}.
 *
 * Differences from R: the iterations go to the maximum of the likelihood (R's default stops about 1e-7 short, and
 * depends on `init.theta` in those digits); where the data show no overdispersion the likelihood increases to the
 * Poisson limit, and the result is the Poisson fit with `theta = Infinity`, `seTheta = NaN` and a warning (R returns
 * wherever its iteration limit stopped, such as 440692, with "iteration limit reached"); a response of zeros only is
 * an error. The likelihood can have a maximum at a finite theta beside the Poisson limit (counts far above small
 * means next to large counts that follow their means closely): the fit of the higher likelihood is returned, also
 * where R's default start runs to the limit (a start at the moment estimate of theta is tried as well).
 *
 * @param formula A formula such as `"y ~ x + f"`; `offset(log(t))` terms are offsets.
 * @param data The data frame: an object of columns.
 * @param options See {@link GlmNbFormulaOptions}; controls the formula fit and theta estimation.
 * @throws RangeError if a response is negative or all are zero; the errors of `glm`.
 *
 * @example
 * ```ts
 * const data = { y: [0, 3, 1, 9, 4, 20, 2, 0, 7, 31], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
 * const fit = glmNb("y ~ x", data);
 * fit.theta; // 0.9217
 * glmSummary(fit).coefficients; // the z tests
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmNb(formula: string, data: DataFrame, options?: GlmNbFormulaOptions): GlmNbFormulaResult;
/**
 * Fit a negative binomial regression with theta estimated by maximum likelihood, the predictors given as a matrix:
 * MASS's `glm.nb(y ~ x)`. See the formula form for the method and the differences from R.
 *
 * @param x Predictors: a matrix (array of rows) or a vector (one predictor).
 * @param y The counts.
 * @param options See {@link GlmNbOptions}; controls the matrix-form fit and theta estimation.
 *
 * @example
 * ```ts
 * const fit = glmNb([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 3, 1, 9, 4, 20, 2, 0, 7, 31]);
 * [fit.theta, fit.seTheta]; // [0.9217, 0.5093]
 * ```
 */
export declare function glmNb(x: MatrixInput | Sample, y: Sample, options?: GlmNbOptions): GlmNbResult;
/**
 * A row of {@link glmNbAnova}.
 *
 * @category Generalized linear models
 */
export interface GlmNbAnovaRow {
    /** The model: its formula, or the names of its columns. */
    model: string;
    /** The model's estimate of theta. */
    theta: number;
    /** Residual degrees of freedom. */
    dfResidual: number;
    /** Twice the log-likelihood. */
    twoLogLik: number;
    /** Degrees of freedom of the test against the row before; NaN in the first row. */
    df: number;
    /** The likelihood ratio statistic against the row before; NaN in the first row. */
    lrStatistic: number;
    /** Its p value (chi-squared); NaN in the first row. */
    pValue: number;
}
/**
 * Result of {@link glmNbAnova}.
 *
 * @category Generalized linear models
 */
export interface GlmNbAnovaResult extends DataUsageResult {
    /** One row per model, in increasing order of the number of coefficients. */
    rows: GlmNbAnovaRow[];
    /** Warnings. */
    warnings: string[];
}
/**
 * Likelihood ratio tests between nested negative binomial fits, each with its own estimate of theta. Equivalent to
 * R's `MASS::anova.negbin()`. That is `anova(fit1, fit2, ...)` of `glm.nb` fits. The fits are ordered by their
 * residual degrees of freedom (largest first), and each is tested against the one before. Two fits with the same
 * residual degrees of freedom give df 0 and the p value 0 for a positive statistic, as R. For the sequential table
 * of one fit (theta held), use `glmAnova`.
 *
 * @param fits Two or more fits of {@link glmNb} to the same responses.
 * @throws TypeError if fewer than two fits are given or one is not a fit of `glmNb`.
 * @throws RangeError if the fits do not have the same number of observations.
 *
 * @example
 * ```ts
 * const data = { y: [0, 3, 1, 9, 4, 20, 2, 0, 7, 31], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
 * glmNbAnova(glmNb("y ~ 1", data), glmNb("y ~ x", data)).rows[1].pValue; // 0.06076
 * ```
 *
 * @category Generalized linear models
 */
export declare function glmNbAnova(...fits: (GlmNbResult | GlmNbFormulaResult)[]): GlmNbAnovaResult;
export {};
