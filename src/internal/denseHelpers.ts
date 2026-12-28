// Small dense-array helpers that several models used to define for themselves. Each one is the computation those copies
// shared, with the same operations in the same order, so that no result changes.

import { orderStatistics } from "./sortNumbers.js";

/** An r by c matrix of zeros (c defaults to r), as an array of rows. */
export function zeros(r: number, c: number = r): number[][] {
  return Array.from({ length: r }, () => new Array<number>(c).fill(0));
}

/** The inner product, summed from the first element on (a is the length that counts). */
export function dot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

/** The matrix product a b of arrays of rows: out[i][j] accumulates a[i][k] * b[k][j] over k = 0, 1, ... */
export function mul(a: number[][], b: number[][]): number[][] {
  const out = zeros(a.length, b[0]?.length ?? 0);
  for (let i = 0; i < a.length; i++) {
    for (let k = 0; k < (a[0]?.length ?? 0); k++) {
      for (let j = 0; j < (b[0]?.length ?? 0); j++) out[i]![j]! += a[i]![k]! * b[k]![j]!;
    }
  }
  return out;
}

/** The median of a sample; NaN for an empty one; the mean of the two middle values for an even length. */
export function median(v: readonly number[]): number {
  const n = v.length, m = n >> 1;
  if (n === 0) return NaN;
  const at = orderStatistics(v);
  return n % 2 === 1 ? at(m)! : (at(m - 1)! + at(m)!) / 2;
}

/** Solves L L' x = b for a lower-triangular Cholesky factor L (a division by the diagonal in both passes). */
export function cholSolve(L: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = L.length;
  const z = b.slice();
  for (let i = 0; i < n; i++) {
    let s = z[i]!;
    for (let k = 0; k < i; k++) s -= L[i]![k]! * z[k]!;
    z[i] = s / L[i]![i]!;
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = z[i]!;
    for (let k = i + 1; k < n; k++) s -= L[k]![i]! * z[k]!;
    z[i] = s / L[i]![i]!;
  }
  return z;
}

/** Solves with the factor of the coxph-style Cholesky (unit forward pass, a zero diagonal gives a zero entry). */
export function cholSolveLdl(m: readonly number[][], b: readonly number[]): number[] {
  const p = m.length;
  const y = b.slice();
  for (let i = 0; i < p; i++) {
    let v = y[i]!;
    for (let j = 0; j < i; j++) v -= y[j]! * m[i]![j]!;
    y[i] = v;
  }
  for (let i = p - 1; i >= 0; i--) {
    if (m[i]![i] === 0) {
      y[i] = 0;
      continue;
    }
    let v = y[i]! / m[i]![i]!;
    for (let j = i + 1; j < p; j++) v -= y[j]! * m[j]![i]!;
    y[i] = v;
  }
  return y;
}
