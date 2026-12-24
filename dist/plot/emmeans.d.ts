import { type EmmGrid } from "../models/emmGrid.js";
import { type EmmeansOptions } from "../models/emmeans.js";
import { type PlotRow } from "./types.js";
/**
 * Options of {@link emmipData}: those of {@link emmeans}, the intervals and the scale.
 *
 * @category Plot data
 */
export interface EmmipDataOptions extends Omit<EmmeansOptions, "adjust"> {
    /** Add the confidence limits `LCL` and `UCL`. Default false. */
    CIs?: boolean;
    /** The confidence level. Default 0.95. */
    level?: number;
}
/**
 * Plot data for an interaction plot of estimated marginal means, as R's `emmip(fit, trace ~ x | by, plotit = FALSE)`:
 * one row per combination with `yvar` (the mean, back-transformed with `type: "response"`), `SE`, `df`, the
 * variables' values, `tvar` (the trace's level, "1" without one) and `xvar` (the x level), and with `CIs: true` the
 * limits `LCL` and `UCL`. Draw `yvar` against `xvar` with one line per `tvar`, a panel per `by` combination. Equivalent to `emmeans::emmip()` in R.
 *
 * @param object A fitted model or a grid (as {@link emmeans}).
 * @param formula "trace ~ x" or "trace ~ x | by" (several variables joined by `*`); "~ x" for no trace.
 * @param options `CIs`, `level`, `type` and the options of {@link emmeans}.
 * @returns The layer `lines`.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10, 8, 12], a: ["p", "p", "q", "q", "p", "p", "q", "q"], b: ["u", "v", "u", "v", "u", "v", "u", "v"] };
 * emmipData(lm("y ~ a * b", d), "a ~ b").layers.lines.length; // 4
 * ```
 *
 * @category Plot data
 */
export declare function emmipData(object: object, formula: string, options?: EmmipDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** One row per combination of the variables. */
        lines: PlotRow[];
    };
    /** Labels for the axes and the trace. */
    meta: {
        /** The x axis label: the x variables joined by `:`. */
        xLabel: string;
        /** The y axis label, which depends on `type`. */
        yLabel: string;
        /** The trace variables joined by `:` (empty without a trace). */
        trace: string;
        /** R's warnings (of the grid and its summary, such as a bias adjustment without a valid sigma). */
        warnings: string[];
    };
};
/**
 * Options of {@link emmPlotData}.
 *
 * @category Plot data
 */
export interface EmmPlotDataOptions {
    /** The confidence level. Default 0.95. */
    level?: number;
    /** "response" back-transforms. */
    type?: "link" | "response";
    /** The interval adjustment (as {@link emmConfint}; R's `int.adjust`). Default none. */
    adjust?: string;
    /**
     * Add the comparison arrows (R's `comparisons = TRUE`): the columns `lcmpl` and `rcmpl`, the ends of each mean's
     * left and right arrow. Default false.
     */
    comparisons?: boolean;
    /**
     * The adjustment of the pairwise comparisons the arrows show (R's `adjust` of `plot()`; as {@link emmConfint}).
     * Default tukey.
     */
    comparisonAdjust?: string;
    /** The significance level of the comparisons the arrows show. Default 0.05. */
    alpha?: number;
}
/**
 * The comparison arrows of one group of means (experiments/feat135-arrows-log.md): with the means sorted, the
 * lengths minimizing Σ_{i<j} w(d_ij/e_ij) (R_i + L_j − e_ij)² + Σ (arrow − T_i)², T_i = min_j e_ij / 2 the target of
 * both arrows of mean i; an arrow whose tip passes the lowest or highest mean is set to the end of the range widened
 * by 2%; the left arrows of the means tied with the lowest and the right arrows of those tied with the highest are NaN.
 * `e[i][j]` is the margin of error of the comparison of means i and j (i ≠ j). Returns the lengths in the order of
 * `m`, the pairs (in that order, i < j) whose arrows contradict the comparison, and whether some arrow is negative.
 *
 * @internal
 */
export declare function comparisonArrows(m: readonly number[], e: readonly (readonly number[])[]): {
    /** The left arrows' lengths (NaN: not shown). */
    left: number[];
    /** The right arrows' lengths (NaN: not shown). */
    right: number[];
    /** The comparisons the arrows contradict: the target overlap (e − d)/e and the drawn one (R + L − d)/(R + L), as R's warning. */
    discrepancies: {
        i: number;
        j: number;
        target: number;
        overlap: number;
    }[];
    /** Whether a shown arrow has a negative length (R stops). */
    negative: boolean;
};
/**
 * Plot data for estimated marginal means with their confidence intervals, as R's `plot(emm, plotit = FALSE)`: one
 * row per mean with the variables, `the.emmean`, `SE`, `df`, `lower.CL`, `upper.CL` and `pri.fac` (the label of the
 * mean's primary variables). Draw the points with horizontal interval bars, one row of the axis per `pri.fac`. With
 * `type: "response"` the means and limits are back-transformed and `SE` stays on the linear-predictor scale, as R's.
 *
 * With `comparisons: true` (R's `comparisons = TRUE`) each row also has `lcmpl` and `rcmpl`, the ends of the mean's
 * comparison arrows (NaN for the left arrow of the lowest mean and the right arrow of the highest, and of the means
 * tied with them): two means differ significantly in the pairwise comparisons (`comparisonAdjust`, `alpha`) when
 * their arrows do not overlap, as far as arrows can show it. The arrows are computed within each `by` group on the
 * linear-predictor scale (their ends back-transformed with `type: "response"`) by R's rule, found from its outputs
 * (emmeans documents only the aim): a weighted least-squares fit of R_i + L_j = e_ij, the
 * margins of error of the comparisons, that pulls both arrows of each mean towards half its smallest margin, with
 * the arrows that would pass the lowest or highest mean set to the end of the range widened by 2%. Comparisons the
 * arrows contradict are listed in `meta.warnings` (R's warnings); a negative arrow is an error, as in R.
 * Equivalent to `emmeans::plot.emmGrid()` in R.
 *
 * @param grid The estimated marginal means grid to represent.
 * @param options The confidence intervals, response-scale back-transformation, and optional comparison arrows.
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmPlotData(emmeans(lm("y ~ g", d), "g")).layers.means[0]!["the.emmean"]; // 6
 * emmPlotData(emmeans(lm("y ~ g", d), "g"), { comparisons: true }).layers.means[1]!.rcmpl;
 * ```
 *
 * @category Plot data
 */
export declare function emmPlotData(grid: EmmGrid, options?: EmmPlotDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** One row per mean. */
        means: PlotRow[];
    };
    /** Labels for the axes and the warnings. */
    meta: {
        /** The x axis label: the name of the estimate's column. */
        xLabel: string;
        /** R's warnings of the comparison arrows (an empty array when there are none or no arrows were asked for). */
        warnings: string[];
    };
};
