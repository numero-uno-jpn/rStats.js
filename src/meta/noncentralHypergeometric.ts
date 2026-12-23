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
 * The mode of g(b) = log P(X = x | eta + b) - b^2 / (2 t2), which is concave, by Newton's steps; where they do not settle
 * (the variance of X falls off away from its middle, so that a full step can overshoot and come back for ever), by
 * Newton's steps kept in a bracket. The score of the density is x - E(X), so the mode lies between t2 (x - hi) and
 * t2 (x - lo).
 */
function modeOfIntegrand(m: TableMargins, eta: number, t2: number): number {
  const at = (b: number): { g1: number; step: number } => {
    const d = logDensity(m, eta + b), g1 = d.d1 - b / t2;
    return { g1, step: g1 / (d.d2 - 1 / t2) };
  };
  let b = 0, step = Infinity;
  for (let it = 0; it < 100; it++) {
    ({ step } = at(b));
    b -= step;
    if (Math.abs(step) <= 1e-14 * Math.max(1, Math.abs(b))) return b;
  }
  // (steps that go to and fro at the level of rounding have settled too)
  if (Math.abs(step) <= 1e-10 * Math.max(1, Math.abs(b))) return b;
  let lo = t2 * (m.x - m.hi), hi = t2 * (m.x - m.lo);
  b = (lo + hi) / 2;
  for (let it = 0; it < 2000; it++) {
    const { g1, step: s } = at(b);
    if (g1 > 0) lo = b;
    else if (g1 < 0) hi = b;
    else return b;
    // a step that leaves the bracket, or does not halve the last one, is replaced by its middle
    let next = b - s;
    if (!(next > lo && next < hi) || Math.abs(s) > 0.5 * Math.abs(step)) next = lo + (hi - lo) / 2;
    step = next - b;
    b = next;
    if (Math.abs(step) <= 1e-14 * Math.max(1, Math.abs(b))) break;
  }
  return b;
}

/**
 * log of the integral over b ~ N(0, tau2) of P(X = x | log odds ratio eta + b), by adaptive Gauss-Hermite quadrature
 * centred at the mode of the integrand with its curvature (with 40 nodes to about 1e-13 up to tau = 1, 1e-7 at 2 and
 * only 1e-2 at 16, where the integrand is a normal density cut off on one side: {@link logIntegratedWide}). At tau = 0
 * it is the density itself.
 */
export function logIntegrated(m: TableMargins, eta: number, tau: number, nodes = 40): number {
  if (tau === 0) return logDensity(m, eta).ll;
  const t2 = tau * tau;
  const b = modeOfIntegrand(m, eta, t2);
  const curv = -(logDensity(m, eta + b).d2 - 1 / t2);
  const s = Math.sqrt(2 / curv);
  const { x, w } = gaussHermite(nodes);
  let mx = -Infinity;
  const vals = x.map((xi) => { const u = b + s * xi; const v = logDensity(m, eta + u).ll - (u * u) / (2 * t2) + xi * xi; if (v > mx) mx = v; return v; });
  let sum = 0;
  vals.forEach((v, i) => { sum += w[i]! * Math.exp(v - mx); });
  return mx + Math.log(sum) + Math.log(s) - 0.5 * Math.log(2 * Math.PI * t2);
}

/**
 * The same integral by the trapezoid rule, exact to rounding for every tau. The generating polynomial of the
 * hypergeometric distribution has real roots only, so the density is analytic in b up to pi off the real axis, and the
 * error of the rule falls off as exp(-2 pi d / h) for a strip of half-width d: a step h of 0.4, or half a
 * standard deviation of the integrand at its mode where that is less, is enough. The terms are added from the mode
 * outwards until they no longer count (the integrand is log-concave).
 */
export function logIntegratedWide(m: TableMargins, eta: number, tau: number): number {
  if (tau === 0) return logDensity(m, eta).ll;
  const t2 = tau * tau;
  const b = modeOfIntegrand(m, eta, t2);
  const g = (u: number): number => logDensity(m, eta + u).ll - (u * u) / (2 * t2);
  const h = Math.min(0.4, 0.5 / Math.sqrt(1 / t2 - logDensity(m, eta + b).d2));
  const top = g(b);
  let sum = 1;
  for (const side of [-1, 1])
    for (let i = 1; ; i++) {
      const term = Math.exp(g(b + side * i * h) - top);
      sum += term;
      if (!(term > 1e-18)) break;
    }
  return top + Math.log(sum) + Math.log(h) - 0.5 * Math.log(2 * Math.PI * t2);
}
