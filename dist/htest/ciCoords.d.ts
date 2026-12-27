import { type CoordsResult, type RocResult } from "./roc.js";
import type { DataUsageResult } from "../internal/dataUsage.js";
/**
 * A coordinate of {@link ciCoords}: a column of {@link coords}' result.
 *
 * @category Hypothesis tests
 */
export type CiCoordsRet = Exclude<keyof CoordsResult, "warnings">;
/**
 * Options for {@link ciCoords}.
 *
 * @category Hypothesis tests
 */
export interface CiCoordsOptions {
    /** The coordinates (columns of {@link coords}). Default `["threshold", "specificity", "sensitivity"]` (as pROC; without the threshold when `input` is not `"threshold"`). */
    ret?: readonly CiCoordsRet[];
    /** The criterion of `"best"`, as {@link coords}' `bestMethod`. */
    bestMethod?: "youden" | "closest.topleft" | "topleft" | (string & {});
    /** The weights of the criterion, as {@link coords}' `bestWeights`. */
    bestWeights?: readonly number[];
    /**
     * When a replicate has several best thresholds: `"stop"` (default; pROC's error), `"omit"` (the replicate is left
     * out, with pROC's warning) or `"random"` (one of them drawn with R's random stream).
     */
    bestPolicy?: "stop" | "omit" | "random" | (string & {});
    /** Confidence level, in [0, 1]. Default `0.95`. */
    confLevel?: number;
    /** Number of bootstrap replicates. Default `2000`. */
    bootN?: number;
    /** Resample the controls and the cases separately (default `true`), or all observations together. */
    bootStratified?: boolean;
    /**
     * What the numbers of `x` are, as {@link coords}' `input`: `"threshold"` (default), `"specificity"` or `"sensitivity"`
     * (each in [0, 1]; the threshold is then `NaN` between the points of a replicate's curve). Ignored for `x = "best"`.
     */
    input?: "threshold" | "specificity" | "sensitivity" | (string & {});
}
/**
 * Result of {@link ciCoords}.
 *
 * @category Hypothesis tests
 */
export interface CiCoordsResult extends DataUsageResult {
    /** The coordinates, in the order of `ret`. */
    ret: CiCoordsRet[];
    /**
     * For each coordinate, one row per threshold of `x` (one row for `"best"`): `[lower, median, upper]`, the
     * quantiles α/2, ½ and 1 − α/2 of the replicates (type 7, missing replicates left out).
     */
    ci: Partial<Record<CiCoordsRet, [number, number, number][]>>;
    /** The thresholds given, or `"best"`. */
    x: number[] | "best";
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
 * Bootstrap confidence intervals of the coordinates of a ROC curve at given thresholds, or at the best threshold of
 * each replicate. Equivalent to `pROC::ci.coords(roc, x, input = "threshold")` in R.
 *
 * Each of `bootN` replicates resamples the controls and then the cases (stratified, the default) or all the
 * observations (an index of all of them, as pROC; a replicate without controls or cases is left out with pROC's
 * warning, where pROC stops), with R's random stream; the curve of the replicate keeps the original direction. Its
 * coordinates are those of {@link coords} at the thresholds `x`, or at its best threshold (`x = "best"`: the
 * interval of the choice of the threshold itself; several best thresholds follow `bestPolicy`). The interval is the
 * percentile interval of the replicates.
 *
 * @param curve A curve from {@link roc}.
 * @param x Thresholds (a number or an array), or `"best"`.
 * @param options See {@link CiCoordsOptions}.
 * @throws Error `More than one "best" threshold was found, aborting. ...` (pROC's) with `bestPolicy` `"stop"`, and
 * for fewer than two controls or cases in a stratified bootstrap; RangeError for an unknown coordinate, policy or
 * level, or a `bootN` that is not a positive integer.
 *
 * @example
 * ```ts
 * const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
 * setSeed(1);
 * const ci = ciCoords(r, [3.5, 4.5], { bootN: 200 });
 * ci.ci.sensitivity?.[0]; // [0.625, 0.875, 1]
 * ```
 *
 * @category Hypothesis tests
 */
export declare function ciCoords(curve: RocResult, x: number | readonly number[] | "best", options?: CiCoordsOptions): CiCoordsResult;
