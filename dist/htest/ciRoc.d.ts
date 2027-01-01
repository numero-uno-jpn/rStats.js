import { type RocResult } from "./roc.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * Options for {@link ciSe} and {@link ciSp}.
 *
 * @category Hypothesis tests
 */
export interface CiRocOptions {
    /** Confidence level, in [0, 1]. Default `0.95`. */
    confLevel?: number;
    /** Number of bootstrap replicates. Default `2000`. */
    bootN?: number;
    /** Resample the controls and the cases separately (default `true`), or all observations together. */
    bootStratified?: boolean;
}
/**
 * Options for {@link ciThresholds}.
 *
 * @category Hypothesis tests
 */
export interface CiThresholdsOptions extends CiRocOptions {
    /** The criterion of `"best"`, as {@link coords}' `bestMethod`. */
    bestMethod?: "youden" | "closest.topleft" | "topleft" | (string & {});
    /** The weights of the criterion, as {@link coords}' `bestWeights`. */
    bestWeights?: readonly number[];
}
/**
 * Result of {@link ciSe} and {@link ciSp}.
 *
 * @category Hypothesis tests
 */
export interface CiRocResult extends DataUsageResult {
    /** The specificities (`ciSe`) or sensitivities (`ciSp`) given. */
    at: number[];
    /** For each of `at`: `[lower, median, upper]` of the other coordinate, the quantiles α/2, ½ and 1 − α/2 of the replicates (type 7). */
    ci: [number, number, number][];
    /** The confidence level. */
    confLevel: number;
    /** The number of replicates. */
    bootN: number;
    /** Whether the bootstrap was stratified. */
    bootStratified: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Result of {@link ciThresholds}.
 *
 * @category Hypothesis tests
 */
export interface CiThresholdsResult extends DataUsageResult {
    /** The thresholds. */
    thresholds: number[];
    /** For each threshold: `[lower, median, upper]` of the specificity. */
    specificity: [number, number, number][];
    /** For each threshold: `[lower, median, upper]` of the sensitivity. */
    sensitivity: [number, number, number][];
    /** The confidence level. */
    confLevel: number;
    /** The number of replicates. */
    bootN: number;
    /** Whether the bootstrap was stratified. */
    bootStratified: boolean;
    /** R's warnings, each once, in R's order (an empty array when there are none). */
    warnings: string[];
}
/**
 * Bootstrap confidence intervals of the sensitivity of a ROC curve at given specificities. Equivalent to `pROC::ci.se()` in R.
 *
 * Each of `bootN` replicates resamples the controls and then the cases (stratified, the default) or all the
 * observations (a replicate without controls or cases is left out with pROC's warning, where pROC stops), with R's
 * random stream; the curve of the replicate keeps the original direction, and its sensitivity at each specificity is
 * read off the curve (the upper-left-most point where one has exactly that specificity, otherwise linearly
 * interpolated). The interval is the percentile interval of the replicates.
 *
 * @param curve A curve from {@link roc}.
 * @param specificities Specificities in [0, 1] (default 0, 0.1, ..., 1).
 * @param options See {@link CiRocOptions}.
 * @throws RangeError for a specificity outside [0, 1] (`Input specificity (2) not in range (0-1)`), a level outside
 * [0, 1] or a `bootN` that is not a positive integer; Error for fewer than two controls or cases in a stratified bootstrap.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
 * setSeed(1);
 * ciSe(r, [0.2, 0.5, 0.8], { bootN: 20 }).ci[0]; // [0.61875, 0.9875, 1]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function ciSe(curve: RocResult, specificities?: number | readonly number[], options?: CiRocOptions): CiRocResult;
/**
 * Bootstrap confidence intervals of the specificity of a ROC curve at given sensitivities. Equivalent to `pROC::ci.sp()` in R.
 * As {@link ciSe}, with the roles of the two coordinates exchanged.
 *
 * @param curve A curve from {@link roc}.
 * @param sensitivities Sensitivities in [0, 1] (default 0, 0.1, ..., 1).
 * @param options See {@link CiRocOptions}.
 * @throws RangeError for a sensitivity outside [0, 1], a level outside [0, 1] or a `bootN` that is not a positive integer.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
 * setSeed(1);
 * ciSp(r, [0.2, 0.5, 0.8], { bootN: 20 }).ci[1]; // [0.5594, 0.9844, 1]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function ciSp(curve: RocResult, sensitivities?: number | readonly number[], options?: CiRocOptions): CiRocResult;
/**
 * Bootstrap confidence intervals of the specificity and the sensitivity of a ROC curve at given thresholds. Equivalent to `pROC::ci.thresholds()` in R.
 *
 * The thresholds are numbers, `"all"` (every point of the curve), `"best"` (the best threshold(s) of the curve itself,
 * by `bestMethod` and `bestWeights`; each is then a fixed threshold in the replicates) or `"local maximas"` (default:
 * the corners of the curve). The replicates are those of {@link ciSe}; their coordinates at the thresholds are those of
 * {@link coords}.
 *
 * @param curve A curve from {@link roc}.
 * @param thresholds Thresholds (a number or an array), `"all"`, `"best"` or `"local maximas"`.
 * @param options See {@link CiThresholdsOptions}.
 * @throws RangeError for an unknown name, thresholds that are NaN, a level outside [0, 1] or a `bootN` that is not a
 * positive integer.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
 * setSeed(1);
 * ciThresholds(r, [3.5, 4.5], { bootN: 20 }).specificity[0]; // [0.309375, 0.625, 0.875]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function ciThresholds(curve: RocResult, thresholds?: "all" | "best" | "local maximas" | (string & {}) | number | readonly number[], options?: CiThresholdsOptions): CiThresholdsResult;
