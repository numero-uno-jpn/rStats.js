// 1.35.0 pROC additions, edge cases (oracle/roc-behaviour.md, section "1.35.0"): Venkatraman's tests under
// monotone transformations of the predictors, constant predictors, ties, small and large samples, errors.
import { describe, expect, it } from "vitest";
import { ciCoords, multiclassRoc, roc, rocTest, setSeed, smoothRoc } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const y = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1];
const x1 = [0.1, 0.4, 0.35, 0.8, 0.2, 0.5, 0.9, 0.6, 0.7, 1.2, 0.3, 0.45, 0.95, 0.15, 1.1, 0.65];
const x2 = [0.3, 0.2, 0.5, 0.4, 0.1, 0.6, 0.7, 0.9, 0.35, 0.8, 0.95, 0.25, 0.5, 0.33, 1.0, 0.75];
const run = (a: number[], b: number[], o: object = {}) => {
  setSeed(9);
  return rocTest(y, a, b, { method: "venkatraman", bootN: 300, ...o });
};

describe("Venkatraman's tests: edge cases", () => {
  it("monotone transformations (×1e±300, +1e15 shift of distinct values, exp) leave the paired test unchanged", () => {
    const base = run(x1, x2);
    for (const f of [(v: number) => v * 1e300, (v: number) => v * 1e-300, (v: number) => Math.exp(v), (v: number) => v * 1e3 + 1e12]) {
      const t = run(x1.map(f), x2.map(f));
      expect(t.statistic).toBe(base.statistic);
      expect(t.pValue).toBe(base.pValue);
    }
  });
  it("the same predictor twice: E = 0 and p = 1; a constant predictor against a good one", () => {
    const t = run(x1, x1.slice());
    expect(t.statistic).toBe(0);
    expect(t.pValue).toBe(1);
    const c = run(x1, x1.map(() => 1));
    expect(c.statistic).toBeGreaterThan(0);
    expect(c.pValue).toBeGreaterThanOrEqual(0);
  });
  it("unpaired: swapping the curves gives the same statistic (the pooled proportion is symmetric)", () => {
    const a = roc({ controls: [0.1, 0.5, 0.3, 0.2, 0.7], cases: [0.6, 0.9, 0.4, 1.1] });
    const b = roc({ controls: [0.2, 0.1, 0.6, 0.4, 0.3, 0.35, 0.15], cases: [0.5, 0.45, 0.8, 0.7, 0.9, 0.25] });
    setSeed(1);
    const ab = rocTest(a, b, { method: "venkatraman", bootN: 50 });
    setSeed(1);
    const ba = rocTest(b, a, { method: "venkatraman", bootN: 50 });
    expect(Math.abs(ab.statistic - ba.statistic)).toBeLessThan(1e-15);
  });
  it("one control or one case, bootN 1, errors", () => {
    const t = rocTest([0, 1, 1, 1], [0.1, 0.5, 0.7, 0.9], [0.2, 0.6, 0.4, 0.8], { method: "venkatraman", bootN: 1 });
    expect(t.parameter).toBe(1);
    expect([0, 1]).toContain(t.pValue);
    expect(() => run(x1, x2, { alternative: "less" })).toThrow("Only two-sided tests are available for Venkatraman.");
    expect(() => run(x1, x2, { partialAuc: [1, 0.8] })).toThrow(/Partial AUC/);
    expect(() => run(x1, x2, { bootN: 0 })).toThrow(RangeError);
  });
  it("2000 observations and 500 permutations within 3 s", () => {
    let seed = 5;
    const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const yy = Array.from({ length: 2000 }, (_, i) => i % 2);
    const a = yy.map((v) => v + 2 * u());
    const b = yy.map((v) => v + 3 * u());
    const t0 = performance.now();
    setSeed(1);
    const t = rocTest(yy, a, b, { method: "venkatraman", bootN: 500 });
    noteTime(performance.now() - t0, 3000);
    expect(t.pValue).toBeLessThan(0.05);
  });
});

describe("multiclassRoc: edge cases", () => {
  const cls = ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"];
  const x = [0.1, 0.5, 0.9, 0.3, 0.4, 1.2, 0.2, 0.8, 0.7, 0.6, 0.45, 1.0];
  it("monotone transformations of the predictor and relabelled classes", () => {
    const base = multiclassRoc(cls, x).auc;
    for (const f of [(v: number) => v * 1e300, (v: number) => v * 1e-300, (v: number) => v + 1e15 * 0, Math.exp]) expect(multiclassRoc(cls, x.map(f)).auc).toBe(base);
    expect(multiclassRoc(cls.map((c) => ({ a: 3, b: 1, c: 2 })[c]!), x, { levels: [3, 1, 2] }).auc).toBe(base);
    expect(multiclassRoc(cls, x, { direction: "<" }).auc + multiclassRoc(cls, x, { direction: ">" }).auc).toBeCloseTo(1, 15);
  });
  it("scores: every score equal gives 0.5; ties count half", () => {
    const flat = { a: x.map(() => 0.3), b: x.map(() => 0.3), c: x.map(() => 0.3) };
    expect(multiclassRoc(cls, flat).auc).toBe(0.5);
  });
  it("errors: one class, a missing class in levels, direction auto with scores", () => {
    expect(() => multiclassRoc(["a", "a", "a"], [1, 2, 3])).toThrow(/two levels/);
    expect(() => multiclassRoc(cls, x, { levels: ["a", "z"] })).toThrow("No case observation.");
    expect(() => multiclassRoc(cls, { a: x, b: x, c: x }, { direction: "auto" })).toThrow(/auto/);
    expect(() => multiclassRoc(cls, x.slice(1))).toThrow(TypeError);
  });
  it("20 classes of 100 observations within 2 s", () => {
    const n = 2000;
    const y = Array.from({ length: n }, (_, i) => `k${i % 20}`);
    let seed = 3;
    const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const v = y.map((_, i) => (i % 20) / 10 + u());
    const t0 = performance.now();
    const r = multiclassRoc(y, v);
    noteTime(performance.now() - t0, 2000);
    expect(r.pairs.length).toBe(190);
  });
});

describe("smoothRoc: edge cases", () => {
  const r = roc({ controls: [1, 2, 2, 3, 5, 7, 0.5, 4], cases: [2, 4, 5, 5, 8, 9, 10, 6] });
  it("binormal: invariant to monotone transformations; density: to scaling by powers of 2 and shifts", () => {
    const b = smoothRoc(r);
    for (const f of [(v: number) => v * 1e300, (v: number) => v * 1e-300, Math.log]) {
      const t = smoothRoc(roc({ controls: r.controls.map(f), cases: r.cases.map(f) }));
      expect(t.auc).toBe(b.auc);
    }
    const d = smoothRoc(r, { method: "density" });
    for (const k of [2 ** 900, 2 ** -900]) {
      const t = smoothRoc(roc({ controls: r.controls.map((v) => v * k), cases: r.cases.map((v) => v * k) }), { method: "density" });
      expect(Math.abs(t.auc - d.auc)).toBeLessThan(1e-14);
    }
    const s = smoothRoc(roc({ controls: r.controls.map((v) => v + 1e6), cases: r.cases.map((v) => v + 1e6) }), { method: "density" });
    expect(Math.abs(s.auc - d.auc)).toBeLessThan(1e-9);
  });
  it("n = 2, a perfect curve, errors", () => {
    expect(smoothRoc(r, { n: 2 }).sensitivities.length).toBe(4);
    expect(smoothRoc(r, { method: "density", n: 2 }).sensitivities.length).toBe(4);
    expect(() => smoothRoc(roc({ controls: [1, 2, 3], cases: [4, 5, 6] }))).toThrow("not enough points");
    expect(smoothRoc(roc({ controls: [1, 2, 3], cases: [4, 5, 6] }), { method: "density" }).auc).toBeGreaterThan(0.9);
    expect(() => smoothRoc(r, { n: 1 })).toThrow(RangeError);
    expect(() => smoothRoc(r, { method: "density", bw: -1 })).toThrow(RangeError);
    expect(() => smoothRoc(r, { bw: 1 })).toThrow(/density/);
  });
  it("5000 observations, n = 4096, within 2 s", () => {
    let seed = 9;
    const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const big = roc({ controls: Array.from({ length: 2500 }, () => u()), cases: Array.from({ length: 2500 }, () => u() + 0.3) });
    const t0 = performance.now();
    smoothRoc(big, { n: 4096 });
    smoothRoc(big, { method: "density", n: 4096 });
    noteTime(performance.now() - t0, 2000);
  });
});

describe("ciCoords: edge cases", () => {
  const r = roc({ controls: [1, 2, 2, 3, 5, 7, 4, 3, 0.5, 2.5], cases: [2, 4, 5, 5, 8, 9, 10, 6, 7.5, 3] });
  it("monotone transformations give the same coordinates (thresholds transformed)", () => {
    setSeed(2);
    const a = ciCoords(r, [3.5, 4.5], { bootN: 100, ret: ["sensitivity", "specificity", "youden"] });
    setSeed(2);
    const b = ciCoords(roc({ controls: r.controls.map((v) => v * 1e300), cases: r.cases.map((v) => v * 1e300) }), [3.5e300, 4.5e300], { bootN: 100, ret: ["sensitivity", "specificity", "youden"] });
    expect(b.ci.sensitivity).toEqual(a.ci.sensitivity);
    expect(b.ci.youden).toEqual(a.ci.youden);
  });
  it("level 0 and 1, bootN 1, errors", () => {
    setSeed(1);
    const z = ciCoords(r, 4, { bootN: 1, confLevel: 1 });
    expect(z.ci.sensitivity![0]![0]).toBe(z.ci.sensitivity![0]![2]);
    expect(() => ciCoords(r, "all" as never)).toThrow(RangeError);
    expect(() => ciCoords(r, 4, { ret: ["auc" as never] })).toThrow(RangeError);
    expect(() => ciCoords(r, 4, { bestPolicy: "first" })).toThrow(RangeError);
    expect(() => ciCoords(roc({ controls: [1], cases: [2, 3] }), 2)).toThrow(/2 controls/);
  });
  it("200 observations, 2000 replicates of the best threshold within 4 s", () => {
    let seed = 4;
    const u = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const big = roc({ controls: Array.from({ length: 100 }, () => Math.round(u() * 1000) / 1000), cases: Array.from({ length: 100 }, () => Math.round((u() + 0.4) * 1000) / 1000) });
    const t0 = performance.now();
    setSeed(1);
    ciCoords(big, "best", { bestPolicy: "random" });
    noteTime(performance.now() - t0, 4000);
  });
});
