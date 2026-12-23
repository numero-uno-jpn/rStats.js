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
  /** The levels in their order: the first of the coordinates of each, their number, whether it is fixed with one before it */
  rows: readonly { level: number; from: number; count: number; bound: boolean }[];
  /** The matrix at the coordinates w; the coordinates of a level of `direct` are the entries of its row of L themselves */
  at(w: readonly number[], direct?: ReadonlySet<number>): Matrix | undefined;
  /** The coordinates of the matrix nearest to R by rows (R itself if it is one of them and not singular); NaN: any value */
  near(R: Matrix, direct?: ReadonlySet<number>): number[] | undefined;
}

/** The space of the q x q correlation matrices with the entries `fixed` (i, j); undefined if there is none */
export function correlationSpace(q: number, fixed: (i: number, j: number) => number | undefined): CorrelationSpace | undefined {
  // the levels in an order by the number of levels before them they are fixed with (maximum cardinality search)
  const order: number[] = [];
  while (order.length < q) {
    const count = (i: number): number => order.filter((j) => fixed(i, j) !== undefined).length;
    order.push(Array.from({ length: q }, (_, i) => i).filter((i) => !order.includes(i)).reduce((a, i) => (count(i) > count(a) ? i : a)));
  }
  let size = 0;
  const steps = order.map((level, k) => {
    const before = order.slice(0, k);
    const known = before.filter((j) => fixed(level, j) !== undefined), rest = before.filter((j) => fixed(level, j) === undefined);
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
      const n = Math.hypot(...u), share = radius > 0 ? Math.min(INSIDE, n / radius) : 0;
      const by = n > 0 ? share / n : 0;
      w.push(...u.map((v) => (direct?.has(level) ? v * by : share > 0 ? (v / n) * Math.asin(share) : 0)));
      return u.map((v) => v * by * radius);
    });
    return R === undefined ? undefined : w;
  };
  const rows = steps.map(({ level, known, before, from }) => ({ level, from, count: before.length - known.length, bound: known.length > 0 }));
  const identity: Matrix = Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : (fixed(i, j) ?? 0))));
  if (isChordal(steps, fixed)) return near(identity) === undefined ? undefined : { size, rows, at, near };
  const centre = inside(identity, fixed);
  if (centre === undefined || near(centre) === undefined) return undefined;
  // the matrices with these entries are a convex set: from the target towards one of them
  return {
    size, rows, at,
    near: (target, direct) => {
      for (let t = 1; t > 1e-3; t *= 0.8) {
        const w = near(centre.map((r, i) => r.map((v, j) => v + t * (target[i]![j]! - v))), direct);
        if (w !== undefined) return w;
      }
      return near(centre, direct);
    },
  };
}

const inner = (a: readonly number[], b: readonly number[]): number => b.reduce((s, v, i) => s + v * a[i]!, 0);

/** The triangular factor of R's rows and columns `of`; a column of 0 where a level is determined by those before it */
function factor(R: Matrix, of: readonly number[]): Matrix {
  const L = of.map(() => new Array<number>(of.length).fill(0));
  for (let j = 0; j < of.length; j++) {
    const pivot = R[of[j]!]![of[j]!]! - inner(L[j]!, L[j]!.slice(0, j));
    if (!(pivot > SINGULAR)) continue;
    L[j]![j] = Math.sqrt(pivot);
    for (let i = j + 1; i < of.length; i++) L[i]![j] = (R[of[i]!]![of[j]!]! - inner(L[i]!, L[j]!.slice(0, j))) / L[j]![j]!;
  }
  return L;
}

/** The part of a row of the factor that the fixed entries `r` give */
function knownPart(L: Matrix, r: readonly number[]): number[] {
  const u: number[] = [];
  for (let a = 0; a < r.length; a++) u.push(L[a]![a]! > 0 ? (r[a]! - inner(L[a]!, u)) / L[a]![a]! : 0);
  return u;
}

const isChordal = (steps: readonly { known: number[] }[], fixed: (i: number, j: number) => number | undefined): boolean =>
  steps.every(({ known }) => known.every((i, a) => known.slice(0, a).every((j) => fixed(i, j) !== undefined)));

/** A matrix with the fixed entries whose least eigenvalue is not below 0, by projections in turn; undefined if none is found */
function inside(start: Matrix, fixed: (i: number, j: number) => number | undefined): Matrix | undefined {
  // (first one well inside, if there is one)
  for (const least of [0.05, 1e-3, 1e-6]) {
    let R = start;
    for (let it = 0; it < 400; it++) {
      const { values, vectors } = symmetricEigen(R);
      if (Math.min(...values) >= least / 2) return R;
      R = R.map((r, i) => r.map((_, j) => (i === j ? 1 : (fixed(i, j) ?? values.reduce((s, v, k) => s + Math.max(v, least) * vectors[k]![i]! * vectors[k]![j]!, 0)))));
    }
  }
  return undefined;
}
