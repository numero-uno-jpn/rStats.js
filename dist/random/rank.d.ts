import type { Vectorizable } from "../internal/vectorize.js";
/**
 * Random numbers from the distribution of the Wilcoxon signed rank statistic.
 * Equivalent to R's `rsignrank()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param nn Number of values to generate.
 * @param n Number of observations in the sample.
 * @returns An array of `nn` values; `NaN` for invalid parameters.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rsignrank(5, 10); // [37, 33, 13, 29, 40]
 * ```
 *
 * @category Random numbers
 */
export declare function rsignrank(nn: number, n: Vectorizable): number[];
/**
 * Random numbers from the distribution of the Wilcoxon rank sum statistic.
 * Equivalent to R's `rwilcox()`.
 *
 * Distribution parameters may be arrays: they are recycled over the draws as in R (draw `i` uses element `i` modulo the length), and an empty array gives `NaN`.
 *
 * @param nn Number of values to generate.
 * @param m Number of observations in the first sample.
 * @param n Number of observations in the second sample.
 * @returns An array of `nn` values; `NaN` for invalid parameters.
 * @throws RangeError if `m + n` exceeds 2147483647 or `n` exceeds 2^24 (one uniform is drawn per value of the second
 * sample), before drawing.
 *
 * @example
 * ```ts
 * setSeed(1);
 * rwilcox(5, 4, 6); // [7, 5, 12, 17, 10]
 * ```
 *
 * @category Random numbers
 */
export declare function rwilcox(nn: number, m: Vectorizable, n: Vectorizable): number[];
