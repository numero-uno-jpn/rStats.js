import { type FormulaNode } from "./formula.js";
import type { DataFrame } from "./modelFrame.js";
import { type ClmLink } from "./clmCore.js";
/**
 * The scales of the reference grids of ordinal fits (emmeans' `mode` for clm, clmm and polr)
 *
 * @category Estimated marginal means
 */
export type OrdinalMode = "latent" | "linear.predictor" | "cum.prob" | "exc.prob" | "prob" | "mean.class" | "scale";
export declare const ORDINAL_MODES: readonly OrdinalMode[];
/** The rows of the three model matrices of new data in R's coefficients (kept columns only) */
export interface OrdinalRows {
    x: number[][];
    n: number[][];
    s: number[][];
    offset: number[];
    sOffset: number[];
    /** Where `x` and `n` are on one basis: the rows with the nominal part at its mean over the rows (mode "latent") */
    latent?: {
        x: number[][];
        n: number[][];
    };
}
/** What the grid needs from an ordinal fit */
export interface OrdinalInfo {
    kind: "clm" | "clmm" | "polr";
    link: ClmLink;
    /** The thresholds' names ("1|2", ...): the levels of the pseudo-factor `cut` */
    cuts: string[];
    /** The response's name and its categories */
    response: string;
    categories: string[];
    /** The threshold structure (rows thresholds) and the number of its parameters */
    tJac: number[][];
    a: number;
    /** Positions in the coefficient vector of alpha (set c, parameter q), beta (r) and zeta (t) */
    alphaAt: (c: number, q: number) => number;
    betaAt: (r: number) => number;
    zetaAt: (t: number) => number;
    nN: number;
    pX: number;
    pS: number;
    /**
     * The coefficients are those of the fit's centred scale covariates (a scale covariate far from 0, see clmFarScale):
     * the rows' S is centred, and a location offset would have to be divided by exp(kappa)
     */
    centredScale?: boolean;
    /** The variables of the scale formula (the grid of mode "scale") */
    scaleRhs?: FormulaNode;
    /** Which rows of new data are not estimable from the location design (columns aliased within it) */
    nonEstimable?: (newdata: DataFrame) => boolean[];
    /** The rows of new data (scaleOnly: the scale part only, for mode "scale") */
    rows: (newdata: DataFrame, scaleOnly?: boolean) => OrdinalRows;
}
export declare const ordinalLinkName: (l: ClmLink) => string;
/** The pieces of an EmmModel for an ordinal fit, or undefined if the fit is not one */
export declare function ordinalParts(fit: object): {
    info: OrdinalInfo;
    bhat: number[];
    coefNames: string[];
    cov: number[][];
    covExp: number[];
    data: DataFrame;
    rows: number[];
    rhs: FormulaNode;
    terms: {
        label: string;
        variables: string[];
    }[];
    /** The case weights of those rows (the grid's frequencies are of the cases) */
    weights?: ArrayLike<number> & Iterable<number>;
    /** The fit's factor levels in its order (experiments/debug144-log.md E1) */
    xlevels: Record<string, readonly string[]>;
} | undefined;
/**
 * The estimates and gradients of each grid row for a mode (pseudo = the level of `cut` or of the response on each
 * row), or the linear functions (linear: latent without scale, linear.predictor without scale, scale)
 */
export declare function ordinalRowsFor(info: OrdinalInfo, mode: OrdinalMode, b: readonly number[], rows: OrdinalRows, pseudo: readonly (string | undefined)[], rescale: readonly [number, number]): {
    linear: true;
    linfct: number[][];
    offset: number[];
} | {
    linear: false;
    values: number[];
    jac: number[][];
};
/** The covariance of rows J b (cov in 2^(−e_a − e_b) cov_ab form) */
export declare function jacobianCovariance(jac: readonly (readonly number[])[], cov: readonly (readonly number[])[], covExp: readonly number[]): number[][];
