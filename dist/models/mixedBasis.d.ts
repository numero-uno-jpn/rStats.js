import type { MixedModelStructure } from "./mixedStructure.js";
/** Q (array of rows) and the upper triangular R of the columns of a matrix, A = Q R; Q's columns have mean square 1 */
export interface ColumnBasis {
    q: number[][];
    r: number[][];
}
/** Q and R by Gram-Schmidt, each column orthogonalised twice; undefined for columns dependent to rounding */
export declare function columnBasis(a: readonly (readonly number[])[]): (ColumnBasis & {
    smallest: number;
}) | undefined;
/** The bases of the terms with a column below `limit` (undefined for the others); undefined when there is none */
export declare function farOriginBases(s: MixedModelStructure, limit?: number): (ColumnBasis | undefined)[] | undefined;
/** The bases of all the terms with more than one column; undefined where there is none */
export declare function slopeBases(s: MixedModelStructure): (ColumnBasis | undefined)[] | undefined;
/** The structure with the columns of those terms replaced by their bases */
export declare function onBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[]): MixedModelStructure;
/** x with R x = v (R upper triangular) */
export declare function solveUpper(r: readonly (readonly number[])[], v: readonly number[]): number[];
/** R⁻¹ V R⁻ᵀ: a covariance matrix of the coefficients of a basis in the units of the given columns */
export declare function covarianceFromBasis(r: readonly (readonly number[])[], v: readonly (readonly number[])[]): number[][];
/**
 * θ of the bases from θ of the given columns (`inverse` false: the block T becomes the lower triangle of R T), or back
 * (`inverse` true: of R⁻¹ T'), by rotations of the columns; the diagonals are not negative
 */
export declare function thetaOnBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[], theta: readonly number[], inverse: boolean): number[];
/** The random effects of the given columns, b = R⁻¹ b' in every level */
export declare function effectsFromBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[], b: readonly number[]): number[];
/** A fit's structure and θ on orthogonal bases of its columns, with what takes its quantities back */
export interface BasisView {
    structure: MixedModelStructure;
    theta: number[];
    /** A covariance matrix of the fixed effects of the basis, in the units of the given X: R⁻¹ V R⁻ᵀ */
    fixedCovariance: (v: readonly (readonly number[])[]) => number[][];
    /** The other way: R V R' */
    fixedCovarianceOnBasis: (v: readonly (readonly number[])[]) => number[][];
    /** Fixed effects of the basis in the units of the given X: R⁻¹ β */
    fixedEffects: (beta: readonly number[]) => number[];
    /** Rows of a contrast matrix L of the given fixed effects, for those of the basis: L R⁻¹ */
    contrasts: (rows: readonly (readonly number[])[]) => number[][];
    /**
     * The matrix that takes the variance parameters of the basis (each term's covariance matrix, lower triangle by
     * columns, then σ²) to those of the given columns: Σ = R⁻¹ Σ' R⁻ᵀ
     */
    varianceMap: () => number[][];
}
/**
 * The view of a fit on orthogonal bases for the functions that take derivatives in the variance parameters, whose
 * matrices square the condition of the columns again; undefined where every column has more than `limit` of its norm
 * outside those before it (the quantities are then computed as they are)
 */
export declare function basisView(s: MixedModelStructure, theta: readonly number[], limit: number): BasisView | undefined;
/**
 * The coordinates in which the random effects of one term are fitted: column c is (z_c - centre_c) / 2^exp_c, the centre
 * taken out through the term's intercept. With b the effects of the columns as given, b* = T b, T = [[1, centre'],
 * [0, diag(2^exp)]], so the term's covariance factor is the rotation to lower-triangular form of T^-1 L*.
 */
export interface TermCoordinates {
    centre: number[];
    exp: number[];
    active: boolean;
}
/**
 * The coordinate of a slope's column with the least and the largest value given (0 included for rows without it);
 * `far`: the half-ranges of its middle from 0 beyond which it is centred
 */
export declare function slopeCoordinate(lo: number, hi: number, hasIntercept: boolean, far?: number): {
    centre: number;
    exp: number;
};
/** The lower-triangular L with a diagonal >= 0 and the rotation Q with A Q = L (the same covariance A A' = L L') */
export declare function lowerFactor(A: readonly (readonly number[])[]): {
    L: number[][];
    Q: number[][];
};
/** T^-1 M for a term's coordinates: a row of slopes is divided by its unit, the intercept's row loses centre times them */
export declare function fromSearch(t: TermCoordinates, M: readonly (readonly number[])[]): number[][];
/** T M, the inverse of {@link fromSearch} */
export declare function toSearch(t: TermCoordinates, M: readonly (readonly number[])[]): number[][];
