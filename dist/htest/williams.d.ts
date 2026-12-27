import type { GroupLabel, GroupLevelsOptions } from "./groups.js";
import { type Alternative, type Sample } from "./types.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options of {@link williamsTest}.
 *
 * @category Multiple comparisons
 */
export interface WilliamsTestOptions extends GroupLevelsOptions {
    /** `"greater"` (default: an increasing trend) or `"less"`. */
    alternative?: "greater" | "less" | "g" | "l";
}
/**
 * Options of {@link shirleyWilliamsTest}.
 *
 * @category Multiple comparisons
 */
export interface ShirleyWilliamsTestOptions extends GroupLevelsOptions {
    /**
     * `"two.sided"` (default; it implies the permutation method, with R's message), `"greater"` or `"less"`.
     */
    alternative?: Alternative | "two" | "l" | "g";
    /** `"look-up"` (default: Williams's critical values) or `"boot"` (permutation p-values, two-sided). */
    method?: "look-up" | "boot" | (string & {});
    /** Number of permutations of `"boot"`. Default `10000`. Use `setSeed` for R's values. */
    nperm?: number;
}
/**
 * Result of {@link williamsTest} and {@link shirleyWilliamsTest} (R's `osrt` objects).
 *
 * @category Multiple comparisons
 */
export interface WilliamsTestResult extends DataUsageResult {
    /** Description of the test (R's `method`). */
    method: string;
    /** The statistic of each dose (doses 1..m, in the order of the sorted group labels after the control). */
    statistic: number[];
    /** Williams's critical values for α = 0.05 (one-sided), or `null` for the permutation p-values. */
    critValue: number[] | null;
    /** The permutation p-values (`method` `"boot"`), or `null`. */
    pValue: number[] | null;
    /**
     * Whether each statistic exceeds its critical value (R's "reject"; `null` for a dose without a critical value), or
     * `null` for the permutation p-values.
     */
    reject: (boolean | null)[] | null;
    /** The degrees of freedom of the critical values (Infinity for the rank version). */
    df: number;
    /** The alternative. */
    alternative: Alternative;
    /** The labels of the doses (R's row names `mu1`, ...: here the group labels). */
    rowNames: string[];
    /** The label of the control. */
    control: string;
    /** R's warnings and messages. */
    warnings: string[];
}
/**
 * Williams's step-down trend test of increasing (or decreasing) dose levels against a zero-dose control, for normal
 * data with a common variance. Equivalent to `PMCMRplus::williamsTest()` in R. The isotonic means come from the pool
 * adjacent violators algorithm over the control and the doses (as R), t̄_i = (μ*_i − x̄₀)/(s √(1/n_i + 1/n₀)) with the
 * pooled s (for `"less"`, x̄₀ − μ*_i with the decreasing fit), compared with Williams's critical values for α = 0.05
 * one-sided (the first dose: Student's t), interpolated in df and corrected for n₀/n_i as R. There are no p-values,
 * as in R. A warning (R's) for each dose with n₀/n_i outside [1, 6]. Critical values need df ≥ 5 (NaN below, as R's NA, and `reject` null)
 * and up to 10 doses; above df 1e6 the infinite-df row is used (R: NA). With one dose (R: an error) the test is the
 * one-sided t test.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x`: the control and the doses in the order of the sorted labels (e.g. "0", "1",
 *   "2"), the first being the control.
 * @param options See {@link WilliamsTestOptions}.
 *
 * @example
 * ```ts
 * const x = [106, 114, 116, 127, 145, 110, 125, 143, 148, 151, 136, 139, 149, 160, 174];
 * const g = ["0", "0", "0", "0", "0", "I", "I", "I", "I", "I", "II", "II", "II", "II", "II"];
 * const r = williamsTest(x, g);
 * r.statistic; // [1.356771905615119, 2.9495041426415605]
 * r.critValue; // [1.782287555649159, 1.873]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function williamsTest(x: Sample, g: readonly GroupLabel[], options?: WilliamsTestOptions): WilliamsTestResult;
/**
 * Shirley's nonparametric version of Williams's trend test, with the re-ranking for each dose recommended by
 * Williams (1986). Equivalent to `PMCMRplus::shirleyWilliamsTest()` in R. With `method` `"look-up"` (default) the
 * statistics are compared with Williams's critical values for infinite df (corrected for n₀/n_i, the first dose
 * qnorm(0.95)); with `"boot"` (implied by the default two-sided alternative, with R's message) the p-values come from
 * `nperm` permutations of all the data with R's random stream (`setSeed` gives R's values), the first dose's being
 * the two-sided normal one. Permutations whose statistic equals the observed one up to rounding count.
 *
 * The two-sided statistic is the larger of the statistics of an increasing and of a decreasing trend, the latter with a
 * minus sign, in the data and in every permutation, so that `x` and `-x` have the same p-values. PMCMRplus takes the
 * statistic of an increasing trend whatever the direction: its p-values change with the sign of the data, and its values
 * differ from these where the trend decreases or is not monotone. All values equal: NaN.
 *
 * @param x Response values (missing values are dropped).
 * @param g Group labels, parallel to `x`: the control and the doses in the order of the sorted labels, the first being
 *   the control. The groups are selected by label (R ranks the first observations in the data's order: the same when
 *   the data are sorted by dose).
 * @param options See {@link ShirleyWilliamsTestOptions}.
 *
 * @example
 * ```ts
 * const x = [106, 114, 116, 127, 145, 110, 125, 143, 148, 151, 136, 139, 149, 160, 174];
 * const g = ["0", "0", "0", "0", "0", "I", "I", "I", "I", "I", "II", "II", "II", "II", "II"];
 * shirleyWilliamsTest(x, g, { alternative: "greater" }).statistic; // [1.1489125293076055, 2.2627416997969516]
 * ```
 *
 * @category Multiple comparisons
 */
export declare function shirleyWilliamsTest(x: Sample, g: readonly GroupLabel[], options?: ShirleyWilliamsTestOptions): WilliamsTestResult;
