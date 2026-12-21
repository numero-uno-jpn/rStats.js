// glmnb142-edge5.ts: thetaMl (the search for every local maximum, rewritten after edge3 and edge4) against a brute-force
// search on a fine grid, for random means and responses; and glmNb against the best of the fits started from a grid
// of initTheta and the Poisson fit. Log: experiments/glmnb142-log.md, section 4.
import { digamma } from "../src/entries/special.js";
import { glm } from "../src/entries/tests.js";
import { glmNb, thetaMl } from "../src/entries/regression.js";

let a = 31415;
const unif = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 + 1 / 8589934592; };
const score = (y: number[], mu: number[], t: number) => y.reduce((s, v, i) => s + digamma(v + t) - digamma(t) + Math.log(t) + 1 - Math.log(t + mu[i]!) - (v + t) / (mu[i]! + t), 0);
// log NB - log Poisson, by sums (y small integers)
const gain = (y: number[], mu: number[], t: number) => { let s = 0; for (let i = 0; i < y.length; i++) { for (let k = 0; k < y[i]!; k++) s += Math.log1p(k / t); s += mu[i]! - (t + y[i]!) * Math.log1p(mu[i]! / t); } return s; };
const grid: number[] = [];
for (let e = -6; e <= 8.0001; e += 0.01) grid.push(10 ** e);
function brute(y: number[], mu: number[]): number {
  const sc = grid.map((t) => score(y, mu, t));
  const tol = 1e-11 * y.length;
  let best = Infinity, bestGain = 0;
  for (let k = 1; k < sc.length; k++) {
    if (sc[k - 1]! > tol && sc[k]! < -tol) {
      // bisection on log theta
      let [lo, hi] = [Math.log(grid[k - 1]!), Math.log(grid[k]!)];
      for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (score(y, mu, Math.exp(m)) > 0) lo = m; else hi = m; }
      const t = Math.exp((lo + hi) / 2), g = gain(y, mu, t);
      if (g > bestGain) [best, bestGain] = [t, g];
    }
  }
  return best;
}
const counts: Record<string, number> = {};
let shown = 0;
for (let trial = 0; trial < 150000; trial++) {
  const n = 3 + Math.floor(unif() * 10);
  const y: number[] = [], mu: number[] = [];
  for (let i = 0; i < n; i++) { const m = 10 ** (unif() * 3 - 1.5); mu.push(m); y.push(Math.floor(unif() * unif() * 3 * (m + 1) + unif() * 1.2)); }
  if (!y.some((v) => v > 0)) continue;
  const b = brute(y, mu), r = thetaMl(y, mu).theta;
  const same = b === r || Math.abs(b - r) <= 1e-6 * b;
  // a root beyond the brute-force grid, or one that the grid's tolerance leaves out
  const far = !same && ((r > 1e7 && b === Infinity) || (b > 1e7 && r === Infinity));
  const key = same ? (b === Infinity ? "same: limit" : "same: inner") : far ? "far root (beyond the grid)" : "DIFFERENT";
  counts[key] = (counts[key] ?? 0) + 1;
  if (key === "DIFFERENT" && shown++ < 8) console.log(key, JSON.stringify({ y, mu, brute: b, thetaMl: r, gains: [b, r].map((t) => (t < Infinity ? gain(y, mu, t) : 0)) }));
}
console.log("fixed means", counts);

// glmNb: the best of many starts
const c2: Record<string, number> = {};
shown = 0;
for (let trial = 0; trial < 6000; trial++) {
  const n = 4 + Math.floor(unif() * 9);
  const slope = unif() * 1.2, x = Array.from({ length: n }, (_, i) => i - n / 2);
  const kind = Math.floor(unif() * 3);
  const y = x.map((v) => { const m = Math.exp(0.5 + slope * v); return kind === 0 ? Math.round(m + (unif() - 0.5) * 2 * Math.sqrt(m) * unif() * 2) : kind === 1 ? Math.floor(m * 2 * unif() + unif()) : Math.round(m) + (unif() < 0.15 ? 1 + Math.floor(unif() * 3) : 0); }).map((v) => Math.max(0, v));
  if (y.filter((v) => v > 0).length < 3) continue;
  let f;
  try { const p = glm(x, y, { family: "poisson" }); if (!p.converged || p.warnings.length > 0) continue; f = glmNb(x, y); } catch { continue; }
  if (f.warnings.some((w) => /separated|did not converge|alternation/.test(w))) continue;
  let best = { theta: Infinity, ll: 2 * f.rank - glm(x, y, { family: "poisson", epsilon: 1e-13, maxit: 200 }).aic };
  for (const init of [0.01, 0.1, 0.5, 2, 8, 30, 120, 1000]) {
    try { const g = glmNb(x, y, { initTheta: init }); if (g.converged && g.twoLogLik > best.ll + 1e-9) best = { theta: g.theta, ll: g.twoLogLik }; } catch { /* a start that fails */ }
  }
  const same = Math.abs(f.twoLogLik - best.ll) <= 1e-7 * Math.max(1, Math.abs(best.ll));
  const key = same ? (f.theta === Infinity ? "same: limit" : "same: inner") : f.twoLogLik > best.ll ? "glmNb above the starts" : "BELOW the best start";
  c2[key] = (c2[key] ?? 0) + 1;
  if (key !== "same: limit" && key !== "same: inner" && shown++ < 8) console.log(key, JSON.stringify({ y, x, glmNb: [f.theta, f.twoLogLik], best }));
}
console.log("glmNb", c2);
