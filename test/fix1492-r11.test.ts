// The review of R10 (experiments/fix1492/R11/log.md)
import { describe, expect, it } from "vitest";
import * as L from "../src/index.js";
import { classIntervals } from "../src/entries/multivariate.js";
import { sobelTest } from "../src/causal/mediationProcedures.js";
import { emmSummary, emmeans } from "../src/models/emmeans.js";
import { clmm } from "../src/models/clmm.js";
import { glm } from "../src/models/glm.js";
import { glmer } from "../src/models/glmer.js";
import { lm } from "../src/models/lm.js";
import { lmer } from "../src/models/lmer.js";
import { survreg } from "../src/models/survreg.js";

const near = (v: readonly unknown[]): unknown[] => v.map((x) => expect.closeTo(x as number, 6));
const means = (g: Parameters<typeof emmSummary>[0]): unknown[] => { const s = emmSummary(g); return s.data[s.columns.find((c) => ["emmean", "rate", "prob", "response"].includes(c))!]!; };

describe("wilcoxTest: the exact interval with infinite observations", () => {
  it("has an infinite end where no finite shift is rejected", () => {
    const r = L.wilcoxTest([-Infinity, 4], [0, 0, 5, 5, 4, 1, 6], { alternative: "greater", confInt: true });
    expect([r.confInt, r.confLevel]).toEqual([[-Infinity, Infinity], 1]);
    const q = L.wilcoxTest([-Infinity, 1, 2, 5, 3, 6, 3], [4, 4, 3], { alternative: "greater", confInt: true });
    expect(q.confInt).toEqual([-3, Infinity]);
    expect(q.confLevel).toBeCloseTo(0.95, 10);
  });
  it("is the inverse of the test at every finite shift", () => {
    let s = 3;
    const u = () => (s = (s * 48271) % 2147483647) / 2147483647, int = (a: number, b: number): number => a + Math.floor((b - a + 1) * u());
    for (let r = 0; r < 200; r++) {
      const draw = (n: number): number[] => Array.from({ length: n }, () => (u() < 0.15 ? (u() < 0.5 ? Infinity : -Infinity) : int(0, 6)));
      const x = draw(int(3, 7)), y = draw(int(3, 7)), level = 0.9;
      if ([Infinity, -Infinity].some((v) => x.includes(v) && y.includes(v))) continue;
      const [lo, hi] = L.wilcoxTest(x, y, { exact: true, confInt: true, confLevel: level }).confInt!;
      let least = Infinity, most = -Infinity;
      for (let mu = -10; mu <= 10; mu += 0.5) if (L.wilcoxTest(x, y, { exact: true, mu }).pValue > 1 - level + 1e-9) { least = Math.min(least, mu); most = Math.max(most, mu); }
      if (least === -10) expect(lo).toBe(-Infinity);
      else expect(least).toBeGreaterThanOrEqual(lo!);
      if (most === 10) expect(hi).toBe(Infinity);
      else expect(most).toBeLessThanOrEqual(hi!);
      if (Number.isFinite(lo) && least < Infinity) expect(least - lo!).toBeLessThanOrEqual(0.5);
    }
  });
});

describe("emmeans: a row of weight 0 is as no row", () => {
  const d = { y: [3, 5, 4, 6, 8, 7, 9, 2], a: ["p", "q", "p", "q", "p", "q", "p", "q"], x: [1, 2, 3, 4, 5, 6, 7, 50], o: [0.1, 0.3, 0.2, 0.5, 0.4, 0.1, 0.3, 9], w: [1, 1, 1, 1, 1, 1, 1, 0], c: [1, 2, 1, 3, 4, 3, 5, 9] };
  const s = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice(0, 7)])) as typeof d;
  it("in the mean of the offset argument (glm, lmer, glmer)", () => {
    const at = (D: typeof d, offset: string | number[]): unknown[] => means(emmeans(glm("c ~ a + x", D, { family: "poisson", weights: "w", offset }), "a"));
    expect(at(d, "o")).toEqual(near(at(s, "o")));
    expect(at(d, d.o)).toEqual(near(at(s, s.o)));
    const n = 24, g = Array.from({ length: n + 1 }, (_, i) => `g${i % 6}`), a = g.map((_, i) => (i % 2 ? "p" : "q")), o = g.map((_, i) => (i === n ? 40 : (i % 5) / 5)), w = g.map((_, i) => (i === n ? 0 : 1));
    const y = g.map((_, i) => 5 + (i % 2) + Math.sin(i * 7) + (i % 6) / 2), k = y.map((v) => Math.round(v));
    const D = { g, a, o, w, y, k }, E = Object.fromEntries(Object.entries(D).map(([q, v]) => [q, v.slice(0, n)])) as typeof D;
    for (const pick of [(z: typeof D) => "o", (z: typeof D) => z.o]) {
      const [l1, l2] = [D, E].map((z) => means(emmeans(lmer("y ~ a + (1 | g)", z, { weights: "w", offset: pick(z) }), "a")));
      expect(l1).toEqual(near(l2!));
      const [g1, g2] = [D, E].map((z) => means(emmeans(glmer("k ~ a + (1 | g)", z, { family: "poisson", weights: "w", offset: pick(z) }), "a")));
      expect(g1!.map((v, i) => Math.abs((v as number) - (g2![i] as number)) < 1e-4)).toEqual([true, true]);
    }
  });
  it("in counterfactuals, and in a covariate's regression with a level of such rows only", () => {
    expect(means(emmeans(lm("y ~ a + x", d, { weights: "w" }), "a", { counterfactuals: "a" }))).toEqual(near([6, 6]));
    const z = { ...d, a: ["p", "q", "p", "q", "p", "q", "p", "zz"] };
    expect(means(emmeans(lm("y ~ a + x", z, { weights: "w" }), "a", { covReduce: { x: "x ~ a" } }))).toEqual([expect.closeTo(6, 8), expect.closeTo(6, 8), NaN]);
  });
  it("clmm with a missing weight: the rows of the grid are those of the fit", () => {
    const y = ["lo", "mid", "hi", "mid", "lo", "hi", "hi", "mid", "lo", "mid", "hi", "lo", "mid", "hi", "lo", "hi"], x = [0.3, -1.2, 0.8, 1.5, -0.4, 0.1, -0.9, 2.1, 0.6, -1.7, 0.2, 1.1, -0.3, 0.9, -0.6, 1.8];
    const D = { y, x, g: y.map((_, i) => `g${i % 4}`), w: y.map((_, i): number | null => (i === 0 ? null : 1)) }, E = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.slice(1)])) as typeof D;
    const [p, q] = [D, E].map((z) => means(emmeans(clmm("y ~ x + (1 | g)", z, { weights: "w", levels: { y: ["lo", "mid", "hi"] } }), "x")));
    expect(p).toEqual(near(q!));
  });
});

it("sobelTest: a step at one value of the mediator is no line in it", () => {
  const X = [0.3, -1.2, 0.8, 1.5, -0.4, 0.1, -0.9, 2.1, 0.6, -1.7, 0.2, 1.1, -0.3, 0.9, -0.6, 1.8], M = [0.4, -0.8, 0, 1.2, 0, 0.3, -1.1, 1.6, 0, -1.3, 0.7, 0, -0.5, 1.4, 0, 0.9];
  const Y = M.map((v, i) => 0.5 * v + (v === 0 ? 3 : 0) + 0.2 * X[i]! + 0.1 * ((i * 7) % 5)), D = { X, M, Y }, o = { treat: "X", mediator: "M" };
  for (const term of ["I(M == 0)", "factor(M == 0)", "I((M > 0.2) * (M < 0.4))"]) expect(() => sobelTest(lm("M ~ X", D), lm(`Y ~ X + M + ${term}`, D), o), term).toThrow("use mediate");
  // (a line in M: aliased, or in the intercept)
  expect(() => sobelTest(lm("M ~ X", D), lm("Y ~ X + M + I(2 * M + 1)", D), o)).not.toThrow();
});

it("survreg: a stratum without an event has the fit of the other strata where their line allows it", () => {
  const d = { t: [4659000, 1600000, 2164000, 19500000, 2671000, 831100, 11790000, 6886000, 557000, 1828000, 6977000, 13760000, 2034000, 9306000, 6688000], s: [0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0], x: [-0.07, -0.66, -0.66, 3.02, -0.28, -1.57, 0.87, -0.22, -1.09, -0.29, 0.55, 0.99, -0.33, 0.29, -0.38], g: ["a", "b", "b", "a", "b", "b", "a", "b", "b", "a", "b", "b", "a", "b", "b"] };
  const f = survreg("Surv(t, s) ~ x + strata(g)", d, { dist: "loglogistic" });
  // 1.49.1: -103.32, with the warning; the null model's is -104.08
  expect(f.loglik[1]).toBeGreaterThan(-101.2);
  // (the scale of the stratum at its limit, 0 or nearly: the other coefficients are those of the limit)
  expect(f.scale[0]!).not.toBeCloseTo(f.scale[1]!, 3);
});

it("classIntervals, maximum: equal gaps are ties at large origins too", () => {
  expect(classIntervals([1, 4, 6, 9, 10].map((v) => 5e7 + v / 1000), 2, { style: "maximum" }).brks.map((v) => (v - 5e7) * 1000)).toEqual([1, 2.5, 7.5, 10].map((v) => expect.closeTo(v, 3)));
});
