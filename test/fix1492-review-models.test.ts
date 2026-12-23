// The findings of the independent review of 1.49.2 on the linear and other models (experiments/fix1492/R/log.md)
import { describe, expect, it } from "vitest";
import { polyCoefficients } from "../src/models/emmeans.js";
import { geeglm, geeSummary } from "../src/models/gee.js";
import { glmnet, glmnetPredict } from "../src/models/glmnet.js";
import { lm } from "../src/models/lm.js";
import { nls } from "../src/models/nls.js";
import { polr, polrConfint } from "../src/models/polr.js";
import { rlm } from "../src/models/rlm.js";
import { add1, drop1 } from "../src/models/step.js";
import { pnorm } from "../src/entries/distributions.js";

let state = 11;
const uniform = (): number => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return (state + 0.5) / 2 ** 32;
};
const normal = (): number => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());

describe("review of 1.49.2: models", () => {
  it("A1: SSfpl on falling data keeps A, the asymptote at small x, and scal > 0; SSlogis falls with scal < 0", () => {
    const x = Array.from({ length: 21 }, (_, i) => i / 2);
    const y = x.map((v, i) => 12 + (2 - 12) / (1 + Math.exp((5 - v) / 1.2)) + (i % 2 ? 0.02 : -0.02));
    const c = Object.values(nls("y ~ SSfpl(x, A, B, xmid, scal)", { x, y }).coefficients);
    [12, 2, 5, 1.2].forEach((v, i) => expect(Math.abs(c[i]! - v)).toBeLessThan(0.1));
    // (falling and rising data of any noise from the starting values alone; most falling ones failed)
    for (const [A, B] of [[9, 1], [1, 9]] as const) for (let r = 0; r < 40; r++) {
      const u = Array.from({ length: 13 }, (_, i) => 2 * i);
      const w = u.map((v) => A + (B - A) / (1 + Math.exp((12.3 - v) / 2.2)) + 0.1 * normal());
      const f = Object.values(nls("w ~ SSfpl(u, A, B, xmid, scal)", { u, w }).coefficients);
      expect(Math.abs(f[0]! - A) + Math.abs(f[1]! - B)).toBeLessThan(1);
    }
    const z = x.map((v, i) => 10 / (1 + Math.exp((v - 5) / 1.2)) + (i % 2 ? 0.02 : -0.02));
    expect(Object.values(nls("z ~ SSlogis(x, Asym, xmid, scal)", { x, z }).coefficients)[2]).toBeCloseTo(-1.2, 1);
  });

  it("A2: rlm converges on responses that are mostly 0", () => {
    const f = rlm("y ~ x", { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [0, 2, 0, 0, 0, 5, 0, 0] });
    expect(f.converged).toBe(true);
    Object.values(f.coefficients).forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-12));
    let failed = 0;
    for (let i = 0; i < 100; i++) {
      const x = Array.from({ length: 12 }, normal);
      if (!rlm("y ~ x", { x, y: x.map(() => (uniform() < 0.65 ? 0 : 1 + Math.floor(5 * uniform()))) }).converged) failed++;
    }
    expect(failed).toBeLessThanOrEqual(5);
  });

  it("A3: glmnetPredict's nonzero needs no offset", () => {
    const x = Array.from({ length: 30 }, () => [normal(), normal(), normal()]);
    const y = x.map((r) => 2 * r[0]! + 0.3 * normal());
    const f = glmnet(x, y, { offset: x.map(() => uniform()) });
    expect(glmnetPredict(f, x, { type: "nonzero", s: 0.5 })).toEqual([[1]]);
    expect(() => glmnetPredict(f, x, { s: 0.5 })).toThrow("the fit used an offset");
  });

  it("A4: the F test of an exact fit: Inf for a term it needs, NaN for one that changes nothing", () => {
    const d = { y: [0, 0, 1, 1], g: ["a", "a", "b", "b"], h: ["u", "v", "u", "v"] };
    const F = drop1(lm("y ~ g + h", d), d, { test: "F" }) as unknown as Record<string, unknown>;
    const text = JSON.stringify(F, (_, v: unknown) => (typeof v === "number" && !Number.isFinite(v) ? String(v) : v));
    expect(text).toContain('"Infinity"');
    expect(text).not.toMatch(/"(pValue|statistic)":\[[^\]]*0\.5/);
    expect(() => add1(lm("y ~ h", d), d, { scope: "~ h + g", test: "F" })).not.toThrow();
  });

  it("A5: polynomial contrasts of 23 and more levels are exact integers where these are moderate", () => {
    const binomial = (n: number, r: number): number => Array.from({ length: r }, (_, i) => i).reduce((a, i) => (a * (n - i)) / (i + 1), 1);
    for (const k of [23, 24, 26]) {
      const last = polyCoefficients(k).K[k - 2]!;
      last.forEach((v, i) => expect(Math.abs(v)).toBeCloseTo(binomial(k - 1, i), 6));
    }
    // (the discrete Chebyshev polynomial of degree 4 on 30 points)
    expect(polyCoefficients(30).K[3]!.every(Number.isInteger)).toBe(true);
    for (const k of [23, 26, 30, 40]) {
      const { K } = polyCoefficients(k);
      for (const r of K) expect(Math.abs(r.reduce((a, b) => a + b, 0))).toBeLessThan(1e-9 * Math.max(...r.map(Math.abs)) * k);
    }
  });

  it("A6: the p-values of geeSummary keep the far tail", () => {
    const x = Array.from({ length: 200 }, normal);
    const s = geeSummary(geeglm("y ~ x", { x, y: x.map((v) => v + normal()), id: x.map((_, i) => Math.floor(i / 2)) }, { id: "id" }));
    const [, , wald, p] = s.values[1]!;
    expect(wald).toBeGreaterThan(80);
    expect(p).toBeGreaterThan(0);
    expect(p! / (2 * (pnorm(-Math.sqrt(wald!)) as number))).toBeCloseTo(1, 10);
  });

  it("A7: polrConfint follows the unit of the covariate", () => {
    const x = Array.from({ length: 60 }, normal);
    const y = x.map((v) => { const e = v + normal(); return e < -0.6 ? "a" : e < 0.6 ? "b" : "c"; });
    const at = (k: number): number[] => polrConfint(polr("y ~ x", { x: x.map((v) => v * k), y }, { levels: { y: ["a", "b", "c"] } })).values[0]!.map((v) => v * k);
    const one = at(1);
    expect(one[0]).toBeLessThan(one[1]!);
    for (const k of [1e10, 1e20, 1e-20]) at(k).forEach((v, i) => expect(v / one[i]!).toBeCloseTo(1, 6));
  });
});
