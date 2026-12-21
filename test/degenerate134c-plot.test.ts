// The plot-data functions on degenerate data against the values R's plots draw (1.34.0, X3c;
// experiments/degenerate134c-plot.R, experiments/check134-X3c-log.md): Q-Q points and line, density curve, box,
// empirical distribution steps, histogram bars, Bland-Altman lines and the ACF band, for constant samples, one or two
// values and identical measurements. R's plots return nothing, so R's values are those of the functions they call
// (qqnorm and qqline's quartile line, density, boxplot.stats, ecdf, hist, bland.altman.stats, acf).
import { describe, it } from "vitest";
import {
  acfPlotData,
  blandAltmanPlotData,
  boxplotData,
  densityPlotData,
  ecdfPlotData,
  histPlotData,
  qqPlotData,
} from "../src/entries/plot.js";
import { blandAltman } from "../src/entries/tests.js";
import { acf } from "../src/entries/timeseries.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-plot";
const cases: DegenerateCase[] = [];
const NOW = { warnings: false, tol: 1e-12 } as const;
const add = (path: string, call: () => Fields, options: DegenerateCase["options"] = NOW): void => {
  cases.push({ path, call, options });
};
const qq = (y: number[]): Fields => {
  const d = qqPlotData(y);
  return { x: d.layers.points.map((p) => p.x), y: d.layers.points.map((p) => p.y), intercept: d.meta.intercept, slope: d.meta.slope };
};
add("qq.const", () => qq([2, 2, 2]));
add("qq.one", () => qq([5]));
add("qq.two", () => qq([1, 4]));
add("qq.ties", () => qq([1, 1, 1, 5]));
const de = (x: number[]): Fields => {
  const d = densityPlotData(x);
  const at = [0, 255, 511].map((i) => d.layers.curve[i]!);
  return { bw: d.meta.bw, x: at.map((p) => p.x), y: at.map((p) => p.y), n: d.meta.n };
};
add("density.const", () => de([2, 2, 2]));
add("density.one", () => de([5]));
add("density.const0", () => de([0, 0, 0, 0]));
const bx = (x: number[]): Fields => {
  const d = boxplotData(x);
  const b = d.layers.boxes[0]!;
  return { stats: [b.lower, b.q1, b.median, b.q3, b.upper], n: b.n, conf: [b.notchLower, b.notchUpper], out: d.layers.outliers.map((o) => o.y) };
};
add("boxplot.const", () => bx([2, 2, 2]));
add("boxplot.one", () => bx([5]));
add("boxplot.two", () => bx([1, 4]));
add("boxplot.const_outlier", () => bx([2, 2, 2, 2, 9]));
const ec = (x: number[]): Fields => {
  const s = ecdfPlotData(x).layers.steps;
  return { x: s.map((p) => p.x), y: s.map((p) => p.y) };
};
add("ecdf.const", () => ec([2, 2, 2]));
add("ecdf.one", () => ec([5]));
const hi = (x: number[]): Fields => {
  const b = histPlotData(x).layers.bars;
  return { breaks: [...b.map((r) => r.x0), b.at(-1)!.x1], counts: b.map((r) => r.count), density: b.map((r) => r.density), mids: b.map((r) => r.mid) };
};
add("hist.const", () => hi([2, 2, 2]));
add("hist.one", () => hi([5]));
add("hist.const0", () => hi([0, 0, 0, 0]));
const ba = (a: number[], b: number[]): Fields => {
  const d = blandAltmanPlotData(blandAltman(a, b));
  return {
    means: d.layers.points.map((p) => p.x), diffs: d.layers.points.map((p) => p.y), lines: d.layers.lines.map((l) => l.y),
    ci: d.layers.intervals.flatMap((i) => [i.lower, i.upper]),
  };
};
add("ba.identical", () => ba([1, 2, 3, 4], [1, 2, 3, 4]));
add("ba.shift", () => ba([1, 2, 3, 4], [2, 3, 4, 5]));
add("ba.two", () => ba([1, 2], [1.5, 2.1]));
add("acf.const", () => {
  const d = acfPlotData(acf([3, 3, 3, 3, 3, 3, 3, 3, 3, 3], { lagMax: 3 }));
  return { acf: d.layers.bars.map((b) => b.acf), band: d.meta.clim };
});

const known: Record<string, string> = {};

describe("plot data on degenerate data against R (degenerate134c-plot)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
