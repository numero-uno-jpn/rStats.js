// W3 batch 2, UNRESOLVED-meta-4: case 18's REML fit without intercept, and the restricted log-likelihood by hand
import { rma } from "../../../src/entries/tests.js";
const yi = [0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372];
const vi = [0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723];
const x = [-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7];
for (const intercept of [false, true]) {
  const f = rma(yi, vi, { mods: x, intercept } as never);
  console.log("intercept", intercept, "tau2", f.tau2);
}
// REML log-likelihood without intercept: -1/2 [sum log(v + t) + log(sum x^2/(v+t)) + sum e^2/(v+t)] - (k - p)/2 log(2 pi)
const reml = (t: number, X: number[][]) => {
  const w = vi.map((v) => 1 / (v + t));
  const p = X[0]!.length;
  const A = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => X.reduce((s, r, i) => s + w[i]! * r[a]! * r[b]!, 0)));
  const r = Array.from({ length: p }, (_, a) => X.reduce((s, row, i) => s + w[i]! * row[a]! * yi[i]!, 0));
  // p = 1 or 2
  let beta: number[], det: number;
  if (p === 1) { beta = [r[0]! / A[0]![0]!]; det = A[0]![0]!; }
  else { det = A[0]![0]! * A[1]![1]! - A[0]![1]! ** 2; beta = [(A[1]![1]! * r[0]! - A[0]![1]! * r[1]!) / det, (A[0]![0]! * r[1]! - A[0]![1]! * r[0]!) / det]; }
  const rss = X.reduce((s, row, i) => s + w[i]! * (yi[i]! - row.reduce((q, v, j) => q + v * beta[j]!, 0)) ** 2, 0);
  return -0.5 * ((yi.length - p) * Math.log(2 * Math.PI) - w.reduce((s, v) => s + Math.log(v), 0) + Math.log(det) + rss);
};
const X0 = x.map((v) => [v]);
for (const t of [1500, 1716.3368947316703, 1800, 1879.6665776276088, 2000]) console.log(t, "REML ll (no intercept)", reml(t, X0));
// with the -1/2 log det(X'X) constant metafor may add
const xx = x.reduce((s, v) => s + v * v, 0);
console.log("1/2 log(sum x^2)", 0.5 * Math.log(xx));
// the maximum of the REML log-likelihood for other designs (a golden-section search on [100, 5000])
const argmax = (X: number[][]) => {
  let a = 100, b = 5000;
  for (let i = 0; i < 200; i++) { const c = b - (b - a) / 1.618033988749895, d = a + (b - a) / 1.618033988749895; if (reml(c, X) > reml(d, X)) b = d; else a = c; }
  return (a + b) / 2;
};
const mx = x.reduce((s, v) => s + v, 0) / x.length;
const sx = Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) / (x.length - 1));
console.log("argmax x", argmax(X0), "centred", argmax(x.map((v) => [v - mx])), "standardised", argmax(x.map((v) => [(v - mx) / sx])), "1 + x", argmax(x.map((v) => [1, v])));
// ML
const ml = (t: number) => { const w = vi.map((v) => 1 / (v + t)); const b = x.reduce((s, v, i) => s + w[i]! * v * yi[i]!, 0) / x.reduce((s, v, i) => s + w[i]! * v * v, 0); return -0.5 * (vi.length * Math.log(2 * Math.PI) - w.reduce((s, v) => s + Math.log(v), 0) + yi.reduce((s, y, i) => s + w[i]! * (y - b * x[i]!) ** 2, 0)); };
let a = 100, b = 5000; for (let i = 0; i < 200; i++) { const c = b - (b - a) / 1.618033988749895, d = a + (b - a) / 1.618033988749895; if (ml(c) > ml(d)) b = d; else a = c; }
console.log("ML argmax", (a + b) / 2);
