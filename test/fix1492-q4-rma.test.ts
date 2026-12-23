import { describe, expect, it } from "vitest";
import { confintRmaMv, predictRma, profileRmaMv, rma, rmaGlmm, rmaMv } from "../src/entries/tests.js";

// 1.49.2, findings M3, M5, M8 and M9 of experiments/review4/round2/meta.md

/** The restricted log-likelihood of an intercept alone, up to a constant, from the covariance matrix */
function restricted(y: readonly number[], M: number[][]): number {
  const k = y.length, a = M.map((r, i) => [...r, 1, y[i]!]);
  let logdet = 0;
  for (let c = 0; c < k; c++) { logdet += Math.log(a[c]![c]!); for (let r = c + 1; r < k; r++) { const f = a[r]![c]! / a[c]![c]!; for (let j = c; j < k + 2; j++) a[r]![j]! -= f * a[c]![j]!; } }
  // a = L^-1 [M 1 y] with the pivots on the diagonal: u'M^-1 v = sum of u_i v_i / pivot_i
  const dot = (p: number, q: number): number => a.reduce((s, r, i) => s + (r[p]! * r[q]!) / r[i]!, 0);
  const w = dot(k, k), wy = dot(k, k + 1);
  return -0.5 * (logdet + Math.log(w) + dot(k + 1, k + 1) - (wy * wy) / w + (k - 1) * Math.log(2 * Math.PI)) + 0.5 * Math.log(k);
}

describe("profileRmaMv and confintRmaMv look for the highest maximum at each value (M3)", () => {
  const y = [0.89, -1.62, -0.51, 0.95, -0.34, -0.39, -3.63, -1.27, -1.93, -0.45, -1.51, 0.13], v = [0.18, 0.096, 0.041, 0.34, 0.041, 5.6, 5.7, 0.013, 7, 0.04, 0.25, 0.24];
  const id = [0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6], inn = [2, 1, 2, 2, 1, 2, 1, 2, 1, 2, 1, 2];
  const own = (t: number): number => {
    let best = -Infinity;
    for (let i = 0; i <= 400; i++) {
      const r = -1 + i / 200;
      best = Math.max(best, restricted(y, y.map((_, a) => y.map((_v, b) => (a === b ? v[a]! : 0) + (id[a] === id[b] ? (inn[a] === inn[b] ? t : t * r) : 0)))));
    }
    return best;
  };
  const fit = rmaMv(y, v, { random: "~ inn | id", struct: "CS", data: { id, inn } }), cut = fit["fit.stats"].REML.ll - 1.920729410347;
  it("the profile", () => {
    const at = [0.4, 2, 2.8186, 3.4];
    profileRmaMv(fit, { tau2: 1, steps: at }).ll.forEach((ll, i) => { expect(ll).toBeGreaterThan(own(at[i]!) - 1e-8); expect(ll).toBeLessThan(own(at[i]!) + 2e-4); });
  });
  it("the limits", () => {
    const { "ci.lb": lb, "ci.ub": ub } = confintRmaMv(fit, { tau2: 1 }).random[0]!;
    expect(ub).toBeCloseTo(3.3147, 3);
    for (const x of [lb, ub]) expect(Math.abs(own(x) - cut)).toBeLessThan(2e-4);
    for (let t = lb * 1.01; t < ub; t *= 1.15) expect(own(t)).toBeGreaterThan(cut);
    for (let t = ub * 1.02; t < 40; t *= 1.3) expect(own(t)).toBeLessThan(cut);
  });
});

describe("rma: the highest maximum in every unit (M5)", () => {
  const y = [0.907, 1.123, -0.693, -6.535, -1.595, 0.443, -0.633, -0.382, 1.814], v = [0.358, 6.96, 0.0229, 13.8, 1.28, 0.26, 0.141, 0.000223, 0.529];
  it("ML and REML", () => {
    for (const method of ["ML", "REML"] as const) {
      const at = (s: number) => { const f = rma(y.map((z) => z * s), v.map((z) => z * s * s), { method }); return [f.tau2 / s / s, f.beta.rows[0]![0]! / s, [f.se].flat()[0]! / s]; };
      const one = at(1);
      if (method === "ML") expect(one[0]).toBe(0);
      for (const s of [1e-6, 1e-3, 1e4, 1e6, 1e9]) at(s).forEach((z, i) => expect(Math.abs(z - one[i]!)).toBeLessThan(1e-4 * Math.max(Math.abs(one[i]!), 0.01)));
    }
  });
});

describe("powers of a year or a day are kept where doubles determine them (M8)", () => {
  const u = [0.31, 0.77, 0.12, 0.93, 0.45, 0.58, 0.05, 0.69, 0.26, 0.84, 0.4, 0.63];
  const v = u.map((z) => 0.02 + 0.05 * z);
  const powers = (x: number[], degree: number): number[][] => x.map((a) => Array.from({ length: degree }, (_, d) => a ** (d + 1)));
  for (const [origin, degree, x] of [
    [2000, 3, [-2, -1, 0, 1, 2, -2, 0, 1, 2, -1, 0, 2]], [2000, 4, [-15, -12, -9, -7, -3, 0, 2, 5, 8, 10, 13, 15]], [45000, 3, [-14, -11, -9, -6, -3, 0, 2, 5, 7, 10, 13, 15]],
  ] as const) it(`degree ${degree} at ${origin}`, () => {
    const y = x.map((a, i) => 0.05 * a + u[i]! - 0.5);
    const at = (o: number) => rma(y, v, { mods: powers(x.map((a) => a + o), degree) });
    const far = at(origin), near = at(0);
    expect(far.p).toBe(degree + 1);
    expect(far.warnings).toEqual([]);
    const p = predictRma(far, { newmods: powers([origin + 1], degree) }), q = predictRma(near, { newmods: powers([1], degree) });
    expect(Math.abs(([p.pred].flat()[0]!) - [q.pred].flat()[0]!)).toBeLessThan(2e-5);
    expect(Math.abs(far.QM / near.QM - 1)).toBeLessThan(1e-5);
    const id = x.map((_, i) => i), mv = rmaMv(y, v, { mods: powers(x.map((a) => a + origin), degree), random: "~ 1 | id", data: { id } });
    expect(Math.abs(mv.beta[degree]! / near.beta.rows[degree]![0]! - 1)).toBeLessThan(1e-4);
  });
  it("a column that the others determine is still dropped", () => {
    const x = [1998, 2001, 2003, 2004, 2008, 2011, 2016, 2019, 2020, 2022, 2023, 2024];
    for (const c of [x.map((a) => 32 + 1.8 * a), x.map((a) => (a - 2000) / 365.25), x.map((a, i) => 0.1 * a + 0.7 * u[i]!)]) {
      const f = rma(u, v, { mods: x.map((a, i) => [a, u[i]!, c[i]!]) });
      expect(f.p).toBe(3);
      expect(f.warnings).toContain("Redundant predictors dropped from the model.");
    }
  });
  it("rmaGlmm, which fits in the columns themselves, keeps its rule", () => {
    const x = [-2, -1, 0, 1, 2, -2, 0].map((a) => a + 2000);
    const f = rmaGlmm({ measure: "PLO", xi: [3, 5, 4, 6, 7, 2, 5], ni: [20, 20, 20, 20, 20, 20, 20], mods: powers(x, 4), method: "EE" });
    expect(f.p).toBe(4);
  });
});

describe("rmaMv DIAG: a maximum with one level without variance (M9)", () => {
  it("is found", () => {
    const y = [-0.213, -0.105, 2.171, 1.804, 0.431, 0.079, 2.141, 1.438, 0.616], v = [0.105, 0.102, 0.0803, 0.106, 0.0765, 0.0784, 0.236, 0.0587, 0.0929];
    const f = rmaMv(y, v, { method: "ML", random: "~ inn | id", struct: "DIAG", data: { id: [0, 0, 1, 1, 2, 2, 3, 3, 3], inn: [1, 3, 1, 2, 1, 3, 1, 2, 3] } });
    // (the review's own likelihood by Nelder-Mead from nine starts; it was -11.02505)
    expect(f["fit.stats"].ML.ll).toBeGreaterThan(-10.975465);
    expect(f.tau2[1]).toBeCloseTo(0, 6);
  });
});
