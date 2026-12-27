import type { BlandAltmanResult } from "../htest/blandAltman.js";
import { type CusumResult, type EwmaResult, type QccResult } from "../descriptive/qcc.js";
/**
 * Plot data for a Bland-Altman plot from {@link blandAltman}: the points (mean, difference) of the pairs, the mean
 * difference and the limits of agreement, and the confidence intervals of all three (as `bland.altman.plot` of
 * BlandAltmanLeh with `conf.int`).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x` the mean of the pair, `y` the difference); `lines` (`y`, `kind` "lower limit", "mean
 * difference" or "upper limit"); `intervals` (`kind`, `lower`, `upper`: the confidence interval of each line).
 *
 * @param fit The Bland-Altman analysis result whose pair differences, mean difference, and limits of agreement are plotted.
 * @example
 * ```ts
 * const x = [10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3];
 * const y = [10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8];
 * blandAltmanPlotData(blandAltman(x, y)).layers.lines.map((l) => l.y); // [-1.1628122854517629, -0.44000000000000006, 0.2828122854517626]
 * ```
 *
 * @category Plot data
 */
export declare function blandAltmanPlotData(fit: BlandAltmanResult): {
    /** The data layers to draw. */
    layers: {
        /** One point per pair (mean, difference). */
        points: {
            /** The mean of the pair. */
            x: number;
            /** The difference of the pair. */
            y: number;
        }[];
        /** The lower limit, the mean difference and the upper limit as horizontal lines. */
        lines: {
            /** The height of the horizontal line. */
            y: number;
            /** Which line: `"lower limit"`, `"mean difference"` or `"upper limit"`. */
            kind: string;
        }[];
        /** The confidence intervals of the three lines. */
        intervals: {
            /** Which line the interval belongs to, as in `lines`. */
            kind: string;
            /** The lower end of the confidence interval. */
            lower: number;
            /** The upper end of the confidence interval. */
            upper: number;
        }[];
    };
    /** Labels and settings of the fit. */
    meta: {
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The number of complete pairs. */
        n: number;
        /** The level of the confidence intervals. */
        confLevel: number;
        /** The multiple of the standard deviation in the limits of agreement. */
        two: number;
    };
};
/**
 * Plot data for a Shewhart control chart from {@link qcc} (as `plot.qcc`): the group statistics of the calibration
 * data and of the new data, the center line and the control limits at each group (steps for unequal group sizes), and
 * the points beyond the limits (qcc's red) and those of violating runs (qcc's orange).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x` the group's 1-based index over data then newdata, `y` the statistic, `label` the group's
 * label or its index, `phase` "calibration" or "new", `size` the group size, `status` "beyond limits", "violating
 * run" or "in control"); `limits` (`x`, `center`, `lcl`, `ucl` per group: draw them as steps centred on the groups).
 * `meta.calibrationEnd` is the index of the last calibration group (a vertical line where new data start).
 *
 * @param fit The Shewhart control-chart result containing the group statistics, centre line, and control limits.
 * @example
 * ```ts
 * const q = qcc([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]], { type: "xbar" });
 * qccPlotData(q).layers.limits[0].ucl; // 106.50002530759147
 * ```
 *
 * @category Plot data
 */
export declare function qccPlotData(fit: QccResult): {
    /** The data layers to draw. */
    layers: {
        /** One point per group, calibration data first. */
        points: {
            /** The group's 1-based index over the calibration data and then the new data. */
            x: number;
            /** The group statistic. */
            y: number;
            /** The group's label, or its index as a string. */
            label: string;
            /** `"calibration"` or `"new"`. */
            phase: string;
            /** The group size. */
            size: number;
            /** `"beyond limits"`, `"violating run"` or `"in control"`. */
            status: string;
        }[];
        /** The center line and control limits, one row per group. */
        limits: {
            /** The group's 1-based index. */
            x: number;
            /** The center line at the group. */
            center: number;
            /** The lower control limit at the group. */
            lcl: number;
            /** The upper control limit at the group. */
            ucl: number;
        }[];
    };
    /** Labels and settings of the chart. */
    meta: {
        /** The chart title. */
        title: string;
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The index of the last calibration group. */
        calibrationEnd: number;
        /** The number of standard deviations of the limits, or `null` for probability limits. */
        nsigmas: number | null;
        /** The level of probability limits, or `null`. */
        confidenceLevel: number | null;
        /** The process standard deviation (one per group for an np chart with unequal sizes). */
        stdDev: number | number[];
        /** The number of points beyond the limits. */
        beyondLimits: number;
        /** The number of points in violating runs. */
        violatingRuns: number;
    };
};
/**
 * Plot data for a CUSUM chart from {@link cusum} (as qcc's plot of a cusum object): the upper and lower cumulative
 * sums of each group in standard errors, with the decision boundaries ±h and the points beyond them.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `sums` (`x` the group's 1-based index, `y` the cumulative sum, `side` "upper" or "lower", `phase`
 * "calibration" or "new", `violation` whether it crosses its boundary); `boundaries` (`y` = h and −h, `side`).
 *
 * @param fit The CUSUM chart result containing the cumulative sums and decision boundaries.
 * @example
 * ```ts
 * const c = cusum([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]]);
 * cusumPlotData(c).layers.boundaries; // [{ y: 5, side: "upper" }, { y: -5, side: "lower" }]
 * ```
 *
 * @category Plot data
 */
export declare function cusumPlotData(fit: CusumResult): {
    /** The data layers to draw. */
    layers: {
        /** The upper sums and then the lower sums, one row per group. */
        sums: {
            /** The group's 1-based index. */
            x: number;
            /** The cumulative sum, in standard errors. */
            y: number;
            /** `"upper"` or `"lower"`. */
            side: string;
            /** `"calibration"` or `"new"`. */
            phase: string;
            /** Whether the sum crosses its decision boundary. */
            violation: boolean;
        }[];
        /** The decision boundaries h and -h. */
        boundaries: {
            /** The height of the boundary. */
            y: number;
            /** `"upper"` or `"lower"`. */
            side: string;
        }[];
    };
    /** Labels and settings of the chart. */
    meta: {
        /** The chart title. */
        title: string;
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The index of the last calibration group. */
        calibrationEnd: number;
        /** The target. */
        center: number;
        /** The process standard deviation. */
        stdDev: number;
        /** The decision interval, in standard errors. */
        decisionInterval: number;
        /** The shift to detect, in standard errors. */
        seShift: number;
    };
};
/**
 * Plot data for an EWMA chart from {@link ewma} (as qcc's plot of an ewma object): the group statistics, the
 * exponentially weighted moving average with its control limits at each point, the center, and the smoothed values
 * outside their limits.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x`, `y` the group statistic, `phase`); `smooth` (`x`, `y` the smoothed value, `lcl`, `ucl`,
 * `violation`); `center` (`y`).
 *
 * @param fit The EWMA chart result containing the group statistics, smoothed values, and control limits.
 * @example
 * ```ts
 * const e = ewma([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]]);
 * ewmaPlotData(e).layers.smooth.length; // 5
 * ```
 *
 * @category Plot data
 */
export declare function ewmaPlotData(fit: EwmaResult): {
    /** The data layers to draw. */
    layers: {
        /** The group statistics, calibration data first. */
        points: {
            /** The group's 1-based index. */
            x: number;
            /** The group statistic. */
            y: number;
            /** `"calibration"` or `"new"`. */
            phase: string;
        }[];
        /** The smoothed values with their limits, one row per group. */
        smooth: {
            /** The group's 1-based index. */
            x: number;
            /** The exponentially weighted moving average. */
            y: number;
            /** The lower control limit at the group. */
            lcl: number;
            /** The upper control limit at the group. */
            ucl: number;
            /** Whether the smoothed value is outside its limits. */
            violation: boolean;
        }[];
        /** The center line: a single row. */
        center: {
            /** The height of the center line. */
            y: number;
        }[];
    };
    /** Labels and settings of the chart. */
    meta: {
        /** The chart title. */
        title: string;
        /** The x axis label. */
        xLabel: string;
        /** The y axis label. */
        yLabel: string;
        /** The index of the last calibration group. */
        calibrationEnd: number;
        /** The smoothing parameter. */
        lambda: number;
        /** The number of standard deviations of the limits. */
        nsigmas: number;
        /** The process standard deviation. */
        stdDev: number;
    };
};
