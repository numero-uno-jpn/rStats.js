import { dot, zeros } from "../internal/denseHelpers.js";
/** A matrix as an array of rows */
export type Mat = number[][];
export { zeros };
export declare const identity: (n: number) => Mat;
export declare function transpose(a: readonly (readonly number[])[], ncol?: number): Mat;
export declare function mul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat;
/** a' b */
export declare function crossMul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat;
export declare const mulVec: (a: readonly (readonly number[])[], x: readonly number[]) => number[];
export { dot };
export declare const add: (a: Mat, b: readonly (readonly number[])[], f?: number) => Mat;
export declare const scale: (a: readonly (readonly number[])[], f: number) => Mat;
export declare const trace: (a: readonly (readonly number[])[]) => number;
/** tr(a b) without forming the product */
export declare function traceMul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): number;
/** The upper Cholesky factor R (R'R = a) of a symmetric positive definite matrix, or undefined if not positive definite */
export declare function cholUpper(a: readonly (readonly number[])[]): Mat | undefined;
/** The inverse of a symmetric positive definite matrix (symmetrised), or undefined if not positive definite */
export declare function symInverse(a: readonly (readonly number[])[]): Mat | undefined;
/**
 * An orthonormal basis of the rows of `a` taken in their order (modified Gram-Schmidt, twice for accuracy); a row
 * whose remainder is below `tol` times its norm is dependent and skipped. Returns the basis and the indices of the
 * rows kept.
 */
export declare function rowBasis(a: readonly (readonly number[])[], tol?: number): {
    basis: Mat;
    kept: number[];
};
/**
 * A basis of the orthogonal complement of the column space of `m` (n × k): the last n − r columns of the complete Q of
 * its Householder QR (LINPACK's conventions: the reflection of column l is I − u u' / u_l with u the column's
 * remainder divided by its norm signed as its l-th entry, plus 1 in the l-th entry), r its rank. A column whose
 * remainder is below `tol` times its norm is dependent and skipped. Returned as the rows of the basis (n − r vectors of
 * length n). The basis, not only its span, is that of the QR: the estimable part of a grid's rows is formed from it,
 * and the df of a joint test of an lmer fit depend on the basis (1.35.0, NEW-emmeans-3, feat135-emmfix log 2.1).
 */
export declare function householderComplement(m: readonly (readonly number[])[], tol?: number): Mat;
/** The power of two nearest to the largest absolute value of a column (1 for a column of zeros or non-finite values) */
export declare function columnScale(values: Iterable<number>): number;
