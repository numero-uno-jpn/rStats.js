import { type ModeratorMatrix } from "../models/metaAnalysis.js";
import type { DataFrame } from "../models/modelFrame.js";
import type { MatrixInput } from "../linalg/matrix.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/** Variance structure of an `~ inner | outer` term of {@link rmaMv}: of a factor (CS, HCS, UN, ID, DIAG, AR, HAR), of
 * continuous times (CAR), spatial (SPEXP, SPGAU, SPLIN, SPRAT, SPSPH) or of random slopes (GEN).
 * @category Meta-analysis
 */
export type RmaMvStruct = "CS" | "HCS" | "UN" | "ID" | "DIAG" | "AR" | "HAR" | "CAR" | "SPEXP" | "SPGAU" | "SPLIN" | "SPRAT" | "SPSPH" | "GEN";
/** A square matrix whose rows and columns are named by the levels of a grouping variable (R's dimnames), for the
 * known correlation matrices (`R`) and the distance matrices (`dist`) of {@link rmaMv}.
 * @category Meta-analysis
 */
export interface RmaMvNamedMatrix {
    /** The levels, one per row and column (the same for both). */
    names: readonly (string | number)[];
    /** The values, one array per row. */
    values: readonly (readonly number[])[];
}
/** The distances of a spatial structure of {@link rmaMv}: of the coordinates ("euclidean", "maximum", "manhattan", "gcd"), or
 * a distance matrix of the locations.
 * @category Meta-analysis
 */
export type RmaMvDist = "euclidean" | "maximum" | "manhattan" | "gcd" | RmaMvNamedMatrix;
/** Options for {@link rmaMv}.
 * @category Meta-analysis
 */
export interface RmaMvOptions {
    /** Moderators: a one-sided formula (with `data`), a vector or a matrix, as {@link rma}. */
    mods?: MatrixInput | readonly number[] | string | ModeratorMatrix;
    /** The data of the formulas (mods and random). */
    data?: DataFrame;
    /** Add an intercept to the moderators given as numbers (default true; a formula decides for itself; without moderators the intercept is fitted, as metafor). */
    intercept?: boolean;
    /** The random effects: one formula or a list, `"~ 1 | id"`, `"~ 1 | a/b"`, `"~ inner | outer"` (at most two of these). */
    random?: string | readonly string[];
    /**
     * The structure of each `~ inner | outer` term (default "CS"), one or two. CAR takes a numeric inner variable (the
     * times; correlation rho^|t - t'|); the spatial structures take the coordinates, `~ x + y | outer` (or a location
     * variable with a distance matrix in `dist`), with the correlation a function of the distance d and the range rho:
     * SPEXP exp(-d/rho), SPGAU exp(-d^2/rho^2), SPLIN (1 - d/rho) for d < rho, SPRAT 1 / (1 + (d/rho)^2), SPSPH
     * 1 - 1.5 d/rho + 0.5 (d/rho)^3 for d < rho; GEN adds random slopes of the inner formula's columns (`~ x | outer`,
     * with an intercept unless removed: `~ 0 + x | outer`) with an unstructured covariance (one tau^2 per column and
     * their correlations).
     */
    struct?: RmaMvStruct | readonly RmaMvStruct[];
    /**
     * The distances of the spatial structures (of every spatial `~ inner | outer` term): "euclidean" (default),
     * "maximum" or "manhattan" between the coordinates, "gcd" (great-circle distances in km on the WGS84 ellipsoid between
     * points given as `~ lon + lat | outer`, in decimal degrees; accurate to the geodesic, which metafor's distances differ from by
     * up to 3e-5), or a distance matrix named by the levels of the inner variable.
     */
    dist?: RmaMvDist;
    /**
     * Whether to give the variance-covariance matrix of the estimated variance and correlation components (metafor's
     * `cvvc`): the inverse of the Hessian of the log-likelihood (the restricted one for REML) at the estimates, in the
     * components' own scale, as the field `vvc` with the names in `vvcNames`. Not offered: metafor's `"varcov"`. Default false.
     */
    cvvc?: boolean | "varcor";
    /**
     * Known correlation matrices of `~ 1 | id` terms, by the name of the term (`{ species: { names, values } }`): the
     * random effects of different levels correlated as the matrix says (a phylogenetic or genetic correlation).
     */
    R?: Readonly<Record<string, RmaMvNamedMatrix>>;
    /**
     * How the matrices in `R` are scaled: "cor" (default; to correlations, as cov2cor), "none", "cor0" (to correlations,
     * then (R - min R) / (1 - min R)) or "cov0" (R - min R); also 0 to 3 in this order after "none", or true ("cor")
     * and false ("none").
     */
    Rscale?: "none" | "cor" | "cor0" | "cov0" | 0 | 1 | 2 | 3 | boolean;
    /** R's sparse-matrix computation, accepted for compatibility: the results are the same either way (rStats.js always
     * works on the blocks of the marginal covariance). */
    sparse?: boolean;
    /** "REML" (default) or "ML". */
    method?: "REML" | "ML";
    /** "z" (default) or "t". */
    test?: "z" | "t";
    /** Degrees of freedom of the t tests: "residual" (k - p, default), "contain", or one number per coefficient (a single number is used for every coefficient, as metafor). */
    dfs?: "residual" | "contain" | readonly number[];
    /** Confidence level in percent (default 95); as metafor, a value in (0.5, 1) is a proportion and one in (0, 0.5] an alpha. */
    level?: number;
    /** The coefficients of the omnibus test (1-based; default all but the intercept). */
    btt?: readonly number[];
    /** Fixed values of the sigma^2 components (null or NaN: estimated). */
    sigma2?: number | readonly (number | null)[];
    /** Fixed tau^2 values of the first inner | outer term (one, or one per inner level for HCS, DIAG, UN and HAR, one per
     * column of the inner formula for GEN). */
    tau2?: number | readonly (number | null)[];
    /** Fixed correlations of the first inner | outer term (one, or J(J - 1)/2 column-wise for UN and for GEN's J
     * columns); for CAR in [0, 1], for a spatial structure the range (>= 0, in the units of the distances). */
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
        /** The starting values of the rho components (a spatial range: else several starts, the best fit kept). */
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
export interface RmaMvResult extends DataUsageResult {
    /** With `cvvc`: the variance-covariance matrix of the estimated components (NaN where the Hessian cannot be inverted). */
    vvc?: number[][];
    /** With `cvvc`: the names of the rows and columns of `vvc` (sigma^2, tau^2, rho, gamma^2, phi, numbered when more than one). */
    vvcNames?: string[];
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
    /** The correlations of the first inner | outer term (a spatial structure: its range; empty when the model has none). */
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
    /** The names of the inner and outer variables of the first inner | outer term (the coordinates of a spatial
     * structure, the columns of GEN's inner formula, then the outer variable). */
    "g.names": string[];
    /** The inner levels of the first inner | outer term (empty for CAR, the spatial structures and GEN, as R's NULL). */
    "g.levels": string[];
    /** The number of inner levels (CAR: of times; spatial: of locations; GEN: of distinct rows of its inner formula) and
     * of outer levels of the first inner | outer term (empty when there is none). */
    "g.nlevels": [number, number] | [];
    /** The names of the inner and outer variables of the second inner | outer term (as g.names). */
    "h.names": string[];
    /** The inner levels of the second inner | outer term (as g.levels). */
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
    /** The data and the model of the fit as plain data (for `profile`, `confint`, `robust` and `predict`). R has no such element. */
    mvModel?: RmaMvModelData;
}
/** A random-effects term of the model, with the k x k pattern of its covariance. */
interface Sigma2Term {
    kind: "sigma2";
    name: string;
    groups: number[];
    nlevels: number;
    /** the levels (the values of the grouping variable; nested: joined), in the order of groups' codes */
    levels: string[];
    /** a known correlation matrix of the levels (nlevels x nlevels, row-major), from `R` */
    Rm?: Float64Array;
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
    /** the names of the inner variables (spatial: the coordinates; GEN: the columns of its model matrix) */
    innerNames: string[];
    /** CAR and the spatial structures: the J x J distances of the levels (spatial: divided by distScale, a power of 2) */
    dist?: Float64Array | undefined;
    distScale: number;
    /** GEN: the rows of the inner model matrix of the levels (columns divided by zScale, powers of 2) */
    z?: number[][] | undefined;
    zScale: number[];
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
/**
 * The data and model of an rma.mv fit as plain data (the result's field `mvModel`): its typed arrays as arrays, so that
 * a copy of the fit (a spread or JSON) works as the fit.
 *
 * @category Meta-analysis
 */
export type RmaMvModelData = Omit<RmaMvModel, "V" | "M" | "sigma2Terms" | "innerTerms"> & {
    V: number[];
    M: number[];
    sigma2Terms: (Omit<Sigma2Term, "Rm"> & {
        Rm?: number[];
    })[];
    innerTerms: (Omit<InnerTerm, "pairs" | "dist"> & {
        pairs: number[];
        dist?: number[] | undefined;
    })[];
};
/** The data and model behind an rma.mv fit (for the functions that refit it), from its field mvModel. @internal */
export declare function rmaMvModel(fit: RmaMvResult): RmaMvModel;
/** One estimated or fixed parameter: which component, its bounds (internal scale), and the factor to the data's scale. */
interface ParamSpec {
    group: "sigma2" | "tau2" | "rho" | "gamma2" | "phi";
    index: number;
    term: number;
    lower: number;
    upper: number;
    fixed: boolean;
    value: number;
    /** the value on the data's scale is value * unit */
    unit: number;
}
/** The bounds of a component on the data's scale (for profile and confint). @internal */
export declare function rmaMvBounds(fit: RmaMvResult, group: ParamSpec["group"], index: number): [number, number];
/**
 * Multilevel and multivariate meta-analysis (linear mixed models with known sampling covariances). Equivalent to
 * `metafor::rma.mv()` in R. The random effects are `~ 1 | id` terms (also nested, `~ 1 | a/b`) with variances
 * sigma^2, optionally with a known correlation matrix of the levels (`R`: a phylogeny), and up to two `~ inner | outer`
 * terms with a structure of variances tau^2 (gamma^2) and correlations rho (phi): of a factor (CS, HCS, UN, ID, DIAG,
 * AR, HAR), of continuous times (CAR), spatial (SPEXP, SPGAU, SPLIN, SPRAT, SPSPH, with the range rho) or random
 * slopes (GEN). The components are estimated by REML or ML to the optimum (a spatial range from several starts); any
 * can be fixed.
 *
 * @param yi The estimates.
 * @param V Their sampling variances, or the k x k covariance matrix of the sampling errors (rows).
 * @param options Moderators, random effects, structures, method, tests and fixed components.
 * @returns Coefficients with tests and intervals, the components, Q tests and fit statistics.
 * @example
 * ```ts
 * const data = { district: [1, 1, 1, 2, 2, 2, 3, 3], school: [1, 2, 3, 1, 2, 3, 1, 2] };
 * const f = rmaMv([0.1, 0.3, 0.2, -0.1, 0.0, 0.1, 0.5, 0.4], [0.02, 0.03, 0.02, 0.04, 0.02, 0.03, 0.05, 0.02],
 *   { random: "~ 1 | district/school", data });
 * f.sigma2; // the district and school variances
 * // a spatial correlation of the true effects at the coordinates x, y
 * const g = rmaMv([0.2, 0.5, 0.4, 0.1, 0.6, 0.3], [0.02, 0.03, 0.02, 0.04, 0.02, 0.03],
 *   { random: "~ x + y | all", struct: "SPEXP", data: { x: [0, 1, 2, 5, 6, 9], y: [0, 2, 1, 4, 3, 1], all: [1, 1, 1, 1, 1, 1] } });
 * g.rho; // the range
 * ```
 * @category Meta-analysis
 */
export declare function rmaMv(yi: readonly number[], V: readonly number[] | readonly (readonly number[])[], options?: RmaMvOptions): RmaMvResult;
export {};
