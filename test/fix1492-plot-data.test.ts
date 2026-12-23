import { describe, expect, it } from "vitest";
import * as Base from "../src/index.js";
import * as Reg from "../src/entries/regression.js";
import * as Mv from "../src/entries/multivariate.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { biplotData, boxplotData, emmipData, emmPlotData, forestPlotData, funnelPlotData, ordinalProbData, predictionBandData, qccPlotData, survPlotData, survTableData } from "../src/entries/plot.js";

const R = { ...Base, ...Mv, ...Reg };

const s = { time: [5, 8, 12, 3, 9, 15, 7, 11], status: [1, 1, 0, 1, 1, 0, 1, 1], x: [1, 0, 1, 0, 1, 1, 0, 0], z: ["a", "a", "a", "a", "b", "b", "b", "b"] };
const g = { y: [2, 3, 5, 9, 4, 7, 12, 20, 6, 8, 15, 30], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] };

describe("survival curves of a Cox fit", () => {
  it("draws the curve of survfitCoxph", () => {
    const sf = R.survfitCoxph(R.coxph("Surv(time,status) ~ x", s));
    const steps = survPlotData(sf).layers.steps;
    expect(steps.map((r) => r.y)).toEqual([1, ...sf.surv[0]!]);
    expect(new Set(steps.map((r) => r.group))).toEqual(new Set(["all"]));
    const rows = survTableData(sf, { times: [20] }).layers.rows;
    expect(rows[0]!.surv).toBe(sf.surv[0]![sf.time.length - 1]);
  });
  it("draws one curve per newdata row and stratum", () => {
    const sf = R.survfitCoxph(R.coxph("Surv(time,status) ~ x + strata(z)", s), { newdata: { x: [0, 1] } });
    const steps = survPlotData(sf).layers.steps;
    const groups = [...new Set(steps.map((r) => r.group))];
    expect(groups.length).toBe(4);
    for (const r of steps) expect(typeof r.y).toBe("number");
    // the second curve of the first stratum
    const n1 = sf.strata!.filter((t) => t === sf.strata![0]).length;
    expect(steps.filter((r) => r.group === groups[2] || r.group === groups[1]).length).toBeGreaterThan(0);
    expect(steps.filter((r) => r.group === `${sf.strata![0]}, 2`).map((r) => r.y)).toEqual([1, ...sf.surv[1]!.slice(0, n1)]);
  });
});

describe("emmeans plot data on a response grid", () => {
  const fit = R.lm("log(y) ~ g", g);
  it("puts the comparison arrows on the means' scale", () => {
    const a = emmPlotData(emmeans(fit, "g", { type: "response" }), { comparisons: true });
    const b = emmPlotData(emmeans(fit, "g"), { type: "response", comparisons: true });
    expect(a).toEqual(b);
  });
  it("uses the bias adjustment of the means for the arrows", () => {
    const rows = emmPlotData(emmeans(fit, "g", { type: "response", biasAdjust: true, sigma: 1 }), { comparisons: true }).layers.means;
    for (const r of rows) {
      if (!Number.isNaN(r.lcmpl as number)) expect(r.lcmpl as number).toBeLessThan(r["the.emmean"] as number);
      if (!Number.isNaN(r.rcmpl as number)) expect(r.rcmpl as number).toBeGreaterThan(r["the.emmean"] as number);
    }
  });
  it("emmipData follows the grid's type", () => {
    const e = emmeans(fit, "g", { type: "response" });
    expect(emmipData(e, "~ g").layers.lines.map((r) => r.yvar)).toEqual(emmSummary(e).data.response);
  });
});

describe("ordinalProbData with factor(x) in the formula", () => {
  const d = { y: ["lo", "lo", "mid", "lo", "mid", "mid", "lo", "mid", "hi", "mid", "hi", "hi", "lo", "mid", "lo", "mid", "mid", "hi"], x: [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5], dose: [1, 2, 4, 1, 2, 4, 1, 2, 4, 1, 2, 4, 1, 2, 4, 1, 2, 4] };
  const fit = R.clm("y ~ x + factor(dose)", d, { levels: { y: ["lo", "mid", "hi"] } });
  it("holds it at its first level, not at the mean", () => {
    expect(ordinalProbData(fit, "x", { n: 2 }).layers.curves).toEqual(ordinalProbData(fit, "x", { n: 2, at: { dose: 1 } }).layers.curves);
  });
  it("draws it as a factor", () => {
    expect(ordinalProbData(fit, "dose").layers.curves.length).toBe(9);
  });
});

describe("meta-analysis plot data", () => {
  const t = { ai: [4, 0, 3, 7], bi: [119, 30, 228, 40], ci: [11, 0, 11, 9], di: [128, 27, 209, 50], slab: ["Alpha", "Beta", "Gamma", "Delta"] };
  it("labels the studies kept by the fit's slab", () => {
    expect(forestPlotData(R.rmaMh({ measure: "RR", ...t })).layers.studies.map((r) => r.label)).toEqual(["Alpha", "Gamma", "Delta"]);
    const { slab: _, ...plain } = t;
    expect(forestPlotData(R.rmaPeto(plain)).layers.studies.map((r) => r.label)).toEqual(["Study 1", "Study 3", "Study 4"]);
    const mv = R.rmaMv([0.1, NaN, 0.3], [0.01, 0.02, 0.03], { slab: ["a", "b", "c"] });
    expect(forestPlotData(mv).layers.studies.map((r) => r.label)).toEqual(["a", "c"]);
  });
  it("weights rma.mh studies by the tables of the pooled estimate", () => {
    const o = { measure: "OR" as const, ai: [0, 6, 3], bi: [20, 30, 22], ci: [5, 9, 4], di: [18, 27, 20], add: [0.5, 0.5], to: ["only0", "all"] as ["only0", "all"] };
    // bc/n of the tables with 0.5 added to every cell
    const w = o.ai.map((_, i) => ((o.bi[i]! + 0.5) * (o.ci[i]! + 0.5)) / (o.ai[i]! + o.bi[i]! + o.ci[i]! + o.di[i]! + 2));
    const sum = w.reduce((a, b) => a + b, 0);
    forestPlotData(R.rmaMh(o)).layers.studies.forEach((r, i) => expect(r.weight).toBeCloseTo((100 * w[i]!) / sum, 8));
  });
  it("does not take a meta-regression's intercept as the funnel's centre", () => {
    const m = R.rma([1.1, 2, 3.2, 3.9, 5.1], [0.04, 0.05, 0.04, 0.06, 0.05], { mods: [1, 2, 3, 4, 5] });
    expect(() => funnelPlotData(m)).toThrow(/meta-regression/);
    expect(funnelPlotData(m, { reference: 3 }).meta.reference).toBe(3);
  });
});

describe("other plot data", () => {
  it("np chart: the centre line of new groups is their size times p-bar", () => {
    const q = R.qcc([5, 8, 4], { type: "np", sizes: [50, 100, 60], newdata: [9, 2], newsizes: [200, 20] });
    const limits = qccPlotData(q).layers.limits;
    expect(limits[3]!.center).toBeCloseTo((200 * 17) / 210, 12);
    expect(limits[4]!.center).toBeCloseTo((20 * 17) / 210, 12);
  });
  it("predictionBandData takes a data frame for a formula fit", () => {
    const d = { y: [1, 3, 2, 5, 4, 6], x1: [1, 2, 3, 4, 5, 6], x2: [2, 1, 4, 3, 6, 5] };
    const band = predictionBandData(R.lm("y ~ x1 + x2", d), { x2: [1, 4], x1: [1, 2] } as never).layers.band;
    expect(band.map((r) => r.x)).toEqual([1, 2]);
  });
  it("biplotData refuses a component that a truncated fit lacks", () => {
    const X = [[1, 2, 3], [2, 1, 5], [3, 5, 2], [4, 3, 8], [5, 8, 1]];
    expect(() => biplotData(R.prcomp(X, { rank: 1 }))).toThrow(RangeError);
  });
  it("boxplotData refuses an array of arrays", () => {
    expect(() => boxplotData([[1, 2, 3], [4, 5, 6]] as never)).toThrow(TypeError);
  });
});
