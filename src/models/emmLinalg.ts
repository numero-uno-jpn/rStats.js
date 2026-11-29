// Small dense matrix helpers for the estimated marginal means (1.23.0): products, transposes, symmetric inverses
// and solves by Cholesky, Gram-Schmidt row bases, ranks. Matrices are arrays of rows.
//
// Written for rStats.js (no ported code).

/** A matrix as an array of rows */
export type Mat = number[][];

export const zeros = (r: number, c: number): Mat => Array.from({ length: r }, () => new Array<number>(c).fill(0));

export const identity = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

export function transpose(a: readonly (readonly number[])[], ncol?: number): Mat {
  const r = a.length;
  const c = ncol ?? a[0]?.length ?? 0;
  const out = zeros(c, r);
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) out[j]![i] = a[i]![j]!;
  return out;
}

export function mul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat {
  const r = a.length;
  const k = b.length;
  const c = b[0]?.length ?? 0;
  const out = zeros(r, c);
  for (let i = 0; i < r; i++) {
    const ai = a[i]!;
    const oi = out[i]!;
    for (let l = 0; l < k; l++) {
      const v = ai[l]!;
      if (v === 0) continue;
      const bl = b[l]!;
      for (let j = 0; j < c; j++) oi[j]! += v * bl[j]!;
    }
  }
  return out;
}

/** a' b */
export function crossMul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): Mat {
  const n = a.length;
  const r = a[0]?.length ?? 0;
  const c = b[0]?.length ?? 0;
  const out = zeros(r, c);
  for (let l = 0; l < n; l++) {
    const al = a[l]!;
    const bl = b[l]!;
    for (let i = 0; i < r; i++) {
      const v = al[i]!;
      if (v === 0) continue;
      const oi = out[i]!;
      for (let j = 0; j < c; j++) oi[j]! += v * bl[j]!;
    }
  }
  return out;
}

export const mulVec = (a: readonly (readonly number[])[], x: readonly number[]): number[] => a.map((row) => row.reduce((s, v, j) => s + v * x[j]!, 0));

export const dot = (x: readonly number[], y: readonly number[]): number => x.reduce((s, v, i) => s + v * y[i]!, 0);

export const add = (a: Mat, b: readonly (readonly number[])[], f = 1): Mat => a.map((row, i) => row.map((v, j) => v + f * b[i]![j]!));

export const scale = (a: readonly (readonly number[])[], f: number): Mat => a.map((row) => row.map((v) => v * f));

export const trace = (a: readonly (readonly number[])[]): number => a.reduce((s, row, i) => s + row[i]!, 0);

/** tr(a b) without forming the product */
export function traceMul(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i]!;
    for (let j = 0; j < ai.length; j++) s += ai[j]! * b[j]![i]!;
  }
  return s;
}

/** The upper Cholesky factor R (R'R = a) of a symmetric positive definite matrix, or undefined if not positive definite */
export function cholUpper(a: readonly (readonly number[])[]): Mat | undefined {
  const n = a.length;
  const r = zeros(n, n);
  for (let j = 0; j < n; j++) {
    let d = a[j]![j]!;
    for (let k = 0; k < j; k++) d -= r[k]![j]! * r[k]![j]!;
    if (!(d > 0)) return undefined;
    const rjj = Math.sqrt(d);
    r[j]![j] = rjj;
    for (let i = j + 1; i < n; i++) {
      let s = a[j]![i]!;
      for (let k = 0; k < j; k++) s -= r[k]![j]! * r[k]![i]!;
      r[j]![i] = s / rjj;
    }
  }
  return r;
}

/** The inverse of a symmetric positive definite matrix (symmetrised), or undefined if not positive definite */
export function symInverse(a: readonly (readonly number[])[]): Mat | undefined {
  const n = a.length;
  const r = cholUpper(a);
  if (r === undefined) return undefined;
  // R^-1 (upper)
  const ri = zeros(n, n);
  for (let j = 0; j < n; j++) {
    ri[j]![j] = 1 / r[j]![j]!;
    for (let i = j - 1; i >= 0; i--) {
      let s = 0;
      for (let k = i + 1; k <= j; k++) s += r[i]![k]! * ri[k]![j]!;
      ri[i]![j] = -s / r[i]![i]!;
    }
  }
  // a^-1 = R^-1 R^-T
  const out = zeros(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let s = 0;
      for (let k = j; k < n; k++) s += ri[i]![k]! * ri[j]![k]!;
      out[i]![j] = s;
      out[j]![i] = s;
    }
  }
  return out;
}

/**
 * An orthonormal basis of the rows of `a` taken in their order (modified Gram-Schmidt, twice for accuracy); a row
 * whose remainder is below `tol` times its norm is dependent and skipped. Returns the basis and the indices of the
 * rows kept.
 */
export function rowBasis(a: readonly (readonly number[])[], tol = 1e-7): { basis: Mat; kept: number[] } {
  const basis: Mat = [];
  const kept: number[] = [];
  a.forEach((row, i) => {
    const norm0 = Math.hypot(...row);
    if (!(norm0 > 0) || !Number.isFinite(norm0)) return;
    let v = row.map((x) => x / norm0);
    for (let pass = 0; pass < 2; pass++) {
      for (const q of basis) {
        const c = dot(v, q);
        v = v.map((x, j) => x - c * q[j]!);
      }
    }
    const norm = Math.hypot(...v);
    if (norm > tol) {
      basis.push(v.map((x) => x / norm));
      kept.push(i);
    }
  });
  return { basis, kept };
}

/** The power of two nearest to the largest absolute value of a column (1 for a column of zeros or non-finite values) */
export function columnScale(values: Iterable<number>): number {
  let m = 0;
  for (const v of values) if (Number.isFinite(v)) m = Math.max(m, Math.abs(v));
  if (!(m > 0)) return 1;
  return 2 ** Math.round(Math.log2(m));
}
