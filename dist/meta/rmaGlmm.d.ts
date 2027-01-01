import { type ModeratorMatrix } from "../models/metaAnalysis.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { MatrixInput } from "../linalg/matrix.js";
import type { RmaCorrectionTo } from "./rmaMh.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Model type of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export type RmaGlmmModel = "UM.FS" | "UM.RS" | "CM.EL" | "CM.AL";
/** Effect-size measure of {@link rmaGlmm}. RR and RD (2x2 tables; UM.FS and UM.RS) and PLN and PR (single groups) are
 * metafor's experimental measures, the binomial models with the log and the identity link (1.35.0; with R's warning).
 * @category Meta-analysis
 */
export type RmaGlmmMeasure = "OR" | "IRR" | "PLO" | "IRLN" | "RR" | "RD" | "PLN" | "PR";
/** Options for {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmOptions {
    /** The effect-size measure; it decides which of the data arguments are used. */
    measure: RmaGlmmMeasure;
    /** 2x2 tables (OR, RR, RD): events of group 1 (with bi, ci, di, or with ci, n1i, n2i). */
    ai?: readonly number[];
    /** Non-events of group 1 (OR, RR, RD; or give n1i instead). */
    bi?: readonly number[];
    /** Events of group 2 (OR, RR, RD). */
    ci?: readonly number[];
    /** Non-events of group 2 (OR, RR, RD; or give n2i instead). */
    di?: readonly number[];
    /** The sizes of group 1 (OR, RR, RD; an alternative to bi). */
    n1i?: readonly number[];
    /** The sizes of group 2 (OR, RR, RD; an alternative to di). */
    n2i?: readonly number[];
    /** Event counts of group 1 (IRR). */
    x1i?: readonly number[];
    /** Person-times of group 1 (IRR). */
    t1i?: readonly number[];
    /** Event counts of group 2 (IRR). */
    x2i?: readonly number[];
    /** Person-times of group 2 (IRR). */
    t2i?: readonly number[];
    /** Single groups: the events (PLO, PLN, PR, IRLN). */
    xi?: readonly number[];
    /** Single groups: the non-events (PLO, PLN, PR; or give ni instead). */
    mi?: readonly number[];
    /** Single groups: the sizes (PLO, PLN, PR; an alternative to mi). */
    ni?: readonly number[];
    /** Single groups: the person-times (IRLN). */
    ti?: readonly number[];
    /** Moderators: a one-sided formula (with `data`), a vector or a matrix. */
    mods?: MatrixInput | readonly number[] | string | ModeratorMatrix;
    /** The data frame that the formula of `mods` refers to. */
    data?: DataFrame;
    /** Whether the model has an intercept (default true; without moderators it has one whatever this says, as metafor). */
    intercept?: boolean;
    /** The model type for OR and IRR (default "UM.FS"). */
    model?: RmaGlmmModel;
    /** "ML" (random effects, default) or "EE" (equal effects). */
    method?: "ML" | "EE";
    /** The coding of the group in the random part of UM.FS and UM.RS: 1/2 (default: +-1/2), 1 or 0 (other values are an error, as metafor). */
    coding?: number;
    /** UM.RS: correlated random study and group effects (default false). */
    cor?: boolean;
    /** The tests and intervals of the coefficients: "z" (normal) or "t" (default "z"). */
    test?: "z" | "t";
    /** Confidence level in percent (default 95); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
    /** The 1-based positions of the coefficients of the omnibus test (default: all but the intercept). */
    btt?: readonly number[];
    /** Points of the adaptive Gauss-Hermite quadrature (default 7; 1 is the Laplace approximation; UM.RS with ML uses 1). */
    nAGQ?: number;
    /** The correction of the study estimates (yi, vi; the plots and I2), as escalc. */
    add?: number;
    /** When `add` is added to the cells (default "only0"). */
    to?: RmaCorrectionTo;
    /** Drop the tables with no events (or only events) in both groups (OR, IRR; default true). */
    drop00?: boolean;
}
/** Fit statistics of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmFitStats {
    /** The log-likelihood. */
    ll: number;
    /** The deviance (against the saturated model). */
    dev: number;
    /** Akaike's information criterion. */
    AIC: number;
    /** The Bayesian information criterion. */
    BIC: number;
    /** The small-sample corrected AIC. */
    AICc: number;
}
/** Result of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmResult extends DataUsageResult {
    /** The method that produced the fit. */
    model: "rma.glmm";
    /** The model type. */
    type: RmaGlmmModel;
    /** The number in the input (from 1) of each study of yi and vi. */
    slab: string[];
    /** The effect-size measure. */
    measure: RmaGlmmMeasure;
    /** "ML" (random effects) or "EE" (equal effects). */
    method: "ML" | "EE";
    /** The names of the coefficients. */
    names: string[];
    /** The coefficient estimates. */
    beta: number[];
    /** The standard errors of the coefficients. */
    se: number[];
    /** The test statistics of the coefficients. */
    zval: number[];
    /** The two-sided p-values of the coefficient tests. */
    pval: number[];
    /** The lower bounds of the confidence intervals of the coefficients. */
    "ci.lb": number[];
    /** The upper bounds of the confidence intervals of the coefficients. */
    "ci.ub": number[];
    /** The variance-covariance matrix of the coefficients. */
    vb: number[][];
    /** The (residual) heterogeneity: the variance of the random effects (0 for equal effects). */
    tau2: number;
    /** For UM.RS, the variance of the study effects. */
    sigma2: number;
    /** The Wald-type test of (residual) heterogeneity (saturated model against the fit). */
    "QE.Wld": number;
    /** The p-value of the Wald-type test of heterogeneity. */
    "QEp.Wld": number;
    /** The likelihood-ratio test of (residual) heterogeneity (saturated model against equal effects). */
    "QE.LRT": number;
    /** The p-value of the likelihood-ratio test of heterogeneity. */
    "QEp.LRT": number;
    /** The degrees of freedom of the heterogeneity tests (k - p). */
    QEdf: number;
    /** The omnibus test of the coefficients in btt (an F statistic when test is "t"). */
    QM: number;
    /** The p-value of the omnibus test. */
    QMp: number;
    /** The degrees of freedom of the omnibus test: (m, df), with df NaN when test is "z". */
    QMdf: [number, number];
    /** The 1-based positions of the coefficients tested by the omnibus test. */
    btt: number[];
    /** The I^2 statistic in percent (0 for equal effects). */
    I2: number;
    /** The H^2 statistic (1 for equal effects). */
    H2: number;
    /** The number of tables given. */
    k: number;
    /** The number of coefficients. */
    p: number;
    /** The kind of test of the coefficients. */
    test: "z" | "t";
    /** The confidence level in percent. */
    level: number;
    /** The fit statistics. */
    "fit.stats": RmaGlmmFitStats;
    /** The finite study estimates (of the tables kept; for the plots and I^2). */
    yi: number[];
    /** The variances of the study estimates. */
    vi: number[];
    /** The warnings of the call. */
    warnings: string[];
}
/**
 * Meta-analysis by generalized linear mixed models: the binomial-normal and Poisson-normal models for 2x2 tables,
 * event counts and proportions, with fixed or random study effects or conditional on the margins. Equivalent to
 * `metafor::rma.glmm()` in R. The heterogeneity tests compare the equal-effects model with the saturated one (Wald and
 * likelihood ratio). The variance components are maximised to the optimum (R's glmer and nlminb stop near it).
 *
 * @param options The data, the measure, the model type, the method, moderators and the quadrature.
 * @returns The coefficients with their tests and intervals, tau² (and sigma² for UM.RS), the tests, I² and H².
 * @example
 * ```ts
 * const f = rmaGlmm({ measure: "OR", ai: [4, 6, 3, 62], bi: [119, 300, 228, 13536], ci: [11, 29, 11, 248], di: [128, 274, 209, 12619] });
 * f.tau2;
 * ```
 * @category Meta-analysis
 */
export declare function rmaGlmm(options: RmaGlmmOptions): RmaGlmmResult;
