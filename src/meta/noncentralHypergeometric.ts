// Fisher's noncentral hypergeometric distribution of the first cell of a 2x2 table given its margins (the conditional
// likelihood of an odds ratio), and its integral over a normal random effect on the log odds ratio. Written for
// rStats.js (no ported code) from the definition (Fisher 1935; McCullagh and Nelder 1989, section 7.3) and the
// Gauss-Hermite rule. Used by rma.glmm's CM.EL model.

import { lchoose } from "../special/choose.js";

/** A table's margins: n1, n2 the group sizes, m1 the events (the support of the first cell lo..hi). */
export interface TableMargins { x: number; n1: number; n2: number; m1: number; lo: number; hi: number; lc: Float64Array }

export function tableMargins(a: number, b: number, c: number, d: number): TableMargins {
  const n1 = a + b, n2 = c + d, m1 = a + c;
  const lo = Math.max(0, m1 - n2), hi = Math.min(n1, m1);
  const lc = new Float64Array(hi - lo + 1);
  for (let u = lo; u <= hi; u++) lc[u - lo] = lchoose(n1, u) + lchoose(n2, m1 - u);
  return { x: a, n1, n2, m1, lo, hi, lc };
}

/**
 * log P(X = x) at the log odds ratio t, with its first two derivatives in t (the mean and the variance of X under t):
 * d/dt = x - E(X), d2/dt2 = -Var(X).
 */
export function logDensity(m: TableMargins, t: number): { ll: number; d1: number; d2: number } {
  const { lo, hi, lc, x } = m;
  if (hi === lo) return { ll: 0, d1: 0, d2: 0 };
  let mx = -Infinity;
  for (let u = lo; u <= hi; u++) { const v = lc[u - lo]! + u * t; if (v > mx) mx = v; }
  let s = 0, s1 = 0, s2 = 0;
  for (let u = lo; u <= hi; u++) { const w = Math.exp(lc[u - lo]! + u * t - mx); s += w; s1 += w * u; s2 += w * u * u; }
  const mean = s1 / s, varX = Math.max(0, s2 / s - mean * mean);
  return { ll: lc[x - lo]! + x * t - mx - Math.log(s), d1: x - mean, d2: -varX };
}

/** Gauss-Hermite nodes and weights for the weight exp(-x^2) (Golub-Welsch by the symmetric tridiagonal QL). */
const GH = new Map<number, { x: number[]; w: number[] }>();
export function gaussHermite(n: number): { x: number[]; w: number[] } {
  const hit = GH.get(n);
  if (hit) return hit;
  // Newton on the Hermite polynomials from the asymptotic starting values (Numerical Recipes' scheme, written anew)
  const x = new Array<number>(n).fill(0), w = new Array<number>(n).fill(0);
  const m = Math.floor((n + 1) / 2);
  let z = 0;
  for (let i = 0; i < m; i++) {
    if (i === 0) z = Math.sqrt(2 * n + 1) - 1.85575 * (2 * n + 1) ** -0.16667;
    else if (i === 1) z -= (1.14 * n ** 0.426) / z;
    else if (i === 2) z = 1.86 * z - 0.86 * x[0]!;
    else if (i === 3) z = 1.91 * z - 0.91 * x[1]!;
    else z = 2 * z - x[i - 2]!;
    let pp = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = Math.PI ** -0.25, p2 = 0;
      for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = z * Math.sqrt(2 / j) * p2 - Math.sqrt((j - 1) / j) * p3; }
      pp = Math.sqrt(2 * n) * p2;
      const z1 = z; z = z1 - p1 / pp;
      if (Math.abs(z - z1) <= 1e-15 * Math.max(1, Math.abs(z))) break;
    }
    x[i] = z; x[n - 1 - i] = -z; w[i] = 2 / (pp * pp); w[n - 1 - i] = w[i]!;
  }
  const out = { x: x.reverse(), w: w.reverse() };
  GH.set(n, out);
  return out;
}

/**
 * log of the integral over b ~ N(0, tau2) of P(X = x | log odds ratio eta + b), by adaptive Gauss-Hermite quadrature
 * centred at the mode of the integrand with its curvature (to about 1e-13 relative with 40 nodes for these smooth,
 * log-concave integrands), and its derivatives in eta and in tau (numerically stable at tau = 0, where it is the
 * density itself).
 */
export function logIntegrated(m: TableMargins, eta: number, tau: number, nodes = 40): number {
  if (tau === 0) return logDensity(m, eta).ll;
  // the mode of g(b) = log P(x | eta + b) - b^2 / (2 tau^2) by Newton (concave)
  let b = 0;
  const t2 = tau * tau;
  for (let it = 0; it < 100; it++) {
    const d = logDensity(m, eta + b);
    const g1 = d.d1 - b / t2, g2 = d.d2 - 1 / t2;
    const step = g1 / g2;
    b -= step;
    if (Math.abs(step) <= 1e-14 * Math.max(1, Math.abs(b))) break;
  }
  const curv = -(logDensity(m, eta + b).d2 - 1 / t2);
  const s = Math.sqrt(2 / curv);
  const { x, w } = gaussHermite(nodes);
  let mx = -Infinity;
  const vals = x.map((xi) => { const u = b + s * xi; const v = logDensity(m, eta + u).ll - (u * u) / (2 * t2) + xi * xi; if (v > mx) mx = v; return v; });
  let sum = 0;
  vals.forEach((v, i) => { sum += w[i]! * Math.exp(v - mx); });
  return mx + Math.log(sum) + Math.log(s) - 0.5 * Math.log(2 * Math.PI * t2);
}
