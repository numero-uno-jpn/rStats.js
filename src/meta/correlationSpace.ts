// The correlation matrices of an inner term of rma.mv (struct UN or GEN) of which some entries are fixed: coordinates
// in which every point is such a matrix, positive semi-definite, and the matrix of them near another one. Written for
// rStats.js (no ported code).
//
// R = L L' with rows of L of length 1. Row i of L follows from the rows before it: its part for the levels whose
// correlation with i is fixed is the solution of a triangular system (those levels taken first in the factor), and the
// rest is any vector in the ball that is left. If the fixed pairs form a chordal graph, always so with 3 levels, there
// is an order of the levels in which the levels fixed with i among those before it are all fixed with each other, so that
// the length of the first part does not depend on the coordinates. If not (4 levels, with a ring of 4 fixed pairs), some
// points have no matrix.

import { symmetricEigen } from "../models/mixedMinimiser.js";

/** A pivot below this is that of a level determined by those before it */
const SINGULAR = 1e-12;
/** A start is this far inside the ball: on its surface the derivative in the direction out of it is 0 */
const INSIDE = 0.999;

type Matrix = number[][];

export interface CorrelationSpace {
  /** The number of coordinates: the pairs that are not fixed */
  size: number;
  /** The least eigenvalue of its matrices is above this (negated): rounding where the fixed entries leave next to no room */
  slack: number;
  /** The levels in their order: the first of the coordinates of each, their number, whether it is fixed with one before it */
  rows: readonly { level: number; from: number; count: number; bound: boolean }[];
  /** The matrix at the coordinates w; the coordinates of a level of `direct` are the entries of its row of L themselves */
  at(w: readonly number[], direct?: ReadonlySet<number>): Matrix | undefined;
  /** The coordinates of the matrix nearest to R by rows (R itself if it is one of them and not singular); NaN: any value */
  near(R: Matrix, direct?: ReadonlySet<number>): number[] | undefined;
}

/** The space of the q x q correlation matrices with the entries `given` (i, j); undefined if there is none */
export function correlationSpace(q: number, given: (i: number, j: number) => number | undefined): CorrelationSpace | undefined {
  let fixed = given, most = INSIDE;
  let size = 0;
  const steps = levelOrder(q, (i, j) => fixed(i, j) !== undefined).map(({ level, known, rest }) => {
    // (`from`: the first coordinate of the level)
    const from = size;
    size += rest.length;
    return { level, known, before: [...known, ...rest], from };
  });

  /** The matrix whose rows' free parts are given by `part`, from the factor of the levels before and the radius of the ball */
  const build = (part: (L: Matrix, radius: number, step: (typeof steps)[number]) => number[]): Matrix | undefined => {
    const R: Matrix = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : 0)));
    for (const step of steps) {
      const { level, known, before } = step;
      const L = factor(R, before), u: number[] = [];
      for (const [a, j] of known.entries()) {
        const left = fixed(level, j)! - inner(L[a]!, u);
        if (L[a]![a]! > 0) u.push(left / L[a]![a]!);
        else if (Math.abs(left) > 1e-9) return undefined;
        else u.push(0);
      }
      const room = 1 - inner(u, u);
      if (room < -SINGULAR) return undefined;
      u.push(...part(L, Math.sqrt(Math.max(0, room)), step));
      before.forEach((j, a) => { R[level]![j] = R[j]![level] = a < known.length ? fixed(level, j)! : Math.max(-1, Math.min(1, inner(L[a]!, u))); });
    }
    return R;
  };
  // the ball by its angles, u = radius sin(|w|) w / |w|: its surface lies at a finite w, where the map is smooth
  const at = (w: readonly number[], direct?: ReadonlySet<number>): Matrix | undefined =>
    build((L, radius, { level, from, known: { length: first } }) => {
      const free = L.slice(first).map((row, a) => (row[first + a]! > 0 ? w[from + a]! : 0)), n = Math.hypot(...free);
      if (direct?.has(level)) return free.map((v) => v / Math.max(1, n));
      return free.map((v) => radius * (n < 1e-8 ? 1 : Math.sin(n) / n) * v);
    });
  const near = (target: Matrix, direct?: ReadonlySet<number>): number[] | undefined => {
    const w: number[] = [];
    const R = build((L, radius, { level, known, before }) => {
      const first = known.length;
      // the entries of the factor of the target, or the longest vector of their direction
      const u: number[] = [], wanted = before.slice(first).map((j) => target[level]![j]!);
      const head = knownPart(L, known.map((j) => fixed(level, j)!));
      wanted.forEach((r, a) => { const row = L[first + a]!, d = row[first + a]!; u.push(d > 0 && !Number.isNaN(r) ? (r - inner(row, [...head, ...u])) / d : 0); });
      const n = Math.hypot(...u), share = radius > 0 ? Math.min(most, n / radius) : 0;
      const by = n > 0 ? share / n : 0;
      w.push(...u.map((v) => (direct?.has(level) ? v * by : share > 0 ? (v / n) * Math.asin(share) : 0)));
      return u.map((v) => v * by * radius);
    });
    return R === undefined ? undefined : w;
  };
  const rows = steps.map(({ level, known, before, from }) => ({ level, from, count: before.length - known.length, bound: known.length > 0 }));
  const identity: Matrix = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : (fixed(i, j) ?? 0))));
  if (isChordal(steps, fixed)) return near(identity) === undefined ? undefined : { size, slack: 1e-12, rows, at, near };
  const { R: middle, least } = innermost(q, given);
  if (least < -ROUNDING) return undefined;
  // (where the entries leave next to no room the coordinates are those of entries smaller by 1e-8 or so, which leave some)
  const room = Math.max(0, 1e-8 - least), centre = middle.map((r, i) => r.map((v, j) => (i === j ? 1 : v / (1 + room))));
  if (room > 0) fixed = (i, j) => { const v = given(i, j); return v === undefined ? undefined : v / (1 + room); };
  // (a start a little inside the ball has other values of these entries, which a later level may not allow)
  if (near(centre) === undefined) { most = 1; if (near(centre) === undefined) return undefined; }
  // the matrices with these entries are a convex set: from the target towards one of them
  return {
    size, slack: room > 0 ? 1e-7 : 1e-12, rows, at,
    near: (target, direct) => {
      for (let t = 1; t > 1e-3; t *= 0.8) {
        const w = near(centre.map((r, i) => r.map((v, j) => (Number.isNaN(target[i]![j]!) ? v : v + t * (target[i]![j]! - v)))), direct);
        if (w !== undefined) return w;
      }
      return near(centre, direct);
    },
  };
}

/** The sum of a_i b_i over the first `n` */
const inner = (a: readonly number[], b: readonly number[], n = b.length): number => { let s = 0; for (let i = 0; i < n; i++) s += b[i]! * a[i]!; return s; };

/** The triangular factor of R's rows and columns `of`; a column of 0 where a level is determined by those before it */
function factor(R: Matrix, of: readonly number[]): Matrix {
  const L = of.map(() => new Array<number>(of.length).fill(0));
  for (let j = 0; j < of.length; j++) {
    const pivot = R[of[j]!]![of[j]!]! - inner(L[j]!, L[j]!, j);
    if (!(pivot > SINGULAR)) continue;
    L[j]![j] = Math.sqrt(pivot);
    for (let i = j + 1; i < of.length; i++) L[i]![j] = (R[of[i]!]![of[j]!]! - inner(L[i]!, L[j]!, j)) / L[j]![j]!;
  }
  return L;
}

/**
 * A test whether the entries of a q x q matrix with `given` are entries of a correlation matrix (to `slack`).
 * If the given pairs form a chordal graph: whether each complete set of them is positive semi-definite. If not (a ring of 4
 * levels), with a_ij = acos(r_ij) / pi: whether for each ring of pairs and each odd number of its a_ij, taken as 1 - a_ij,
 * the sum over the ring is 1 or more (Barrett, Johnson and Tarazaga 1993, The real positive definite completion problem
 * for a simple cycle, Linear Algebra Appl. 192, 3-31). That is enough unless 4 levels are joined each with each, directly
 * or through others; then the other entries are looked for too, or where not `thorough`, those last found are taken.
 */
export function partialCorrelation(q: number, given: (i: number, j: number) => boolean, slack = 1e-12): { chordal: boolean; test: (R: Matrix, thorough?: boolean) => boolean } {
  const steps = levelOrder(q, given), chordal = isChordal(steps, (i, j) => (given(i, j) ? 1 : undefined));
  const isPositive = (R: Matrix, of: readonly number[], room = slack): boolean => {
    const L = of.map(() => new Array<number>(of.length).fill(0));
    for (let j = 0; j < of.length; j++) for (let i = j; i < of.length; i++) {
      let s = i === j ? 1 + room : R[of[i]!]![of[j]!]!;
      for (let a = 0; a < j; a++) s -= L[i]![a]! * L[j]![a]!;
      if (i > j) L[i]![j] = s / L[j]![j]!;
      else if (!(s > 0)) return false;
      else L[j]![j] = Math.sqrt(s);
    }
    return true;
  };
  if (chordal) {
    const cliques = steps.flatMap(({ level, known }) => (known.length < 2 ? [] : [[...known, level]]));
    return { chordal, test: (R) => cliques.every((c) => isPositive(R, c)) };
  }
  const rings = ringsOf(q, given), all = Array.from({ length: q }, (_, i) => i), enough = !joinsFour(q, given);
  let last: Matrix | undefined;
  return {
    chordal,
    test: (R, thorough = true) => {
      for (const ring of rings) {
        const a = ring.map((i, z) => Math.acos(Math.max(-1, Math.min(1, R[i]![ring[(z + 1) % ring.length]!]!))) / Math.PI);
        if (!(ringSum(a, 1) >= 1 - 1e-9)) return false;
      }
      if (enough) return true;
      const filled = R.map((r, i) => r.map((v, j) => (i === j ? 1 : given(i, j) ? v : (last?.[i]![j] ?? 0))));
      if (isPositive(filled, all, 2 * ROUNDING)) return true;
      if (!thorough) return false;
      const found = completed(q, (i, j) => (given(i, j) ? R[i]![j]! : undefined));
      // (what is accepted here is accepted with these entries later)
      if (found === undefined || !isPositive(found, all, 2 * ROUNDING)) return false;
      last = found;
      return true;
    },
  };
}
/** The least eigenvalue, below 0, that is taken as 0: the accuracy of {@link innermost} */
const ROUNDING = 2e-8;
/**
 * The matrix with the entries `fixed` and 1 on the diagonal whose least eigenvalue is the largest, and this eigenvalue: the
 * entries are those of a correlation matrix if it is not below 0. If it is l < 0, those of (R - l I) / (1 - l) are. The
 * problem is convex: the least s with R + s I positive semi-definite, by a barrier (the maximum of log det(R + s I) - t s for
 * rising t, by Newton's method; Boyd and Vandenberghe 2004, Convex Optimization, chapter 11), accurate to about q / t
 */
export function innermost(q: number, fixed: (i: number, j: number) => number | undefined): { R: Matrix; least: number } {
  const pairs: [number, number][] = [];
  const R: Matrix = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : (fixed(i, j) ?? 0))));
  for (let i = 0; i < q; i++) for (let j = 0; j < i; j++) if (fixed(i, j) === undefined) pairs.push([i, j]);
  const m = pairs.length, all = R.map((_, i) => i);
  let s = q;
  /** log det(A + by I) and the inverse */
  const state = (A: Matrix, by: number): { logDet: number; W: Matrix } | undefined => {
    const L = all.map(() => new Array<number>(q).fill(0));
    let logDet = 0;
    for (let j = 0; j < q; j++) {
      const pivot = A[j]![j]! + by - inner(L[j]!, L[j]!, j);
      if (!(pivot > 0)) return undefined;
      logDet += Math.log(pivot);
      L[j]![j] = Math.sqrt(pivot);
      for (let i = j + 1; i < q; i++) L[i]![j] = (A[i]![j]! - inner(L[i]!, L[j]!, j)) / L[j]![j]!;
    }
    // the inverse V of L, then V' V
    const V = all.map(() => new Array<number>(q).fill(0));
    for (let j = 0; j < q; j++) for (let i = j; i < q; i++) { let t = i === j ? 1 : 0; for (let a = j; a < i; a++) t -= L[i]![a]! * V[a]![j]!; V[i]![j] = t / L[i]![i]!; }
    return { logDet, W: all.map((i) => all.map((j) => { let t = 0; for (let a = Math.max(i, j); a < q; a++) t += V[a]![i]! * V[a]![j]!; return t; })) };
  };
  const trace = (A: Matrix): number => A.reduce((z, r, i) => z + r[i]!, 0);
  for (let t = 1; t < 1e9; t *= 6) for (let round = 0; round < 25; round++) {
    const now = state(R, s);
    if (now === undefined) break;
    const { W, logDet } = now, W2 = W.map((a) => W.map((b) => inner(a, b)));
    const g = [...pairs.map(([i, j]) => 2 * W[i]![j]!), trace(W) - t];
    const H = [...pairs.map(([i, j]) => [...pairs.map(([k, l]) => 2 * (W[i]![k]! * W[j]![l]! + W[i]![l]! * W[j]![k]!)), 2 * W2[i]![j]!]), [...pairs.map(([i, j]) => 2 * W2[i]![j]!), trace(W2)]];
    const d = solvePositive(H, g), slope = d === undefined ? 0 : inner(d, g);
    if (!(slope > 1e-9)) break;
    let moved = false;
    for (let by = 1; by > 1e-8 && !moved; by /= 2) {
      const A = R.map((r) => r.slice()), next = s + by * d![m]!;
      pairs.forEach(([i, j], a) => { A[i]![j]! += by * d![a]!; A[j]![i] = A[i]![j]!; });
      const there = state(A, next);
      if (there === undefined || !(there.logDet - logDet - t * (next - s) >= 0.1 * by * slope)) continue;
      A.forEach((r, i) => { R[i] = r; });
      s = next;
      moved = true;
    }
    if (!moved || slope < 1e-6) break;
  }
  return { R, least: Math.min(...symmetricEigen(R).values) };
}
/** The solution of H d = g for a positive definite H (scaled to a diagonal of 1); undefined if it is not */
function solvePositive(H: Matrix, g: readonly number[]): number[] | undefined {
  const n = g.length, c = H.map((r, i) => 1 / Math.sqrt(r[i]!)), L = H.map(() => new Array<number>(n).fill(0));
  if (!c.every(Number.isFinite)) return undefined;
  for (let j = 0; j < n; j++) {
    const pivot = 1 - inner(L[j]!, L[j]!, j);
    if (!(pivot > 1e-15)) return undefined;
    L[j]![j] = Math.sqrt(pivot);
    for (let i = j + 1; i < n; i++) L[i]![j] = (H[i]![j]! * c[i]! * c[j]! - inner(L[i]!, L[j]!, j)) / L[j]![j]!;
  }
  const z: number[] = [];
  for (let i = 0; i < n; i++) z.push((g[i]! * c[i]! - inner(L[i]!, z, i)) / L[i]![i]!);
  for (let i = n - 1; i >= 0; i--) { for (let a = i + 1; a < n; a++) z[i]! -= L[a]![i]! * z[a]!; z[i]! /= L[i]![i]!; }
  return z.map((v, i) => v * c[i]!);
}
/** The least sum of the a, a number of them, odd (1) or even (0), taken as 1 - a */
function ringSum(a: readonly number[], odd: 0 | 1): number {
  const parity = a.filter((z) => z > 0.5).length % 2;
  return a.reduce((s, z) => s + Math.min(z, 1 - z), 0) + (parity === odd ? 0 : Math.min(...a.map((z) => Math.abs(1 - 2 * z))));
}
/**
 * The entries `fixed` with others added until the pairs form a chordal graph, each in the middle of the values the rings leave
 * for it (as an angle); undefined where the condition on the rings is not enough ({@link partialCorrelation})
 */
function withChords(q: number, fixed: (i: number, j: number) => number | undefined): ((i: number, j: number) => number | undefined) | undefined {
  const R: (number | undefined)[][] = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : fixed(i, j))));
  const given = (i: number, j: number): boolean => i !== j && R[i]![j] !== undefined;
  if (joinsFour(q, given)) return undefined;
  const left = new Set(Array.from({ length: q }, (_, i) => i));
  while (left.size > 0) {
    // (a level with at most two neighbours among those left, which are joined)
    const next = (i: number): number[] => [...left].filter((j) => given(i, j)), i = [...left].find((z) => next(z).length <= 2)!;
    const [a, b] = next(i);
    left.delete(i);
    if (a === undefined || b === undefined || given(a, b)) continue;
    R[a]![b] = R[b]![a] = 0;
    let low = 0, high = 1;
    for (const ring of ringsOf(q, given)) {
      const at = ring.findIndex((z, k) => [a, b].includes(z) && [a, b].includes(ring[(k + 1) % ring.length]!));
      if (at < 0) continue;
      const others = ring.flatMap((z, k) => (k === at ? [] : [Math.acos(Math.max(-1, Math.min(1, R[z]![ring[(k + 1) % ring.length]!]!))) / Math.PI]));
      high = Math.min(high, ringSum(others, 0));
      low = Math.max(low, 1 - ringSum(others, 1));
    }
    R[a]![b] = R[b]![a] = Math.cos((Math.PI * (low + high)) / 2);
  }
  return (i, j) => R[i]![j];
}
/** The rings of 3 or more levels each given with the next, without other given pairs among them */
function ringsOf(q: number, given: (i: number, j: number) => boolean): number[][] {
  const out: number[][] = [];
  const go = (path: number[]): void => {
    const first = path[0]!, end = path[path.length - 1]!;
    for (let i = first + 1; i < q; i++) {
      if (path.includes(i) || !given(end, i) || path.slice(1, -1).some((j) => given(i, j))) continue;
      if (path.length === 1 || !given(i, first)) go([...path, i]);
      else if (path[1]! < i) out.push([...path, i]);
    }
  };
  for (let i = 0; i < q; i++) go([i]);
  return out;
}
/** Whether 4 levels are joined each with each by given pairs or paths of them that share no other level (a K4 minor) */
function joinsFour(q: number, given: (i: number, j: number) => boolean): boolean {
  const next = Array.from({ length: q }, (_, i) => new Set(Array.from({ length: q }, (_v, j) => j).filter((j) => j !== i && given(i, j))));
  // (a level with at most two neighbours is taken out and they are joined)
  for (let left = q; left > 0; left--) {
    const i = next.findIndex((z) => z.size <= 2 && !z.has(-1));
    if (i < 0) return true;
    const [a, b] = next[i]!;
    for (const z of next) z.delete(i);
    if (a !== undefined && b !== undefined) { next[a]!.add(b); next[b]!.add(a); }
    next[i] = new Set([-1]);
  }
  return false;
}

/** A correlation matrix with the entries `fixed`, well inside where there is room; undefined if there is none */
export function completed(q: number, fixed: (i: number, j: number) => number | undefined): Matrix | undefined {
  const chords = withChords(q, fixed);
  if (chords === undefined) { const { R, least } = innermost(q, fixed); return least >= -ROUNDING ? R : undefined; }
  const space = correlationSpace(q, chords);
  const w = space?.near(Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : NaN))));
  return w === undefined ? undefined : space!.at(w);
}

/** The levels in an order by the number of levels before them they are fixed with (maximum cardinality search), and those levels */
function levelOrder(q: number, given: (i: number, j: number) => boolean): { level: number; known: number[]; rest: number[] }[] {
  const order: number[] = [];
  while (order.length < q) {
    const count = (i: number): number => order.filter((j) => given(i, j)).length;
    order.push(Array.from({ length: q }, (_, i) => i).filter((i) => !order.includes(i)).reduce((a, i) => (count(i) > count(a) ? i : a)));
  }
  return order.map((level, k) => {
    const before = order.slice(0, k);
    return { level, known: before.filter((j) => given(level, j)), rest: before.filter((j) => !given(level, j)) };
  });
}

/** The part of a row of the factor that the fixed entries `r` give */
function knownPart(L: Matrix, r: readonly number[]): number[] {
  const u: number[] = [];
  for (let a = 0; a < r.length; a++) u.push(L[a]![a]! > 0 ? (r[a]! - inner(L[a]!, u)) / L[a]![a]! : 0);
  return u;
}

const isChordal = (steps: readonly { known: number[] }[], fixed: (i: number, j: number) => number | undefined): boolean =>
  steps.every(({ known }) => known.every((i, a) => known.slice(0, a).every((j) => fixed(i, j) !== undefined)));
