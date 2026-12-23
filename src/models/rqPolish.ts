// The optimality check of a regression quantile found by the simplex, and the rest of the search where it fails.
// The check loss sum_i w_i rho_tau(y_i - x_i b) is a linear program (Koenker and Bassett 1978): a vertex b = X_h^-1 y_h
// (p rows fitted exactly) is a minimum when no edge from it goes down, the subgradient condition. The vertex walk of
// rq.ts works with tolerances in double precision, and on columns that are nearly parallel (a calendar year beside the
// intercept, a product with a covariate far from 0) rounding made it stop where an edge still goes down. Here the
// same conditions are computed in double-double, so that they do not depend on the origin or unit of a column.

import { type DD, ddAdd, ddDiv, ddMul, ddMulNum, ddSub, twoProd } from "../special/dd.js";

const ZERO: DD = [0, 0];

/** x_i b in double-double */
function ddDot(row: readonly number[], b: readonly DD[]): DD {
  let s = ZERO;
  for (let j = 0; j < row.length; j++) s = ddAdd(s, ddMulNum(b[j]!, row[j]!));
  return s;
}

/** The inverse of the rows `basis` of x (Gauss-Jordan with row pivoting), undefined where they are dependent */
function invertRows(x: readonly number[][], basis: readonly number[]): DD[][] | undefined {
  const p = basis.length;
  const m = basis.map((i, r) => [...x[i]!.map((v): DD => [v, 0]), ...Array.from({ length: p }, (_, c): DD => [r === c ? 1 : 0, 0])]);
  for (let k = 0; k < p; k++) {
    let pivot = k;
    for (let i = k + 1; i < p; i++) if (Math.abs(m[i]![k]![0]) > Math.abs(m[pivot]![k]![0])) pivot = i;
    if (m[pivot]![k]![0] === 0) return undefined;
    [m[k], m[pivot]] = [m[pivot]!, m[k]!];
    const d = m[k]![k]!;
    for (let j = k; j < 2 * p; j++) m[k]![j] = ddDiv(m[k]![j]!, d);
    for (let i = 0; i < p; i++) {
      const f = m[i]![k]!;
      if (i === k || f[0] === 0) continue;
      for (let j = k; j < 2 * p; j++) m[i]![j] = ddSub(m[i]![j]!, ddMul(f, m[k]![j]!));
    }
  }
  return m.map((row) => row.slice(p));
}

/** The first p linearly independent rows in the order given */
function independentRows(x: readonly number[][], order: readonly number[]): number[] | undefined {
  const p = x[0]!.length;
  const basis: number[] = [];
  const reduced: { row: DD[]; col: number }[] = [];
  for (const i of order) {
    let row = x[i]!.map((v): DD => [v, 0]);
    for (const e of reduced) {
      const f = row[e.col]!;
      if (f[0] !== 0) row = row.map((v, j) => (j === e.col ? ZERO : ddSub(v, ddMul(f, e.row[j]!))));
    }
    let col = 0;
    for (let j = 1; j < p; j++) if (Math.abs(row[j]![0]) > Math.abs(row[col]![0])) col = j;
    const size = x[i]!.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
    if (!(Math.abs(row[col]![0]) > 1e-12 * size)) continue;
    const pivot = row[col]!;
    reduced.push({ row: row.map((v) => ddDiv(v, pivot)), col });
    basis.push(i);
    if (basis.length === p) return basis;
  }
  return undefined;
}

/** The check loss of b, and the size of the terms x_i b that b's own rounding is relative to */
function lossOf(x: readonly number[][], y: readonly number[], w: readonly number[], tau: number, b: readonly number[]): { loss: number; size: number } {
  const bb = b.map((v): DD => [v, 0]);
  let loss = 0, size = 0;
  for (let i = 0; i < y.length; i++) {
    const r = ddSub([y[i]!, 0], ddDot(x[i]!, bb))[0];
    loss += w[i]! * r * (tau - (r < 0 ? 1 : 0));
    size += w[i]! * x[i]!.reduce((s, v, j) => s + Math.abs(v * b[j]!), 0);
  }
  return { loss, size };
}

/** A minimum found from the vertex next to `start` by the simplex, undefined where it cannot be certified */
export function rqMinimum(x: readonly number[][], y: readonly number[], w: readonly number[], tau: number, start: readonly number[]): number[] | undefined {
  const n = y.length, p = start.length;
  const residual = y.map((v, i) => v - x[i]!.reduce((s, t, j) => s + t * start[j]!, 0));
  const basis = independentRows(x, Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(residual[a]!) - Math.abs(residual[b]!) || a - b));
  if (basis === undefined) return undefined;
  // the side of a row outside the basis: the sign of its residual, kept while the residual is 0 (degenerate vertices)
  const side = residual.map((r): number => (r < 0 ? -1 : 1));
  const inBasis = new Array<boolean>(n).fill(false);
  for (const i of basis) inBasis[i] = true;
  // long steps first; then the smallest indices and one breakpoint a step (Bland), which cannot go round
  const bland = 4 * (n + p), limit = bland + 40 * (n + p);
  for (let iteration = 0; iteration < limit; iteration++) {
    const inverse = invertRows(x, basis);
    if (inverse === undefined) return undefined;
    const beta = inverse.map((row) => row.reduce((s, v, k) => ddAdd(s, ddMulNum(v, y[basis[k]!]!)), ZERO));
    const r = new Array<number>(n).fill(0);
    const g = new Array<DD>(p).fill(ZERO);
    for (let i = 0; i < n; i++) {
      if (inBasis[i]) continue;
      const fitted = ddDot(x[i]!, beta);
      const value = ddSub([y[i]!, 0], fitted)[0];
      if (Math.abs(value) > 1e-26 * (Math.abs(y[i]!) + Math.abs(fitted[0]))) {
        r[i] = value;
        side[i] = value < 0 ? -1 : 1;
      }
      const weight = twoProd(w[i]!, side[i]! > 0 ? tau : tau - 1);
      for (let j = 0; j < p; j++) g[j] = ddAdd(g[j]!, ddMulNum(weight, x[i]![j]!));
    }
    // the edge k moves the fit of row basis[k] by sign * t and no other row of the basis
    const edges: { k: number; sign: number; slope: number }[] = [];
    for (let k = 0; k < p; k++) {
      let d = ZERO;
      for (let j = 0; j < p; j++) d = ddAdd(d, ddMul(g[j]!, inverse[j]![k]!));
      const own = w[basis[k]!]!;
      for (const sign of [1, -1]) {
        const slope = -sign * d[0] + own * (sign > 0 ? 1 - tau : tau);
        if (slope < 0) edges.push({ k, sign, slope });
      }
    }
    if (iteration < bland) edges.sort((a, b) => a.slope - b.slope);
    else edges.sort((a, b) => basis[a.k]! - basis[b.k]!);
    let moved = false;
    for (const { k, sign, slope } of edges) {
      const delta = inverse.map((row) => row[k]!);
      let size = w[basis[k]!]!;
      const breaks: { i: number; t: number; change: number }[] = [];
      for (let i = 0; i < n; i++) {
        if (inBasis[i]) continue;
        const move = sign * ddDot(x[i]!, delta)[0];
        size += w[i]! * Math.abs(move);
        const terms = x[i]!.reduce((s, v, j) => s + Math.abs(v * delta[j]![0]), 0);
        if (side[i]! * move > 1e-24 * terms) breaks.push({ i, t: Math.max(0, r[i]! / move), change: w[i]! * Math.abs(move) });
      }
      // (a slope of rounding size: the loss does not change along this edge)
      if (!(slope < -1e-12 * size) || breaks.length === 0) continue;
      breaks.sort((a, b) => a.t - b.t || a.i - b.i);
      let at = 0;
      if (iteration < bland) {
        let total = slope;
        while (at < breaks.length - 1 && total + breaks[at]!.change < 0) total += breaks[at++]!.change;
      }
      for (let m = 0; m < at; m++) side[breaks[m]!.i] = -side[breaks[m]!.i]!;
      const entering = breaks[at]!.i, leaving = basis[k]!;
      side[leaving] = -sign;
      inBasis[leaving] = false;
      inBasis[entering] = true;
      basis[k] = entering;
      moved = true;
      break;
    }
    if (!moved) return beta.map((v) => v[0]);
  }
  return undefined;
}

/**
 * The coefficients of a smaller check loss than `beta`'s, or undefined where `beta` is a minimum (up to the rounding
 * of its own digits). A minimum that the walk found is so kept as it is, the choice among several optimal vertices
 * included.
 */
export function rqImprove(x: readonly number[][], y: readonly number[], w: readonly number[], tau: number, beta: readonly number[]): number[] | undefined {
  const better = rqMinimum(x, y, w, tau, beta);
  if (better === undefined) return undefined;
  const old = lossOf(x, y, w, tau, beta);
  const found = lossOf(x, y, w, tau, better);
  return found.loss < old.loss - 1e-10 * old.loss - 4 * Number.EPSILON * old.size ? better : undefined;
}
