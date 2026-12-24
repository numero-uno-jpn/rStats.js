// Whether the conditional likelihood of rma.glmm's CM.EL model has a maximum at finite values, decided from the tables
// and their moderators. Written for rStats.js (no ported code).
//
// The density of a first cell inside its range tends to 0 at both ends of the log odds ratio; that of a first cell at
// an end of its range rises to 1 towards that end. Hence the log-likelihood rises for ever along a direction d of the
// coefficients if x_i'd = 0 for every table inside its range and s_i x_i'd >= 0 (s_i = -1 at the lower end, 1 at the
// upper) for every table at an end, for any variance of the random effects; if there is no such direction, the
// likelihood tends to 0 where the coefficients go to infinity with a bounded tau.
// For tau -> Inf the likelihood tends to 0 too if one table is inside its range. If none is, it tends to the likelihood
// of a probit regression of the ends, prod pnorm(s_i x_i'c) with c = beta / tau, whose maximum S is a supremum that
// is not attained: there is a finite maximum exactly where the likelihood exceeds S somewhere.

import { covarianceOfDesign, designBasis } from "../models/designBasis.js";
import { solveUpper } from "../models/mixedBasis.js";
import { pnorm1 } from "../distributions/normal.js";
import { tableEnd, type TableMargins, type WideIntegral } from "./noncentralHypergeometric.js";

/** The model matrix on an orthogonal basis of its columns, centred beside a column of 1 */
interface Coordinates { q: number[][]; deficient: boolean;
  /** The coefficients of the columns given from those of the basis, and their covariance matrix */
  beta(g: readonly number[]): number[];
  cov(v: readonly (readonly number[])[]): number[][];
}

export function coordinatesOf(X: readonly (readonly number[])[]): Coordinates {
  const icol = X[0]!.findIndex((_, j) => X.every((r) => r[j] === 1));
  // (less the first value, so that a column with one value beside the intercept is exactly 0)
  const ref = X[0]!.map((v, j) => (icol < 0 || j === icol ? 0 : v));
  const scale = X[0]!.map((_, j) => X.reduce((m, r) => Math.max(m, Math.abs(r[j]! - ref[j]!)), 0) || 1);
  const basis = designBasis(X.map((r) => r.map((v, j) => (v - ref[j]!) / scale[j]!)));
  const back = (c: readonly number[]): number[] => {
    const b = c.map((v, j) => v / scale[j]!);
    if (icol >= 0) b[icol]! -= b.reduce((s, v, j) => s + v * ref[j]!, 0);
    return b;
  };
  return {
    q: basis.q,
    deficient: basis.aliased.size > 0,
    beta: (g) => back(solveUpper(basis.r, g)),
    cov: (v) => {
      const half = covarianceOfDesign(basis.r, v).map(back), whole = half.map((_, j) => back(half.map((row) => row[j]!)));
      return whole.map((column, j) => column.map((_, i) => (whole[i]![j]! + whole[j]![i]!) / 2));
    },
  };
}

const inner = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i]!, 0);

/** What of v is left outside the orthonormal rows of a basis */
function outside(basis: readonly (readonly number[])[], v: readonly number[]): number[] {
  let r = v.slice();
  for (let pass = 0; pass < 2; pass++) for (const b of basis) { const c = inner(b, r); r = r.map((z, i) => z - c * b[i]!); }
  return r;
}

/** Rounding of the entries of an orthogonal basis */
const NOTHING = 1e-9;

/**
 * Whether some direction d has a_i'd >= 0 for every row a_i and is not orthogonal to all: by Stiemke's lemma exactly
 * where no weights l_i > 0 give sum l_i a_i = 0. The weights are sought as 1 + m_i with m_i >= 0 by the first phase of the
 * simplex method (Bland's rule).
 */
function halfSpace(rows: readonly (readonly number[])[]): boolean {
  const a = rows.map((r) => { const n = Math.hypot(...r); return r.map((v) => v / n); });
  const m = a.length, d = a[0]!.length;
  // a tableau of d equations: the weights, one artificial variable per equation, the right-hand side
  const t = Array.from({ length: d }, (_, j) => {
    const right = -a.reduce((s, r) => s + r[j]!, 0), sign = right < 0 ? -1 : 1;
    return [...a.map((r) => sign * r[j]!), ...Array.from({ length: d }, (_, l) => (l === j ? 1 : 0)), sign * right];
  });
  const basic = t.map((_, j) => m + j);
  const cost = (j: number): number => t.reduce((s, r, i) => s + (basic[i]! >= m ? r[j]! : 0), 0);
  for (let it = 0; it < 10000; it++) {
    const enter = a.findIndex((_, j) => !basic.includes(j) && cost(j) > NOTHING);
    if (enter < 0) break;
    let leave = -1, least = Infinity;
    t.forEach((r, i) => {
      if (!(r[enter]! > NOTHING)) return;
      const ratio = r[m + d]! / r[enter]!;
      if (ratio < least - 1e-12 || (ratio <= least + 1e-12 && leave >= 0 && basic[i]! < basic[leave]!)) [leave, least] = [i, Math.min(ratio, least)];
    });
    if (leave < 0) break;
    const by = t[leave]![enter]!;
    t[leave] = t[leave]!.map((v) => v / by);
    t.forEach((r, i) => { if (i !== leave && r[enter] !== 0) { const f = r[enter]!; t[i] = r.map((v, j) => v - f * t[leave]![j]!); } });
    basic[leave] = enter;
  }
  return cost(m + d) > NOTHING * m;
}

/**
 * Whether the likelihood rises without end in a direction of the coefficients ("separated"), or does not depend on some
 * direction of them ("undetermined": the tables given all inform about their own odds ratio only)
 */
export function direction(tables: readonly TableMargins[], q: readonly (readonly number[])[], deficient: boolean): "separated" | "undetermined" | undefined {
  if (deficient) return "undetermined";
  const p = q[0]!.length, ends = tables.map(tableEnd);
  // an orthonormal basis of the rows of the tables inside their range, then of its complement
  const inside = q.filter((_, i) => ends[i] === 0).map((r) => r.slice()), span: number[][] = [];
  const largest = inside.reduce((s, r) => Math.max(s, Math.hypot(...r)), 0);
  for (let left = inside; span.length < p && left.length > 0; ) {
    left = left.map((r) => outside(span, r)).filter((r) => Math.hypot(...r) > NOTHING * largest);
    if (left.length === 0) break;
    const best = left.reduce((x, r) => (Math.hypot(...r) > Math.hypot(...x) ? r : x)), n = Math.hypot(...best);
    span.push(best.map((v) => v / n));
  }
  const free: number[][] = [];
  while (span.length + free.length < p) {
    const units = q[0]!.map((_, j) => outside([...span, ...free], q[0]!.map((_v, l) => (l === j ? 1 : 0))));
    const best = units.reduce((x, r) => (Math.hypot(...r) > Math.hypot(...x) ? r : x)), n = Math.hypot(...best);
    free.push(best.map((v) => v / n));
  }
  if (free.length === 0) return undefined;
  const rows = q.flatMap((r, i) => {
    // (a table with one possible value says nothing about any direction)
    const end = ends[i];
    if (end === 0 || end === undefined) return [];
    const a = free.map((f) => end * inner(f, r));
    return Math.hypot(...a) > NOTHING * Math.hypot(...r) ? [a] : [];
  });
  return rows.length === 0 ? "undetermined" : halfSpace(rows) ? "separated" : undefined;
}

/** The maximum over g of sum_i f_i(q_i'g), each f_i concave with the derivatives given, by Newton's steps with halving */
function concaveMaximum(q: readonly (readonly number[])[], start: number[], f: (i: number, u: number) => number, derivatives: (i: number, u: number) => [number, number]): { g: number[]; value: number } {
  const at = (z: readonly number[]): number => q.reduce((s, r, i) => s + f(i, inner(r, z)), 0);
  let g = start, value = at(g);
  for (let it = 0; it < 100; it++) {
    const score = g.map(() => 0), info = g.map(() => g.map(() => 0));
    q.forEach((r, i) => {
      const [d1, d2] = derivatives(i, inner(r, g));
      r.forEach((v, a) => { score[a]! += d1 * v; r.forEach((w, b) => { info[a]![b]! += Math.max(-d2, 1e-12) * v * w; }); });
    });
    const step = solveSymmetric(info, score);
    let next = g, reached = value;
    for (let h = 0, t = 1; h < 50; h++, t /= 2) {
      next = g.map((v, j) => v + t * step[j]!);
      reached = at(next);
      if (reached > value) break;
    }
    if (!(reached > value)) break;
    const small = reached - value <= 1e-14 * Math.abs(value);
    [g, value] = [next, reached];
    if (small) break;
  }
  return { g, value };
}

/** The solution of A x = b, A positive definite (Cholesky) */
function solveSymmetric(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length, L = A.map((r) => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    const s = A[i]![j]! - inner(L[i]!.slice(0, j), L[j]!);
    L[i]![j] = i === j ? Math.sqrt(Math.max(s, Number.MIN_VALUE)) : s / L[j]![j]!;
  }
  const z: number[] = [];
  for (let i = 0; i < n; i++) z.push((b[i]! - inner(z, L[i]!)) / L[i]![i]!);
  for (let i = n - 1; i >= 0; i--) { for (let j = i + 1; j < n; j++) z[i]! -= L[j]![i]! * z[j]!; z[i]! /= L[i]![i]!; }
  return z;
}

/**
 * Tables all at an end of their range (or with one possible value) and not separated: the best point (g, tau) of the likelihood on a grid of tau
 * where it exceeds its supremum for tau -> Inf, so that there is a finite maximum; undefined if there is none.
 * `atZero` is the maximum of the log-likelihood at tau = 0.
 */
export function aboveTheLimit(tables: readonly TableMargins[], allIntegrals: readonly WideIntegral[], rows: readonly (readonly number[])[], atZero: number): { g: number[]; tau: number } | "at 0" | undefined {
  // (the tables with one possible value have a likelihood of 1 everywhere)
  const informs = tables.map((t) => tableEnd(t) !== undefined);
  const ends = tables.map(tableEnd).filter((e) => e !== undefined), integrals = allIntegrals.filter((_, i) => informs[i]), q = rows.filter((_, i) => informs[i]);
  const logPhi = (u: number): number => pnorm1(u, 0, 1, true, true);
  const probit = concaveMaximum(q, q[0]!.map(() => 0), (i, u) => logPhi(ends[i]! * u), (i, u) => {
    const s = ends[i]! * u, ratio = Math.exp(-0.5 * s * s - 0.5 * Math.log(2 * Math.PI) - logPhi(s));
    return [ends[i]! * ratio, -ratio * (ratio + s)];
  });
  const limit = probit.value + 1e-11 * Math.max(1, Math.abs(probit.value));
  let best: { g: number[]; tau: number } | "at 0" | undefined = atZero > limit ? "at 0" : undefined, top = Math.max(limit, atZero);
  let from = probit.g;
  for (let e = 40; e >= -4; e--) {
    const tau = 2 ** (e / 2), d = 1e-3 * Math.max(1, tau);
    const { g, value } = concaveMaximum(q, from.map((v) => v * tau), (i, u) => integrals[i]!.logLik(u, tau), (i, u) => {
      const f = integrals[i]!.logLik, up = f(u + d, tau), down = f(u - d, tau);
      return [(up - down) / (2 * d), (up - 2 * f(u, tau) + down) / (d * d)];
    });
    from = g.map((v) => v / tau);
    if (value > top) [best, top] = [{ g, tau }, value];
  }
  return best;
}
