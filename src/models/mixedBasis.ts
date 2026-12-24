// The orthogonal basis of a random-effects term whose columns are nearly collinear, a slope on a covariate far from 0
// next to an intercept: (x | g) with x a date or a year. With Z = Q R for the term's columns (the same R in every
// level), Z b = Q b' for b' = R b, and as the covariance of b is free, the model with Q is the same model: T' T'' =
// R T T' R'. In the units of the data the penalised least-squares system squares the condition of Z (about mean / sd of
// x), and the minimisation failed or stopped short of the minimum (x + 45292: 13 of 40 fits; experiments/fix1492/J3).

import { ldexp } from "../internal/summary.js";
import type { MixedModelStructure } from "./mixedStructure.js";

/** Q (array of rows) and the upper triangular R of the columns of a matrix, A = Q R; Q's columns have mean square 1 */
export interface ColumnBasis {
  q: number[][];
  r: number[][];
}

/** A column whose part outside the columns before it is below this times its norm makes a term's basis orthogonal */
const FAR_ORIGIN = 2e-3;

/** Q and R by Gram-Schmidt, each column orthogonalised twice; undefined for columns dependent to rounding */
export function columnBasis(a: readonly (readonly number[])[]): (ColumnBasis & { smallest: number }) | undefined {
  const n = a.length;
  const nc = a[0]?.length ?? 0;
  const r = Array.from({ length: nc }, () => new Array<number>(nc).fill(0));
  const columns: number[][] = [];
  const square = (v: readonly number[]): number => v.reduce((s, x) => s + x * x, 0) / n;
  let smallest = 1;
  for (let j = 0; j < nc; j++) {
    const v = a.map((row) => row[j]!);
    const norm = Math.sqrt(square(v));
    for (let pass = 0; pass < 2; pass++) {
      columns.forEach((q, k) => {
        const c = q.reduce((s, x, i) => s + x * v[i]!, 0) / n;
        r[k]![j]! += c;
        for (let i = 0; i < n; i++) v[i]! -= c * q[i]!;
      });
    }
    const left = Math.sqrt(square(v));
    if (!(left > 1e-13 * norm) || !Number.isFinite(left)) return undefined;
    smallest = Math.min(smallest, left / norm);
    r[j]![j] = left;
    columns.push(v.map((x) => x / left));
  }
  return { q: a.map((_, i) => columns.map((c) => c[i]!)), r, smallest };
}

/** The bases of the terms with a column below `limit` (undefined for the others); undefined when there is none */
export function farOriginBases(s: MixedModelStructure, limit = FAR_ORIGIN): (ColumnBasis | undefined)[] | undefined {
  const bases = s.terms.map((t) => {
    if (t.columns.length < 2) return undefined;
    const b = columnBasis(t.matrix);
    return b !== undefined && b.smallest < limit ? b : undefined;
  });
  return bases.some((b) => b !== undefined) ? bases : undefined;
}

/** The bases of all the terms with more than one column; undefined where there is none */
export function slopeBases(s: MixedModelStructure): (ColumnBasis | undefined)[] | undefined {
  const bases = s.terms.map((t) => (t.columns.length < 2 ? undefined : columnBasis(t.matrix)));
  return bases.some((b) => b !== undefined) ? bases : undefined;
}

/** The structure with the columns of those terms replaced by their bases */
export function onBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[]): MixedModelStructure {
  const z = s.z.slice();
  const terms = s.terms.map((t, k) => {
    const basis = bases[k];
    if (basis === undefined) return t;
    const nc = t.columns.length;
    const { codes, levels } = s.groups[t.group]!;
    for (let j = 0; j < levels.length * nc; j++) z[t.zOffset + j] = { rows: [], values: [] };
    basis.q.forEach((row, i) => {
      row.forEach((v, j) => {
        if (v === 0) return;
        const column = z[t.zOffset + codes[i]! * nc + j]!;
        column.rows.push(i);
        column.values.push(v);
      });
    });
    return { ...t, matrix: basis.q };
  });
  return { ...s, z, terms };
}

/** x with R x = v (R upper triangular) */
export function solveUpper(r: readonly (readonly number[])[], v: readonly number[]): number[] {
  const x = v.slice();
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < x.length; j++) x[i]! -= r[i]![j]! * x[j]!;
    x[i]! /= r[i]![i]!;
  }
  return x;
}

/** R⁻¹ V R⁻ᵀ: a covariance matrix of the coefficients of a basis in the units of the given columns */
export function covarianceFromBasis(r: readonly (readonly number[])[], v: readonly (readonly number[])[]): number[][] {
  const half = v.map((row) => solveUpper(r, row));
  const whole = v.map((_, j) => solveUpper(r, half.map((row) => row[j]!)));
  return whole.map((column, j) => column.map((_, i) => (whole[i]![j]! + whole[j]![i]!) / 2));
}

/**
 * θ of the bases from θ of the given columns (`inverse` false: the block T becomes the lower triangle of R T), or back
 * (`inverse` true: of R⁻¹ T'), by rotations of the columns; the diagonals are not negative
 */
export function thetaOnBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[], theta: readonly number[], inverse: boolean): number[] {
  const out = theta.slice();
  s.terms.forEach((t, k) => {
    const basis = bases[k];
    if (basis === undefined) return;
    const nc = t.columns.length;
    const place = (i: number, j: number): number => t.thetaOffset + j * nc - (j * (j - 1)) / 2 + (i - j);
    // the columns of R T or R⁻¹ T
    const m = Array.from({ length: nc }, (_, j) => {
      const column = Array.from({ length: nc }, (_, i) => (i >= j ? theta[place(i, j)]! : 0));
      return inverse ? solveUpper(basis.r, column) : basis.r.map((row) => row.reduce((sum, v, i) => (v === 0 ? sum : sum + v * column[i]!), 0));
    });
    for (let i = 0; i < nc; i++) {
      for (let j = i + 1; j < nc; j++) {
        const a = m[i]![i]!;
        const b = m[j]![i]!;
        if (b === 0) continue;
        const h = Math.hypot(a, b);
        for (let row = i; row < nc; row++) {
          const u = m[i]![row]!;
          const v = m[j]![row]!;
          m[i]![row] = (a * u + b * v) / h;
          m[j]![row] = (a * v - b * u) / h;
        }
        m[j]![i] = 0;
      }
      if (m[i]![i]! < 0) for (let row = i; row < nc; row++) m[i]![row] = -m[i]![row]!;
      for (let row = i; row < nc; row++) out[place(row, i)] = m[i]![row]!;
    }
  });
  return out;
}

/** The random effects of the given columns, b = R⁻¹ b' in every level */
export function effectsFromBases(s: MixedModelStructure, bases: readonly (ColumnBasis | undefined)[], b: readonly number[]): number[] {
  const out = b.slice();
  s.terms.forEach((t, k) => {
    const basis = bases[k];
    if (basis === undefined) return;
    const nc = t.columns.length;
    for (let l = 0; l < t.nLevels; l++) {
      const at = t.zOffset + l * nc;
      solveUpper(basis.r, b.slice(at, at + nc)).forEach((v, j) => (out[at + j] = v));
    }
  });
  return out;
}

/** A fit's structure and θ on orthogonal bases of its columns, with what takes its quantities back */
export interface BasisView {
  structure: MixedModelStructure;
  theta: number[];
  /** A covariance matrix of the fixed effects of the basis, in the units of the given X: R⁻¹ V R⁻ᵀ */
  fixedCovariance: (v: readonly (readonly number[])[]) => number[][];
  /** The other way: R V R' */
  fixedCovarianceOnBasis: (v: readonly (readonly number[])[]) => number[][];
  /** Fixed effects of the basis in the units of the given X: R⁻¹ β */
  fixedEffects: (beta: readonly number[]) => number[];
  /** Rows of a contrast matrix L of the given fixed effects, for those of the basis: L R⁻¹ */
  contrasts: (rows: readonly (readonly number[])[]) => number[][];
  /**
   * The matrix that takes the variance parameters of the basis (each term's covariance matrix, lower triangle by
   * columns, then σ²) to those of the given columns: Σ = R⁻¹ Σ' R⁻ᵀ
   */
  varianceMap: () => number[][];
}

/**
 * The view of a fit on orthogonal bases for the functions that take derivatives in the variance parameters, whose
 * matrices square the condition of the columns again; undefined where every column has more than `limit` of its norm
 * outside those before it (the quantities are then computed as they are)
 */
export function basisView(s: MixedModelStructure, theta: readonly number[], limit: number): BasisView | undefined {
  const x = s.xColNames.length < 2 ? undefined : columnBasis(s.x);
  const all = s.terms.map((t) => (t.columns.length < 2 ? undefined : columnBasis(t.matrix)));
  const bases = all.map((b) => (b !== undefined && b.smallest < limit ? b : undefined));
  if (bases.every((b) => b === undefined) && !(x !== undefined && x.smallest < limit)) return undefined;
  const p = s.xColNames.length;
  const rx = x?.r ?? Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? 1 : 0)));
  const fixedEffects = (beta: readonly number[]): number[] => solveUpper(rx, beta);
  return {
    structure: { ...onBases(s, bases), ...(x === undefined ? {} : { x: x.q }) },
    theta: thetaOnBases(s, bases, theta, false),
    fixedEffects,
    fixedCovariance: (v) => covarianceFromBasis(rx, v),
    fixedCovarianceOnBasis: (v) => {
      const times = (rows: readonly (readonly number[])[]): number[][] => rx.map((r) => rows[0]!.map((_, j) => r.reduce((sum, c, i) => (c === 0 ? sum : sum + c * rows[i]![j]!), 0)));
      const half = times(v);
      return times(rx.map((_, j) => half.map((row) => row[j]!)));
    },
    // (l' R⁻¹ by forward substitution with R')
    contrasts: (rows) => rows.map((l) => {
      const out = l.slice();
      for (let j = 0; j < p; j++) {
        for (let i = 0; i < j; i++) out[j]! -= rx[i]![j]! * out[i]!;
        out[j]! /= rx[j]![j]!;
      }
      return out;
    }),
    varianceMap: () => {
      const blocks: { at: number; m: number[][] }[] = [];
      let at = 0;
      s.terms.forEach((t, k) => {
        const nc = t.columns.length;
        const pairs = Array.from({ length: nc }, (_, b) => Array.from({ length: nc - b }, (_, i) => [b + i, b] as const)).flat();
        const unit = Array.from({ length: nc }, (_, i) => Array.from({ length: nc }, (_, j) => (i === j ? 1 : 0)));
        // the columns of R⁻¹
        const inverse = bases[k] === undefined ? unit : unit.map((e) => solveUpper(bases[k]!.r, e));
        blocks.push({ at, m: pairs.map(([a, b]) => pairs.map(([c, d]) => inverse[c]![a]! * inverse[d]![b]! + (c === d ? 0 : inverse[d]![a]! * inverse[c]![b]!))) });
        at += pairs.length;
      });
      blocks.push({ at, m: [[1]] });
      const out = Array.from({ length: at + 1 }, () => new Array<number>(at + 1).fill(0));
      for (const block of blocks) block.m.forEach((row, i) => row.forEach((v, j) => (out[block.at + i]![block.at + j] = v)));
      return out;
    },
  };
}

/**
 * The coordinates in which the random effects of one term are fitted: column c is (z_c - centre_c) / 2^exp_c, the centre
 * taken out through the term's intercept. With b the effects of the columns as given, b* = T b, T = [[1, centre'],
 * [0, diag(2^exp)]], so the term's covariance factor is the rotation to lower-triangular form of T^-1 L*.
 */
export interface TermCoordinates { centre: number[]; exp: number[]; active: boolean }

/** A covariate of a random slope whose middle is more than this many half-ranges from 0 is centred */
const FAR_FROM_ZERO = 8;

/**
 * The coordinate of a slope's column with the least and the largest value given (0 included for rows without it);
 * `far`: the half-ranges of its middle from 0 beyond which it is centred
 */
export function slopeCoordinate(lo: number, hi: number, hasIntercept: boolean, far = FAR_FROM_ZERO): { centre: number; exp: number } {
  const mid = lo / 2 + hi / 2, half = hi / 2 - lo / 2;
  const centre = hasIntercept && half > 0 && Math.abs(mid) > far * half ? mid : 0;
  const size = Math.max(Math.abs(lo - centre), Math.abs(hi - centre));
  return { centre, exp: size > 0 && Number.isFinite(size) && (size < 1 || size > 256) ? Math.round(Math.log2(size)) : 0 };
}

/** The lower-triangular L with a diagonal >= 0 and the rotation Q with A Q = L (the same covariance A A' = L L') */
export function lowerFactor(A: readonly (readonly number[])[]): { L: number[][]; Q: number[][] } {
  const k = A.length;
  const L = A.map((r) => r.slice());
  const Q: number[][] = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)));
  for (let r = 0; r < k; r++) {
    const size = Math.hypot(...L[r]!);
    for (let c = r + 1; c < k; c++) {
      const x = L[r]![r]!, y = L[r]![c]!, h = Math.hypot(x, y);
      if (y === 0) continue;
      for (const M of [L, Q]) for (const row of M) { const p = row[r]!, q = row[c]!; row[r] = (x * p + y * q) / h; row[c] = (x * q - y * p) / h; }
      L[r]![c] = 0;
    }
    // (what is left of a row in the span of those above it is rounding: a variance of 0)
    if (Math.abs(L[r]![r]!) < 1e-13 * size) L[r]![r] = 0;
    if (L[r]![r]! < 0) for (const M of [L, Q]) for (const row of M) row[r] = -row[r]!;
  }
  return { L, Q };
}

/** T^-1 M for a term's coordinates: a row of slopes is divided by its unit, the intercept's row loses centre times them */
export function fromSearch(t: TermCoordinates, M: readonly (readonly number[])[]): number[][] {
  const slopes = M.map((r, i) => r.map((v) => ldexp(v, -t.exp[i]!)));
  if (t.centre.some((v) => v !== 0)) slopes[0] = slopes[0]!.map((v, j) => v - t.centre.reduce((a, m, c) => (m === 0 ? a : a + m * slopes[c]![j]!), 0));
  return slopes;
}

/** T M, the inverse of {@link fromSearch} */
export function toSearch(t: TermCoordinates, M: readonly (readonly number[])[]): number[][] {
  const out = M.map((r, i) => r.map((v) => ldexp(v, t.exp[i]!)));
  if (t.centre.some((v) => v !== 0)) out[0] = M[0]!.map((v, j) => v + t.centre.reduce((a, m, c) => (m === 0 ? a : a + m * M[c]![j]!), 0));
  return out;
}
