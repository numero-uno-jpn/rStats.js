// A trial of another search for ets, for the models whose one-step means are linear in the initial states: additive or
// multiplicative errors, trend N, A or Ad, season N or A.
//
// Given the smoothing parameters the means are mu = a + W x0 (De Livera, Hyndman and Snyder 2010, working paper 15/09,
// section 3.1, for additive errors; with multiplicative errors the correction g * mu * e is g * (y - mu), the same
// recursion). The states x0 are therefore solved for, by least squares or by Newton's method on n log(sum e^2) +
// 2 sum(log mu), and only alpha, beta, gamma and phi are searched: a grid, then L-BFGS-B from its best local minima.
// The gradient over them is that of the likelihood at fixed x0 (the envelope theorem): a few runs of the filter.
import { optim } from "../../src/optim/optim.ts";
import { admissible, etsFilter, type EtsParameters, type EtsSpec } from "../../src/timeseries/ets.ts";

export interface Trial { par: EtsParameters; lik: number; evals: number; newton: number; ends: number[] }
export interface Settings { alpha: number[]; share: number[]; phi: number[]; keep: number }
export const COARSE: Settings = { alpha: [1e-4, 0.03, 0.12, 0.3, 0.5, 0.7, 0.88, 0.9999], share: [0, 0.1, 0.45, 1], phi: [0.8, 0.9, 0.98], keep: 4 };
/** More small alphas and shares: tops at alpha 0.004 to 0.02 lay between the points of COARSE */
export const FINE: Settings = { alpha: [1e-4, 0.003, 0.015, 0.05, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95, 0.9999], share: [0, 0.02, 0.1, 0.35, 0.7, 1], phi: [0.8, 0.9, 0.98], keep: 6 };
export const DENSE: Settings = { alpha: [1e-4, 0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96, 0.9999], share: [0, 0.03, 0.1, 0.25, 0.5, 0.75, 1], phi: [0.8, 0.85, 0.9, 0.94, 0.98], keep: 12 };
const LO = 1e-4, HI = 0.9999;

/**
 * The same decision as admissible(): with Q(z) = (z - 1)(z - phi) + alpha (z - phi) + phi beta z (without a trend
 * z - 1 + alpha) its polynomial is (z^m - 1) Q(z) + gamma (z - 1)(z - phi), divided by z - 1 with a season.
 */
export function stable(m: number, hasB: boolean, hasS: boolean, al: number, be: number, ga: number, ph: number, p: Float64Array, q: Float64Array): boolean {
  const q0 = hasB ? ph * (1 - al) : al - 1, q1 = hasB ? al - 1 - ph + ph * be : 1, dq = hasB ? 2 : 1;
  let d = dq;
  if (hasS) {
    const N = m + dq; p.fill(0, 0, N + 1);
    p[0]! -= q0; p[1]! -= q1; if (hasB) p[2]! -= 1; p[m]! += q0; p[m + 1]! += q1; if (hasB) p[m + 2]! += 1;
    if (hasB) { p[0]! += ga * ph; p[1]! -= ga * (1 + ph); p[2]! += ga; } else { p[0]! -= ga; p[1]! += ga; }
    let r = p[N]!; for (let k = N - 1; k >= 0; k--) { const v = p[k]!; p[k] = r; r += v; } d = N - 1;
  } else { p[0] = q0; p[1] = q1; if (hasB) p[2] = 1; }
  let f = 1; for (let k = 0; k <= d; k++) { p[k]! *= f; f *= 1 - 1e-10; }
  for (; d > 0; d--) {
    const lead = p[d]!, c0 = p[0]!; if (!(Math.abs(c0) < Math.abs(lead))) return false;
    for (let k = 0; k < d; k++) q[k] = lead * p[k + 1]! - c0 * p[d - k - 1]!;
    const top = q[d - 1]!; for (let k = 0; k < d; k++) p[k] = q[k]! / top;
  }
  return true;
}

export function profileFit(y0: readonly number[], spec: EtsSpec, set: Settings = COARSE): Trial | null {
  const n = y0.length, hasB = spec.trend !== "N", hasS = spec.season !== "N", m = hasS ? spec.m : 1, mult = spec.error === "M";
  const obs = y0.filter((v) => !Number.isNaN(v));
  const scale = Math.max(1e-300, Math.sqrt(obs.reduce((a, v) => a + v * v, 0) / obs.length));
  const y = Float64Array.from(y0, (v) => v / scale), zero = Float64Array.from(y0, (v) => (Number.isNaN(v) ? NaN : 0));
  const k = 1 + (hasB ? 1 : 0) + (hasS ? m - 1 : 0), js = hasB ? 2 : 1;
  const a = new Float64Array(n), W = Array.from({ length: k }, () => new Float64Array(n)), buf = new Float64Array(m), mu = new Float64Array(n), x = new Float64Array(k);
  let evals = 0, newton = 0;
  const sorted = [...y].filter((v) => v === v).sort((p, q) => p - q), middle = sorted[sorted.length >> 1]!, wide = sorted[sorted.length - 1]! > 2 * middle, jump = y.findIndex((v) => v > 2 * middle);
  /** The one-step means of the linear filter from the states x0 */
  const means = (z: Float64Array, th: readonly number[], x0: ArrayLike<number>, out: Float64Array): void => {
    const [al, be, ga, ph] = th as [number, number, number, number];
    let l = x0[0]!, b = hasB ? x0[1]! : 0, head = 0;
    if (hasS) { let sum = 0; for (let i = 0; i < m - 1; i++) { buf[i] = x0[js + i]!; sum += buf[i]!; } buf[m - 1] = -sum; }
    for (let t = 0; t < n; t++) {
      const T = hasB ? l + ph * b : l;
      let old = 0, s = 0;
      if (hasS) { old = head === 0 ? m - 1 : head - 1; s = buf[old]!; }
      const mt = T + s, zt = z[t]!, e = zt === zt ? zt - mt : 0;
      out[t] = mt; l = T + al * e; if (hasB) b = ph * b + be * e;
      if (hasS) { buf[old] = s + ga * e; head = old; }
    }
  };
  const lik = (mm: Float64Array): number => {
    let S = 0, L = 0;
    for (let t = 0; t < n; t++) {
      const v = mm[t]!, z = y[t]!;
      if (mult) { if (!(v > 0)) return Infinity; L += Math.log(v); if (z === z) { const r = (z - v) / v; S += r * r; } }
      else if (z === z) { const r = z - v; S += r * r; }
    }
    return n * Math.log(S) + 2 * L;
  };
  const H = new Float64Array(k * k), g = new Float64Array(k), d = new Float64Array(k), w1 = new Float64Array(n), w2 = new Float64Array(n), D = new Float64Array(k), col = new Float64Array(n);
  /** H d = g by Cholesky after scaling the diagonal to 1; `ridge` where it is not positive definite. false: not solved */
  const solve = (ridge: number): boolean => {
    for (let i = 0; i < k; i++) { const v = H[i * k + i]!; if (!(v > 0) && ridge === 0) return false; D[i] = v > 0 ? 1 / Math.sqrt(v) : 1; }
    const C = new Float64Array(k * k);
    for (let i = 0; i < k; i++) for (let j = 0; j <= i; j++) {
      let v = H[i * k + j]! * D[i]! * D[j]! + (i === j ? ridge : 0);
      for (let q = 0; q < j; q++) v -= C[i * k + q]! * C[j * k + q]!;
      if (i === j) { if (!(v > 1e-13)) return false; C[i * k + i] = Math.sqrt(v); } else C[i * k + j] = v / C[j * k + j]!;
    }
    for (let i = 0; i < k; i++) { let v = g[i]! * D[i]!; for (let q = 0; q < i; q++) v -= C[i * k + q]! * d[q]!; d[i] = v / C[i * k + i]!; }
    for (let i = k - 1; i >= 0; i--) { let v = d[i]!; for (let q = i + 1; q < k; q++) v -= C[q * k + i]! * d[q]!; d[i] = v / C[i * k + i]!; }
    for (let i = 0; i < k; i++) d[i]! *= D[i]!;
    return true;
  };
  /** The normal equations with weights w2 and right-hand side W' w1 */
  const normal = (withH: boolean): void => {
    for (let i = 0; i < k; i++) {
      const wi = W[i]!; let s = 0; for (let t = 0; t < n; t++) s += wi[t]! * w1[t]!; g[i] = s;
      if (withH) for (let t = 0; t < n; t++) col[t] = wi[t]! * w2[t]!;
      if (withH) for (let j = 0; j <= i; j++) { const wj = W[j]!; let v = 0; for (let t = 0; t < n; t++) v += col[t]! * wj[t]!; H[i * k + j] = v; H[j * k + i] = v; }
    }
  };
  const solveAny = (): boolean => { for (const r of [0, 1e-10, 1e-6, 1e-2]) if (solve(r)) return true; return false; };
  const line = (x0: ArrayLike<number>): void => { for (let t = 0; t < n; t++) { let v = a[t]!; for (let j = 0; j < k; j++) v += W[j]![t]! * x0[j]!; mu[t] = v; } };
  const trialMu = new Float64Array(n);
  /** x: the best states at th; returns the objective */
  const states = (th: readonly number[], warm: readonly Float64Array[], iterations: number, several = false): number => {
    evals++;
    const e0 = new Float64Array(k); means(y, th, e0, a);
    for (let j = 0; j < k; j++) { e0.fill(0); e0[j] = 1; means(zero, th, e0, W[j]!); }
    // least squares, with weights 1 / y^2-like for multiplicative errors, and one step of refinement
    const ls = (weight: (t: number) => number): boolean => {
      x.fill(0);
      for (let r = 0; r < 2; r++) {
        line(x);
        for (let t = 0; t < n; t++) { const z = y[t]!, q = z === z ? weight(t) : 0; w1[t] = q === 0 ? 0 : q * (z - mu[t]!); w2[t] = q; }
        normal(r === 0); if (!solveAny()) return false;
        for (let j = 0; j < k; j++) x[j]! += d[j]!;
      }
      line(x); return true;
    };
    if (!mult) { ls(() => 1); return lik(mu); }
    // several: Newton from each start, as with an outlier the states have several tops at the same smoothing parameters
    const starts: { z: Float64Array; v: number }[] = [];
    const consider = (z: Float64Array): void => { line(z); const v = lik(mu); if (v < Infinity) starts.push({ z: z.slice(), v }); };
    for (const z of warm) consider(z);
    if (several || starts.length === 0) {
      if (ls(() => 1)) consider(x);
      if (ls((t) => 1 / Math.max(1e-6, y[t]! * y[t]!))) consider(x);
      // the states that fit the values before the outlier
      if (wide && jump > 0) for (const end of [jump, jump + 1]) if (ls((t) => (t < end ? 1 : 1e-8) / Math.max(1e-6, y[t]! * y[t]!))) consider(x); // and up to it
      if (several || starts.length === 0) for (const lev of wide ? [y.find((v) => v === v)!, middle, 1, 3, 0.05 * middle, 0.002 * middle] : [middle, 3]) { const z = new Float64Array(k); z[0] = lev; consider(z); }
    }
    if (starts.length === 0) return Infinity;
    // several: a few steps from each start, then on from the best three
    if (several) for (const e of starts) { x.set(e.z); line(x); e.v = newtonFrom(e.v, 3); e.z.set(x); }
    starts.sort((p, q) => p.v - q.v); starts.length = Math.min(starts.length, several ? (k <= 2 ? 99 : 3) : 1);
    let top = Infinity; const tx = new Float64Array(k);
    for (const e of starts) { x.set(e.z); line(x); const v = newtonFrom(e.v, iterations); if (v < top) { top = v; tx.set(x); } }
    x.set(tx); line(x);
    return top;
  };
  /** Newton's method from x (its means in mu, its value v); x: where it ends */
  const newtonFrom = (v: number, iterations: number): number => {
    for (let it = 0; it < iterations; it++) {
      newton++;
      let S = 0; for (let t = 0; t < n; t++) { const z = y[t]!; if (z === z) { const r = (z - mu[t]!) / mu[t]!; S += r * r; } }
      const c = (2 * n) / S; const dS = new Float64Array(n), exact = new Float64Array(n);
      for (let t = 0; t < n; t++) {
        const q = 1 / mu[t]!, z = y[t]!, ok = z === z, r = ok ? z * q - 1 : 0, p = ok ? -z * q * q : 0;
        dS[t] = r * p; w1[t] = -(c * r * p + 2 * q); // minus the gradient over mu
        exact[t] = ok ? c * (p * p + 2 * r * z * q * q * q) - 2 * q * q : -2 * q * q; w2[t] = exact[t]!;
      }
      normal(true);
      const u = new Float64Array(k); for (let j = 0; j < k; j++) { let s = 0; for (let t = 0; t < n; t++) s += W[j]![t]! * dS[t]!; u[j] = s; }
      const r1 = (4 * n) / (S * S); for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) H[i * k + j]! -= r1 * u[i]! * u[j]!;
      if (!solve(0)) { // not convex here: the expected information
        for (let t = 0; t < n; t++) { const q = 1 / mu[t]!; w2[t] = (y[t] === y[t] ? c : 0) * q * q + 2 * q * q; }
        const keep = g.slice(); normal(true); g.set(keep); if (!solveAny()) break;
      }
      let slope = 0; for (let j = 0; j < k; j++) slope -= g[j]! * d[j]!;
      if (!(slope < 0)) break;
      let step = 1, moved = false; const nx = new Float64Array(k);
      for (let h = 0; h < 30; h++, step /= 2) {
        for (let j = 0; j < k; j++) nx[j] = x[j]! + step * d[j]!;
        line(nx); trialMu.set(mu); const f = lik(trialMu);
        if (f < v + 1e-4 * step * slope) { moved = v - f > 1e-11 * Math.max(1, Math.abs(v)); v = f; x.set(nx); break; }
      }
      line(x);
      if (!moved) break;
    }
    return v;
  };
  // the search variables: alpha, gamma = LO + v (1 - alpha - LO), phi, and beta = LO + u (its largest value - LO), the
  // smaller of alpha and the limit of the admissible region: a box without walls inside
  const p1 = new Float64Array(m + 3), p2 = new Float64Array(m + 3); let fineLimit = false;
  const largest = (al: number, ga: number, ph: number): number => {
    if (stable(m, hasB, hasS, al, al, ga, ph, p1, p2)) return al;
    let lo = LO, hi = al; if (!stable(m, hasB, hasS, al, lo, ga, ph, p1, p2)) return lo;
    for (let i = fineLimit ? 45 : 10; i > 0; i--) { const c = (lo + hi) / 2; if (stable(m, hasB, hasS, al, c, ga, ph, p1, p2)) lo = c; else hi = c; }
    return Math.max(LO, lo * (1 - 1e-9)); // at the limit itself rounding decides
  };
  const names = ["alpha", ...(hasB ? ["beta"] : []), ...(hasS ? ["gamma"] : []), ...(spec.damped ? ["phi"] : [])];
  const theta = (u: readonly number[]): number[] => {
    const al = u[0]!, ga = hasS ? LO + u[hasB ? 2 : 1]! * Math.max(0, 1 - al - LO) : 0, ph = spec.damped ? u[u.length - 1]! : 1;
    return [al, hasB ? LO + u[1]! * (largest(al, ga, ph) - LO) : 0, ga, ph];
  };
  const lower = names.map((v) => (v === "alpha" ? LO : v === "phi" ? 0.8 : 0)), upper = names.map((v) => (v === "alpha" ? HI : v === "phi" ? 0.98 : 1));
  const levels = names.map((v) => (v === "alpha" ? set.alpha : v === "phi" ? set.phi : set.share));
  const inside = (u: readonly number[]): boolean => { const [al, be, ga, ph] = theta(u); return stable(m, hasB, hasS, al!, be!, ga!, ph!, p1, p2); };
  const size = levels.map((l) => l.length), total = size.reduce((p, q) => p * q, 1), at = (i: number): number[] => { const r: number[] = []; for (const s of size) { r.push(i % s); i = Math.floor(i / s); } return r; };
  const value = new Float64Array(total).fill(Infinity), xs: (Float64Array | null)[] = new Array(total).fill(null);
  // wide: the points of even index first, from several starts; the others from the states of those beside them
  const even = (i: number): boolean => at(i).every((q, j) => names[j] === "phi" || q % 2 === 0);
  for (const first of wide ? [true, false] : [false]) {
    let last: Float64Array | null = null;
    for (let i = 0; i < total; i++) {
      if (wide && even(i) !== first) continue;
      const c = at(i), u = c.map((q, j) => levels[j]![q]!); if (!inside(u)) continue;
      const warm: Float64Array[] = last ? [last] : [];
      if (wide && !first) for (const up of [0, 1]) {
        let stride = 1, o = 0; c.forEach((q, j) => { const e = names[j] === "phi" || q % 2 === 0 ? q : Math.min(size[j]! - 1, q - 1 + 2 * up); o += e * stride; stride *= size[j]!; });
        if (xs[o]) warm.push(xs[o]!);
      }
      const v = states(theta(u), warm, wide ? (k <= 2 ? 25 : 5) : 3, wide && first); if (!Number.isFinite(v)) continue;
      value[i] = v; xs[i] = x.slice(); if (mult) last = xs[i]!;
    }
  }
  fineLimit = true;
  const minima: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!(value[i]! < Infinity)) continue;
    const c = at(i); let stride = 1, low = true;
    for (let j = 0; j < size.length && low; j++) { for (const s of [-1, 1]) if (c[j]! + s >= 0 && c[j]! + s < size[j]! && value[i + s * stride]! < value[i]!) low = false; stride *= size[j]!; }
    if (low) minima.push(i);
  }
  minima.sort((p, q) => value[p]! - value[q]!);
  let best: { u: number[]; x: Float64Array; v: number } | null = null; const ends: number[] = [];
  for (const i of minima.slice(0, set.keep)) {
    let u = at(i).map((q, j) => levels[j]![q]!), warm = xs[i]!, v = value[i]!, bu = u, bx = warm;
    const f = (z: number[]): number => {
      if (!inside(z)) return 1e10;
      const r = states(theta(z), [warm], 30); if (!Number.isFinite(r)) return 1e10;
      if (r < v) { v = r; bu = z.slice(); bx = x.slice(); } return r;
    };
    const m1 = new Float64Array(n);
    const gr = (z: number[]): number[] => {
      states(theta(z), [warm], 30); const x0 = x.slice(); warm = x0;
      return z.map((zi, j) => { const h = 1e-6, p = z.slice(), q = z.slice(); p[j] = zi + h; q[j] = zi - h; means(y, theta(p), x0, m1); const fp = lik(m1); means(y, theta(q), x0, m1); const d2 = (fp - lik(m1)) / (2 * h); return Number.isFinite(d2) ? d2 : 0; });
    };
    for (let round = 0; round < 3; round++) {
      const before = v;
      try { optim(u, f, { method: "L-BFGS-B", gr, lower, upper, control: { factr: 10 } }); } catch { /* the best so far stays */ }
      u = bu; warm = bx; if (!(before - v > 1e-9)) break;
    }
    // Nelder-Mead over the one to four variables where this may be the best: L-BFGS-B stops at the edge where the limit of beta changes
    if (!best || v < best.v + 1) try { optim(u, (z) => (z.every((q, j) => q >= lower[j]! && q <= upper[j]!) ? f(z) : 1e10), { method: "Nelder-Mead", control: { maxit: 60 * u.length, reltol: 1e-10 } }); } catch { /* the best so far stays */ }
    u = bu; ends.push(v); if (!best || v < best.v) best = { u: bu, x: bx, v };
  }
  if (!best) return null;
  if (admissible(spec, ...(theta(best.u) as [number, number, number, number])) === false) return null;
  const [al, be, ga, ph] = theta(best.u), z = best.x;
  const par = { alpha: al!, ...(hasB ? { beta: be! } : {}), ...(hasS ? { gamma: ga! } : {}), ...(spec.damped ? { phi: ph! } : {}), l: z[0]! * scale, ...(hasB ? { b: z[1]! * scale } : {}), ...(hasS ? { s: [...z.slice(js)].map((v) => v * scale) } : {}) };
  return { par, lik: etsFilter(y0, spec, par).lik, evals, newton, ends };
}
