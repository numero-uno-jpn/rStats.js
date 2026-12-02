import { type ModeratorMatrix } from "../models/metaAnalysis.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { MatrixInput } from "../linalg/matrix.js";
/** Variance structure of an `~ inner | outer` term of {@link rmaMv}.
 * @category Meta-analysis
 */
export type RmaMvStruct = "CS" | "HCS" | "UN" | "ID" | "DIAG" | "AR" | "HAR";
/** Options for {@link rmaMv}.
 * @category Meta-analysis
 */
export interface RmaMvOptions {
    /** Moderators: a one-sided formula (with `data`), a vector or a matrix, as {@link rma}. */
    mods?: MatrixInput | readonly number[] | string | ModeratorMatrix;
    /** The data of the formulas (mods and random). */
    data?: DataFrame;
    /** Add an intercept to the moderators given as numbers (default true; a formula decides for itself). */
    intercept?: boolean;
    /** The random effects: one formula or a list, `"~ 1 | id"`, `"~ 1 | a/b"`, `"~ inner | outer"` (at most two of these). */
    random?: string | readonly string[];
    /** The structure of each `~ inner | outer` term (default "CS"), one or two. */
    struct?: RmaMvStruct | readonly RmaMvStruct[];
    /** "REML" (default) or "ML". */
    method?: "REML" | "ML";
    /** "z" (default) or "t". */
    test?: "z" | "t";
    /** Degrees of freedom of the t tests: "residual" (k - p, default), "contain", or one number per coefficient. */
    dfs?: "residual" | "contain" | readonly number[];
    /** Confidence level in percent (default 95). */
    level?: number;
    /** The coefficients of the omnibus test (1-based; default all but the intercept). */
    btt?: readonly number[];
    /** Fixed values of the sigma^2 components (null or NaN: estimated). */
    sigma2?: number | readonly (number | null)[];
    /** Fixed tau^2 values of the first inner | outer term (one, or one per inner level for HCS, DIAG, UN and HAR). */
    tau2?: number | readonly (number | null)[];
    /** Fixed correlations of the first inner | outer term (one, or J(J - 1)/2 column-wise for UN). */
    rho?: number | readonly (number | null)[];
    /** As tau2 and rho, for the second inner | outer term. */
    gamma2?: number | readonly (number | null)[];
    /** As tau2 and rho, for the second inner | outer term (its correlations). */
    phi?: number | readonly (number | null)[];
    /** Study labels. */
    slab?: readonly string[];
    /** Iteration controls. */
    control?: {
        /** The maximum number of optimiser iterations (default 1000). */
        maxiter?: number;
        /** The starting values of the sigma^2 components. */
        sigma2Init?: readonly number[];
        /** The starting values of the tau^2 components. */
        tau2Init?: readonly number[];
        /** The starting values of the rho components. */
        rhoInit?: readonly number[];
        /** The starting values of the gamma^2 components. */
        gamma2Init?: readonly number[];
        /** The starting values of the phi components. */
        phiInit?: readonly number[];
    };
}
/** Fit statistics of {@link rmaMv}: log-likelihood, deviance, AIC, BIC and AICc.
 * @category Meta-analysis
 */
export interface RmaMvFitStats {
    /** The log-likelihood. */
    ll: number;
    /** The deviance. */
    dev: number;
    /** Akaike's information criterion. */
    AIC: number;
    /** The Bayesian information criterion. */
    BIC: number;
    /** The small-sample corrected AIC. */
    AICc: number;
}
/** Result of {@link rmaMv}.
 * @category Meta-analysis
 */
export interface RmaMvResult {
    /** The method that produced the fit. */
    model: "rma.mv";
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
    /** The sigma^2 components (empty when the model has none). */
    sigma2: number[];
    /** The tau^2 components of the first inner | outer term (empty when the model has none). */
    tau2: number[];
    /** The correlations of the first inner | outer term (empty when the model has none). */
    rho: number[];
    /** The gamma^2 components of the second inner | outer term (empty when the model has none). */
    gamma2: number[];
    /** The correlations of the second inner | outer term (empty when the model has none). */
    phi: number[];
    /** Which components were fixed (given, or fixed to 0 for a single-level factor). */
    fixed: {
        /** Which sigma^2 components were fixed. */
        sigma2: boolean[];
        /** Which tau^2 components were fixed. */
        tau2: boolean[];
        /** Which rho components were fixed. */
        rho: boolean[];
        /** Which gamma^2 components were fixed. */
        gamma2: boolean[];
        /** Which phi components were fixed. */
        phi: boolean[];
    };
    /** The number of levels of each sigma^2 term. */
    "s.nlevels": number[];
    /** The names of the sigma^2 terms. */
    "s.names": string[];
    /** The names of the inner and outer factor of the first inner | outer term. */
    "g.names": string[];
    /** The inner levels of the first inner | outer term. */
    "g.levels": string[];
    /** The number of inner levels and of outer levels of the first inner | outer term (empty when there is none). */
    "g.nlevels": [number, number] | [];
    /** The names of the inner and outer factor of the second inner | outer term. */
    "h.names": string[];
    /** The inner levels of the second inner | outer term. */
    "h.levels": string[];
    /** The number of inner levels and of outer levels of the second inner | outer term (empty when there is none). */
    "h.nlevels": [number, number] | [];
    /** The structure of each inner | outer term. */
    struct: RmaMvStruct[];
    /** The test of (residual) heterogeneity (with V only). */
    QE: number;
    /** The p-value of the test of (residual) heterogeneity. */
    QEp: number;
    /** The omnibus test of the coefficients in btt (an F statistic when test is "t"). */
    QM: number;
    /** The p-value of the omnibus test. */
    QMp: number;
    /** The degrees of freedom of the omnibus test: (m, df), with df NaN when test is "z". */
    QMdf: [number, number];
    /** The 1-based positions of the coefficients tested by the omnibus test. */
    btt: number[];
    /** The number of estimates. */
    k: number;
    /** The number of coefficients. */
    p: number;
    /** The degrees of freedom of the tests of the coefficients (NaN when test is "z"). */
    ddf: number[];
    /** The estimation method. */
    method: "REML" | "ML";
    /** The kind of test of the coefficients. */
    test: "z" | "t";
    /** The confidence level in percent. */
    level: number;
    /** The fit statistics under ML and under REML. */
    "fit.stats": {
        /** The statistics of the ML likelihood. */
        ML: RmaMvFitStats;
        /** The statistics of the REML likelihood. */
        REML: RmaMvFitStats;
    };
    /** The optimiser's iterations. */
    iterations: number;
    /** The estimates. */
    yi: number[];
    /** The study labels. */
    slab: string[];
    /** The warnings of the call. */
    warnings: string[];
}
/** A random-effects term of the model, with the k x k pattern of its covariance. */
interface Sigma2Term {
    kind: "sigma2";
    name: string;
    groups: number[];
    nlevels: number;
}
interface InnerTerm {
    kind: "inner";
    struct: RmaMvStruct;
    innerName: string;
    outerName: string;
    inner: number[];
    outer: number[];
    levels: string[];
    nOuter: number;
    J: number;
    /** the pairs (a, b), a <= b, with the same outer level, and their inner levels */
    pairs: Int32Array;
}
/** Data and model of a fit, kept for the functions that refit it (profile, confint, robust, predict). */
export interface RmaMvModel {
    /** the data as given (for refits) */
    yiInput: readonly number[];
    VInput: readonly number[] | readonly (readonly number[])[];
    y: number[];
    V: Float64Array;
    X: number[][];
    names: string[];
    k: number;
    p: number;
    sigma2Terms: Sigma2Term[];
    innerTerms: InnerTerm[];
    options: RmaMvOptions;
    slab: string[];
    /** The fitted marginal covariance M (k x k, row-major) and the parameters on the internal scale. */
    M: Float64Array;
    theta: number[];
    params: ParamSpec[];
    scale: number;
    ySd: number;
    /** the moderators transformation (beta = A beta') */
    xRef: number[];
    xScale: number[];
    icol: number;
    /** the common value subtracted from the estimates (added to the intercept) */
    yRef: number;
}
/** The data and model behind an rma.mv fit (for the functions that refit it). @internal */
export declare function rmaMvModel(fit: RmaMvResult): RmaMvModel;
/** One estimated or fixed parameter: which component, its bounds. */
interface ParamSpec {
    group: "sigma2" | "tau2" | "rho" | "gamma2" | "phi";
    index: number;
    term: number;
    lower: number;
    upper: number;
    fixed: boolean;
    value: number;
}
/**
 * Multilevel and multivariate meta-analysis (linear mixed models with known sampling covariances). Equivalent to
 * `metafor::rma.mv()` in R. The random effects are `~ 1 | id` terms (also nested, `~ 1 | a/b`) with variances
 * sigma^2, and up to two `~ inner | outer` terms with a structure (CS, HCS, UN, ID, DIAG, AR, HAR) of variances tau^2
 * (gamma^2) and correlations rho (phi). The components are estimated by REML or ML to the optimum; any can be fixed.
 *
 * @param yi The estimates.
 * @param V Their sampling variances, or the k x k covariance matrix of the sampling errors (rows).
 * @param options Moderators, random effects, structures, method, tests and fixed components.
 * @returns Coefficients with tests and intervals, the components, Q tests and fit statistics.
 * @example
 * const data = { district: [1, 1, 1, 2, 2, 2, 3, 3], school: [1, 2, 3, 1, 2, 3, 1, 2] };
 * const f = rmaMv([0.1, 0.3, 0.2, -0.1, 0.0, 0.1, 0.5, 0.4], [0.02, 0.03, 0.02, 0.04, 0.02, 0.03, 0.05, 0.02],
 *   { random: "~ 1 | district/school", data });
 * f.sigma2; // the district and school variances
 * @category Meta-analysis
 */
export declare function rmaMv(yi: readonly number[], V: readonly number[] | readonly (readonly number[])[], options?: RmaMvOptions): RmaMvResult;
export {};
