import { type DD } from "../special/dd.js";
export declare function ddSqrt(a: DD): DD;
/** Square roots of the weights in double-double (1 without weights) */
export declare function ddSqrtWeights(w: readonly number[] | undefined, n: number): DD[];
/** Result of {@link ddLeastSquares}. */
export interface DDLeastSquares {
    /** Q'y, one element per row: the effects of the columns, then the residual coordinates. */
    qty: DD[];
    /** Coefficients of the columns, in the order given. */
    coef: DD[];
}
/**
 * Least squares of y on the given columns (all assumed linearly independent; rows already scaled by the square roots
 * of the weights).
 *
 * @param cols The columns (each with one entry per row).
 * @param y The response.
 */
export declare function ddLeastSquares(cols: readonly (readonly DD[])[], y: readonly DD[]): DDLeastSquares;
/**
 * {@link ddLeastSquares}, and Q'v for more vectors (with the same decomposition of the columns).
 *
 * @param vectors More vectors (each with one entry per row) to transform by Q'.
 */
export declare function ddLeastSquaresMulti(cols: readonly (readonly DD[])[], y: readonly DD[], vectors: readonly (readonly DD[])[]): {
    fit: DDLeastSquares;
    qtv: DD[][];
};
/** A column as its high and low parts */
export interface Split {
    h: Float64Array;
    l: Float64Array;
}
export declare const split: (c: readonly DD[]) => Split;
/** {@link ddLeastSquares} of columns and a response held as high and low parts, which are overwritten: y becomes Q'y */
export declare function ddLeastSquaresSplit(cols: readonly Split[], y: Split): {
    qty: Split;
    coef: DD[];
};
/** Sum of squares of the elements from..to-1 */
export declare function ddSumSquares(v: readonly DD[], from?: number, to?: number): DD;
/** The values s_k v_k: ddMulNum(s_k, v_k) for every k, s_k = 1 without s */
export declare function scaledSplit(s: Split | undefined, v: ArrayLike<number>): Split;
/** f_i = ddAdd(f_i, ddMulNum(c, x[i][j])) for every row i */
export declare function addColumn(f: Split, c: DD, x: readonly (readonly number[])[], j: number): void;
/** The mean of f over rows with the weights w (1 without w): sum ddMulNum(f_i, w_k) / sum w_k */
export declare function weightedMean(f: Split, rows: readonly number[], w: readonly number[] | undefined): DD;
/** sum ddMulNum(d d, w_k), d = ddSub(f_i, center), over rows */
export declare function weightedSquares(f: Split, center: DD, rows: readonly number[], w: readonly number[] | undefined): DD;
/** The high parts of ddSub([y_i, 0], f_i) */
export declare function residualsOf(y: readonly number[], f: Split): number[];
/** {@link ddSumSquares} of values held as high and low parts */
export declare function sumSquaresSplit({ h, l }: Split, from?: number): DD;
