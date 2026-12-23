// The optimality check of a regression quantile, the rest of the search where it fails, and the limits of the
// rank-score test on tied data.
// The check loss sum_i w_i rho_tau(y_i - x_i b) is a linear program (Koenker and Bassett 1978): a vertex b = X_h^-1 y_h
// (p rows fitted exactly) is a minimum when no edge from it goes down, the subgradient condition. The vertex walk of
// rq.ts works with tolerances in double precision, and on columns that are nearly parallel (a calendar year beside the
// intercept, its square, a product with a covariate far from 0) rounding made it stop where an edge still goes down.
// Here the same conditions are computed in double-double on the design X T, T an invertible matrix that makes the
// columns nearly orthogonal: the loss and the vertices are the same for every such T (b = T g), and a pivot can be told
// from rounding whatever the origin and unit of the columns.

import { type DD, ddAdd, ddDiv, ddMul, ddMulNum, ddSub, twoProd } from "../special/dd.js";
import { solveUpper } from "./mixedBasis.js";
import { designBasis } from "./designBasis.js";

const ZERO: DD = [0, 0];
/** The rounding of a double times this is still taken for rounding (the cells of a product or a square are rounded) */
const CELL_ROUNDING = 16 * Number.EPSILON;

/** The linear program of one design, response and weights at tau, in the coordinates g of b = T g */
export interface CheckLoss {
  y: readonly number[];
  w: readonly number[];
  tau: number;
  /** X T */
  q: DD[][];
  /** The sizes of the terms that add up to the entries of X T: what their rounding is relative to */
  terms: number[][];
  t: number[][];
  /** Whether a column is a combination of the others to the rounding of its cells */
  dependent: boolean;
  /** The least share of a column of X that lies outside the span of the columns before it */
  smallest: number;
}

/** The coordinates of a design: T, X T and the sizes of its terms */
export function rqCoordinates(x: readonly (readonly number[])[]): Pick<CheckLoss, "q" | "terms" | "t" | "smallest" | "dependent"> {
  const p = x[0]!.length;
  const unit = Array.from({ length: p }, (_, j) => {
    const top = x.reduce((m, row) => Math.max(m, Math.abs(row[j]!)), 0);
    return top > 0 ? 2 ** Math.max(-1000, Math.min(1000, -Math.round(Math.log2(top)))) : 1;
  });
  const { r, smallest, aliased } = designBasis(x.map((row) => row.map((v, j) => v * unit[j]!)));
  // T = D R^-1, rounded: any invertible T gives the same program
  const columns = Array.from({ length: p }, (_, k) => solveUpper(r, Array.from({ length: p }, (_, i) => (i === k ? 1 : 0))));
  const t = unit.map((u, j) => columns.map((column) => u * column[j]!));
  const q = x.map((row) => columns.map((_, k) => row.reduce<DD>((s, v, j) => (t[j]![k] === 0 ? s : ddAdd(s, twoProd(v, t[j]![k]!))), ZERO)));
  const terms = x.map((row) => columns.map((_, k) => row.reduce((s, v, j) => s + Math.abs(v * t[j]![k]!), 0)));
  return { q, terms, t, smallest, dependent: aliased.size > 0 };
}

/** A row of the design (of new data) in the coordinates: x T, its large terms cancelled in double-double */
export function coordinateRow({ T }: { T: readonly (readonly number[])[] }, row: readonly number[]): number[] {
  return T.map((_, k) => row.reduce<DD>((s, v, j) => (T[j]![k] === 0 ? s : ddAdd(s, twoProd(v, T[j]![k]!))), ZERO)[0]);
}

/** The double-double value of a sum of products */
function ddDot(row: readonly DD[], b: readonly DD[]): DD {
  let s = ZERO;
  for (let j = 0; j < row.length; j++) s = ddAdd(s, ddMul(row[j]!, b[j]!));
  return s;
}

/** b = T g */
export function fromCoordinates(problem: Pick<CheckLoss, "t">, g: readonly DD[]): DD[] {
  return problem.t.map((row) => row.reduce<DD>((s, v, k) => ddAdd(s, ddMulNum(g[k]!, v)), ZERO));
}

/** The inverse of the rows `basis` of q (Gauss-Jordan with row pivoting), undefined where they are dependent */
function invertRows(q: readonly DD[][], basis: readonly number[]): DD[][] | undefined {
  const p = basis.length;
  const m = basis.map((i, r) => [...q[i]!, ...Array.from({ length: p }, (_, c): DD => [r === c ? 1 : 0, 0])]);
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

/** The first p linearly independent rows in the order given: what is left of a row is above the rounding of its cells */
function independentRows({ q, terms }: CheckLoss, order: readonly number[]): number[] | undefined {
  const p = q[0]!.length;
  const basis: number[] = [];
  const reduced: { row: DD[]; col: number }[] = [];
  for (const i of order) {
    let row = q[i]!.slice();
    for (const e of reduced) {
      const f = row[e.col]!;
      if (f[0] !== 0) row = row.map((v, j) => (j === e.col ? ZERO : ddSub(v, ddMul(f, e.row[j]!))));
    }
    let col = 0;
    for (let j = 1; j < p; j++) if (Math.abs(row[j]![0]) > Math.abs(row[col]![0])) col = j;
    if (!(Math.abs(row[col]![0]) > CELL_ROUNDING * Math.max(...terms[i]!))) continue;
    const pivot = row[col]!;
    reduced.push({ row: row.map((v) => ddDiv(v, pivot)), col });
    basis.push(i);
    if (basis.length === p) return basis;
  }
  return undefined;
}

/** A vertex: its coordinates and the rows it fits exactly */
export interface RqVertex { g: DD[]; basis: number[] }

/** A vertex near `b`: p independent rows of the smallest residuals */
function nearRows(problem: CheckLoss, b: readonly number[], x: readonly (readonly number[])[]): number[] | undefined {
  const residual = problem.y.map((v, i) => Math.abs(v - x[i]!.reduce((s, t, j) => s + t * b[j]!, 0)));
  return independentRows(problem, residual.map((_, i) => i).sort((a, c) => residual[a]! - residual[c]! || a - c));
}

/**
 * The minimum of the check loss less `tilt`'g by the simplex from the vertex of the rows `start`; "unbounded" where
 * the tilt has none, undefined where the search did not end
 */
function walk(problem: CheckLoss, start: readonly number[], tilt?: readonly DD[], response: readonly number[] = problem.y): RqVertex | "unbounded" | undefined {
  const { q, terms, w, tau } = problem;
  const n = response.length, p = start.length;
  const basis = [...start];
  // the side of a row outside the basis: the sign of its residual, kept while the residual is 0 (degenerate vertices)
  const side = new Array<number>(n).fill(1);
  const inBasis = new Array<boolean>(n).fill(false);
  for (const i of basis) inBasis[i] = true;
  // long steps first; then the smallest indices and one breakpoint a step (Bland), which cannot go round
  const bland = 4 * (n + p), limit = bland + 40 * (n + p);
  for (let iteration = 0; iteration < limit; iteration++) {
    const inverse = invertRows(q, basis);
    if (inverse === undefined) return undefined;
    const g = inverse.map((row) => row.reduce<DD>((s, v, k) => ddAdd(s, ddMulNum(v, response[basis[k]!]!)), ZERO));
    const r = new Array<number>(n).fill(0);
    const gradient: DD[] = tilt === undefined ? new Array<DD>(p).fill(ZERO) : [...tilt];
    for (let i = 0; i < n; i++) {
      if (inBasis[i]) continue;
      const value = ddSub([response[i]!, 0], ddDot(q[i]!, g))[0];
      let size = Math.abs(response[i]!);
      for (let j = 0; j < p; j++) size += terms[i]![j]! * Math.abs(g[j]![0]);
      if (Math.abs(value) > 1e-26 * size) {
        r[i] = value;
        side[i] = value < 0 ? -1 : 1;
      }
      const weight = twoProd(w[i]!, side[i]! > 0 ? tau : tau - 1);
      for (let j = 0; j < p; j++) gradient[j] = ddAdd(gradient[j]!, ddMul(weight, q[i]![j]!));
    }
    // the edge k moves the fit of row basis[k] by sign * t and no other row of the basis
    const edges: { k: number; sign: number; slope: number }[] = [];
    for (let k = 0; k < p; k++) {
      let d = ZERO;
      for (let j = 0; j < p; j++) d = ddAdd(d, ddMul(gradient[j]!, inverse[j]![k]!));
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
      if (tilt !== undefined) size += tilt.reduce((s, v, j) => s + Math.abs(v[0] * delta[j]![0]), 0);
      const breaks: { i: number; t: number; change: number }[] = [];
      for (let i = 0; i < n; i++) {
        if (inBasis[i]) continue;
        const move = sign * ddDot(q[i]!, delta)[0];
        size += w[i]! * Math.abs(move);
        let rounding = 0;
        for (let j = 0; j < p; j++) rounding += terms[i]![j]! * Math.abs(delta[j]![0]);
        // (a row that depends on the other rows of the basis but for the rounding of its cells does not move)
        if (side[i]! * move > CELL_ROUNDING * rounding) breaks.push({ i, t: Math.max(0, r[i]! / move), change: w[i]! * Math.abs(move) });
      }
      // (a slope of rounding size: the loss does not change along this edge)
      if (!(slope < -1e-12 * size)) continue;
      if (breaks.length === 0) {
        if (tilt === undefined) continue;
        return "unbounded";
      }
      breaks.sort((a, b) => a.t - b.t || a.i - b.i);
      let at = 0;
      if (iteration < bland) {
        let total = slope;
        while (at < breaks.length - 1 && total + breaks[at]!.change < 0) total += breaks[at++]!.change;
        if (tilt !== undefined && total + breaks[at]!.change < -1e-12 * size) return "unbounded";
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
    if (!moved) return { g, basis };
  }
  return undefined;
}

/**
 * The minimum from the rows `start`. Where the search does not end (it went round vertices of tied rows), it is made
 * on a response without ties, moved by a millionth of its size, and from the vertex found there again on the response
 */
function minimum(problem: CheckLoss, start: readonly number[], tilt?: readonly DD[]): RqVertex | "unbounded" | undefined {
  const direct = walk(problem, start, tilt);
  if (direct !== undefined) return direct;
  const { y } = problem;
  const size = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (const share of [1e-6, 1e-9]) {
    // (the fractional parts of the multiples of the golden ratio: fixed, and no two alike)
    const moved = walk(problem, start, tilt, y.map((v, i) => v + share * size * (((i + 1) * 0.6180339887498949) % 1)));
    if (moved === undefined || moved === "unbounded") continue;
    const found = walk(problem, moved.basis, tilt);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** The check loss of b, and the size of the terms x_i b that b's own rounding is relative to */
function lossOf(x: readonly (readonly number[])[], y: readonly number[], w: readonly number[], tau: number, b: readonly number[]): { loss: number; size: number } {
  let loss = 0, size = 0;
  for (let i = 0; i < y.length; i++) {
    const r = x[i]!.reduce<DD>((s, v, j) => ddSub(s, twoProd(v, b[j]!)), [y[i]!, 0])[0];
    loss += w[i]! * r * (tau - (r < 0 ? 1 : 0));
    size += w[i]! * x[i]!.reduce((s, v, j) => s + Math.abs(v * b[j]!), 0);
  }
  return { loss, size };
}

/** The coefficients of the minimum found from the vertex next to `start`, undefined where none could be certified */
export function rqMinimum(problem: CheckLoss, x: readonly (readonly number[])[], start: readonly number[]): number[] | undefined {
  const rows = nearRows(problem, start, x);
  if (rows === undefined) return undefined;
  const found = minimum(problem, rows);
  return found === undefined || found === "unbounded" ? undefined : fromCoordinates(problem, found.g).map((v) => v[0]);
}

/**
 * The check of the coefficients `beta`: "minimum" up to the rounding of their own digits (they are then kept as they
 * are, the choice among several optimal vertices included), the coefficients of a smaller check loss, or "unknown"
 * where no minimum could be certified. `slack` is a difference in loss that the caller accepts
 */
export function rqImprove(problem: CheckLoss, x: readonly (readonly number[])[], beta: readonly number[], slack = 0): number[] | "minimum" | "unknown" {
  const better = rqMinimum(problem, x, beta);
  if (better === undefined) return "unknown";
  const old = lossOf(x, problem.y, problem.w, problem.tau, beta);
  const found = lossOf(x, problem.y, problem.w, problem.tau, better);
  return found.loss < old.loss - 1e-10 * old.loss - 4 * Number.EPSILON * old.size - slack ? better : "minimum";
}

/**
 * A limit of the inversion of the rank-score test by its definition, for tied data. With V(b) the minimum of the check
 * loss for the coefficient j held at b, a convex function made of straight pieces, the statistic is
 * T(b) = -V'(b) / scale. With b_k the point (a kink of V) where T passes the critical value, from t_(k-1) on the piece
 * that starts at b_(k-1) to t_k on the next, the limit is the interpolation
 * b_(k-1) + (b_k - b_(k-1)) (critical - t_(k-1)) / (t_k - t_(k-1)), and the first piece starts at the estimate.
 * V does not depend on the order of the rows nor on the vertices met, so neither does the limit.
 * b_k is the minimiser of the check loss tilted by the critical slope; the pieces beside it are found by tilting by the
 * slope of a chord until no point lies below the chord. `start` is a vertex of the minimum, `estimate` the coefficient.
 * Undefined where a minimum could not be found.
 */
export function rankLimit(problem: CheckLoss, start: RqVertex, estimate: number, j: number, direction: 1 | -1, criticalSlope: number): number | undefined {
  const { q, y, w, tau, t } = problem;
  const n = y.length;
  // u: the direction-wise distance from the estimate, linear in g; the tilt by a slope s is s u
  const functional = t[j]!.map((v): DD => [direction * v, 0]);
  const tiltBy = (slope: number): DD[] => functional.map((v) => ddMulNum(v, slope));
  const point = (v: RqVertex): { u: number; loss: DD; basis: number[] } => {
    let loss = ZERO;
    for (let i = 0; i < n; i++) {
      const r = v.basis.includes(i) ? ZERO : ddSub([y[i]!, 0], ddDot(q[i]!, v.g));
      loss = ddAdd(loss, ddMul(r, twoProd(w[i]!, r[0] < 0 ? tau - 1 : tau)));
    }
    return { u: ddSub(ddDot(functional, v.g), [direction * estimate, 0])[0], loss, basis: v.basis };
  };
  const least = point(start);
  // the estimate has the least loss, wherever it lies among several minima: that of the vertex, the rounding of the
  // estimate's own digits (an intercept of -4000 for y near 1) left out, or its own
  const span = (y.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * Math.max(...t[j]!.map(Math.abs)) + Math.abs(estimate)) * Number.EPSILON;
  const origin = { ...least, u: Math.abs(least.u) <= 4096 * span ? least.u : 0 };
  const at = minimum(problem, start.basis, tiltBy(criticalSlope));
  if (at === undefined) return undefined;
  if (at === "unbounded") return direction * Infinity;
  const kink = point(at);
  // points nearer than this are one kink that the rounding of the data has split
  const near = 1e-9 * Math.abs(kink.u - origin.u) + 64 * span;
  if (!(kink.u - origin.u > near)) return estimate;
  const slopeOf = (a: { u: number; loss: DD }, b: { u: number; loss: DD }): number => ddSub(b.loss, a.loss)[0] / (b.u - a.u);
  // the piece next to the kink on the side of `from`
  const beside = (from: { u: number; loss: DD; basis: number[] }): { u: number; slope: number } | undefined => {
    let far = from;
    for (let step = 0; step <= n * n; step++) {
      const slope = slopeOf(far, kink);
      const found = minimum(problem, kink.basis, tiltBy(slope));
      if (found === undefined || found === "unbounded") return undefined;
      const next = point(found);
      const below = ddSub(far.loss, next.loss)[0] - slope * (far.u - next.u);
      if (Math.abs(next.u - kink.u) <= near || Math.abs(next.u - far.u) <= near || !(below > 1e-11 * Math.abs(criticalSlope * (kink.u - far.u)))) return { u: far.u, slope };
      far = next;
    }
    return undefined;
  };
  const inner = beside(origin);
  if (inner === undefined) return undefined;
  // a point beyond the kink: the loss with the coefficient held there
  const beyondU = 2 * kink.u - origin.u;
  const held = heldAt(problem, at, functional, beyondU, direction * estimate);
  if (held === undefined) return undefined;
  const outer = beside({ u: beyondU, loss: held, basis: kink.basis });
  if (outer === undefined) return undefined;
  const share = (criticalSlope - inner.slope) / (outer.slope - inner.slope);
  const u = inner.u + (kink.u - inner.u) * Math.max(0, Math.min(1, share));
  return estimate + direction * (u - origin.u);
}

/** V at distance u: the least loss with functional'g - origin = u, the coordinate of its largest entry eliminated */
function heldAt(problem: CheckLoss, from: RqVertex, functional: readonly DD[], u: number, origin: number): DD | undefined {
  const { q, terms, y, w, tau } = problem;
  const n = y.length, p = functional.length;
  let k = 0;
  for (let c = 1; c < p; c++) if (Math.abs(functional[c]![0]) > Math.abs(functional[k]![0])) k = c;
  // g_k = (u + origin - sum_c f_c g_c) / f_k
  const at = ddDiv(ddAdd([origin, 0], [u, 0]), functional[k]!);
  const others = functional.map((_, c) => c).filter((c) => c !== k);
  const ratio = others.map((c) => ddDiv(functional[c]!, functional[k]!));
  const rest = q.map((row) => others.map((c, m) => ddSub(row[c]!, ddMul(ratio[m]!, row[k]!))));
  const response = y.map((v, i) => ddSub([v, 0], ddMul(at, q[i]![k]!))[0]);
  const lossAt = (g: readonly DD[]): DD => {
    let loss = ZERO;
    for (let i = 0; i < n; i++) {
      const r = ddSub([response[i]!, 0], ddDot(rest[i]!, g));
      loss = ddAdd(loss, ddMul(r, twoProd(w[i]!, r[0] < 0 ? tau - 1 : tau)));
    }
    return loss;
  };
  if (p === 1) return lossAt([]);
  const reduced: CheckLoss = { ...problem, q: rest, y: response, terms: terms.map((row) => others.map((c, m) => row[c]! + Math.abs(ratio[m]![0]) * row[k]!)) };
  const rows = independentRows(reduced, [...from.basis, ...y.map((_, i) => i).filter((i) => !from.basis.includes(i))]);
  if (rows === undefined) return undefined;
  const found = minimum(reduced, rows);
  return found === undefined || found === "unbounded" ? undefined : lossAt(found.g);
}

/** The vertex of the minimum that the rows of the smallest residuals of `beta` lead to */
export function rqVertex(problem: CheckLoss, x: readonly (readonly number[])[], beta: readonly number[]): RqVertex | undefined {
  const rows = nearRows(problem, beta, x);
  const found = rows === undefined ? undefined : minimum(problem, rows);
  return found === "unbounded" ? undefined : found;
}
