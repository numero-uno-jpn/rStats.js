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
 * @example
 * ```ts
 * const x = [10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3];
 * const y = [10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8];
 * blandAltmanPlotData(blandAltman(x, y)).layers.lines.map((l) => l.y); // [-1.1628122854517629, -0.44000000000000006, 0.2828122854517626]
 * ```
 *
 * @category Plot data
 */
export function blandAltmanPlotData(fit: BlandAltmanResult) {
  const points = fit.means.map((m, i) => ({ x: m, y: fit.diffs[i]! }));
  const lines = [
    { y: fit.lowerLimit, kind: "lower limit" },
    { y: fit.meanDiff, kind: "mean difference" },
    { y: fit.upperLimit, kind: "upper limit" },
  ];
  const intervals = [
    { kind: "lower limit", lower: fit.lowerLimitConfInt[0], upper: fit.lowerLimitConfInt[1] },
    { kind: "mean difference", lower: fit.meanDiffConfInt[0], upper: fit.meanDiffConfInt[1] },
    { kind: "upper limit", lower: fit.upperLimitConfInt[0], upper: fit.upperLimitConfInt[1] },
  ];
  return {
    layers: { points, lines, intervals },
    meta: { xLabel: "mean of measurements", yLabel: "difference", n: fit.n, confLevel: fit.confLevel, two: fit.two },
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
 * @example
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
    x: i + 1,
    y,
    label: fit.labels?.[i] ?? String(i + 1),
    phase: i < nCal ? "calibration" : "new",
    size: sizes[i]!,
    status: statusOf(i + 1, beyond, runs),
  }));
  const one = fit.limits.lcl.length === 1;
  const limits = stats.map((_, i) => ({
    x: i + 1,
    center: at(fit.center, i),
    lcl: fit.limits.lcl[one ? 0 : i]!,
    ucl: fit.limits.ucl[one ? 0 : i]!,
  }));
  return {
    layers: { points, limits },
    meta: {
      title: `${fit.type} chart`,
      xLabel: "Group",
      yLabel: "Group summary statistics",
      calibrationEnd: nCal,
      nsigmas: fit.nsigmas,
      confidenceLevel: fit.confidenceLevel,
      stdDev: fit.stdDev,
      beyondLimits: fit.violations.beyondLimits.length,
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
 * @example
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
    ...fit.pos.map((y, i) => ({ x: i + 1, y, side: "upper", phase: i < nCal ? "calibration" : "new", violation: up.has(i + 1) })),
    ...fit.neg.map((y, i) => ({ x: i + 1, y, side: "lower", phase: i < nCal ? "calibration" : "new", violation: lo.has(i + 1) })),
  ];
  const h = fit.decisionInterval;
  return {
    layers: { sums, boundaries: [{ y: h, side: "upper" }, { y: -h, side: "lower" }] },
    meta: {
      title: "CUSUM chart",
      xLabel: "Group",
      yLabel: "Cumulative sum",
      calibrationEnd: nCal,
      center: fit.center,
      stdDev: fit.stdDev,
      decisionInterval: h,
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
 * @example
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
  const points = stats.map((y, i) => ({ x: i + 1, y, phase: i < nCal ? "calibration" : "new" }));
  const smooth = fit.y.map((y, i) => ({ x: i + 1, y, lcl: fit.limits.lcl[i]!, ucl: fit.limits.ucl[i]!, violation: bad.has(i + 1) }));
  return {
    layers: { points, smooth, center: [{ y: fit.center }] },
    meta: {
      title: "EWMA chart",
      xLabel: "Group",
      yLabel: "Group summary statistics",
      calibrationEnd: nCal,
      lambda: fit.lambda,
      nsigmas: fit.nsigmas,
      stdDev: fit.stdDev,
    },
  };
}
