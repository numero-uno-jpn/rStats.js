/** A matrix as an array of rows */
export type Mat = number[][];
export declare const zeros: (r: number, c: number) => Mat;
export declare const identity: (n: number) => Mat;
export declare function transpose(a: readonly (readonly number[])[], ncol?: number): Mat;
export declare function mul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat;
/** a' b */
export declare function crossMul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat;
export declare const mulVec: (a: readonly (readonly number[])[], x: readonly number[]) => number[];
export declare const dot: (x: readonly number[], y: readonly number[]) => number;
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
/** The power of two nearest to the largest absolute value of a column (1 for a column of zeros or non-finite values) */
export declare function columnScale(values: Iterable<number>): number;
