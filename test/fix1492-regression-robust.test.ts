// 1.49.2, block C1: nls, splines, mle, rq (experiments/review2/stage2/models-robust.md and again/models-robust.md)
import { describe, expect, it } from "vitest";
import { nls, nlsAnova } from "../src/models/nls.js";
import { mle, mleConfint, mleProfile } from "../src/models/mle.js";
import { bs, interpSpline, ns, periodicSpline, polySpline, predictSpline } from "../src/models/splines.js";
import { rq, rqAnova, rqSummary } from "../src/models/rq.js";
import { rlm } from "../src/models/rlm.js";

const rel = (a: number, b: number, tol: number) => expect(Math.abs(a / b - 1)).toBeLessThan(tol);

describe("nls", () => {
  const x = [1, 2, 3, 4, 5].map((v) => v * 1e9);
  const y = [1.02, 1.98, 3.01, 3.97, 5.02];
  it("port: a small parameter with a bound is estimated", () => {
    const k = x.reduce((s, v, i) => s + v * y[i]!, 0) / x.reduce((s, v) => s + v * v, 0);
    rel(nls("y ~ k*x", { x, y }, { start: { k: 5e-8 }, algorithm: "port", lower: { k: 0 } }).coefficients.k!, k, 1e-5);
  });
  it("x^b with an x of 0", () => {
    const d = { x: [0, 1, 2, 3, 4, 5, 6], y: [0.1, 2.1, 5.8, 10.2, 16.1, 22.1, 29.6] };
    const all = nls("y ~ a*x^b", d, { start: { a: 1, b: 1.5 } });
    // (the point at 0 adds nothing to either estimate: its model value is 0 for every b > 0)
    const without = nls("y ~ a*x^b", { x: d.x.slice(1), y: d.y.slice(1) }, { start: { a: 1, b: 1.5 } });
    rel(all.coefficients.a!, without.coefficients.a!, 1e-5);
    rel(all.coefficients.b!, without.coefficients.b!, 1e-5);
  });
  it("a logistic with points far from the midpoint", () => {
    const x2 = [0, 100, 200, 498, 499, 500, 501, 502, 800, 1000];
    const y2 = x2.map((v, i) => 10 / (1 + Math.exp((500 - v) / 1.2)) + (i % 2 ? 0.01 : -0.01));
    const f = nls("y ~ a/(1+exp((m-x)/s))", { x: x2, y: y2 }, { start: { a: 10, m: 500, s: 0.7 } });
    rel(f.coefficients.s!, 1.2, 0.05);
  });
  it("nlsAnova refuses another response", () => {
    const d = { x: [1, 2, 3, 4, 5, 6], y: [2, 4.1, 5.9, 8, 10.2, 11.9] };
    const a = nls("y ~ a*x", d, { start: { a: 1 } });
    const b = nls("y ~ a*x+b", { x: d.x, y: d.y.map((v, i) => 3 * v + (i % 2)) }, { start: { a: 1, b: 0 } });
    expect(() => nlsAnova(a, b)).toThrow(/same response/);
  });
});

describe("splines", () => {
  const xs = Array.from({ length: 12 }, (_, i) => -Math.PI + ((i + 1) * Math.PI) / 6);
  const ys = xs.map((v) => Math.sin(v) + 0.3 * Math.cos(2 * v) + 0.01 * v);
  it.each([3, 5])("a periodic spline of order %s without a solution is an error", (ord) => {
    expect(() => periodicSpline(xs, ys, { ord })).toThrow(/singular/);
  });
  it("even orders and odd numbers of points interpolate", () => {
    for (const [n, ord] of [[12, 4], [11, 5], [11, 3]] as const) {
      const s = periodicSpline(xs.slice(0, n), ys.slice(0, n), { ord });
      (predictSpline(s, xs.slice(0, n)) as { y: number[] }).y.forEach((v, i) => expect(Math.abs(v - ys[i]!)).toBeLessThan(1e-9));
    }
  });
  it("polySpline of order above 4 is an error", () => {
    expect(() => polySpline(periodicSpline(xs.slice(0, 11), ys.slice(0, 11), { ord: 5 }))).toThrow(/order above 4/);
  });
  it("bs and ns with no value inside the boundary knots are an error", () => {
    expect(() => bs([1, 2, 3, 4, 5], { df: 5, boundaryKnots: [10, 20] })).toThrow(/boundary knots/);
    expect(() => ns([1, 2, 3, 4, 5], { df: 3, boundaryKnots: [10, 20] })).toThrow(/boundary knots/);
  });
});

describe("mle", () => {
  const z = [4.1, 5.2, 6.3, 4.8, 5.9, 5.1, 4.4, 5.6, 6.1, 4.9];
  const mean = z.reduce((a, b) => a + b, 0) / z.length;
  it.each([1, 1e-9, 1e-12])("confidence limits in any unit (%s)", (s) => {
    const fit = mle((p) => z.reduce((a, v) => a + 0.5 * ((v * s - p.mu!) / (0.7 * s)) ** 2, 0), { start: { mu: 4 * s }, control: { parscale: [s], reltol: 1e-14 } });
    const ci = mleConfint(fit);
    rel(ci.lower[0]!, (mean - (1.959963984540054 * 0.7) / Math.sqrt(10)) * s, 1e-5);
    rel(ci.upper[0]!, (mean + (1.959963984540054 * 0.7) / Math.sqrt(10)) * s, 1e-5);
  });
  it("a profile with parscale keeps each parameter's scale", () => {
    const t = [1, 2, 3, 5, 8, 12, 16, 20, 30, 40];
    const y = t.map((v, i) => 500 * Math.exp(-0.08 * v) + 20 + 3 * Math.sin(5 * i));
    const nll = (p: Record<string, number>) => t.reduce((s, v, i) => s + 0.5 * ((y[i]! - p.a! * Math.exp(-p.k! * v) - p.c!) / 3) ** 2, 0);
    const ci = (parscale: number[]) => mleConfint(mle(nll, { start: { a: 400, k: 0.1, c: 10 }, control: { parscale, reltol: 1e-14, maxit: 2000 }, method: "BFGS" }), { parm: ["k"] });
    const a = ci([1000, 1e-4, 1]);
    // the exact profile: a and c by least squares at each k
    const profile = (k: number) => {
      const e = t.map((v) => Math.exp(-k * v));
      const me = e.reduce((p, q) => p + q, 0) / 10, my = y.reduce((p, q) => p + q, 0) / 10;
      const b = e.reduce((s, v, i) => s + (v - me) * (y[i]! - my), 0) / e.reduce((s, v) => s + (v - me) ** 2, 0);
      return nll({ a: b, k, c: my - b * me });
    };
    let best = Infinity;
    for (let k = 0.07; k < 0.095; k += 1e-6) best = Math.min(best, profile(k));
    for (const limit of [a.lower[0]!, a.upper[0]!]) expect(Math.abs(Math.sqrt(2 * (profile(limit) - best)) - 1.959964)).toBeLessThan(0.02);
  });
  it("a fit that did not converge is not profiled in silence", () => {
    const nll = (p: Record<string, number>) => z.reduce((a, v) => a + Math.log(Math.abs(p.s!)) + 0.5 * ((v - p.mu!) / p.s!) ** 2, 0);
    const fit = mle(nll, { start: { mu: 0, s: 3 }, control: { maxit: 2 } });
    expect(fit.details!.convergence).toBe(1);
    expect(mleConfint(fit).warnings.join()).toMatch(/higher likelihood/);
  });
});

describe("rqAnova", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [2, 4.5, 5.9, 8.1, 9.7, 12.4, 13.8, 16.2] };
  it("rqAnova refuses another response", () => {
    expect(() => rqAnova(rq("y ~ x", d), rq("y ~ 1", { y: d.y.map((v) => v * 2) }))).toThrow(/same response/);
  });
});

describe("rq method br on tied data is the minimum over all vertices", () => {
  /** The smallest check loss over the planes through p rows */
  function minimum(X: number[][], y: number[], tau: number): number {
    const p = X[0]!.length;
    const loss = (b: number[]) => X.reduce((s, row, i) => { const r = y[i]! - row.reduce((a, v, j) => a + v * b[j]!, 0); return s + r * (tau - (r < 0 ? 1 : 0)); }, 0);
    let best = Infinity;
    const walk = (from: number, rows: number[]): void => {
      if (rows.length === p) {
        const M = rows.map((i) => [...X[i]!, y[i]!]);
        for (let c = 0; c < p; c++) {
          let q = c;
          for (let r = c + 1; r < p; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[q]![c]!)) q = r;
          if (Math.abs(M[q]![c]!) < 1e-9) return;
          [M[c], M[q]] = [M[q]!, M[c]!];
          for (let r = 0; r < p; r++) if (r !== c) { const k = M[r]![c]! / M[c]![c]!; for (let t = c; t <= p; t++) M[r]![t]! -= k * M[c]![t]!; }
        }
        best = Math.min(best, loss(M.map((r, i) => r[p]! / r[i]!)));
        return;
      }
      for (let i = from; i < X.length; i++) walk(i + 1, [...rows, i]);
    };
    walk(0, []);
    return best;
  }
  const check = (d: Record<string, number[]>, vars: string[], tau: number) => {
    const X = d.y!.map((_, i) => [1, ...vars.map((v) => d[v]![i]!)]);
    const fit = rq(`y ~ ${vars.join(" + ")}`, d, { tau });
    const rho = X.reduce((s, row, i) => { const r = d.y![i]! - row.reduce((a, v, j) => a + v * (Object.values(fit.coefficients) as number[])[j]!, 0); return s + r * (tau - (r < 0 ? 1 : 0)); }, 0);
    expect(rho).toBeLessThanOrEqual(minimum(X, d.y!, tau) * (1 + 1e-9) + 1e-9);
  };
  it("the reported cases", () => {
    check({ x: [3, 3, 0, 0, 2, 1, 1, 3, 0, 3, 3, 3, 3, 0, 0], y: [9.09, 6.68, 7.81, 0.25, 9.12, 0.29, 8.04, 7.13, 4.5, 1.47, 5.48, 9.42, 6.76, 0.59, 5.75] }, ["x"], 0.1);
    check({ y: [2, 2, 1, 1, 1, 1, 1, 0], x1: [1, 0, 0, 1, 0, 2, 1, 1], x2: [1, 2, 2, 2, 1, 0, 1, 0] }, ["x1", "x2"], 0.25);
  });
  it("Likert-like data sets", () => {
    let seed = 7;
    const next = (k: number) => { seed = (seed * 48271) % 2147483647; return seed % k; };
    for (let t = 0; t < 150; t++) {
      const n = 20;
      const d = { x1: Array.from({ length: n }, () => 1 + next(5)), x2: Array.from({ length: n }, () => next(2)), y: Array.from({ length: n }, () => 1 + next(5)) };
      check(d, ["x1", "x2"], [0.1, 0.25, 0.5][t % 3]!);
    }
  });
});

describe("rqSummary on tied data", () => {
  it.each([
    [{ x: [0, 0, 0, 0, 1, 1, 1, 1], y: [1, 2, 2, 3, 4, 5, 5, 6] }, "x"],
    [{ y: [1, 1, 1, 2, 3, 4, 5, 6], g: ["a", "a", "a", "a", "b", "b", "b", "b"] }, "g"],
  ])("gives rank intervals", (d, v) => {
    for (const c of rqSummary(rq(`y ~ ${v}`, d)).coefficients as { lower?: number; upper?: number; estimate: number }[]) {
      expect(c.lower!).toBeLessThanOrEqual(c.estimate + 1e-9);
      expect(c.upper!).toBeGreaterThanOrEqual(c.estimate - 1e-9);
    }
  });
});

describe("rlm: the size of one value or of all of them does not set the tolerances", () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const e = [0.1, -0.2, 0.15, -0.05, 0.3, -0.25, 0.05, -0.1, 0.2, -0.15, 0.12, -0.07];
  const y = x.map((v, i) => 2 + 3 * v + e[i]!);
  it.each(["huber", "bisquare"] as const)("a rejected value of 1e14 to 1e20 gives the fit of 1e6 (%s)", (psi) => {
    const fit = (V: number) => Object.values(rlm("y ~ x", { x, y: y.map((v, i) => (i === 4 ? V : v)) }, { psi, maxit: 100 }).coefficients) as number[];
    const a = fit(1e6);
    for (const V of [1e14, 1e17, 1e20]) fit(V).forEach((v, i) => rel(v, a[i]!, 1e-3));
  });
  it.each([{}, { method: "MM" as const }])("a response shifted by 1e13 has the same slope (%o)", (options) => {
    const d = x.map((v, i) => 2 + 3 * v + [0, 0.05, -0.05][i % 3]! + (i === 11 ? 4 : 0));
    const slope = (shift: number) => (Object.values(rlm("y ~ x", { x, y: d.map((v) => v + shift) }, options).coefficients) as number[])[1]!;
    expect(Math.abs(slope(1e13) - slope(0))).toBeLessThan(2e-3);
  });
});
