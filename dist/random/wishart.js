// Random Wishart matrices: R's rWishart (stats).
//
// Written for rStats.js from R's help page and Bartlett's decomposition (Mardia, Kent and Bibby 1979), with the use of
// the random stream found by designed probes (experiments/core129-log.md, section 5): for each matrix, column by
// column (j = 1..p), first sqrt(rchisq(df - j + 1)) on the diagonal of an upper-triangular U, then rnorm draws for
// the rows above it in order; W = (U R)'(U R) with R the upper Cholesky factor of Sigma. So R's draws after the same
// seed are reproduced.
// generated: na-normalize.mjs (import)
import { naNumber, naNumbers } from "../internal/missing.js";
import { chol } from "../linalg/chol.js";
import { rchisq1 } from "./gamma.js";
import { rnorm1 } from "./continuous.js";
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
export function rWishart(n, df, sigma) {
    n = naNumber(n); // generated: na-normalize.mjs
    df = naNumber(df); // generated: na-normalize.mjs
    sigma = naNumbers(sigma); // generated: na-normalize.mjs
    const p = sigma.length;
    if (p === 0 || sigma.some((r) => r.length !== p))
        throw new RangeError("'scal' must be a square, real matrix");
    const count = Math.trunc(n);
    if (!(count >= 0))
        throw new RangeError("rWishart: 'n' must be a non-negative integer");
    if (!(df >= p))
        throw new RangeError("inconsistent degrees of freedom and dimension");
    // R's message where its Cholesky factor of Sigma fails (a singular Sigma; chol multiplies by the pivot's reciprocal
    // since 1.47.0, as LAPACK, and decides as R where the last pivot is a rounding error: before, a singular Sigma could
    // pass and be drawn from)
    let R;
    try {
        R = chol(sigma);
    }
    catch {
        throw new RangeError("'scal' matrix is not positive-definite");
    }
    const out = [];
    for (let k = 0; k < count; k++) {
        const U = Array.from({ length: p }, () => new Array(p).fill(0));
        for (let j = 0; j < p; j++) {
            U[j][j] = Math.sqrt(rchisq1(df - j));
            for (let i = 0; i < j; i++)
                U[i][j] = rnorm1(0, 1);
        }
        // B = U R (upper triangular times upper triangular), W = B'B
        const B = U.map((row, i) => Array.from({ length: p }, (_, c) => {
            let s = 0;
            for (let l = i; l <= c; l++)
                s += row[l] * R[l][c];
            return s;
        }));
        out.push(Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => {
            let s = 0;
            for (let l = 0; l <= Math.min(a, b); l++)
                s += B[l][a] * B[l][b];
            return s;
        })));
    }
    return out;
}
