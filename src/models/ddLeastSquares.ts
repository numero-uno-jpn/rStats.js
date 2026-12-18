// Least squares in double-double arithmetic for the fits from a formula and their analyses of variance.
//
// Written for rStats.js (no ported code): a textbook Householder QR decomposition (Golub and Van Loan, Matrix
// Computations, 5.2) of columns already known to be linearly independent (the columns kept, in pivoted order, by the
// double-precision decomposition of src/linalg/qr.ts, which decides the rank and the aliased columns exactly as lm
// does), carried out in double-double (src/special/dd.ts). The reflections use LINPACK's sign convention (the
// diagonal of R has the opposite sign of the column's leading element), so the effects Q'y have the signs of R's.
// Sums of squares that are small differences of large numbers (data with a large mean) are then accurate to about
// 1e-30 relative to the data's sum of squares instead of 1e-16.

import { ddAdd, ddDiv, ddMul, ddSub, isDoubleDouble, prodErrScaled, SPLITTER, twoProd, twoSum, type DD } from "../special/dd.js";

const ZERO: DD = [0, 0];

export function ddSqrt(a: DD): DD {
  if (!(a[0] > 0)) return [Math.sqrt(a[0]), 0];
  const s = Math.sqrt(a[0]);
  const e = ddSub(a, twoProd(s, s));
  return twoSum(s, e[0] / (2 * s));
}

/** Square roots of the weights in double-double (1 without weights) */
export function ddSqrtWeights(w: readonly number[] | undefined, n: number): DD[] {
  return Array.from({ length: n }, (_, i) => (w === undefined ? ([1, 0] as DD) : ddSqrt([w[i]!, 0])));
}

/** Result of {@link ddLeastSquares}. */
export interface DDLeastSquares {
  /** Q'y, one element per row: the effects of the columns, then the residual coordinates. */
  qty: DD[];
  /** Coefficients of the columns, in the order given. */
  coef: DD[];
}

/**
 * Least squares of y on the given columns (all assumed linearly independent; rows already scaled by the square roots
 * of the weights).
 *
 * @param cols The columns (each with one entry per row).
 * @param y The response.
 */
export function ddLeastSquares(cols: readonly (readonly DD[])[], y: readonly DD[]): DDLeastSquares {
  return ddLeastSquaresMulti(cols, y, []).fit;
}

/**
 * {@link ddLeastSquares}, and Q'v for more vectors (with the same decomposition of the columns).
 *
 * @param vectors More vectors (each with one entry per row) to transform by Q'.
 */
export function ddLeastSquaresMulti(
  cols: readonly (readonly DD[])[],
  y: readonly DD[],
  vectors: readonly (readonly DD[])[],
): { fit: DDLeastSquares; qtv: DD[][] } {
  return isDoubleDouble() ? ddLeastSquaresFast(cols, y, vectors) : ddLeastSquaresPlain(cols, y, vectors);
}

// The kernels of the reflections below are the operations of ddMul, ddAdd and ddSub (src/special/dd.ts) written out
// in the same order on numbers (a product beyond the double range, or whose error term overflows, as there): the same
// bits without an array per operation (1.47.0: a factor of 300 levels on 3000 rows spent 5 s in the decomposition,
// a third of it allocating and collecting the arrays; experiments/w147/w1num/c7-mm.mts)

/** A column as its high and low parts */
interface Split {
  h: Float64Array;
  l: Float64Array;
}

const split = (c: readonly DD[]): Split => {
  const h = new Float64Array(c.length);
  const l = new Float64Array(c.length);
  c.forEach((v, i) => {
    h[i] = v[0];
    l[i] = v[1];
  });
  return { h, l };
};
const joined = (c: Split): DD[] => Array.from(c.h, (v, i): DD => [v, c.l[i]!]);

/** sum_{i = from}^{to - 1} (xh_i, xl_i) (yh_i, yl_i) as the loop of ddAdd(t, ddMul(x_i, y_i)) from 0 */
function dot(xh: Float64Array, xl: Float64Array, yh: Float64Array, yl: Float64Array, from: number, to: number): DD {
  let th = 0;
  let tl = 0;
  for (let i = from; i < to; i++) {
    const a0 = xh[i]!;
    const a1 = xl[i]!;
    const b0 = yh[i]!;
    const b1 = yl[i]!;
    // ddMul
    let mh: number;
    let ml: number;
    const p1 = a0 * b0;
    if (Number.isFinite(p1)) {
      const t2 = SPLITTER * a0;
      const ah = t2 - (t2 - a0);
      const al = a0 - ah;
      const t5 = SPLITTER * b0;
      const bh = t5 - (t5 - b0);
      const bl = b0 - bh;
      let e8 = ah * bh - p1 + ah * bl + al * bh + al * bl;
      if (!Number.isFinite(e8)) e8 = prodErrScaled(a0, b0);
      const u9 = e8 + (a0 * b1 + a1 * b0);
      mh = p1 + u9;
      ml = u9 - (mh - p1);
    } else {
      mh = p1;
      ml = 0;
    }
    // ddAdd
    const s1 = th + mh;
    if (!Number.isFinite(s1)) {
      th = s1;
      tl = 0;
      continue;
    }
    const bb2 = s1 - th;
    const e3 = th - (s1 - bb2) + (mh - bb2);
    const s4 = tl + ml;
    const bb5 = s4 - tl;
    const e6 = tl - (s4 - bb5) + (ml - bb5);
    const u7 = e3 + s4;
    const s8 = s1 + u7;
    const w10 = u7 - (s8 - s1) + e6;
    th = s8 + w10;
    tl = w10 - (th - s8);
  }
  return [th, tl];
}

/** (yh_i, yl_i) = ddSub(y_i, ddMul(f, x_i)) for i = from..to - 1 */
function axpy(f0: number, f1: number, xh: Float64Array, xl: Float64Array, yh: Float64Array, yl: Float64Array, from: number, to: number): void {
  for (let i = from; i < to; i++) {
    const b0 = xh[i]!;
    const b1 = xl[i]!;
    // ddMul(f, x_i)
    let mh: number;
    let ml: number;
    const p1 = f0 * b0;
    if (Number.isFinite(p1)) {
      const t2 = SPLITTER * f0;
      const ah = t2 - (t2 - f0);
      const al = f0 - ah;
      const t5 = SPLITTER * b0;
      const bh = t5 - (t5 - b0);
      const bl = b0 - bh;
      let e8 = ah * bh - p1 + ah * bl + al * bh + al * bl;
      if (!Number.isFinite(e8)) e8 = prodErrScaled(f0, b0);
      const u9 = e8 + (f0 * b1 + f1 * b0);
      mh = p1 + u9;
      ml = u9 - (mh - p1);
    } else {
      mh = p1;
      ml = 0;
    }
    // ddSub(y_i, m)
    const a0 = yh[i]!;
    const a1 = yl[i]!;
    const n1 = -mh;
    const n2 = -ml;
    const s3 = a0 + n1;
    if (!Number.isFinite(s3)) {
      yh[i] = s3;
      yl[i] = 0;
      continue;
    }
    const bb4 = s3 - a0;
    const e5 = a0 - (s3 - bb4) + (n1 - bb4);
    const s6 = a1 + n2;
    const bb7 = s6 - a1;
    const e8 = a1 - (s6 - bb7) + (n2 - bb7);
    const u9 = e5 + s6;
    const s10 = s3 + u9;
    const w12 = u9 - (s10 - s3) + e8;
    const s13 = s10 + w12;
    yh[i] = s13;
    yl[i] = w12 - (s13 - s10);
  }
}

/** ddLeastSquaresPlain with the columns held as high and low parts and the kernels above: the same bits */
function ddLeastSquaresFast(
  cols: readonly (readonly DD[])[],
  y: readonly DD[],
  vectors: readonly (readonly DD[])[],
): { fit: DDLeastSquares; qtv: DD[][] } {
  const n = y.length;
  const p = Math.min(cols.length, n);
  const a = cols.map(split);
  const b = split(y);
  const extra = vectors.map(split);
  const diag: DD[] = [];
  for (let k = 0; k < p; k++) {
    const v = a[k]!;
    const vh = v.h;
    const vl = v.l;
    const ss = dot(vh, vl, vh, vl, k, n);
    const sh = ss[0];
    const sl = ss[1];
    if (sh === 0) {
      diag.push(ZERO);
      continue;
    }
    const norm = ddSqrt([sh, sl]);
    const alpha: DD = vh[k]! < 0 ? [-norm[0], -norm[1]] : norm;
    const vk = ddAdd([vh[k]!, vl[k]!], alpha);
    vh[k] = vk[0];
    vl[k] = vk[1];
    const denom = ddMul(alpha, vk);
    const reflect = (c: Split): void => {
      const f = ddDiv(dot(vh, vl, c.h, c.l, k, n), denom);
      axpy(f[0], f[1], vh, vl, c.h, c.l, k, n);
    };
    for (let j = k + 1; j < cols.length; j++) reflect(a[j]!);
    reflect(b);
    for (const c of extra) reflect(c);
    diag.push([-alpha[0], -alpha[1]]);
  }
  const coef: DD[] = new Array<DD>(p).fill(ZERO);
  for (let j = p - 1; j >= 0; j--) {
    let s: DD = [b.h[j]!, b.l[j]!];
    for (let k = j + 1; k < p; k++) s = ddSub(s, ddMul([a[k]!.h[j]!, a[k]!.l[j]!], coef[k]!));
    coef[j] = ddDiv(s, diag[j]!);
  }
  return { fit: { qty: joined(b), coef }, qtv: extra.map(joined) };
}

/** The decomposition on arrays of double-double numbers (and with double-double switched off, src/special/dd.ts) */
function ddLeastSquaresPlain(
  cols: readonly (readonly DD[])[],
  y: readonly DD[],
  vectors: readonly (readonly DD[])[],
): { fit: DDLeastSquares; qtv: DD[][] } {
  const n = y.length;
  const p = Math.min(cols.length, n);
  const a = cols.map((c) => c.slice());
  const b = y.slice();
  const extra = vectors.map((v) => v.slice());
  const diag: DD[] = [];
  for (let k = 0; k < p; k++) {
    const v = a[k]!;
    let s: DD = ZERO;
    for (let i = k; i < n; i++) s = ddAdd(s, ddMul(v[i]!, v[i]!));
    if (s[0] === 0) {
      diag.push(ZERO);
      continue;
    }
    const norm = ddSqrt(s);
    const alpha: DD = v[k]![0] < 0 ? [-norm[0], -norm[1]] : norm;
    // H = I - u u' / (alpha u_k) with u = v + alpha e_k; H v = -alpha e_k
    v[k] = ddAdd(v[k]!, alpha);
    const denom = ddMul(alpha, v[k]!);
    const reflect = (c: DD[]): void => {
      let t: DD = ZERO;
      for (let i = k; i < n; i++) t = ddAdd(t, ddMul(v[i]!, c[i]!));
      const f = ddDiv(t, denom);
      for (let i = k; i < n; i++) c[i] = ddSub(c[i]!, ddMul(f, v[i]!));
    };
    for (let j = k + 1; j < cols.length; j++) reflect(a[j]!);
    reflect(b);
    for (const c of extra) reflect(c);
    diag.push([-alpha[0], -alpha[1]]);
  }
  // back substitution with R (diagonal in diag, above it the transformed columns)
  const coef: DD[] = new Array<DD>(p).fill(ZERO);
  for (let j = p - 1; j >= 0; j--) {
    let s = b[j]!;
    for (let k = j + 1; k < p; k++) s = ddSub(s, ddMul(a[k]![j]!, coef[k]!));
    coef[j] = ddDiv(s, diag[j]!);
  }
  return { fit: { qty: b, coef }, qtv: extra };
}

/** Sum of squares of the elements from..to-1 */
export function ddSumSquares(v: readonly DD[], from = 0, to = v.length): DD {
  let s: DD = ZERO;
  for (let i = from; i < to; i++) s = ddAdd(s, ddMul(v[i]!, v[i]!));
  return s;
}
