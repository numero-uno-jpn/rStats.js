import type { Design } from "./modelMatrix.js";
/**
 * What a multistratum fit keeps for its helpers (the field `strataState` of an {@link aov} fit with `Error()`).
 *
 * @category Linear models and ANOVA
 */
export interface StrataState {
    /** The response of the rows used. */
    y: number[];
    /** The treatment design (rows), its columns' terms (0 the intercept) and labels. */
    x: number[][];
    assign: number[];
    termLabels: string[];
    colNames: string[];
    /** The design of the treatment formula (its frame gives the factors), without its function `rowsOf`. */
    design: Omit<Design, "rowsOf">;
    /** The strata in order: the orthonormal basis vectors of each (null for "Within": the rest). */
    strata: {
        name: string;
        basis: number[][] | null;
        dim: number;
    }[];
}
/** The fit of one stratum: the projection of each term present, the residuals, and their degrees of freedom */
export interface StratumProjection {
    name: string;
    /** The terms (labels, "(Intercept)" for the intercept) with columns in the stratum, in order. */
    terms: string[];
    /** The projection of each term (observations), and its df. */
    termProj: number[][];
    termDf: number[];
    /** The stratum's residuals (observations) and their df. */
    residuals: number[];
    dfResidual: number;
    /** The coefficients' names (in the order of the pivoted fit, the first `rank`) and each one's projection. */
    coefNames: string[];
    coefProj: number[][];
}
/** The fits of all strata */
export declare function strataProjections(st: StrataState): StratumProjection[];
/** The residual standard deviation of each stratum (NaN without residual df) */
export declare function strataSigma(fits: readonly StratumProjection[]): number[];
/** The standard error of contrasts (columns of weights on the observations) in a multistratum fit */
export declare function strataSeContrast(st: StrataState, ws: readonly (readonly number[])[]): number[];
