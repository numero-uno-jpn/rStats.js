import { describe, expect, it } from "vitest";
import { rmaGlmm } from "../src/meta/rmaGlmm.js";
import { coordinatesOf, direction } from "../src/meta/conditionalMaximum.js";
import { logDensity, logIntegrated, tableMargins, wideIntegral, type TableMargins } from "../src/meta/noncentralHypergeometric.js";
import { noteTime } from "./helpers/timing.js";

// 1.49.2, findings M1, M2, M4 and M7 of experiments/review4/round2/meta.md

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The integral by the trapezoid rule in the standardised random effect, with a step far below the width of the density */
function integral(m: TableMargins, eta: number, tau: number): number {
  const n = 2 * Math.ceil((12 * tau) / 0.02 + 600), step = 24 / n;
  let s = 0;
  for (let i = 0; i <= n; i++) { const z = -12 + i * step; s += Math.exp(logDensity(m, eta + tau * z).ll - 0.5 * z * z); }
  return Math.log((s * step) / Math.sqrt(2 * Math.PI));
}

describe("rmaGlmm CM.EL: the integral over wide random effects", () => {
  it("agrees with a fine trapezoid rule, tables inside and at the ends of their range", () => {
    for (const [a, b, c, d] of [[3, 7, 5, 9], [0, 10, 4, 6], [10, 0, 4, 6], [1, 49, 0, 50], [120, 180, 60, 240], [0, 300, 200, 100]] as const) {
      const m = tableMargins(a, b, c, d), f = wideIntegral(m);
      for (const tau of [0.8, 3, 7.9, 8.1, 40]) for (const eta of [-3 * tau, -1, 2, 2 * tau]) {
        expect(Math.abs(f.logLik(eta, tau) - integral(m, eta, tau))).toBeLessThan(1e-10);
      }
    }
    expect(wideIntegral(tableMargins(3, 7, 5, 9)).logLik(0.5, 0.5)).toBeCloseTo(logIntegrated(tableMargins(3, 7, 5, 9), 0.5, 0.5), 11);
  });
});

describe("rmaGlmm CM.EL without a finite maximum", () => {
  const rare = { measure: "OR", model: "CM.EL", ai: [1, 0, 2, 0, 1], n1i: [50, 60, 40, 80, 50], ci: [0, 1, 0, 1, 0], n2i: [50, 60, 40, 80, 50] } as const;
  it("is an error where the likelihood rises to its supremum at tau = Inf (M1)", () => {
    const from = performance.now();
    expect(() => rmaGlmm(rare)).toThrow(/no finite maximum/);
    noteTime(performance.now() - from, 3000);
    // the reason: with tau large and mu / tau = qnorm(0.6), the log-likelihood tends to 3 log 0.6 + 2 log 0.4 from below
    const T = rare.ai.map((a, i) => tableMargins(a, rare.n1i[i]! - a, rare.ci[i]!, rare.n2i[i]! - rare.ci[i]!));
    const at = (tau: number): number => T.reduce((s, t) => s + wideIntegral(t).logLik(0.2533471031357997 * tau, tau), 0);
    const supremum = 3 * Math.log(0.6) + 2 * Math.log(0.4);
    expect(at(1e5)).toBeGreaterThan(at(100));
    expect(at(1e5)).toBeLessThan(supremum);
    expect(at(1e5)).toBeCloseTo(supremum, 4);
    // equal effects have a maximum
    expect(rmaGlmm({ ...rare, method: "EE" }).beta[0]).toBeGreaterThan(0);
  });
  it("fits tables all at an end whose likelihood exceeds that supremum", () => {
    // 0 of 1 against 1 of 1000 is likely at any odds ratio near 1, and so is 1 of 1000 against 0 of 1
    const f = rmaGlmm({ measure: "OR", model: "CM.EL", ai: [0, 1, 0, 1], n1i: [1, 1000, 1, 900], ci: [1, 0, 1, 0], n2i: [1000, 1, 800, 1] });
    expect(f.tau2).toBeLessThan(1e-10);
    expect(f["fit.stats"].ll).toBeGreaterThan(-0.01);
    // a finite tau: not below a grid of the likelihood written out
    const tables = (d: { ai: number[]; n1i: number[]; ci: number[]; n2i: number[] }): TableMargins[] => d.ai.map((a, i) => tableMargins(a, d.n1i[i]! - a, d.ci[i]!, d.n2i[i]! - d.ci[i]!));
    const d = { ai: [0, 1, 0, 3], n1i: [1, 300, 3, 9], ci: [1, 0, 3, 0], n2i: [300, 1, 9, 3] }, T = tables(d);
    const g = rmaGlmm({ measure: "OR", model: "CM.EL", ...d });
    let best = -Infinity;
    for (let tau = 1.5; tau < 4; tau += 0.25) for (let c = -1; c <= 1; c += 0.25) best = Math.max(best, T.reduce((s, t) => s + integral(t, c * tau, tau), 0));
    expect(best).toBeGreaterThan(4 * Math.log(0.5) + 0.5);
    expect(g["fit.stats"].ll).toBeGreaterThan(best - 1e-9);
    expect(g["fit.stats"].ll).toBeLessThan(best + 0.01);
    // a maximum at tau = 122, only 0.004 above the supremum for tau -> Inf
    const h = { ai: [0, 1, 0, 60], n1i: [1, 1000, 1, 60], ci: [1, 0, 60, 0], n2i: [1000, 1, 60, 60] };
    const f2 = rmaGlmm({ measure: "OR", model: "CM.EL", ...h });
    expect(f2["fit.stats"].ll).toBeGreaterThan(4 * Math.log(0.5) + 0.003);
    expect(tables(h).reduce((s, t) => s + integral(t, f2.beta[0]!, Math.sqrt(f2.tau2)), 0)).toBeCloseTo(f2["fit.stats"].ll, 8);
  }, 60000);
  it("is an error where moderators separate tables at an end from tables at one value (M7)", () => {
    const d = { measure: "OR", model: "CM.EL", ai: [12, 7, 8, 2, 2], n1i: [20, 20, 20, 20, 20], ci: [6, 5, 5, 0, 0], n2i: [20, 20, 20, 20, 20] } as const;
    for (const method of ["EE", "ML"] as const) for (const origin of [0, 2000, 2019])
      expect(() => rmaGlmm({ ...d, method, mods: [2019, 2019, 2019, 2008, 2005].map((v) => v - origin) })).toThrow(/separate/);
    // a table at the other end on the same side, or a table inside its range at another year: a finite slope
    expect(rmaGlmm({ ...d, method: "EE", ci: [6, 5, 5, 0, 1], mods: [2019, 2019, 2019, 2008, 2005] }).se.every(Number.isFinite)).toBe(true);
    expect(rmaGlmm({ ...d, method: "EE", ai: [12, 7, 8, 2, 0], ci: [6, 5, 5, 0, 2], mods: [2019, 2019, 2019, 2008, 2005] }).se.every(Number.isFinite)).toBe(true);
  });
  it("decides on the separation as an enumeration of the extreme directions does", () => {
    const u = rng(5), int = (n: number): number => Math.floor(u() * n);
    let separated = 0;
    const table = [tableMargins(0, 5, 2, 3), tableMargins(2, 3, 2, 3), tableMargins(2, 3, 0, 5)];
    for (let q = 0; q < 1500; q++) {
      const k = 4 + int(5), three = q % 2 === 1;
      const X = Array.from({ length: k }, () => [1, int(4), ...(three ? [int(3)] : [])]), ends = X.map(() => (u() < 0.25 ? 0 : u() < 0.5 ? -1 : 1));
      const c = coordinatesOf(X);
      if (c.deficient) continue;
      // the cone of directions is generated by its edges, on which p - 1 of the tables' rows vanish
      const edges: number[][] = [];
      if (three) for (const a of X) for (const b of X) edges.push([a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!]);
      else for (const a of X) edges.push([a[1]!, -1], [-a[1]!, 1]);
      const truth = edges.some((d) => {
        const v = X.map((r) => r.reduce((s, x, j) => s + x * d[j]!, 0));
        return v.some((z) => z !== 0) && v.every((z, i) => (ends[i] === 0 ? z === 0 : z * ends[i]! >= 0));
      });
      if (truth) separated++;
      expect(direction(ends.map((e) => table[e + 1]!), c.q, false)).toBe(truth ? "separated" : undefined);
    }
    expect(separated).toBeGreaterThan(200);
  });
});

describe("rmaGlmm CM.EL: QE.Wld (M4)", () => {
  it("does not depend on the origin or unit of a moderator that is constant on the tables with a weight", () => {
    const d = { measure: "OR", model: "CM.EL", method: "EE", ai: [10, 8, 7, 2, 0], n1i: [20, 20, 20, 20, 20], ci: [9, 11, 11, 0, 2], n2i: [20, 20, 20, 20, 20] } as const;
    // the weighted sum of squares of the three conditional estimates about their weighted mean (w2.mjs of the review)
    for (const f of [(v: number) => v, (v: number) => v - 1990, (v: number) => v - 2000, (v: number) => (v - 1998) * 365.25, (v: number) => v / 1000])
      expect(rmaGlmm({ ...d, mods: [1998, 1998, 1998, 2000, 2016].map(f) })["QE.Wld"]).toBeCloseTo(1.382910319274, 10);
  });
  it("nor for a year and its square, here and in the unconditional model", () => {
    const d = { measure: "OR", ai: [10, 8, 7, 5, 9, 12, 6], n1i: Array(7).fill(30), ci: [9, 11, 11, 3, 7, 5, 9], n2i: Array(7).fill(30) } as const;
    for (const model of ["CM.EL", "UM.FS"] as const) {
      const at = (o: number): number => rmaGlmm({ ...d, model, method: "EE", mods: [1998, 2001, 2003, 2004, 2008, 2011, 2016].map((v) => [v - o, (v - o) ** 2]) })["QE.Wld"];
      expect(Math.abs(at(0) / at(2005) - 1)).toBeLessThan(1e-8);
    }
  });
});
