// The plot data of 1.28.0 (Bland-Altman plots and control charts, src/plot/quality.ts): the rows carry the values of
// the results they are made from, in the layout R's plots draw (no R output: R's plots return nothing).
import { describe, expect, it } from "vitest";
import { blandAltman } from "../src/entries/tests.js";
import { cusum, ewma, qcc } from "../src/entries/descriptive.js";
import { blandAltmanPlotData, cusumPlotData, ewmaPlotData, qccPlotData } from "../src/entries/plot.js";

const d = [[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48], [83, 89, 91], [12, 31, 45]];
const nd = [[60, 70, 65], [190, 180, 200]];

describe("plot data of 1.28.0", () => {
  it("blandAltmanPlotData", () => {
    const x = [10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3];
    const y = [10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8];
    const f = blandAltman(x, y);
    const p = blandAltmanPlotData(f);
    expect(p.layers.points.map((r) => r.x)).toEqual(f.means);
    expect(p.layers.points.map((r) => r.y)).toEqual(f.diffs);
    expect(p.layers.lines.map((r) => r.y)).toEqual([f.lowerLimit, f.meanDiff, f.upperLimit]);
    expect(p.layers.intervals[1]).toEqual({ kind: "mean difference", lower: f.meanDiffConfInt[0], upper: f.meanDiffConfInt[1] });
    expect(p.meta.n).toBe(10);
  });
  it("qccPlotData: calibration and new data, limits, statuses", () => {
    const q = qcc(d, { type: "xbar", newdata: nd });
    const p = qccPlotData(q);
    expect(p.layers.points.length).toBe(9);
    expect(p.layers.points.map((r) => r.y)).toEqual([...q.statistics, ...q.newstatistics]);
    expect(p.layers.points.map((r) => r.phase)).toEqual([...new Array(7).fill("calibration"), "new", "new"]);
    expect(p.meta.calibrationEnd).toBe(7);
    for (const r of p.layers.limits) expect([r.center, r.lcl, r.ucl]).toEqual([q.center, q.limits.lcl[0], q.limits.ucl[0]]);
    for (const i of q.violations.beyondLimits) expect(p.layers.points[i - 1]!.status).toBe("beyond limits");
    expect(p.layers.points[8]!.status).toBe("beyond limits");
    // unequal sizes: one limit per group
    const u = qcc([[1, 2, 3], [2, 3], [4, 5, 6, 3], [2, 2, 3]], { type: "xbar" });
    const pu = qccPlotData(u);
    expect(pu.layers.limits.map((r) => r.ucl)).toEqual(u.limits.ucl);
    expect(pu.layers.points.map((r) => r.size)).toEqual([3, 2, 4, 3]);
  });
  it("cusumPlotData and ewmaPlotData", () => {
    const c = cusum(d, { newdata: nd });
    const pc = cusumPlotData(c);
    expect(pc.layers.sums.filter((r) => r.side === "upper").map((r) => r.y)).toEqual(c.pos);
    expect(pc.layers.sums.filter((r) => r.side === "lower").map((r) => r.y)).toEqual(c.neg);
    expect(pc.layers.sums.filter((r) => r.violation).length).toBe(c.violations.upper.length + c.violations.lower.length);
    expect(pc.layers.boundaries.map((r) => r.y)).toEqual([c.decisionInterval, -c.decisionInterval]);
    const e = ewma(d, { newdata: nd });
    const pe = ewmaPlotData(e);
    expect(pe.layers.smooth.map((r) => r.y)).toEqual(e.y);
    expect(pe.layers.smooth.map((r) => r.ucl)).toEqual(e.limits.ucl);
    expect(pe.layers.smooth.filter((r) => r.violation).map((r) => r.x)).toEqual(e.violations);
    expect(pe.layers.points.length).toBe(9);
  });
});
