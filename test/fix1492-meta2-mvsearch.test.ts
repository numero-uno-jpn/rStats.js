import { describe, expect, it } from "vitest";
import { rmaMv } from "../src/meta/rmaMv.js";

// 10 studies with 5 arms: y, v and a moderator from a seeded generator
function data(seed: number) {
  let s = seed;
  const u = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const st: string[] = [], y: number[] = [], v: number[] = [], mod: number[] = [], arm: string[] = [];
  const r = (x: number) => +x.toFixed(4);
  for (let i = 0; i < 10; i++) {
    const a = g(), b = g(), sh = g();
    for (let j = 0; j < 5; j++) {
      const xx = g();
      st.push("s" + i); arm.push("a" + j); u(); u(); u();
      const vv = 0.05 + u() * 0.2, m = u();
      v.push(r(vv)); mod.push(r(m));
      y.push(r(1 + 0.5 * a + 0.6 * b * xx + 0.4 * sh * (j % 2 ? 1 : 0.3) + g() * Math.sqrt(vv) + g() * 0.3 + 0.2 * m));
    }
  }
  return { y, v, data: { st, arm, mod, obs: y.map((_, i) => "o" + i) } };
}

// Cholesky factor, its log determinant and solve, for the check's own REML likelihood
function solve(A: number[][], b: number[]): { x: number[]; logDet: number } {
  const n = A.length, L = A.map((r) => r.map(() => 0));
  for (let j = 0; j < n; j++) for (let i = j; i < n; i++) {
    let s = A[i]![j]!;
    for (let k = 0; k < j; k++) s -= L[i]![k]! * L[j]![k]!;
    L[i]![j] = i === j ? Math.sqrt(s) : s / L[j]![j]!;
  }
  const z = b.slice();
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) z[i]! -= L[i]![k]! * z[k]!; z[i]! /= L[i]![i]!; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) z[i]! -= L[k]![i]! * z[k]!; z[i]! /= L[i]![i]!; }
  return { x: z, logDet: 2 * L.reduce((a, r, i) => a + Math.log(r[i]!), 0) };
}
/** The REML log-likelihood of y = X b + arm effects with covariance G within a study + an effect of each row */
function reml(d: ReturnType<typeof data>, G: number[][], sigma2: number): number {
  const n = d.y.length, X = d.data.mod.map((m) => [1, m]), p = 2;
  const M = d.y.map((_, i) => d.y.map((_, j) => (i === j ? d.v[i]! + sigma2 : 0) + (d.data.st[i] === d.data.st[j] ? G[i % 5]![j % 5]! : 0)));
  const Mx = [0, 1].map((c) => solve(M, X.map((r) => r[c]!)).x), My = solve(M, d.y);
  const XWX = [0, 1].map((a) => [0, 1].map((c) => X.reduce((s, r, i) => s + r[a]! * Mx[c]![i]!, 0)));
  const XWy = [0, 1].map((a) => X.reduce((s, r, i) => s + r[a]! * My.x[i]!, 0));
  const fit = solve(XWX, XWy);
  const XX = solve([0, 1].map((a) => [0, 1].map((c) => X.reduce((s, r) => s + r[a]! * r[c]!, 0))), [0, 0]);
  const q = d.y.reduce((s, v, i) => s + v * My.x[i]!, 0) - XWy.reduce((s, v, a) => s + v * fit.x[a]!, 0);
  return -0.5 * ((n - p) * Math.log(2 * Math.PI) - XX.logDet + My.logDet + fit.logDet + q);
}

describe("rmaMv: the maximum with UN, HCS and HAR", () => {
  const d = data(3);
  // the values the scoring alone stopped at: -55.548 (UN), -66.420 (HCS), -65.866 (HAR)
  for (const [struct, atLeast] of [["UN", -53.32], ["HCS", -65.77], ["HAR", -65.57]] as const) {
    it(struct, () => {
      const f = rmaMv(d.y, d.v, { data: d.data, mods: "~ mod", random: ["~ arm | st", "~ 1 | obs"], struct }) as unknown as
        { "fit.stats": { REML: { ll: number } }; tau2: number[]; rho: number[]; sigma2: number[] };
      const ll = f["fit.stats"].REML.ll;
      expect(ll).toBeGreaterThan(atLeast);
      // UN's correlations by rows of the upper triangle
      const pair = (i: number, j: number): number => (i * 5 - (i * (i + 1)) / 2 + (j - i - 1));
      const corr = (i: number, j: number): number => (i === j ? 1 : struct === "UN" ? f.rho[pair(Math.min(i, j), Math.max(i, j))]!
        : struct === "HCS" ? f.rho[0]! : f.rho[0]! ** Math.abs(i - j));
      const G = f.tau2.map((a, i) => f.tau2.map((b, j) => Math.sqrt(a * b) * corr(i, j)));
      expect(reml(d, G, f.sigma2[0]!)).toBeCloseTo(ll, 7);
    });
  }
});
