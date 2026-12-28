import { type KernelDensityOptions } from "../descriptive/density.js";
import { type BoxplotStatsOptions } from "../descriptive/boxplotStats.js";
import { type HistOptions, type HistResult } from "../descriptive/hist.js";
import type { Sample } from "../htest/types.js";
/**
 * Plot data for a normal Q-Q plot: the points (theoretical quantile, value) of {@link qqnorm} and the line of
 * {@link qqline} through the quartiles, drawn across the range of the theoretical quantiles.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x`, `y`, `index`: the position in the data); `line` (two points). `meta.intercept` and
 * `meta.slope` give the line. Missing values are left out.
 *
 * @param y The sample whose values are plotted against normal theoretical quantiles.
 * @example
 * ```ts
 * qqPlotData([3.1, 1.2, 5.5, 1.2, 9.0]).layers.points.length; // 5
 * ```
 *
 * @category Plot data
 */
export declare function qqPlotData(y: Sample): {
    /** The data layers to draw. */
    layers: {
        /** One point per non-missing value. */
        points: {
            /** The theoretical normal quantile. */
            x: number;
            /** The sample value. */
            y: number;
            /** The position of the value in the data. */
            index: number;
        }[];
        /** The Q-Q line: its two end points, at the smallest and largest theoretical quantile. */
        line: {
            /** The theoretical quantile of the end point. */
            x: number;
            /** The height of the line there. */
            y: number;
        }[];
    };
    /** Labels and the line's coefficients. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The intercept of the line. */
        intercept: number;
        /** The slope of the line. */
        slope: number;
    };
};
/**
 * Plot data for a kernel density curve from {@link density}, with a rug of the data.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `curve` (`x`, `y`); `rug` (`x`: the finite values). `meta.bw` and `meta.n` as R's plot title shows them.
 *
 * @param x The sample for which to estimate the kernel density.
 * @param options The kernel density estimation settings, including bandwidth, kernel, and evaluation range.
 * @example
 * ```ts
 * densityPlotData([1.2, 2.3, 2.9, 3.1, 4.8]).layers.curve.length; // 512
 * ```
 *
 * @category Plot data
 */
export declare function densityPlotData(x: Sample, options?: KernelDensityOptions): {
    /** The data layers to draw. */
    layers: {
        /** The density curve. */
        curve: {
            /** The point where the density is evaluated. */
            x: number;
            /** The estimated density. */
            y: number;
        }[];
        /** The rug: one tick per finite data value. */
        rug: {
            /** The data value. */
            x: number;
        }[];
    };
    /** Labels and settings of the estimate. */
    meta: {
        /** The x axis label, showing `N` and the bandwidth. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The bandwidth used. */
        bw: number;
        /** The number of observations. */
        n: number;
        /** The kernel used. */
        kernel: import("../descriptive/density.js").DensityKernel;
        /** The warnings of the estimate (an empty array when there are none). */
        warnings: string[];
    };
};
/**
 * Plot data for box plots of one or more groups, from {@link boxplotStats} (as R's `boxplot()`): a sample, or an
 * object of named samples (one box each, in the object's order).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `boxes` (`group`, `lower` whisker, `q1`, `median`, `q3`, `upper` whisker, `n`, `notchLower`,
 * `notchUpper`); `outliers` (`group`, `y`).
 *
 * @param groups A sample or an object mapping group names to samples, with one box produced for each group.
 * @param options The settings for the boxplot whiskers, notches, and outlier handling.
 * @example
 * ```ts
 * boxplotData({ a: [1, 2, 3, 4, 40], b: [2, 3, 3, 5] }).layers.outliers; // [{ group: "a", y: 40 }]
 * ```
 *
 * @category Plot data
 */
export declare function boxplotData(groups: Sample | Readonly<Record<string, Sample>>, options?: BoxplotStatsOptions): {
    /** The data layers to draw. */
    layers: {
        /** One box per group. */
        boxes: {
            /** The group's name (`""` for a single sample). */
            group: string;
            /** The lower whisker. */
            lower: number;
            /** The lower hinge (first quartile). */
            q1: number;
            /** The median. */
            median: number;
            /** The upper hinge (third quartile). */
            q3: number;
            /** The upper whisker. */
            upper: number;
            /** The number of values that are not missing. */
            n: number;
            /** The lower end of the notch (NaN with `doConf: false`). */
            notchLower: number;
            /** The upper end of the notch (NaN with `doConf: false`). */
            notchUpper: number;
        }[];
        /** The values beyond the whiskers, one row each. */
        outliers: {
            /** The group's name. */
            group: string;
            /** The outlying value. */
            y: number;
        }[];
    };
    /** Empty: there are no labels. */
    meta: {};
};
/**
 * Plot data for the empirical distribution function of a sample (as R's `plot(ecdf(x))`): the steps at the distinct
 * values (draw them as steps after each point), each with the fraction of values at or below it.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layer `steps`: `x`, `y`. Missing values are left out.
 *
 * @param x The sample whose empirical distribution function is plotted.
 * @example
 * ```ts
 * ecdfPlotData([3, 1, 2, 2]).layers.steps; // [{ x: 1, y: 0.25 }, { x: 2, y: 0.75 }, { x: 3, y: 1 }]
 * ```
 *
 * @category Plot data
 */
export declare function ecdfPlotData(x: Sample): {
    /** The data layers to draw. */
    layers: {
        /** One step per distinct value. */
        steps: {
            /** The distinct value. */
            x: number;
            /** The fraction of values at or below it. */
            y: number;
        }[];
    };
    /** Labels for the axes. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
    };
};
/**
 * Plot data for a histogram: the bars of {@link hist} (from a sample, with hist's options, or from its result).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layer `bars`: `x0`, `x1` (the cell's ends), `mid`, `count`, `density`.
 *
 * @param x The sample or histogram result whose bars are plotted.
 * @param options The histogram breakpoints and the treatment of observations on interval boundaries.
 * @example
 * ```ts
 * histPlotData([1, 2, 2, 3, 3, 3, 4]).layers.bars.length;
 * ```
 *
 * @category Plot data
 */
export declare function histPlotData(x: Sample | HistResult, options?: HistOptions): {
    /** The data layers to draw. */
    layers: {
        /** One bar per cell. */
        bars: {
            /** The lower end of the cell. */
            x0: number;
            /** The upper end of the cell. */
            x1: number;
            /** The midpoint of the cell. */
            mid: number;
            /** The number of values in the cell. */
            count: number;
            /** The density of the cell (the count scaled to make the bars' total area 1). */
            density: number;
        }[];
    };
    /** Labels for the axes. */
    meta: {
        /** The y axis label. */
        yLabel: string;
    };
};
