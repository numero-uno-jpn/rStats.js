// 1.25.0's edge cases (experiments/ordinal125-log.md, "Edge cases"): covariates of 1e±300 and 2^±1000, large common
// values, weights of 1e±300, separation, empty and many categories, large n, clmm's variances at 0 and large, groups
// of one row, emmeans and the plot data under the same scalings. R breaks at several of these; rStats.js's answers
// are checked against the invariances (the fit at scale 1).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { clm, clmAnova, clmConfint, clmPredict, clmSummary, clmVcov } from "../src/entries/regression.js";
import { clmm, clmmPredict, clmmSummary, clmmVcov } from "../src/entries/mixed.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { ordinalProbData } from "../src/entries/plot.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/ordinal125.json", import.meta.url), "utf8")) as Record<string, any>;
const wine = fx.data.wine as Record<string, any[]>;
const levels = fx.data.wineLevels as Record<string, string[]>;
const x = wine.response!.map((_: unknown, i: number) => Math.round(((i * 37) % 72) / 7));
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
const withX = (f: (v: number) => number) => ({ ...wine, x: x.map(f) });

describe("clm: scales, common values, weights", () => {
  const base = clm("rating ~ temp + x", withX((v) => v), { levels });
  const sb = clmSummary(base).values;
  it.each([1e300, 1e-300, 2 ** 1000, 2 ** -1000, 1e150, 1e-150])("a covariate times %s: the same fit, z and Wald tables", (s) => {
    const f = clm("rating ~ temp + x", withX((v) => v * s), { levels });
    expect(rel(f.beta.x! * s, base.beta.x!)).toBeLessThan(1e-12);
    expect(Math.abs(f.logLik - base.logLik)).toBeLessThan(1e-11);
    clmSummary(f).values.forEach((r, i) => expect(rel(r[2]!, sb[i]![2]!)).toBeLessThan(1e-12));
    Object.values(f.alpha).forEach((v, j) => expect(rel(v, Object.values(base.alpha)[j]!)).toBeLessThan(1e-12));
    expect(f.convergence.code).toBe(0);
  });
  it("the Type I-III tables and the profile limits are invariant (1e300)", () => {
    const a0 = clmAnova(clm("rating ~ temp * x", withX((v) => v), { levels })).values.flat();
    const a1 = clmAnova(clm("rating ~ temp * x", withX((v) => v * 1e300), { levels })).values.flat();
    a1.forEach((v, i) => expect(rel(v, a0[i]!)).toBeLessThan(1e-11));
    const c0 = clmConfint(base).values;
    const c1 = clmConfint(clm("rating ~ temp + x", withX((v) => v * 1e300), { levels })).values;
    expect(rel(c1[1]![0]! * 1e300, c0[1]![0]!)).toBeLessThan(1e-9);
    expect(rel(c1[1]![1]! * 1e300, c0[1]![1]!)).toBeLessThan(1e-9);
  });
  // (1.35.1 BUG-reg-8: a common value of 1e8 or 1e15 was kept, by a tolerance relative to the column's norm about its
  // mean; R's clm judges on the norm with the mean (R's QR) and drops x from a common value of about 1e7 times its
  // spread: experiments/check1351-p3b-rankprobe1.txt, check1351-p3b-fixes8.json. The expectation changed from "not
  // aliased" to R's "aliased")
  it.each([1e8, 1e15])("a common value %s: aliased, as R's QR (x dropped: the fit of rating ~ temp)", (c) => {
    const f = clm("rating ~ temp + x", withX((v) => v + c), { levels });
    expect(f.aliased.beta).toEqual([false, true]);
    const t = clm("rating ~ temp", withX((v) => v), { levels });
    expect(Math.abs(f.logLik - t.logLik)).toBeLessThan(1e-9);
  });
  it.each([1e3, 1e4])("a common value %s: not aliased, the same slope, the thresholds shifted", (c) => {
    const f = clm("rating ~ temp + x", withX((v) => v + c), { levels });
    expect(f.aliased.beta).toEqual([false, false]);
    expect(rel(f.beta.x!, base.beta.x!)).toBeLessThan(1e-9);
    expect(Math.abs(f.logLik - base.logLik)).toBeLessThan(1e-9);
    Object.values(f.alpha).forEach((v, j) => expect(Math.abs(v - Object.values(base.alpha)[j]! - c * base.beta.x!) / Math.max(1, Math.abs(v))).toBeLessThan(1e-9));
  });
  it.each([1e300, 1e-300, 1e200, 1e-200])("weights of %s: the same estimates, SE × √w and logLik / w", (w) => {
    const f = clm("rating ~ temp + x", { ...withX((v) => v), w: x.map(() => w) }, { levels, weights: "w" });
    expect(rel(f.beta.x!, base.beta.x!)).toBeLessThan(1e-12);
    expect(rel(clmSummary(f).values[5]![1]! * Math.sqrt(w), sb[5]![1]!)).toBeLessThan(1e-12);
    expect(rel(f.logLik / w, base.logLik)).toBeLessThan(1e-12);
  });
  it("scale and nominal effects of covariates of 1e±300", () => {
    const s0 = clm("rating ~ temp", withX((v) => v), { levels, scale: "~ x" });
    const n0 = clm("rating ~ temp", withX((v) => v), { levels, nominal: "~ x" });
    for (const s of [1e300, 1e-300]) {
      const fs = clm("rating ~ temp", withX((v) => v * s), { levels, scale: "~ x" });
      expect(rel(fs.zeta.x! * s, s0.zeta.x!)).toBeLessThan(1e-12);
      const fn = clm("rating ~ temp", withX((v) => v * s), { levels, nominal: "~ x" });
      expect(rel(Object.values(fn.alpha)[4]! * s, Object.values(n0.alpha)[4]!)).toBeLessThan(1e-12);
    }
  });
  it("a variance beyond the doubles overflows in vcov only (1e-300: 1e600), the SE stays", () => {
    const f = clm("rating ~ temp + x", withX((v) => v * 1e-300), { levels });
    expect(clmVcov(f).values[5]![5]).toBe(Infinity);
    expect(rel(clmSummary(f).values[5]![1]! * 1e-300, sb[5]![1]!)).toBeLessThan(1e-12);
  });
});

describe("clm: separation, categories, large n, predictions", () => {
  const sep = { ...wine, r2: wine.temp!.map((t: string, i: number) => (t === "warm" ? String(3 + (i % 3)) : String(1 + (i % 2)))) };
  it("complete separation: code 1 with R's warning, NaN standard errors and limits", () => {
    const f = clm("r2 ~ temp", sep, { levels });
    expect(f.convergence.code).toBe(1);
    expect(f.warnings).toContain("(1) Hessian is numerically singular: parameters are not uniquely determined");
    expect(clmSummary(f).values[4]![1]).toBeNaN();
    expect(clmConfint(f).values[0]).toEqual([NaN, NaN]);
  });
  it("quasi-complete separation (one exception): a finite fit and limits", () => {
    const f = clm("r2 ~ temp", { ...sep, r2: sep.r2.map((v: string, i: number) => (i === 0 ? "5" : v)) }, { levels });
    expect(f.convergence.code).toBe(0);
    expect(clmConfint(f).values[0]!.every(Number.isFinite)).toBe(true);
  });
  it("30 categories and n = 20000", () => {
    const n = 20000, K = 30;
    const xs = Array.from({ length: n }, (_, i) => ((i * 7919) % 1000) / 100 - 5);
    const ys = xs.map((v, i) => String(Math.min(K - 1, Math.max(0, Math.floor(((v + 5) * K) / 10 + ((((i * 104729) % 1000) / 1000) - 0.5) * 6)))));
    const f = clm("y ~ x", { y: ys, x: xs }, { levels: { y: Array.from({ length: K }, (_, k) => String(k)) } });
    expect(f.yLevels.length).toBe(30);
    expect(f.convergence.code).toBe(0);
    expect(f.beta.x).toBeGreaterThan(2);
  });
  it("predictions at far covariates: probabilities on the log scale (1e-200), intervals inside [0, 1], NA rows", () => {
    const f = clm("rating ~ temp + x", withX((v) => v), { levels });
    const p = clmPredict(f, { newdata: { temp: ["warm", "cold", "cold"], x: [1e5, -1e5, NaN] }, interval: true });
    const fit = p.fit as number[][];
    expect(fit[0]!.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 14);
    expect(fit.slice(0, 2).flat().every((v) => v >= 0 && v <= 1)).toBe(true);
    expect((p.lwr as number[][]).slice(0, 2).flat().every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(fit[2]!.every(Number.isNaN)).toBe(true);
    const cauchy = clm("rating ~ temp + x", withX((v) => v), { levels, link: "cauchit" });
    const pc = clmPredict(cauchy, { newdata: { temp: ["warm"], x: [1e12] } }).fit as number[][];
    expect(pc[0]!.every((v) => v > 0)).toBe(true);
  });
});

describe("clmm and emmeans: scales, variances, groups", () => {
  const base = clmm("rating ~ temp + x + (1 | judge)", withX((v) => v), { levels });
  it.each([1e300, 1e-300])("a covariate times %s", (s) => {
    const f = clmm("rating ~ temp + x + (1 | judge)", withX((v) => v * s), { levels });
    expect(rel(f.beta.x! * s, base.beta.x!)).toBeLessThan(1e-7);
    expect(rel(f.stDev[0]!, base.stDev[0]!)).toBeLessThan(1e-7);
    expect(Math.abs(f.logLik - base.logLik)).toBeLessThan(1e-10);
    expect(rel(clmmSummary(f).values[5]![2]!, clmmSummary(base).values[5]![2]!)).toBeLessThan(1e-5);
  });
  it("a variance at 0 (left out of vcov, a warning) and a large one", () => {
    const cr = clmm("rating ~ temp + contact + (1 | judge) + (1 | bottle)", wine, { levels });
    expect(cr.stDev[1]).toBe(0);
    expect(clmmVcov(cr).rows).not.toContain("ST2");
    expect(cr.warnings.some((w) => w.includes("bound 0"))).toBe(true);
    const g = Array.from({ length: 60 }, (_, i) => `g${i % 12}`);
    const y = g.map((gg, i) => String(1 + (Number(gg.slice(1)) % 4) + (i % 5 === 0 && Number(gg.slice(1)) % 4 < 3 ? 1 : 0)));
    const f = clmm("y ~ t + (1 | g)", { y, g, t: g.map((_, i) => (i % 2 === 0 ? "a" : "b")) }, {});
    expect(f.stDev[0]).toBeGreaterThan(4);
    expect(clmmSummary(f).values.every((r) => Number.isFinite(r[1]!))).toBe(true);
  });
  it("groups of one row, two categories, far predictions", () => {
    const g = wine.judge!.map((j: string, i: number) => (i < 9 ? `single${i}` : j));
    const f = clmm("rating ~ temp + (1 | g)", { ...wine, g }, { levels });
    expect(f.ranef[0]!.levels.length).toBe(17);
    const b = wine.rating!.map((r: string) => (Number(r) >= 3 ? "hi" : "lo"));
    const two = clmm("b ~ temp + (1 | judge)", { ...wine, b }, { levels: { ...levels, b: ["lo", "hi"] } });
    expect(two.coefficients.length).toBe(2);
    const p = clmmPredict(base, { newdata: { temp: ["warm", "cold"], x: [1e4, -1e4] } }).values as number[][];
    expect(p[0]![4]).toBe(1);
    expect(p[0]![0]).toBeGreaterThan(0);
    expect(p[0]![0]).toBeLessThan(1e-100);
  });
  it("emmeans of every mode is invariant under a covariate of 1e300", () => {
    const c0 = clm("rating ~ temp + x", withX((v) => v), { levels });
    const c1 = clm("rating ~ temp + x", withX((v) => v * 1e300), { levels });
    for (const mode of ["latent", "mean.class", "cum.prob", "linear.predictor"] as const) {
      const a = emmSummary(emmeans(c0, "temp", { mode })), b = emmSummary(emmeans(c1, "temp", { mode }));
      const est = a.columns[a.columns.indexOf("SE") - 1]!;
      a.data[est]!.forEach((v, i) => expect(rel(Number(b.data[est]![i]), Number(v))).toBeLessThan(1e-12));
      a.data.SE!.forEach((v, i) => expect(rel(Number(b.data.SE![i]), Number(v))).toBeLessThan(1e-11));
    }
  });
  it("ordinalProbData: clm with bands, clmm without, a factor and a covariate", () => {
    const c0 = clm("rating ~ temp + x", withX((v) => v), { levels });
    const d = ordinalProbData(c0, "x", { n: 3 });
    expect(d.layers.curves.length).toBe(15);
    for (const k of [0, 1, 2]) expect(d.layers.curves.slice(5 * k, 5 * k + 5).reduce((s, r) => s + r.prob, 0)).toBeCloseTo(1, 14);
    expect(d.layers.curves.every((r) => r.lower <= r.prob && r.prob <= r.upper)).toBe(true);
    const m = ordinalProbData(base, "temp", { type: "cum.prob" });
    expect(m.layers.curves.filter((r) => r.category === "5").every((r) => r.prob === 1)).toBe(true);
    expect(Number.isNaN(m.layers.curves[0]!.lower)).toBe(true);
  });
});
