// Well-conditioned coordinates of a design matrix. The columns of a model such as x + I(x^2) or x * z with x far from 0
// (a date, a calendar year) are nearly collinear although the model is the one at the origin: X = Q R, with the columns
// of Q orthogonal of mean square 1 and R upper triangular, is the same model with coefficients g = R b. An iteration, the
// rank and the variance of a prediction taken in g do not depend on the origin or the unit of a covariate.

import { solveUpper } from "./mixedBasis.js";

/** The orthogonal basis of a design */
export interface DesignBasis {
  /** The rows of Q; a column aliased with earlier ones is 0 */
  q: number[][];
  /** X = Q R; the diagonal entry of an aliased column is 1, so that its coefficient is that of the design */
  r: number[][];
  /** The columns that are linear combinations of earlier ones to the rounding of the columns themselves */
  aliased: Set<number>;
  /** The least share (as a norm) of a column that is not aliased left outside the columns before it */
  smallest: number;
}

/** A design whose `smallest` is below this is fitted in its orthogonal basis */
export const ILL_CONDITIONED = 1e-2;

/**
 * What is left of a column outside the earlier ones is rounding when it is below this times the largest term of the
 * combination of the columns that gives it (for y = 2 (x - 45000) next to x those terms are near 90000, not near y)
 */
const ROUNDING = 2e-14;

/**
 * Q and R by Gram-Schmidt, each column orthogonalised twice. The columns must be within a few hundred powers of 2 of 1
 * (their squares are summed). The columns of `without` are left out as aliased ones are.
 * `sizes`: the root mean squares of the columns before a constant was taken out of them, for the measures of what is left
 */
export function designBasis(x: readonly (readonly number[])[], without: ReadonlySet<number> = new Set(), sizes?: readonly number[]): DesignBasis {
  const n = x.length,
    p = x[0]?.length ?? 0;
  const r = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  const columns: number[][] = [],
    // column j of T = R^-1: q_j = sum_k T[k][j] x_k
    back: number[][] = [];
  const aliased = new Set<number>(),
    norms: number[] = [];
  const rootMeanSquare = (v: readonly number[]): number => Math.sqrt(v.reduce((s, a) => s + a * a, 0) / n);
  let smallest = 1;
  for (let j = 0; j < p; j++) {
    const v = x.map((row) => row[j]!),
      norm = sizes?.[j] ?? rootMeanSquare(v),
      t = new Array<number>(p).fill(0);
    t[j] = 1;
    norms.push(norm);
    for (let pass = 0; pass < 2; pass++)
      for (let k = 0; k < j; k++) {
        if (aliased.has(k)) continue;
        const q = columns[k]!;
        const c = q.reduce((s, a, i) => s + a * v[i]!, 0) / n;
        r[k]![j]! += c;
        for (let i = 0; i < n; i++) v[i]! -= c * q[i]!;
        for (let i = 0; i <= k; i++) t[i]! -= c * back[k]![i]!;
      }
    const left = rootMeanSquare(v);
    let terms = 0;
    for (let k = 0; k <= j; k++) terms = Math.max(terms, Math.abs(t[k]!) * norms[k]!);
    if (without.has(j) || !(left > ROUNDING * terms)) {
      for (let k = 0; k < j; k++) if (without.has(j)) r[k]![j] = 0;
      aliased.add(j);
      columns.push(new Array<number>(n).fill(0));
      back.push(t);
      r[j]![j] = 1;
      continue;
    }
    smallest = Math.min(smallest, left / norm);
    r[j]![j] = left;
    columns.push(v.map((a) => a / left));
    back.push(t.map((a) => a / left));
  }
  return { q: x.map((_, i) => columns.map((c) => c[i]!)), r, aliased, smallest };
}

/** The coefficients of the basis from those of the design: R b */
export function toBasis(r: readonly (readonly number[])[], b: readonly number[]): number[] {
  return r.map((row, i) => row.reduce((s, v, j) => (j < i || v === 0 ? s : s + v * b[j]!), 0));
}

/** A row l of a contrast of the design's coefficients as a row of the basis's: l' R^-1, by forward substitution */
export function rowOnBasis(r: readonly (readonly number[])[], l: readonly number[]): number[] {
  const out = l.slice();
  for (let j = 0; j < out.length; j++) {
    for (let i = 0; i < j; i++) if (r[i]![j] !== 0) out[j]! -= r[i]![j]! * out[i]!;
    out[j]! /= r[j]![j]!;
  }
  return out;
}

/**
 * The covariance matrix of the design's coefficients from that of the basis's, R^-1 V R^-T; parameters after the
 * coefficients (log scales) are left as they are
 */
export function covarianceOfDesign(r: readonly (readonly number[])[], v: readonly (readonly number[])[]): number[][] {
  const p = r.length;
  const half = v.map((row) => [...solveUpper(r, row.slice(0, p)), ...row.slice(p)]);
  const whole = v.map((_, j) => {
    const column = half.map((row) => row[j]!);
    return [...solveUpper(r, column.slice(0, p)), ...column.slice(p)];
  });
  return whole.map((column, j) => column.map((_, i) => (whole[i]![j]! + whole[j]![i]!) / 2));
}

/**
 * Coordinates of a model matrix in which the products of its columns lose no digits: the columns less their means (those
 * beside a column of 1), divided by their sizes, on an orthogonal basis
 */
export interface DesignCoordinates {
  /** The rows in the coordinates */
  q: number[][];
  /** A row of the model matrix (of new data) in the coordinates */
  row(x: readonly number[]): number[];
  /** The coefficients of the columns given from those of the coordinates */
  beta(g: readonly number[]): number[];
  /** Their covariance matrix from that in the coordinates */
  cov(v: readonly (readonly number[])[]): number[][];
  /** The logarithm of the determinant that takes X'WX in the coordinates to that of the columns given, halved */
  logDet: number;
}

/**
 * A model matrix with a column that lies within this share of its size in the span of the columns before it (a year and
 * its square) loses half of the digits or more in X'WX; a year alone does not reach it
 */
const COLLINEAR = 1e-4;

/** {@link DesignCoordinates} of a model matrix whose columns are nearly collinear; undefined for any other */
export function designCoordinates(X: readonly (readonly number[])[]): DesignCoordinates | undefined {
  const n = X.length, p = X[0]?.length ?? 0;
  if (p < 2 || n < p || !X.every((r) => r.every(Number.isFinite))) return undefined;
  const size = X[0]!.map((_, j) => X.reduce((m, r) => Math.max(m, Math.abs(r[j]!)), 0) || 1);
  if (!(designBasis(X.map((r) => r.map((v, j) => v / size[j]!))).smallest < COLLINEAR)) return undefined;
  const icol = X[0]!.findIndex((_, j) => X.every((r) => r[j] === 1));
  // (the mean from the first value, so that a common value is taken out exactly)
  const mean = X[0]!.map((_, j) => (icol < 0 || j === icol ? 0 : X[0]![j]! + X.reduce((s, r) => s + (r[j]! - X[0]![j]!) / n, 0)));
  const scale = X[0]!.map((_, j) => (j === icol ? 1 : X.reduce((m, r) => Math.max(m, Math.abs(r[j]! - mean[j]!)), 0) || 1));
  const basis = designBasis(X.map((r) => r.map((v, j) => (v - mean[j]!) / scale[j]!)));
  if (basis.aliased.size > 0) return undefined;
  // b_j = c_j / s_j, the intercept c_0 - sum_j mean_j b_j
  const A = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? 1 / scale[j]! : i === icol ? -mean[j]! / scale[j]! : 0)));
  const times = (r: readonly number[], v: readonly number[]): number => r.reduce((s, a, j) => (a === 0 ? s : s + a * v[j]!), 0);
  return {
    q: basis.q,
    row: (x) => rowOnBasis(basis.r, x.map((v, j) => (v - (icol < 0 ? 0 : mean[j]! * x[icol]!)) / scale[j]!)),
    beta: (g) => { const c = solveUpper(basis.r, g); return A.map((r) => times(r, c)); },
    cov: (v) => { const C = covarianceOfDesign(basis.r, v); return A.map((ra) => A.map((rb) => times(ra, C.map((row) => times(rb, row))))); },
    logDet: basis.r.reduce((s, r, j) => s + Math.log(r[j]! * scale[j]!), 0),
  };
}
