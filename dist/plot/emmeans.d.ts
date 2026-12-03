import { type EmmGrid } from "../models/emmGrid.js";
import { type EmmeansOptions } from "../models/emmeans.js";
import { type PlotRow } from "./types.js";
/**
 * Options of {@link emmipData}: those of {@link emmeans}, the intervals and the scale.
 *
 * @category Plot data
 */
export interface EmmipDataOptions extends EmmeansOptions {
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
    /** The interval adjustment (as {@link emmConfint}). Default none. */
    adjust?: string;
}
/**
 * Plot data for estimated marginal means with their confidence intervals, as R's `plot(emm, plotit = FALSE)`: one
 * row per mean with the variables, `the.emmean`, `SE`, `df`, `lower.CL`, `upper.CL` and `pri.fac` (the label of the
 * mean's primary variables). Draw the points with horizontal interval bars, one row of the axis per `pri.fac`.
 * (The comparison arrows of `comparisons = TRUE` are not computed.) Equivalent to `emmeans::plot.emmGrid()` in R.
 *
 * @example
 * ```ts
 * const d = { y: [5, 7, 6, 9, 11, 10], g: ["a", "a", "b", "b", "c", "c"] };
 * emmPlotData(emmeans(lm("y ~ g", d), "g")).layers.means[0]!["the.emmean"]; // 6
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
    /** Labels for the axes. */
    meta: {
        /** The x axis label: the name of the estimate's column. */
        xLabel: string;
    };
};
