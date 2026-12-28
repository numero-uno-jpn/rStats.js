/** The orthogonal basis of a design */
export interface DesignBasis {
    /** The rows of Q; a column aliased with earlier ones is 0 */
    q: number[][];
    /** X = Q R; the diagonal entry of an aliased column is 1, so that its coefficient is that of the design */
    r: number[][];
    /** The columns that are linear combinations of earlier ones to the rounding of the columns themselves */
    aliased: Set<number>;
    /** The least share (as a norm) of a column that is not aliased left outside the columns before it */
    smallest: number;
}
/** A design whose `smallest` is below this is fitted in its orthogonal basis */
export declare const ILL_CONDITIONED = 0.01;
/**
 * Q and R by Gram-Schmidt, each column orthogonalised twice. The columns must be within a few hundred powers of 2 of 1
 * (their squares are summed). The columns of `without` are left out as aliased ones are.
 * `sizes`: the root mean squares of the columns before a constant was taken out of them, for the measures of what is left
 */
export declare function designBasis(x: readonly (readonly number[])[], without?: ReadonlySet<number>, sizes?: readonly number[]): DesignBasis;
/** The coefficients of the basis from those of the design: R b */
export declare function toBasis(r: readonly (readonly number[])[], b: readonly number[]): number[];
/** A row l of a contrast of the design's coefficients as a row of the basis's: l' R^-1, by forward substitution */
export declare function rowOnBasis(r: readonly (readonly number[])[], l: readonly number[]): number[];
/**
 * The covariance matrix of the design's coefficients from that of the basis's, R^-1 V R^-T; parameters after the
 * coefficients (log scales) are left as they are
 */
export declare function covarianceOfDesign(r: readonly (readonly number[])[], v: readonly (readonly number[])[]): number[][];
/**
 * Coordinates of a model matrix in which the products of its columns lose no digits: the columns less their means (those
 * beside a column of 1), divided by their sizes, on an orthogonal basis
 */
export interface DesignCoordinates {
    /** The rows in the coordinates */
    q: number[][];
    /** A row of the model matrix (of new data) in the coordinates */
    row(x: readonly number[]): number[];
    /** The coefficients of the columns given from those of the coordinates */
    beta(g: readonly number[]): number[];
    /** Their covariance matrix from that in the coordinates */
    cov(v: readonly (readonly number[])[]): number[][];
    /** The logarithm of the determinant that takes X'WX in the coordinates to that of the columns given, halved */
    logDet: number;
}
/** {@link DesignCoordinates} of a model matrix whose columns are nearly collinear; undefined for any other */
export declare function designCoordinates(X: readonly (readonly number[])[]): DesignCoordinates | undefined;
