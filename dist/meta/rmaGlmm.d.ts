import { type ModeratorMatrix } from "../models/metaAnalysis.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { MatrixInput } from "../linalg/matrix.js";
import type { RmaCorrectionTo } from "./rmaMh.js";
/** Model type of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export type RmaGlmmModel = "UM.FS" | "UM.RS" | "CM.EL" | "CM.AL";
/** Effect-size measure of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export type RmaGlmmMeasure = "OR" | "IRR" | "PLO" | "IRLN";
/** Options for {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmOptions {
    measure: RmaGlmmMeasure;
    /** 2x2 tables (OR): ai, bi, ci, di, or ai, ci with n1i, n2i. */
    ai?: readonly number[];
    bi?: readonly number[];
    ci?: readonly number[];
    di?: readonly number[];
    n1i?: readonly number[];
    n2i?: readonly number[];
    /** Event counts and person-times of two groups (IRR). */
    x1i?: readonly number[];
    t1i?: readonly number[];
    x2i?: readonly number[];
    t2i?: readonly number[];
    /** Single groups: events xi with non-events mi or sizes ni (PLO), or with person-times ti (IRLN). */
    xi?: readonly number[];
    mi?: readonly number[];
    ni?: readonly number[];
    ti?: readonly number[];
    /** Moderators: a one-sided formula (with `data`), a vector or a matrix. */
    mods?: MatrixInput | readonly number[] | string | ModeratorMatrix;
    data?: DataFrame;
    intercept?: boolean;
    /** The model type for OR and IRR (default "UM.FS"). */
    model?: RmaGlmmModel;
    /** "ML" (random effects, default) or "EE" (equal effects). */
    method?: "ML" | "EE";
    /** The coding of the group in the random part of UM.FS and UM.RS: 1/2 (default: +-1/2), 1 or 0. */
    coding?: number;
    /** UM.RS: correlated random study and group effects (default false). */
    cor?: boolean;
    test?: "z" | "t";
    level?: number;
    btt?: readonly number[];
    /** Points of the adaptive Gauss-Hermite quadrature (default 7; 1 is the Laplace approximation; UM.RS with ML uses 1). */
    nAGQ?: number;
    /** The correction of the study estimates (yi, vi; the plots and I2), as escalc. */
    add?: number;
    to?: RmaCorrectionTo;
    drop00?: boolean;
}
/** Fit statistics of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmFitStats {
    ll: number;
    dev: number;
    AIC: number;
    BIC: number;
    AICc: number;
}
/** Result of {@link rmaGlmm}.
 * @category Meta-analysis
 */
export interface RmaGlmmResult {
    model: "rma.glmm";
    type: RmaGlmmModel;
    measure: RmaGlmmMeasure;
    method: "ML" | "EE";
    names: string[];
    beta: number[];
    se: number[];
    zval: number[];
    pval: number[];
    "ci.lb": number[];
    "ci.ub": number[];
    vb: number[][];
    /** The (residual) heterogeneity and, for UM.RS, the variance of the study effects. */
    tau2: number;
    sigma2: number;
    /** The Wald-type and likelihood-ratio tests of (residual) heterogeneity (saturated against equal effects). */
    "QE.Wld": number;
    "QEp.Wld": number;
    "QE.LRT": number;
    "QEp.LRT": number;
    QEdf: number;
    QM: number;
    QMp: number;
    QMdf: [number, number];
    btt: number[];
    I2: number;
    H2: number;
    k: number;
    p: number;
    test: "z" | "t";
    level: number;
    "fit.stats": RmaGlmmFitStats;
    yi: number[];
    vi: number[];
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
 * const f = rmaGlmm({ measure: "OR", ai: [4, 6, 3, 62], bi: [119, 300, 228, 13536], ci: [11, 29, 11, 248], di: [128, 274, 209, 12619] });
 * f.tau2;
 * @category Meta-analysis
 */
export declare function rmaGlmm(options: RmaGlmmOptions): RmaGlmmResult;
