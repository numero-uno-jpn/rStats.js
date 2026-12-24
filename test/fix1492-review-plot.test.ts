// The plot data, grouping and mean: findings P1 to P11 of the review of 2026-12-23 (experiments/review3/plot.md).
// Expected values from the formulas named beside them, not from the functions' own output.
import { describe, expect, it } from "vitest";
import * as R from "../src/index.js";
import * as P from "../src/entries/plot.js";

const n = 60;
const lev = ["lo", "mid", "hi"];
const d = {
  time: Array.from({ length: n }, (_, i) => 1 + ((i * 37) % 59) + i / 100),
  status: Array.from({ length: n }, (_, i) => (i % 4 === 0 ? 0 : 1)),
  g: Array.from({ length: n }, (_, i) => lev[(i * 7) % 3]!),
  k: Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 3)),
  h: Array.from({ length: n }, (_, i) => "ab"[(i * i) % 2 ^ (i % 5 === 0 ? 1 : 0)]!),
  x: Array.from({ length: n }, (_, i) => (i * 11) % 13),
};

describe("coxphForestData", () => {
  const rows = (f: string, o: object) => P.coxphForestData(R.coxph(f, d, o)).layers.rows;
  it.each(["contr.sum", "contr.helmert", "contr.poly"])("%s: one row per coefficient, no reference level", (c) => {
    const fit = R.coxph("Surv(time,status) ~ g + x", d, { levels: { g: lev }, contrasts: { g: c as "contr.sum" } });
    const r = P.coxphForestData(fit).layers.rows;
    expect(r.map((v) => v.coef)).toEqual(fit.coefNames);
    r.forEach((v, i) => expect(v.estimate).toBeCloseTo(Math.exp(fit.coefficients[i]!), 12));
    expect(r.some((v) => v.reference)).toBe(false);
  });
  it("sum contrasts whose columns have the names of levels 1, 2, 3", () => {
    const r = rows("Surv(time,status) ~ factor(k)", { contrasts: { "factor(k)": "contr.sum" } });
    expect(r).toHaveLength(2);
    expect(r.every((v) => !v.reference && v.level !== "")).toBe(true);
  });
  it("treatment contrasts keep the reference level", () => {
    const r = rows("Surv(time,status) ~ g", { levels: { g: lev } });
    expect(r.map((v) => [v.level, v.reference, v.n])).toEqual([["lo", true, 20], ["mid", false, 20], ["hi", false, 20]]);
  });
  it("the levels of an interaction", () => {
    const r = rows("Surv(time,status) ~ g * h", { levels: { g: lev } }).filter((v) => v.term === "g:h");
    expect(r.map((v) => v.level)).toEqual(["mid:b", "hi:b"]);
    const s = rows("Surv(time,status) ~ g * x", { levels: { g: lev } }).filter((v) => v.term === "g:x");
    expect(s.map((v) => v.level)).toEqual(["mid:x", "hi:x"]);
  });
});

describe("np charts with new groups of other sizes", () => {
  const cal = [5, 7, 6, 4, 8, 6, 5, 7, 6, 6], news = [12, 11, 13, 12, 10, 14, 12, 11, 13, 3];
  const q = R.qcc(cal, { type: "np", sizes: cal.map(() => 50), newdata: news, newsizes: [...Array<number>(9).fill(100), 30] });
  it("the centre is the size times the proportion 60 / 500", () => {
    const l = P.qccPlotData(q).layers.limits;
    l.slice(0, 10).forEach((v) => expect(v.center).toBeCloseTo(6, 12));
    l.slice(10, 19).forEach((v) => { expect(v.center).toBeCloseTo(12, 12); expect((v.lcl + v.ucl) / 2).toBeCloseTo(12, 10); });
    expect(l[19]!.center).toBeCloseTo(3.6, 12);
  });
  it("the run rule compares with these centres", () => expect(q.violations.violatingRuns).toEqual([]));
  it("a center given stays one value; equal sizes as before", () => {
    const g = R.qcc(cal, { type: "np", sizes: 50, center: 6.5, newdata: news, newsizes: 100 });
    expect(P.qccPlotData(g).layers.limits.every((v) => v.center === 6.5)).toBe(true);
    const e = R.qcc(cal, { type: "np", sizes: 50, newdata: cal, newsizes: 50 });
    expect(P.qccPlotData(e).layers.limits.every((v) => v.center === e.center)).toBe(true);
  });
});

describe("forestPlotData", () => {
  const a = [1, 6, 3], c = [4, 0, 1], t1 = [1, 20, 15], t2 = [1.2, 25, 10];
  it("rmaMh of rates with a correction: the correction goes to the events only", () => {
    const at = (measure: "IRD" | "IRR", s: number) => R.rmaMh({ measure, x1i: a, t1i: t1.map((v) => v * s), x2i: c, t2i: t2.map((v) => v * s), add: [0.5, 0.5], to: ["all", "all"] });
    const wd = t1.map((t, i) => (t * t2[i]!) / (t + t2[i]!)), sd = wd.reduce((p, v) => p + v, 0);
    const wr = t1.map((t, i) => ((c[i]! + 0.5) * t) / (t + t2[i]!)), sr = wr.reduce((p, v) => p + v, 0);
    for (const s of [1, 1000]) {
      const st = P.forestPlotData(at("IRD", s)).layers.studies;
      st.forEach((v, i) => expect(v.weight).toBeCloseTo((100 * wd[i]!) / sd, 10));
      if (s === 1) expect(st.reduce((p, v) => p + (v.weight * v.estimate) / 100, 0)).toBeCloseTo(at("IRD", 1).beta, 12);
      P.forestPlotData(at("IRR", s)).layers.studies.forEach((v, i) => expect(v.weight).toBeCloseTo((100 * wr[i]!) / sr, 10));
    }
  });
  it("names the pooled estimate of a model without between-study variance", () => {
    const p = (method: "FE" | "EE" | "REML") => P.forestPlotData(R.rma([0.1, 0.2, 0.5], [0.01, 0.02, 0.03], { method })).layers.pooled.map((v) => [v.label, v.type]);
    expect(p("FE")).toEqual([["FE Model", "common"]]);
    expect(p("EE")).toEqual([["EE Model", "common"]]);
    expect(p("REML")).toEqual([["RE Model", "random"]]);
  });
});

describe("models", () => {
  const y = [1, 2, 3, 4, 5, 7];
  it("predictionBandData: the x of a factor, beside an offset and of `.`", () => {
    const f = R.lm("y ~ g", { y, g: ["aa", "aa", "ab", "ab", "ac", "ac"] });
    expect(P.predictionBandData(f, { g: ["aa", "ab"] } as never).layers.band.map((b) => [b.x, b.fit])).toEqual([["aa", expect.closeTo(1.5, 12)], ["ab", expect.closeTo(3.5, 12)]]);
    const dd = { y, x: [1, 3, 2, 5, 4, 6], w: [0.1, 0.3, 0.2, 0.2, 0.1, 0.5] };
    expect(P.predictionBandData(R.lm("y ~ offset(w) + x", dd), { x: [1, 2], w: [0.1, 0.2] } as never).layers.band.map((b) => b.x)).toEqual([1, 2]);
    expect(P.predictionBandData(R.lm("y ~ .", dd), { y: [9, 9], x: [1, 2], w: [0.1, 0.2] } as never).layers.band.map((b) => b.x)).toEqual([1, 2]);
  });
  it("coefPlotData names the kind of fit it does not take", () => {
    const f = R.glm("z ~ x", { z: [0, 1, 0, 1, 1, 0], x: y }, { family: "binomial" });
    expect(() => P.coefPlotData(f as never)).toThrow(/coefPlotData needs a fit of lm or aov.*glm/);
  });
  it("survPlotData of a Cox curve with many times", () => {
    const m = 150_000, v = Array.from({ length: m }, (_, i) => i + 1), one = v.map(() => 1);
    const fit = { time: v, nRisk: v, nEvent: one, nCensor: v.map(() => 0), surv: [v.map((t) => 1 - t / m)], lower: [one], upper: [one], cumhaz: [v] };
    expect(P.survPlotData(fit as never).layers.steps.length).toBeGreaterThanOrEqual(m);
  });
});

describe("grouping with typed arrays and missing cells", () => {
  const sum = (v: number[]): number => v.reduce((a, b) => a + b, 0);
  it("Int32Array as labels", () => {
    const g = new Int32Array([1, 2, 1]);
    expect(R.tapply([1, 2, 3], g as never, sum)).toEqual({ dim: [2], dimnames: [[1, 2]], values: [4, 2] });
    expect(R.aggregate("y ~ g", { y: [1, 2, 3], g } as never, sum)).toEqual({ g: [1, 2], y: [4, 2] });
    expect(R.aggregate({ y: g } as never, { g } as never, sum)).toEqual({ g: [1, 2], y: [2, 2] });
    const s = R.split({ y: [1, 2, 3], g } as never, ["a", "b", "a"]) as unknown as Map<string, { g: ArrayLike<number> }>;
    expect(Array.from(s.get("a")!.g)).toEqual([1, 1]);
  });
  it("an empty string and undefined in a numeric column are missing", () => {
    for (const na of ["", undefined, null, NaN]) expect(R.aggregate("y ~ g", { y: [1, na, 3], g: ["a", "a", "b"] } as never, sum)).toEqual({ g: ["a", "b"], y: [1, 3] });
    expect(() => R.aggregate("y ~ g", { y: [1, "k", 3], g: ["a", "a", "b"] } as never, sum)).toThrow(TypeError);
  });
});

it("mean of values that cancel over the whole range: the exact sum 1 - 5e-324 over 12", () => {
  expect(R.mean([0, 5e-324, 1e308, 0, 0, 0, 0, -1e308, -5e-324, 1, -5e-324, 0])).toBe(1 / 12);
});
