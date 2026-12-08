/**
 * The link of a cumulative link model: the inverse of the cumulative distribution of the latent variable (logistic,
 * normal, Gumbel min, Gumbel max, Cauchy)
 *
 * @category Regression
 */
export type ClmLink = "logit" | "probit" | "cloglog" | "loglog" | "cauchit";
/**
 * The structure of the thresholds of a cumulative link model
 *
 * @category Regression
 */
export type ClmThreshold = "flexible" | "symmetric" | "symmetric2" | "equidistant";
export declare const CLM_LINKS: readonly ClmLink[];
export declare const CLM_THRESHOLDS: readonly ClmThreshold[];
/** log(1 − e^x) for x ≤ 0 */
export declare function log1mexp(x: number): number;
/** log F(t) (or log(1 − F(t)) with upper), stable in both tails */
export declare function linkLogCdf(t: number, link: ClmLink, upper?: boolean): number;
/** F(t) */
export declare function linkCdf(t: number, link: ClmLink, upper?: boolean): number;
/** log f(t), the density of the latent distribution */
export declare function linkLogDensity(t: number, link: ClmLink): number;
/** f'(t)/f(t) */
export declare function linkDlogDensity(t: number, link: ClmLink): number;
/** F⁻¹(p) */
export declare function linkQuantile(p: number, link: ClmLink): number;
/** log(F(u) − F(l)) for l < u, from the tail where it is accurate; −Infinity when l ≥ u */
export declare function logCategoryProbability(u: number, l: number, link: ClmLink): number;
/**
 * The terms of the derivatives of log P, P = F(η_u) − F(η_l): r = f(η)/P and g = f'(η)/P at both ends (0 at an
 * infinite end), so that ∂ log P/∂η_u = r_u, ∂/∂η_l = −r_l, ∂²/∂η_u² = g_u − r_u², ∂²/∂η_l² = −g_l − r_l²,
 * ∂²/∂η_u∂η_l = r_u r_l. Undefined when P is 0 (η_u ≤ η_l).
 */
export interface CategoryTerms {
    logP: number;
    ru: number;
    rl: number;
    gu: number;
    gl: number;
}
export declare function categoryTerms(u: number, l: number, link: ClmLink): CategoryTerms | undefined;
/** The probabilities of the categories at a vector of thresholds (rows of Θ), from the log scale */
export declare function categoryProbabilities(thresholds: readonly number[], location: number, sigma: number, link: ClmLink): number[];
/**
 * The Jacobian of a threshold structure for m thresholds (rows thresholds, columns parameters: ordinal's tJac) and the
 * names of the parameters (experiments/ordinal125-log.md, 1.2 and 2.5)
 */
export declare function thresholdStructure(m: number, threshold: ClmThreshold, flexibleNames: readonly string[]): {
    tJac: number[][];
    names: string[];
};
/**
 * A vector v with tJac v = 1 (a common shift of every threshold), if the structure has one (all but symmetric2):
 * the shift of the location that centring a covariate needs
 */
export declare function commonShift(tJac: readonly (readonly number[])[]): number[] | undefined;
/** The data of a cumulative link model in the coordinates of the fit (columns scaled, weights normalised) */
export interface ClmProblem {
    link: ClmLink;
    /** The category (0-based) of each row */
    y: readonly number[];
    /** Number of categories */
    J: number;
    /** The threshold structure (J − 1 rows) */
    tJac: readonly (readonly number[])[];
    /** The nominal model matrix (its intercept first; one column [1] without nominal effects) */
    N: readonly (readonly number[])[];
    /** The location model matrix, without an intercept */
    X: readonly (readonly number[])[];
    /** The scale model matrix, without an intercept */
    S: readonly (readonly number[])[];
    offset: readonly number[];
    scaleOffset: readonly number[];
    weights: readonly number[];
}
export interface ClmEvaluation {
    /** The negative log-likelihood (Infinity where a probability is 0) */
    value: number;
    gradient: number[];
    hessian: number[][];
}
/** The number of parameters: alpha (one set per nominal column), beta, zeta */
export declare const clmSizes: (p: ClmProblem) => {
    nA: number;
    a: number;
    nN: number;
    pX: number;
    pS: number;
    total: number;
};
/**
 * The negative log-likelihood −Σ w log P_i of a cumulative link model and (with derivatives) its exact gradient and
 * Hessian in the parameters (alpha, beta, zeta): η = (θ_i − x_iβ − o_i) / exp(z_iζ + o_si), θ_ij = Σ_c N_ic (Jα_c)_j
 */
export declare function clmEvaluate(p: ClmProblem, psi: readonly number[], derivatives?: boolean): ClmEvaluation;
/** Solve H x = b by Cholesky, or undefined when H is not positive definite */
export declare function cholSolve(H: readonly (readonly number[])[], b: readonly number[]): number[] | undefined;
/** The extreme eigenvalues of a symmetric matrix */
export declare function eigenRange(H: readonly (readonly number[])[]): {
    min: number;
    max: number;
};
export interface NewtonResult {
    psi: number[];
    evaluation: ClmEvaluation;
    /** Newton iterations and step halvings */
    niter: [number, number];
    /** 0 converged; 1 iteration limit; 2 no step decreased the objective */
    status: number;
}
/**
 * Newton-Raphson with step halving and the regularisation H + (1 + |min eigenvalue|) I when H is not positive definite
 * (ordinal's algorithm, vignette appendix A), iterated to the optimum: until the Newton step is below 1e−10 relative to
 * the parameters (two in a row), not ordinal's stopping at |g| < 1e−6. Parameters in `fixed` stay at their values.
 * `ridge` is the 1 of the regularisation in the objective's own units: a caller that scaled the weights by 2^−e passes
 * 2^−e, so that the regularisation is R's in R's units (with the 1 a weight of 1e8 scaled down to 14 left a Hessian of
 * 1e−3 under a shift of 1: steps of the gradient's size, thousands of iterations; 1.35.1, the ordinal models' seed
 * 1351015, case 2331).
 */
export declare function newtonFit(evaluate: (psi: readonly number[]) => ClmEvaluation, start: readonly number[], options?: {
    maxIter?: number;
    fixed?: readonly boolean[];
    ridge?: number;
}): NewtonResult;
