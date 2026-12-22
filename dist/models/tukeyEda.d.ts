/**
 * Options for {@link medpolish}.
 *
 * @category Descriptive statistics
 */
export interface MedpolishOptions {
    /** The relative tolerance on the sum of absolute residuals. Default `0.01`. */
    eps?: number;
    /** The largest number of iterations. Default `10`. */
    maxiter?: number;
    /** Ignore missing values in the medians (their residuals stay NaN). Default `false`: an error. */
    naRm?: boolean;
}
/**
 * Result of {@link medpolish}.
 *
 * @category Descriptive statistics
 */
export interface MedpolishResult {
    /** The overall effect. */
    overall: number;
    /** The row effects. */
    row: number[];
    /** The column effects. */
    col: number[];
    /** The residuals (rows). */
    residuals: number[][];
    /** The sum of absolute residuals after each iteration (R prints it as its trace). */
    trace: number[];
    /** Whether the iterations converged. */
    converged: boolean;
    /** R's warnings. */
    warnings: string[];
}
/**
 * Tukey's median polish of a two-way table: x[i][j] = overall + row[i] + col[j] + residual. Equivalent to R's
 * `medpolish()`.
 *
 * @example
 * ```ts
 * const deaths = [[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]];
 * const m = medpolish(deaths);
 * [m.overall, ...m.row, ...m.col]; // [8, 6, -1, 0, 2, -8, 0, -1, 0]
 * ```
 *
 * @throws RangeError for a ragged table, a missing value with naRm false, or a negative maxiter.
 * @param x Numeric two-way table to decompose into row effects, column effects, and residuals.
 * @param options See {@link MedpolishOptions}; controls missing-value handling and the iteration limit.
 * @category Descriptive statistics
 */
export declare function medpolish(x: readonly (readonly number[])[], options?: MedpolishOptions): MedpolishResult;
/**
 * Result of {@link line}.
 *
 * @category Regression
 */
export interface LineResult {
    /** The intercept and the slope. */
    coefficients: [number, number];
    /** The fitted values (of the pairs without missing values). */
    fitted: number[];
    /** The residuals. */
    residuals: number[];
}
/**
 * Tukey's resistant line through the medians of the outer thirds, refined iter times. Equivalent to R's `line()`. Pairs
 * with a missing value are left out; infinite y are kept (as R). Without y, x is the series and 1..n the abscissa.
 *
 * @example
 * ```ts
 * line([1, 2, 3, 4, 5, 6, 7, 8, 9], [2, 5, 3, 8, 7, 12, 9, 15, 14]).coefficients; // [0.16667, 1.8333]
 * ```
 *
 * @throws RangeError for fewer than 2 pairs, lengths that differ, or iter not a positive integer.
 * @param x Numeric predictor values.
 * @param y Optional numeric response values corresponding to `x`; omitted for a one-variable resistant line.
 * @param options Controls the number of robust fitting iterations (`iter`).
 * @category Regression
 */
export declare function line(x: readonly number[], y?: readonly number[], options?: {
    /** The number of fits: 1 is the resistant line itself, each further one corrects the slope by the residuals' medians. Default `1`. A positive integer. */
    iter?: number;
}): LineResult;
