// Plot data for Bland-Altman plots and control charts (1.28.0): what BlandAltmanLeh's bland.altman.plot and qcc's
// plot methods of qcc, cusum and ewma objects draw, from the results rStats.js returns. Written for rStats.js from the
// documented behaviour of those plots (?bland.altman.plot: the points (mean, difference), the mean difference and the
// limits of agreement as horizontal lines, their confidence intervals with conf.int; ?plot.qcc: the group statistics
// with the center line and the control limits, the calibration and new data separated, the points beyond the limits
// and those of violating runs marked; ?cusum and ?ewma: the upper and lower cumulative sums with the decision
// interval, the smoothed values with their limits).
import type { BlandAltmanResult } from "../htest/blandAltman.js";
import type { CusumResult, EwmaResult, QccResult } from "../descriptive/qcc.js";

/**
 * Plot data for a Bland-Altman plot from {@link blandAltman}: the points (mean, difference) of the pairs, the mean
 * difference and the limits of agreement, and the confidence intervals of all three (as `bland.altman.plot` of
 * BlandAltmanLeh with `conf.int`).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x` the mean of the pair, `y` the difference); `lines` (`y`, `kind` "lower limit", "mean
 * difference" or "upper limit"); `intervals` (`kind`, `lower`, `upper`: the confidence interval of each line).
 *
 *  * @param fit The Bland-Altman analysis result whose pair differences, mean difference, and limits of agreement are plotted.
@example
 * ```ts
 * const x = [10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3];
 * const y = [10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8];
 * blandAltmanPlotData(blandAltman(x, y)).layers.lines.map((l) => l.y); // [-1.1628122854517629, -0.44000000000000006, 0.2828122854517626]
 * ```
 *
 * @category Plot data
 */
export function blandAltmanPlotData(fit: BlandAltmanResult) {
  const points = fit.means.map((m, i) => ({
    /** The mean of the pair. */
    x: m,
    /** The difference of the pair. */
    y: fit.diffs[i]!,
  }));
  const lines = [
    {
      /** The height of the horizontal line. */
      y: fit.lowerLimit,
      /** Which line: `"lower limit"`, `"mean difference"` or `"upper limit"`. */
      kind: "lower limit",
    },
    { y: fit.meanDiff, kind: "mean difference" },
    { y: fit.upperLimit, kind: "upper limit" },
  ];
  const intervals = [
    {
      /** Which line the interval belongs to, as in `lines`. */
      kind: "lower limit",
      /** The lower end of the confidence interval. */
      lower: fit.lowerLimitConfInt[0],
      /** The upper end of the confidence interval. */
      upper: fit.lowerLimitConfInt[1],
    },
    { kind: "mean difference", lower: fit.meanDiffConfInt[0], upper: fit.meanDiffConfInt[1] },
    { kind: "upper limit", lower: fit.upperLimitConfInt[0], upper: fit.upperLimitConfInt[1] },
  ];
  return {
    /** The data layers to draw. */
    layers: {
      /** One point per pair (mean, difference). */
      points,
      /** The lower limit, the mean difference and the upper limit as horizontal lines. */
      lines,
      /** The confidence intervals of the three lines. */
      intervals,
    },
    /** Labels and settings of the fit. */
    meta: {
      /** The x axis label. */
      xLabel: "mean of measurements",
      /** The y axis label. */
      yLabel: "difference",
      /** The number of complete pairs. */
      n: fit.n,
      /** The level of the confidence intervals. */
      confLevel: fit.confLevel,
      /** The multiple of the standard deviation in the limits of agreement. */
      two: fit.two,
    },
  };
}

/** The status of point i (1-based) of a chart: beyond the limits, of a violating run, or in control */
const statusOf = (i: number, beyond: ReadonlySet<number>, runs: ReadonlySet<number>): string =>
  beyond.has(i) ? "beyond limits" : runs.has(i) ? "violating run" : "in control";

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
 *  * @param fit The Shewhart control-chart result containing the group statistics, centre line, and control limits.
@example
 * ```ts
 * const q = qcc([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]], { type: "xbar" });
 * qccPlotData(q).layers.limits[0].ucl; // 106.50002530759147
 * ```
 *
 * @category Plot data
 */
export function qccPlotData(fit: QccResult) {
  const stats = [...fit.statistics, ...fit.newstatistics];
  const sizes = [...fit.sizes, ...fit.newsizes];
  const nCal = fit.statistics.length;
  const beyond = new Set(fit.violations.beyondLimits);
  const runs = new Set(fit.violations.violatingRuns);
  const at = <T>(v: T | readonly T[], i: number): T => (Array.isArray(v) ? (v as readonly T[])[Math.min(i, (v as readonly T[]).length - 1)]! : (v as T));
  const points = stats.map((y, i) => ({
    /** The group's 1-based index over the calibration data and then the new data. */
    x: i + 1,
    /** The group statistic. */
    y,
    /** The group's label, or its index as a string. */
    label: fit.labels?.[i] ?? String(i + 1),
    /** `"calibration"` or `"new"`. */
    phase: i < nCal ? "calibration" : "new",
    /** The group size. */
    size: sizes[i]!,
    /** `"beyond limits"`, `"violating run"` or `"in control"`. */
    status: statusOf(i + 1, beyond, runs),
  }));
  const one = fit.limits.lcl.length === 1;
  // (an np chart's centre is the group's size times p-bar, for the new groups too)
  const centerAt = (i: number): number =>
    fit.type === "np" && i >= nCal && Array.isArray(fit.center) ? (sizes[i]! * (fit.center as number[])[0]!) / sizes[0]! : at(fit.center, i);
  const limits = stats.map((_, i) => ({
    /** The group's 1-based index. */
    x: i + 1,
    /** The center line at the group. */
    center: centerAt(i),
    /** The lower control limit at the group. */
    lcl: fit.limits.lcl[one ? 0 : i]!,
    /** The upper control limit at the group. */
    ucl: fit.limits.ucl[one ? 0 : i]!,
  }));
  return {
    /** The data layers to draw. */
    layers: {
      /** One point per group, calibration data first. */
      points,
      /** The center line and control limits, one row per group. */
      limits,
    },
    /** Labels and settings of the chart. */
    meta: {
      /** The chart title. */
      title: `${fit.type} chart`,
      /** The x axis label. */
      xLabel: "Group",
      /** The y axis label. */
      yLabel: "Group summary statistics",
      /** The index of the last calibration group. */
      calibrationEnd: nCal,
      /** The number of standard deviations of the limits, or `null` for probability limits. */
      nsigmas: fit.nsigmas,
      /** The level of probability limits, or `null`. */
      confidenceLevel: fit.confidenceLevel,
      /** The process standard deviation (one per group for an np chart with unequal sizes). */
      stdDev: fit.stdDev,
      /** The number of points beyond the limits. */
      beyondLimits: fit.violations.beyondLimits.length,
      /** The number of points in violating runs. */
      violatingRuns: fit.violations.violatingRuns.length,
    },
  };
}

/**
 * Plot data for a CUSUM chart from {@link cusum} (as qcc's plot of a cusum object): the upper and lower cumulative
 * sums of each group in standard errors, with the decision boundaries ±h and the points beyond them.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `sums` (`x` the group's 1-based index, `y` the cumulative sum, `side` "upper" or "lower", `phase`
 * "calibration" or "new", `violation` whether it crosses its boundary); `boundaries` (`y` = h and −h, `side`).
 *
 *  * @param fit The CUSUM chart result containing the cumulative sums and decision boundaries.
@example
 * ```ts
 * const c = cusum([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]]);
 * cusumPlotData(c).layers.boundaries; // [{ y: 5, side: "upper" }, { y: -5, side: "lower" }]
 * ```
 *
 * @category Plot data
 */
export function cusumPlotData(fit: CusumResult) {
  const nCal = fit.statistics.length;
  const up = new Set(fit.violations.upper);
  const lo = new Set(fit.violations.lower);
  const sums = [
    ...fit.pos.map((y, i) => ({
      /** The group's 1-based index. */
      x: i + 1,
      /** The cumulative sum, in standard errors. */
      y,
      /** `"upper"` or `"lower"`. */
      side: "upper",
      /** `"calibration"` or `"new"`. */
      phase: i < nCal ? "calibration" : "new",
      /** Whether the sum crosses its decision boundary. */
      violation: up.has(i + 1),
    })),
    ...fit.neg.map((y, i) => ({ x: i + 1, y, side: "lower", phase: i < nCal ? "calibration" : "new", violation: lo.has(i + 1) })),
  ];
  const h = fit.decisionInterval;
  return {
    /** The data layers to draw. */
    layers: {
      /** The upper sums and then the lower sums, one row per group. */
      sums,
      /** The decision boundaries h and -h. */
      boundaries: [{
        /** The height of the boundary. */
        y: h,
        /** `"upper"` or `"lower"`. */
        side: "upper",
      }, { y: -h, side: "lower" }],
    },
    /** Labels and settings of the chart. */
    meta: {
      /** The chart title. */
      title: "CUSUM chart",
      /** The x axis label. */
      xLabel: "Group",
      /** The y axis label. */
      yLabel: "Cumulative sum",
      /** The index of the last calibration group. */
      calibrationEnd: nCal,
      /** The target. */
      center: fit.center,
      /** The process standard deviation. */
      stdDev: fit.stdDev,
      /** The decision interval, in standard errors. */
      decisionInterval: h,
      /** The shift to detect, in standard errors. */
      seShift: fit.seShift,
    },
  };
}

/**
 * Plot data for an EWMA chart from {@link ewma} (as qcc's plot of an ewma object): the group statistics, the
 * exponentially weighted moving average with its control limits at each point, the center, and the smoothed values
 * outside their limits.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `points` (`x`, `y` the group statistic, `phase`); `smooth` (`x`, `y` the smoothed value, `lcl`, `ucl`,
 * `violation`); `center` (`y`).
 *
 *  * @param fit The EWMA chart result containing the group statistics, smoothed values, and control limits.
@example
 * ```ts
 * const e = ewma([[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48]]);
 * ewmaPlotData(e).layers.smooth.length; // 5
 * ```
 *
 * @category Plot data
 */
export function ewmaPlotData(fit: EwmaResult) {
  const nCal = fit.statistics.length;
  const stats = [...fit.statistics, ...fit.newstatistics];
  const bad = new Set(fit.violations);
  const points = stats.map((y, i) => ({
    /** The group's 1-based index. */
    x: i + 1,
    /** The group statistic. */
    y,
    /** `"calibration"` or `"new"`. */
    phase: i < nCal ? "calibration" : "new",
  }));
  const smooth = fit.y.map((y, i) => ({
    /** The group's 1-based index. */
    x: i + 1,
    /** The exponentially weighted moving average. */
    y,
    /** The lower control limit at the group. */
    lcl: fit.limits.lcl[i]!,
    /** The upper control limit at the group. */
    ucl: fit.limits.ucl[i]!,
    /** Whether the smoothed value is outside its limits. */
    violation: bad.has(i + 1),
  }));
  return {
    /** The data layers to draw. */
    layers: {
      /** The group statistics, calibration data first. */
      points,
      /** The smoothed values with their limits, one row per group. */
      smooth,
      /** The center line: a single row. */
      center: [{
        /** The height of the center line. */
        y: fit.center,
      }],
    },
    /** Labels and settings of the chart. */
    meta: {
      /** The chart title. */
      title: "EWMA chart",
      /** The x axis label. */
      xLabel: "Group",
      /** The y axis label. */
      yLabel: "Group summary statistics",
      /** The index of the last calibration group. */
      calibrationEnd: nCal,
      /** The smoothing parameter. */
      lambda: fit.lambda,
      /** The number of standard deviations of the limits. */
      nsigmas: fit.nsigmas,
      /** The process standard deviation. */
      stdDev: fit.stdDev,
    },
  };
}
