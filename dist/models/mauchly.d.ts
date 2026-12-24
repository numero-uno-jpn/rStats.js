import type { MatrixInput } from "../linalg/matrix.js";
import { type DDMatrix } from "./ddMatrix.js";
import { type DataFrame } from "./modelFrame.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link mauchlyTest}.
 *
 * @category Linear models and ANOVA
 */
export interface MauchlyTestOptions {
    /** Between-subjects group labels, parallel to the rows of `y` (the residuals are taken from the group means). */
    group?: readonly (string | number)[];
    /** The within-subject design: a data frame with one row per column of `y`. Default: a column `index` = 1 ... k. */
    idata?: DataFrame;
    /** Formula over `idata` whose model matrix spans the space tested. Default: all k dimensions (the identity). */
    M?: string;
    /** Formula over `idata` whose space is projected out. Default `"~0"` (nothing). */
    X?: string;
}
/**
 * Result of {@link mauchlyTest}.
 *
 * @category Linear models and ANOVA
 */
export interface MauchlyTestResult extends DataUsageResult {
    /** Mauchly's W. */
    statistic: number;
    /** Name of the statistic (R's `names(statistic)`). */
    statisticName: "W";
    /** p-value (R's `p.value`). */
    pValue: number;
    /** Name of the test (R's `method`). */
    method: "Mauchly's test of sphericity";
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * W = det(U) / (trace(U)/p)^p of a p x p matrix U, as det(U / (trace(U)/p)): the scaled matrix has trace p, so
 * neither the determinant nor the power overflows or underflows when W itself is in range
 */
export declare function sphericityW(U: DDMatrix): number;
/**
 * The p-value of Mauchly's W by the asymptotic expansion: pp the dimension tested, n the degrees of freedom of the
 * cross-products. The third term of the coefficient is 3 pp, as Box's expansion gives it
 * (experiments/fix1492/J10/05-mauchly-expansion.py); R has 3 times the number of measurements.
 */
export declare function mauchlyPValue(W: number, pp: number, n: number): number;
/**
 * The matrix T S T' for an orthonormal basis T (rows) of the part of span(Mcols) orthogonal to span(Xcols), S a
 * symmetric k x k matrix. Throws if span(X) is not inside span(M).
 */
export declare function contrastCrossprod(S: DDMatrix, mcols: number[][], xcols: number[][]): DDMatrix;
/**
 * Mauchly's test of sphericity of the measurements of each subject (a row of `y`), on the contrasts spanned by `M`
 * and orthogonal to `X` (both formulas over `idata`). Equivalent to R's `mauchly.test()`. As R's
 * `mauchly.test(lm(y ~ 1), X = ~1)` and its variants (`group` for `lm(y ~ group)`, `M`, `X`, `idata`).
 *
 * @param y One row per subject, one column per measurement.
 *
 * @param options See {@link MauchlyTestOptions}.
 *
 * @throws RangeError Where the contrasts are the same for every subject of a group, up to rounding.
 *
 * @example
 * ```ts
 * const y = [[10.5, 9.8, 8.8], [11.2, 10.1, 9.9], [9.7, 9.5, 9.0], [10.9, 10.6, 9.1], [10.1, 9.2, 9.4]];
 * const r = mauchlyTest(y, { X: "~1" });
 * r.statistic; // 0.64938
 * r.pValue;    // 0.5233
 * ```
 *
 * @category Linear models and ANOVA
 */
export declare function mauchlyTest(y: MatrixInput, options?: MauchlyTestOptions): MauchlyTestResult;
