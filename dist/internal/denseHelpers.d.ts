/** An r by c matrix of zeros (c defaults to r), as an array of rows. */
export declare function zeros(r: number, c?: number): number[][];
/** The inner product, summed from the first element on (a is the length that counts). */
export declare function dot(a: readonly number[], b: readonly number[]): number;
/** The matrix product a b of arrays of rows: out[i][j] accumulates a[i][k] * b[k][j] over k = 0, 1, ... */
export declare function mul(a: number[][], b: number[][]): number[][];
/** The median of a sample by sorting a copy; NaN for an empty one; the mean of the two middle values for an even length. */
export declare function median(v: readonly number[]): number;
/** Solves L L' x = b for a lower-triangular Cholesky factor L (a division by the diagonal in both passes). */
export declare function cholSolve(L: readonly (readonly number[])[], b: readonly number[]): number[];
/** Solves with the factor of the coxph-style Cholesky (unit forward pass, a zero diagonal gives a zero entry). */
export declare function cholSolveLdl(m: readonly number[][], b: readonly number[]): number[];
