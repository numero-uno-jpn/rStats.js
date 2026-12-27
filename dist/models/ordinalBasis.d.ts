/**
 * Below this share of a column left after the constant and the columns before it, clm and polr (Newton steps on exact
 * derivatives) are fitted on the basis: the information's condition is about the square of its inverse, 1e6, so that above
 * it the columns as they are lose no more than about 6 of the 16 digits of a double
 */
export declare const BASIS_SHARE = 0.001;
export interface TriangularBasis {
    /** The means taken out of the columns (0 when `centre` is false) */
    mean: number[];
    /** The rows of Q = (X - mean) T */
    Q: number[][];
    /** Upper triangular, its diagonal powers of 2, and its inverse: the coefficients of the columns of X are T times those of Q */
    T: number[][];
    U: number[][];
    /** The least share |residual| / |column - mean| over the columns */
    share: number;
}
/** Q = (X - mean) T: each column less its projection on the constant (with `centre`) and the earlier columns of Q; U = T^-1 */
export declare function triangularBasis(X: readonly (readonly number[])[], centre?: boolean): TriangularBasis;
/** (row - mean) T: a row of new data in the coordinates of a basis */
export declare const basisRow: (b: Pick<TriangularBasis, "mean" | "T">, row: readonly number[]) => number[];
/** A v, leaving out the zeros of A */
export declare const timesVector: (A: readonly (readonly number[])[], v: readonly number[]) => number[];
/** The solution x of M x = b, M upper triangular */
export declare function solveUpper(M: readonly (readonly number[])[], b: readonly number[]): number[];
/** The inverse of an upper triangular matrix */
export declare function inverseUpper(M: readonly (readonly number[])[]): number[][];
/** The solution x of M' x = b, M upper triangular */
export declare function solveUpperTransposed(M: readonly (readonly number[])[], b: readonly number[]): number[];
/**
 * The columns of a design whose coefficients are held at sum_k T_rk b_k = value (row `r` of the upper triangular `T`): the
 * others are free on `X` (a basis again), and the column `unit` times the value is an offset. `of` takes the coefficients
 * of the given columns to those of `X`; `T` and `share` are of the new basis
 */
export declare function heldColumns(Q: readonly (readonly number[])[], T: readonly (readonly number[])[] | undefined, r: number): {
    X: number[][];
    unit: number[];
    of: (b: readonly number[]) => number[];
    ratio: number[];
    T: number[][];
};
