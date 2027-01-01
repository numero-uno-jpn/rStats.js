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
/** f''(t)/f(t) */
export declare function linkD2LogDensity(t: number, link: ClmLink): number;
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
    /**
     * The centres taken out of the columns of S, in their units. With them (alpha, beta) are those of the model divided by
     * exp(kappa), kappa = sum of centre_t zeta_t, and the offset enters divided by exp(kappa) too
     */
    sCentre?: readonly number[];
    /** With `sCentre`: the log of what the offset is to be multiplied by (an offset of any size, a held slope of 1e200) */
    offsetLog?: number;
    /**
     * The columns of S that N holds too (`scaleInThresholds`): with a flag set, alpha is that of the model divided by the
     * column's part of the scale, so that a scale that runs to 0 or infinity leaves the thresholds in place
     */
    inThresholds?: readonly boolean[];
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
/**
 * The centre and the exponent of the scale of the bulk of a column (between its 10% and 90% points), where its range is
 * more than 16 times that: beside a value typed 10002 for 2, the middle of the range and its half leave the other values
 * a constant, and the information on the coefficient next to nothing. Else undefined.
 */
export declare function bulkScale(c: readonly number[]): {
    centre: number;
    exp: number;
} | undefined;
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
/**
 * The highest of the maxima that the search comes to from `start` and from the fits to half of the rows of {@link rowsKept},
 * for the cauchit link, whose likelihood has several: with a far observation in a covariate the search from the probit fit
 * (R's) ends at a lower one in about 1 of 10 random data sets. In a small table the starts are also the fits to samples of
 * the rows ({@link rowsDrawn}), unless `draw` is false (clmm: a higher maximum without its random effects led it lower).
 * `maxIter` bounds the iterations from each start.
 */
export declare function highestFit(problem: ClmProblem, start: readonly number[], first: NewtonResult, ridge: number, draw?: boolean, maxIter?: number): NewtonResult;
/**
 * Which columns s_t of S keep the thresholds of the model the thresholds of the model: s_t N lies in the space of N (a
 * factor of the scale that is in the nominal effects too)
 */
export declare function scaleInThresholds(p: Pick<ClmProblem, "N" | "S">): boolean[];
/** The parameters `psi` of the model as those of `p`, whose `inThresholds` divides the thresholds by a part of the scale */
export declare function thresholdsInScale(p: ClmProblem, psi: readonly number[]): number[];
/**
 * The parameters with other coefficients `zeta` of the scale, and the slopes and the place of the thresholds that go with
 * them: those with which the middle of the thresholds keeps its distance from each row's location in units of the row's
 * scale, by least squares. `of` is the problem that `psi` belongs to, where its offsets are others (a coefficient held)
 */
export declare function withScale(p: ClmProblem, psi: readonly number[], zeta: readonly number[], of?: ClmProblem): number[];
/**
 * The minimum of the negative log-likelihood where a parameter may run to infinity on the way (the scale of a group whose
 * slope is held at the wrong sign) or the start lies in a region of negative curvature: Newton steps on the absolute
 * eigenvalues of the Hessian, halved until the likelihood rises, until a step can no longer change the likelihood in its
 * doubles. `status` 0 there, 2 where no step goes up before that, 1 after the last iteration. `valueAt` is the value alone,
 * for the halved steps, of which most are not taken
 */
export declare function steadyNewton(evaluate: (psi: readonly number[]) => ClmEvaluation, valueAt: (psi: readonly number[]) => number, start: readonly number[], held?: number, maxIter?: number): NewtonResult;
