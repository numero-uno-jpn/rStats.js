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
import { variableMetric } from "../optim/optim.js";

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
  const centre = withChords(q, fixed) === undefined ? inside(identity, fixed) : completed(q, fixed);
  if (centre === undefined || near(centre) === undefined) return undefined;
  // the matrices with these entries are a convex set: from the target towards one of them
  return {
    size, rows, at,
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
      if (isPositive(filled, all, 1e-8)) return true;
      if (!thorough) return false;
      const found = completed(q, (i, j) => (given(i, j) ? R[i]![j]! : undefined));
      // (what is accepted here is accepted with these entries later)
      if (found === undefined || !isPositive(found, all, 1e-8)) return false;
      last = found;
      return true;
    },
  };
}
/**
 * {@link completed} where no simple condition decides: q unit vectors in q dimensions whose inner products are nearest to the
 * entries by least squares; undefined if they differ by more than 1e-9
 */
function completedByVectors(q: number, fixed: (i: number, j: number) => number | undefined): Matrix | undefined {
  const pairs: [number, number, number][] = [];
  for (let i = 0; i < q; i++) for (let j = 0; j < i; j++) { const r = fixed(i, j); if (r !== undefined) pairs.push([i, j, r]); }
  const { values, vectors } = symmetricEigen(Array.from({ length: q }, (_, i) => Array.from({ length: q }, (_v, j) => (i === j ? 1 : (fixed(i, j) ?? 0)))));
  const start = Array.from({ length: q * q }, (_, a) => vectors[a % q]![Math.floor(a / q)]! * Math.sqrt(Math.max(values[a % q]!, 0.01)));
  const products = (u: readonly number[]): { length: number[]; R: Matrix } => {
    const rows = Array.from({ length: q }, (_, i) => u.slice(i * q, i * q + q)), length = rows.map((r) => Math.sqrt(inner(r, r)));
    return { length, R: rows.map((a, i) => rows.map((b, j) => (i === j ? 1 : inner(a, b) / (length[i]! * length[j]!)))) };
  };
  const f = (u: readonly number[]): number => { const { R } = products(u); return pairs.reduce((s, [i, j, r]) => s + (R[i]![j]! - r) ** 2, 0); };
  const g = (u: readonly number[]): number[] => {
    const { length, R } = products(u), out = new Array<number>(q * q).fill(0);
    for (const [i, j, r] of pairs) {
      const e = 2 * (R[i]![j]! - r), c = R[i]![j]!, li = length[i]!, lj = length[j]!;
      for (let a = 0; a < q; a++) {
        const x = u[i * q + a]! / li, z = u[j * q + a]! / lj;
        out[i * q + a]! += (e * (z - c * x)) / li;
        out[j * q + a]! += (e * (x - c * z)) / lj;
      }
    }
    return out;
  };
  const { R } = products(variableMetric({ f, g }, start, 1e-22, 1e-16, 400).par);
  if (pairs.some(([i, j, r]) => !(Math.abs(R[i]![j]! - r) <= 1e-9))) return undefined;
  return R.map((row, i) => row.map((c, j) => (i === j ? 1 : (fixed(i, j) ?? c))));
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
  if (chords === undefined) return completedByVectors(q, fixed);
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
