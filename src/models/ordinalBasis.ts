// The coordinates in which clm, clmm and polr are fitted when columns of a design are nearly collinear: a product, a
// square or an interaction with a covariate far from 0 (a date, a calendar year). Centring column by column leaves x * z
// nearly parallel to z, its remainder being about origin * (z - mean z).

import { ldexp } from "../internal/summary.js";

/**
 * Below this share of a column left after the constant and the columns before it, clm and polr (Newton steps on exact
 * derivatives) are fitted on the basis: the information's condition is about the square of its inverse, 1e6, so that above
 * it the columns as they are lose no more than about 6 of the 16 digits of a double
 */
export const BASIS_SHARE = 1e-3;

export interface TriangularBasis {
  /** The means taken out of the columns (0 when `centre` is false) */
  mean: number[];
  /** The rows of Q = (X - mean) T */
  Q: number[][];
  /** Upper triangular, its diagonal powers of 2, and its inverse: the coefficients of the columns of X are T times those of Q */
  T: number[][];
  U: number[][];
  /** The least share |residual| / |column - mean| over the columns */
  share: number;
}

/** Q = (X - mean) T: each column less its projection on the constant (with `centre`) and the earlier columns of Q; U = T^-1 */
export function triangularBasis(X: readonly (readonly number[])[], centre = true): TriangularBasis {
  const p = X[0]?.length ?? 0, n = X.length;
  const mean = Array.from({ length: p }, (_, k) => (centre ? X.reduce((t, r) => t + r[k]!, 0) / n : 0));
  const cols: number[][] = [], combos: number[][] = [];
  const U = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j): number => (i === j ? 1 : 0)));
  let share = 1;
  for (let j = 0; j < p; j++) {
    const v = X.map((r) => r[j]! - mean[j]!), t = Array.from({ length: p }, (_, i): number => (i === j ? 1 : 0));
    const whole = v.reduce((s, x) => s + x * x, 0);
    for (let pass = 0; pass < 2; pass++)
      cols.forEach((col, i) => {
        const own = col.reduce((s, x) => s + x * x, 0);
        if (!(own > 0)) return;
        const c = v.reduce((s, x, m) => s + x * col[m]!, 0) / own;
        for (let m = 0; m < n; m++) v[m] = v[m]! - c * col[m]!;
        for (let m = 0; m < p; m++) t[m] = t[m]! - c * combos[i]![m]!;
        U[i]![j] = U[i]![j]! + c;
      });
    if (whole > 0) share = Math.min(share, Math.sqrt(v.reduce((s, x) => s + x * x, 0) / whole));
    // (the residual brought to about 1, as the other columns of the fit)
    const top = v.reduce((m, x) => Math.max(m, Math.abs(x)), 0), e = top > 0 ? Math.round(Math.log2(top)) : 0;
    cols.push(v.map((x) => ldexp(x, -e)));
    combos.push(t.map((x) => ldexp(x, -e)));
    for (let m = 0; m < p; m++) U[j]![m] = ldexp(U[j]![m]!, e);
  }
  return { mean, Q: X.map((_, i) => cols.map((c) => c[i]!)), T: Array.from({ length: p }, (_, i) => combos.map((c) => c[i]!)), U, share };
}

/** (row - mean) T: a row of new data in the coordinates of a basis */
export const basisRow = (b: Pick<TriangularBasis, "mean" | "T">, row: readonly number[]): number[] =>
  row.map((_, k) => row.reduce((s, v, j) => (j > k ? s : s + (v - b.mean[j]!) * b.T[j]![k]!), 0));

/** A v, leaving out the zeros of A */
export const timesVector = (A: readonly (readonly number[])[], v: readonly number[]): number[] =>
  A.map((r) => r.reduce((s, a, j) => (a === 0 ? s : s + a * v[j]!), 0));

/** The solution x of M x = b, M upper triangular */
export function solveUpper(M: readonly (readonly number[])[], b: readonly number[]): number[] {
  const x = b.slice();
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < x.length; j++) if (M[i]![j] !== 0) x[i] = x[i]! - M[i]![j]! * x[j]!;
    if (M[i]![i] !== 1) x[i] = x[i]! / M[i]![i]!;
  }
  return x;
}

/** The inverse of an upper triangular matrix */
export function inverseUpper(M: readonly (readonly number[])[]): number[][] {
  const columns = M.map((_, j) => solveUpper(M, M.map((_, i) => (i === j ? 1 : 0))));
  return M.map((_, i) => columns.map((c) => c[i]!));
}

/** The solution x of M' x = b, M upper triangular */
export function solveUpperTransposed(M: readonly (readonly number[])[], b: readonly number[]): number[] {
  const x = b.slice();
  for (let j = 0; j < x.length; j++) {
    for (let q = 0; q < j; q++) if (M[q]![j] !== 0) x[j] = x[j]! - M[q]![j]! * x[q]!;
    if (M[j]![j] !== 1) x[j] = x[j]! / M[j]![j]!;
  }
  return x;
}

/**
 * The columns of a design whose coefficients are held at sum_k T_rk b_k = value (row `r` of the upper triangular `T`): the
 * others are free on `X` (a basis again), and the column `unit` times the value is an offset. `of` takes the coefficients
 * of the given columns to those of `X`; `T` and `share` are of the new basis
 */
export function heldColumns(Q: readonly (readonly number[])[], T: readonly (readonly number[])[] | undefined, r: number): {
  X: number[][]; unit: number[]; of: (b: readonly number[]) => number[]; ratio: number[]; T: number[][];
} {
  const own = T?.[r]?.[r] ?? 1;
  const ratio = (Q[0] ?? []).map((_, k) => (k === r || T === undefined ? 0 : T[r]![k]! / own)).filter((_, k) => k !== r);
  const rest = Q.map((row) => row.filter((_, k) => k !== r).map((v, k) => (ratio[k] === 0 ? v : v - row[r]! * ratio[k]!)));
  const unit = Q.map((row) => row[r]! / own);
  const identity = ratio.map((_, i) => ratio.map((_, j): number => (i === j ? 1 : 0)));
  if (ratio.every((v) => v === 0)) return { X: rest, unit, of: (b) => b.filter((_, k) => k !== r), ratio, T: identity };
  const again = triangularBasis(rest, false);
  return { X: again.Q, unit, of: (b) => timesVector(again.U, b.filter((_, k) => k !== r)), ratio, T: again.T };
}
