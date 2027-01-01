import type { MatrixInput } from "../linalg/matrix.js";
/**
 * Random matrices from the Wishart distribution W_p(Sigma, df), the distribution of X'X for df rows X_i ~ N_p(0,
 * Sigma). Equivalent to R's `rWishart()`. The same draws after `setSeed`. Returns an array of n p x p matrices
 * (R: a p x p x n array).
 *
 * @example
 * ```ts
 * setSeed(42);
 * rWishart(1, 4, [[1, 0], [0, 1]]); // [[[7.2979, 0.12936], [0.12936, 1.0323]]]
 * ```
 *
 * @throws RangeError for a Sigma that is not positive definite or df < p ("inconsistent degrees of freedom and dimension").
 * @param n Number of Wishart random matrices to generate.
 * @param df Degrees of freedom of the Wishart distribution; must be at least the matrix dimension.
 * @param sigma Positive-definite scale matrix.
 * @category Random numbers
 */
export declare function rWishart(n: number, df: number, sigma: MatrixInput): number[][][];
