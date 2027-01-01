import { type DataUsageResult } from "../internal/dataUsage.js";
import { type LevelsOption } from "../internal/levels.js";
/**
 * Options for {@link pairedPropDiffCI}.
 *
 * @category Hypothesis tests
 */
export interface PairedPropDiffCIOptions {
    /** Confidence level, in (0, 1). Default `0.95`. */
    confLevel?: number;
    /**
     * The form of two samples: the two categories, `{ x: [...], y: [...] }`, the one whose proportion is wanted first
     * (values matched by their text; the empty string is missing). Both samples need the same two in the same order; one
     * of `x` and `y` is enough. Every value must be listed (any other is an error). Default: the sorted categories, so of
     * 0 and 1 the proportion of 0: give `{ x: [1, 0] }` for that of 1.
     */
    levels?: LevelsOption;
}
/**
 * Result of {@link pairedPropDiffCI}.
 *
 * @category Hypothesis tests
 */
export interface PairedPropDiffCIResult extends DataUsageResult {
    /** The difference of the proportions, first minus second: (b - c) / n. */
    estimate: number;
    /** `[lower, upper]`, within [-1, 1]. */
    confInt: [number, number];
    /** The confidence level. */
    confLevel: number;
    /** The two proportions: (a + b) / n of the rows (the first sample) and (a + c) / n of the columns (the second). */
    proportions: [number, number];
    /** The number of pairs. */
    n: number;
    /** The category whose proportions these are (the first), or null for a table of counts. */
    event: string | null;
    /** The name of the method. */
    method: string;
    /** Warnings (none so far: input without a defined result is an error). */
    warnings: string[];
}
/**
 * The difference of two paired proportions with Tango's score confidence interval: how much the share of a category
 * changes between two measurements of the same units. Equivalent to `PropCIs::scoreci.mp()` in R. That function gives the
 * second proportion minus the first (the signs turned) and stops its search at about 1e-7; the limits here are to the
 * precision of the doubles.
 *
 * The input is that of {@link mcnemarTest}: a 2 x 2 table of the pairs, or two samples of paired category codes. The
 * interval leaves out 0 exactly when McNemar's test without continuity correction (`correct: false`) rejects at the
 * same level. It exists also without discordant pairs, where the test does not.
 *
 * @param x The 2 x 2 table of counts of pairs `[[a, b], [c, d]]`, the rows the first measurement and the columns the
 *   second, or the first of two paired samples of category codes.
 * @param y Second paired sample of category codes, when `x` is a sample. May be omitted (and the options passed in
 *   its place) when `x` is a table.
 * @param options See {@link PairedPropDiffCIOptions}.
 * @returns The difference (b - c) / n, the interval and the two proportions; see {@link PairedPropDiffCIResult}.
 * @throws RangeError for a table that is not 2 x 2 or has no pairs, samples of different lengths or without exactly two
 *   categories between them, or a level outside (0, 1).
 *
 * @example
 * ```ts
 * const r = pairedPropDiffCI([[794, 86], [150, 570]]);
 * r.estimate; // -0.04
 * r.proportions; // [0.55, 0.59]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function pairedPropDiffCI(x: readonly (readonly number[])[] | readonly (number | string)[], y?: readonly (number | string)[] | PairedPropDiffCIOptions, options?: PairedPropDiffCIOptions): PairedPropDiffCIResult;
