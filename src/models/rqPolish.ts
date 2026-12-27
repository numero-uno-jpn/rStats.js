// The optimality check of a regression quantile, the rest of the search where it fails, and the limits of the
// rank-score test on tied data.
// The check loss sum_i w_i rho_tau(y_i - x_i b) is a linear program (Koenker and Bassett 1978): a vertex b = X_h^-1 y_h
// (p rows fitted exactly) is a minimum when no edge from it goes down, the subgradient condition. The vertex walk of
// rq.ts works with tolerances in double precision, and on columns that are nearly parallel (a calendar year beside the
// intercept, its square, a product with a covariate far from 0) rounding made it stop where an edge still goes down.
// Here the same conditions are computed in double-double on the design X T, T an invertible matrix that makes the
// columns nearly orthogonal: the loss and the vertices are the same for every such T (b = T g), and a pivot can be told
// from rounding whatever the origin and unit of the columns.

import { type DD, ddAdd, ddDiv, ddDivNum, ddMul, ddMulNum, ddSub, twoProd } from "../special/dd.js";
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
  const scaled = x.map((row) => row.map((v, j) => v * unit[j]!));
  const { r, smallest: share, aliased } = designBasis(scaled);
  // (where the doubles of that lose a column, the square of a date beside the date, in double-double)
  const closer = aliased.size > 0 ? closeColumns(scaled) : undefined;
  const smallest = closer?.smallest ?? share;
  // T = D R^-1, rounded: any invertible T gives the same program
  const columns = closer?.columns ?? Array.from({ length: p }, (_, k) => solveUpper(r, Array.from({ length: p }, (_, i) => (i === k ? 1 : 0))));
  const t = unit.map((u, j) => columns.map((column) => u * column[j]!));
  const q = x.map((row) => columns.map((_, k) => row.reduce<DD>((s, v, j) => (t[j]![k] === 0 ? s : ddAdd(s, twoProd(v, t[j]![k]!))), ZERO)));
  const terms = x.map((row) => columns.map((_, k) => row.reduce((s, v, j) => s + Math.abs(v * t[j]![k]!), 0)));
  return { q, terms, t, smallest, dependent: aliased.size > 0 && closer === undefined };
}

/**
 * What is left of a column beside the others is that column where it is above this times the rounding of the cells
 * (half a unit in their last place, over the terms of the combination that leaves it): the rounding of a column that is
 * the sum of others is at most 1 of these
 */
const LEFT = 4;

/**
 * The columns of T = R^-1 for a design x = Q R whose columns are too nearly parallel for the products of doubles: x^2 of
 * dates, whose own doubles still hold the square about the dates' middle. Undefined where a column lies in the span of
 * the ones before it to the rounding of the cells
 */
function closeColumns(x: readonly (readonly number[])[]): { columns: number[][]; smallest: number } | undefined {
  const n = x.length, p = x[0]!.length;
  const mean = (a: readonly DD[], b: readonly DD[]): DD => ddDivNum(a.reduce<DD>((s, v, i) => ddAdd(s, ddMul(v, b[i]!)), ZERO), n);
  const size = x[0]!.map((_, j) => Math.sqrt(x.reduce((s, row) => s + row[j]! ** 2, 0) / n));
  const done: { q: DD[]; t: DD[] }[] = [];
  let smallest = 1;
  for (let j = 0; j < p; j++) {
    let q = x.map((row): DD => [row[j]!, 0]);
    let t = x[0]!.map((_, i): DD => [i === j ? 1 : 0, 0]);
    for (let pass = 0; pass < 2; pass++) {
      for (const e of done) {
        const c = mean(e.q, q);
        q = q.map((v, i) => ddSub(v, ddMul(c, e.q[i]!)));
        t = t.map((v, i) => ddSub(v, ddMul(c, e.t[i]!)));
      }
    }
    const left = Math.sqrt(mean(q, q)[0]);
    const terms = t.reduce((m, v, i) => Math.max(m, Math.abs(v[0]) * size[i]!), 0);
    if (!(left > (LEFT * Number.EPSILON * terms) / 2)) return undefined;
    smallest = Math.min(smallest, left / size[j]!);
    done.push({ q: q.map((v) => ddDivNum(v, left)), t: t.map((v) => ddDivNum(v, left)) });
  }
  return { columns: done.map((e) => e.t.map((v) => v[0])), smallest };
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

/** The minimum of the check loss by the simplex from the vertex of the rows `start`, undefined where the search did not end */
function walk(problem: CheckLoss, start: readonly number[], response: readonly number[] = problem.y): RqVertex | undefined {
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
    const gradient = new Array<DD>(p).fill(ZERO);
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
      if (breaks.length === 0) continue;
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
    if (!moved) return { g, basis };
  }
  return undefined;
}

/**
 * The minimum from the rows `start`. Where the search does not end (it went round vertices of tied rows), it is made
 * on a response without ties, moved by a millionth of its size, and from the vertex found there again on the response
 */
function minimum(problem: CheckLoss, start: readonly number[]): RqVertex | undefined {
  const direct = walk(problem, start);
  if (direct !== undefined) return direct;
  const { y } = problem;
  const size = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (const share of [1e-6, 1e-9]) {
    // (the fractional parts of the multiples of the golden ratio: fixed, and no two alike)
    const moved = walk(problem, start, y.map((v, i) => v + share * size * (((i + 1) * 0.6180339887498949) % 1)));
    if (moved === undefined) continue;
    const found = walk(problem, moved.basis);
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
  return found === undefined ? undefined : fromCoordinates(problem, found.g).map((v) => v[0]);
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

/** The rank inversion of one coefficient on tied data, prepared for {@link tiedRankLimit} */
export interface TiedRank {
  /** The other columns of the design as an orthogonal basis of their span, and column j less its projection on them */
  others: number[][];
  own: number[];
  /** The least and the greatest score that any dual vector gives, over the scale of the statistic */
  up: number;
  down: number;
  scale: number;
  /** The starts, one for each of the responses without ties: the residuals of the data and those of the response moved */
  starts: { basis: number[]; residual: number[]; moved: number[]; at: number }[];
  estimate: number;
}

/**
 * The starts of the paths of {@link tiedRankLimit}. A response without ties is y + e v for a small e and v without a pattern; its fit is a vertex of the minimum of the
 * check loss
 */
export function tiedStarts(problem: CheckLoss, vertex: RqVertex, count: number): { basis: number[]; residual: number[]; moved: number[]; g: DD[] }[] {
  const { q, y } = problem, residuals = q.reduce((m, row, i) => Math.max(m, Math.abs(ddSub([y[i]!, 0], ddDot(row, vertex.g))[0])), 0);
  // (a response that is fitted exactly: its residuals are 0 but for the rounding of the data, by which nothing would be
  // moved, and the ties would stay; the size of the response then, 1.49.4)
  const largest = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), exact = residuals <= 64 * Number.EPSILON * largest, size = (exact ? largest : residuals) || 1;
  const starts: { basis: number[]; residual: number[]; moved: number[]; g: DD[] }[] = [];
  // (a fixed sequence without a pattern, so that a call repeated gives the same: Park and Miller 1988, "minimal standard")
  let state = 1;
  const next = (): number => { state = (state * 48271) % 2147483647; return state / 2147483647 - 0.5; };
  for (let m = 1; m <= count; m++) {
    const v = y.map((a) => { const by = MOVE * size * next(); return a + by - a; });
    const found = walk(problem, vertex.basis, y.map((a, i) => a + v[i]!));
    if (found === undefined) continue;
    const inverse = invertRows(q, found.basis);
    if (inverse === undefined) continue;
    const solve = (u: readonly number[]): DD[] => inverse.map((row) => row.reduce<DD>((s, a, k) => ddAdd(s, ddMulNum(a, u[found.basis[k]!]!)), ZERO));
    const less = (u: readonly number[], g: readonly DD[]): number[] => u.map((a, i) => (found.basis.includes(i) ? 0 : ddSub([a, 0], ddDot(q[i]!, g))[0]));
    const g = solve(y);
    const residual = exact ? y.map(() => 0) : less(y, g), change = less(v, solve(v));
    starts.push({ basis: found.basis, g, residual, moved: residual.map((r, i) => r + change[i]!) });
  }
  return starts;
}

/** What {@link tiedRankLimit} needs for coefficient j */
export function tiedRank(problem: CheckLoss, starts: ReturnType<typeof tiedStarts>, j: number, estimate: number): TiedRank {
  const { q, tau, w } = problem, t = problem.t[j]!;
  // With X W = Q T^-1 and Q orthogonal, column j less its projection on the others is Q t_j / |t_j|^2 (t_j row j of T), and
  // the others span Q v for the v orthogonal to t_j: the last columns of the reflection that takes t_j to the first axis
  const square = t.reduce((s, v) => s + v * v, 0), norm = Math.sqrt(square);
  const unit = t.map((v) => v / norm), h = unit.slice();
  h[0] = h[0]! + (h[0]! < 0 ? -1 : 1);
  const hh = h.reduce((s, v) => s + v * v, 0);
  const z = q.map((row, i) => row.map((v) => v[0] * w[i]!));
  const others = z.map((row) => { const c = (2 * row.reduce((s, v, k) => s + v * h[k]!, 0)) / hh; return row.map((v, k) => v - c * h[k]!).slice(1); });
  const own = z.map((row) => row.reduce((s, v, k) => s + v * unit[k]!, 0));
  let up = 0, down = 0;
  for (const v of own) if (v > 0) { up += v * tau; down += v * (1 - tau); } else { up -= v * (1 - tau); down -= v * tau; }
  // (0 but for the rounding of the estimate and of the terms that add up to it)
  const at = (g: readonly DD[]): number => t.reduce<DD>((s, v, k) => ddAdd(s, ddMulNum(g[k]!, v)), [-estimate, 0])[0];
  return { others, own, up, down, scale: Math.sqrt(tau * (1 - tau) * own.reduce((s, v) => s + v * v, 0)), estimate,
    starts: starts.map((s) => ({ basis: s.basis, residual: s.residual.map((v, i) => v * w[i]!), moved: s.moved.map((v, i) => v * w[i]!), at: ((u) => (Math.abs(u) <= 1e-13 * (Math.abs(estimate) + t.reduce((m, v, k) => m + Math.abs(v * s.g[k]![0]), 0)) ? 0 : u / norm))(at(s.g)) })) };
}

/** How far the response is moved to take ties apart, over the largest residual */
const MOVE = 1e-6;
/** What is below this times the size of its terms is 0 on the path (the design's columns and the response are about 1) */
const TIED = 1e-10;

/**
 * A limit of the inversion of the rank-score test on tied data: the limit, as the ties are taken apart by less and less, of
 * the path followed without ties (`rqRankEndpoint` in rq.ts), so that there is one rule for both. The
 * residuals of y + e v reach 0 one after another, which gives the order in which those of y do; the statistic is recorded
 * after each of them at the place where the residual of y itself is 0, and the limit is the interpolation between the two
 * values around the critical one. That order depends on v, as it does on any small noise in the data: the median over several v is taken, which the order of the rows of the data does not change.
 * Undefined where no path could be followed. `upsideDown`: the response is that of the data with its sign changed
 */
export function tiedRankLimit(rank: TiedRank, tau: number, direction: 1 | -1, critical: number, back: number, upsideDown = false): number | undefined {
  if ((direction < 0 ? rank.up : rank.down) / rank.scale < critical * (1 - 1e-12)) return direction * Infinity;
  let found: number[] = [];
  const chosen: number[] = [];
  const take = (from: number, to: number): void => {
    for (const start of rank.starts.slice(from, to)) { const p = tiedPath(rank, start, tau, direction, critical, upsideDown); if (p !== undefined) (p.choice ? chosen : found).push(p.b); }
  };
  take(0, 3);
  const spread = (): number => Math.max(...found) - Math.min(...found);
  if (found.length < 3 || !(spread() <= 1e-9 * Math.max(...found.map(Math.abs)))) take(3, rank.starts.length);
  // (a path with a choice between exchanges alike, by the order of the rows, only where there is no other)
  if (found.length === 0) found = chosen;
  if (found.length === 0) return undefined;
  // (an odd number, so that the median is one of them)
  const b = found.sort((x, y) => x - y)[Math.floor((found.length - (direction < 0 ? 0 : 1)) / 2)]!;
  return b === 0 ? rank.estimate : rank.estimate + b * back;
}

function tiedPath({ others, own, scale }: TiedRank, start: TiedRank["starts"][number], tau: number, direction: 1 | -1, critical: number, upsideDown: boolean): { b: number; choice: boolean } | undefined {
  const n = own.length, q = others[0]!.length;
  const largest = (r: readonly number[]): number => r.reduce((m, v) => Math.max(m, Math.abs(v)), 0), size = largest(start.residual) || largest(start.moved) || 1;
  const c0 = start.residual.map((v) => v / size), c1 = start.moved.map((v) => v / size);
  /** The residuals under a basis: c - b d for the data, e - b d for the response moved */
  const lines = (basis: readonly number[]): { c: number[]; e: number[]; d: number[] } | undefined => {
    const inverse = inverseOf(basis.map((i) => others[i]!));
    if (inverse === undefined) return undefined;
    const less = (v: readonly number[]): number[] => {
      const u = inverse.map((row) => row.reduce((s, a, k) => s + a * v[basis[k]!]!, 0));
      return v.map((a, i) => (basis.includes(i) ? 0 : others[i]!.reduce((s, x, k) => s - x * u[k]!, a)));
    };
    return { c: less(c0), e: less(c1), d: less(own) };
  };
  /** The dual values of the basic rows, undefined where one is outside [0, 1] */
  const dualOf = (basis: readonly number[], positive: readonly boolean[]): number[] | undefined => {
    const inverse = inverseOf(basis.map((i) => others[i]!));
    if (inverse === undefined) return undefined;
    const rhs = new Array<number>(q).fill(0);
    for (let i = 0; i < n; i++) { const f = 1 - tau - (positive[i] && !basis.includes(i) ? 1 : 0); for (let k = 0; k < q; k++) rhs[k] = rhs[k]! + f * others[i]![k]!; }
    const a = basis.map((_, m) => inverse.reduce((s, row, k) => s + row[m]! * rhs[k]!, 0));
    return a.every((v) => v > -TIED && v < 1 + TIED) ? a : undefined;
  };
  const score = (basis: readonly number[], positive: readonly boolean[], a: readonly number[]): number =>
    own.reduce((s, v, i) => { const k = basis.indexOf(i); return s + v * ((k < 0 ? (positive[i] ? 1 : 0) : a[k]!) - (1 - tau)); }, 0) / scale;
  // the restricted basis at the estimate: that of the fit less one row, the one that is best just beyond the estimate
  // (alike: the one whose leaving row has a positive residual there, as without ties)
  let state: { basis: number[]; positive: boolean[]; t: number } | undefined, leaving = false;
  for (const leave of start.basis) {
    const basis = start.basis.filter((i) => i !== leave), ln = lines(basis);
    if (ln === undefined) continue;
    const positive = own.map((_, i) => (i === leave ? -direction * ln.d[i]! > 0 : c1[i]! > 0));
    const a = dualOf(basis, positive);
    if (a === undefined) continue;
    const t = score(basis, positive, a);
    const better = state === undefined ? 1 : -direction * (t - state.t);
    if (better > TIED || (better > -TIED && positive[leave] !== upsideDown && !leaving)) { state = { basis, positive, t }; leaving = positive[leave] !== upsideDown; }
  }
  if (state === undefined) return undefined;
  const target = direction < 0 ? critical : -critical, past = (t: number): boolean => (direction < 0 ? t >= target : t <= target);
  let choice = false;
  if (past(state.t)) return { b: start.at, choice };
  // `left`: the row that left the basis at `moved`. Its residual is 0 there and so not again under this basis, but by its
  // rounding it could be met a second time, with no exchange possible (1.49.4)
  let b = 0, moved = 0, left = -1;
  for (let iteration = 0; iteration < 100 * n; iteration++) {
    const ln = lines(state.basis);
    if (ln === undefined) return undefined;
    // the first non-basic residual to reach 0 beyond `moved`
    let k = -1, next0 = 0;
    for (let i = 0; i < n; i++) {
      const d = ln.d[i]!;
      if (i === left || state.basis.includes(i) || Math.abs(d) <= 1e-12) continue;
      const root = ln.e[i]! / d, ahead = (root - moved) * direction;
      if (ahead > 1e-13 * (1 + Math.abs(root)) && (k < 0 || (root - next0) * direction < 0)) { k = i; next0 = root; }
    }
    if (k < 0) return { b: direction * Infinity, choice };
    const at = ln.c[k]! / ln.d[k]!;
    const flipped: boolean[] = state.positive.map((v, i) => (i === k ? !v : v));
    let next: { basis: number[]; positive: boolean[]; a: number[] } | undefined;
    const kept = dualOf(state.basis, flipped);
    if (kept !== undefined) next = { basis: state.basis, positive: flipped, a: kept };
    else {
      // a pivot: of the rows that can leave, the one whose residual changes least with b (as without ties)
      let least = Infinity, alike = false;
      for (const leave of state.basis) {
        const basis = state.basis.map((i) => (i === leave ? k : i)), after = lines(basis);
        if (after === undefined) continue;
        const rate = Math.abs(after.d[leave]!), positive = flipped.map((v, i) => (i === leave ? -direction * after.d[i]! > 0 : v));
        if (!(rate <= least * (1 + 1e-9))) continue;
        const a = dualOf(basis, positive);
        if (a === undefined) continue;
        if (rate >= least * (1 - 1e-9)) alike = true;
        else { least = rate; next = { basis, positive, a }; alike = false; }
      }
      choice ||= alike;
    }
    if (next === undefined) return undefined;
    const t = score(next.basis, next.positive, next.a);
    if (past(t)) return { b: (b + ((at - b) * (target - state.t)) / (t - state.t)) * size + start.at, choice };
    const stays: readonly number[] = next.basis;
    left = state.basis.find((i) => !stays.includes(i)) ?? -1;
    b = at; moved = next0; state = { basis: next.basis, positive: next.positive, t };
  }
  return undefined;
}

/** The inverse of a small well-scaled matrix, undefined where it is singular */
function inverseOf(rows: readonly (readonly number[])[]): number[][] | undefined {
  const q = rows.length, m = rows.map((row, i) => [...row, ...rows.map((_, k): number => (i === k ? 1 : 0))]);
  for (let k = 0; k < q; k++) {
    let pivot = k;
    for (let i = k + 1; i < q; i++) if (Math.abs(m[i]![k]!) > Math.abs(m[pivot]![k]!)) pivot = i;
    if (!(Math.abs(m[pivot]![k]!) > 1e-11)) return undefined;
    [m[k], m[pivot]] = [m[pivot]!, m[k]!];
    const d = m[k]![k]!;
    for (let c = k; c < 2 * q; c++) m[k]![c] = m[k]![c]! / d;
    for (let i = 0; i < q; i++) { const f = m[i]![k]!; if (i !== k && f !== 0) for (let c = k; c < 2 * q; c++) m[i]![c] = m[i]![c]! - f * m[k]![c]!; }
  }
  return m.map((row) => row.slice(q));
}

/** The vertex of the minimum that the rows of the smallest residuals of `beta` lead to */
export function rqVertex(problem: CheckLoss, x: readonly (readonly number[])[], beta: readonly number[]): RqVertex | undefined {
  const rows = nearRows(problem, beta, x);
  return rows === undefined ? undefined : minimum(problem, rows);
}
