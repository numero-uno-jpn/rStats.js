// 1.49.2, review htest-2: polyserial's Newton start at an inadmissible two-step estimate (F1) and polychor's cell
// probabilities below the absolute accuracy of pbvnorm (F2). Expected values from likelihoods computed here.
import { describe, expect, it } from "vitest";
import { dnorm, pnorm, qnorm } from "../src/distributions/normal.js";
import { polychor, polyserial } from "../src/htest/polycor.js";

/** The maximum of a function of one variable by golden section */
function golden(f: (r: number) => number, lo: number, hi: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 100; i++) {
    const a = hi - g * (hi - lo), b = lo + g * (hi - lo);
    if (f(a) < f(b)) lo = a;
    else hi = b;
  }
  return (lo + hi) / 2;
}

describe("polyserial with an inadmissible two-step estimate and an interior maximum", () => {
  const x = [2, 9, 4, 7, 3, 7, 6, 1, 9, 9], y = [0, 2, 0, 2, 0, 1, 2, 0, 2, 2];
  const mx = x.reduce((s, v) => s + v, 0) / 10;
  const sd = Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) / 9);
  const z = x.map((v) => (v - mx) / sd);
  const cuts = [qnorm(0.4), qnorm(0.5)];
  const logLik = (rho: number): number => {
    const s = Math.sqrt(1 - rho * rho);
    const tau = (m: number, zi: number): number => (m < 0 ? -Infinity : m > 1 ? Infinity : (cuts[m]! - rho * zi) / s);
    return z.reduce((acc, zi, i) => {
      const lo = tau(y[i]! - 1, zi), hi = tau(y[i]!, zi);
      return acc + Math.log(lo > 0 ? pnorm(-lo) - pnorm(-hi) : pnorm(hi) - pnorm(lo));
    }, 0);
  };
  const best = golden(logLik, 0.5, 0.995);
  it("stdErr: the maximum given the two-step thresholds", () => {
    const r = polyserial(x, y, { stdErr: true });
    expect(r.rho).toBeCloseTo(best, 6);
    // the two-step estimate's warning only: the maximum itself is inside the bounds
    expect(r.warnings).toEqual([expect.stringContaining("initial correlation inadmissible")]);
    const h = 1e-4;
    const info = -(logLik(best + h) - 2 * logLik(best) + logLik(best - h)) / (h * h);
    expect(r.var[0]![0]! * info).toBeCloseTo(1, 4);
  });
  it("ML: interior, no lower than the two-step thresholds", () => {
    const r = polyserial(x, y, { ML: true, stdErr: true });
    expect(r.rho).toBeGreaterThan(0.8);
    expect(r.rho).toBeLessThan(0.999);
    expect(r.var.every((row) => row.every(Number.isFinite))).toBe(true);
    expect(r.var[0]![0]!).toBeGreaterThan(0);
  });
});

describe("polychor of a near-perfect table", () => {
  const tab = [[300, 0, 0], [0, 300, 0], [1, 0, 300]];
  const n = 901;
  const rows = [-Infinity, qnorm(300 / n), qnorm(600 / n), Infinity];
  const cols = [-Infinity, qnorm(301 / n), qnorm(601 / n), Infinity];
  /** A cell probability by Simpson's rule over the row variable (relative accuracy, unlike a difference of orthants) */
  const cell = (i: number, j: number, rho: number): number => {
    const s = Math.sqrt(1 - rho * rho);
    const a = Math.max(rows[i]!, -12), b = Math.min(rows[i + 1]!, 12);
    const m = 40000, h = (b - a) / m;
    let t = 0;
    for (let k = 0; k <= m; k++) {
      const u = a + k * h;
      const lo = (cols[j]! - rho * u) / s, hi = (cols[j + 1]! - rho * u) / s;
      t += (k === 0 || k === m ? 1 : k % 2 ? 4 : 2) * dnorm(u) * (lo > 0 ? pnorm(-lo) - pnorm(-hi) : pnorm(hi) - pnorm(lo));
    }
    return (t * h) / 3;
  };
  const logLik = (rho: number): number => tab.reduce((acc, row, i) => acc + row.reduce((s, c, j) => (c ? s + c * Math.log(cell(i, j, rho)) : s), 0), 0);
  const best = golden(logLik, 0.99, 0.999);
  const h = 1e-4;
  const info = -(logLik(best + h) - 2 * logLik(best) + logLik(best - h)) / (h * h);
  it("two-step", () => {
    // (optimize's default tolerance, about 1e-4)
    expect(polychor(tab).rho).toBeCloseTo(best, 4);
  });
  it("stdErr: the maximum and a positive variance", () => {
    const r = polychor(tab, { stdErr: true });
    expect(r.rho).toBeCloseTo(best, 6);
    expect(r.var[0]![0]! * info).toBeCloseTo(1, 3);
  });
  it("ML: a positive variance", () => {
    const r = polychor(tab, { ML: true, stdErr: true });
    expect(r.var[0]![0]!).toBeGreaterThan(0);
    expect(Math.abs(r.rho - best)).toBeLessThan(0.003);
  });
});
