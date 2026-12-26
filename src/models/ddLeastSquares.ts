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
export interface Split {
  h: Float64Array;
  l: Float64Array;
}

export const split = (c: readonly DD[]): Split => {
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
  const b = split(y);
  const extra = vectors.map(split);
  const coef = reflectInPlace(cols.map(split), b, extra);
  return { fit: { qty: joined(b), coef }, qtv: extra.map(joined) };
}

/** {@link ddLeastSquares} of columns and a response held as high and low parts, which are overwritten: y becomes Q'y */
export function ddLeastSquaresSplit(cols: readonly Split[], y: Split): { qty: Split; coef: DD[] } {
  if (isDoubleDouble()) return { coef: reflectInPlace(cols, y, []), qty: y };
  const { fit } = ddLeastSquaresPlain(cols.map(joined), joined(y), []);
  return { coef: fit.coef, qty: split(fit.qty) };
}

/** The reflections of the columns a applied to a, b and extra in place; returns the coefficients of b on the columns */
function reflectInPlace(a: readonly Split[], b: Split, extra: readonly Split[]): DD[] {
  const n = b.h.length;
  const p = Math.min(a.length, n);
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
    for (let j = k + 1; j < a.length; j++) reflect(a[j]!);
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
  return coef;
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

// The steps of ddMulNum, ddAdd, ddSub and ddMul (src/special/dd.ts) on numbers, the result in H and L: the same
// operations in the same order without an array per value, for the loops over the rows of a fit
let H = 0;
let L = 0;

function mul(a0: number, a1: number, b0: number, b1: number, on: boolean): void {
  const p = a0 * b0;
  if (!on || !Number.isFinite(p)) {
    H = p;
    L = 0;
    return;
  }
  const t = SPLITTER * a0;
  const ah = t - (t - a0);
  const al = a0 - ah;
  const u = SPLITTER * b0;
  const bh = u - (u - b0);
  const bl = b0 - bh;
  let e = ah * bh - p + ah * bl + al * bh + al * bl;
  if (!Number.isFinite(e)) e = prodErrScaled(a0, b0);
  const v = e + (a0 * b1 + a1 * b0);
  H = p + v;
  L = v - (H - p);
}

/** ddMulNum: the error term has a1 b alone (not a0 0 + a1 b, which is NaN for no finite value but may differ in a zero's sign) */
function mulNum(a0: number, a1: number, b: number, on: boolean): void {
  const p = a0 * b;
  if (!on || !Number.isFinite(p)) {
    H = p;
    L = 0;
    return;
  }
  const t = SPLITTER * a0;
  const ah = t - (t - a0);
  const al = a0 - ah;
  const u = SPLITTER * b;
  const bh = u - (u - b);
  const bl = b - bh;
  let e = ah * bh - p + ah * bl + al * bh + al * bl;
  if (!Number.isFinite(e)) e = prodErrScaled(a0, b);
  const v = e + a1 * b;
  H = p + v;
  L = v - (H - p);
}

/** ddAdd (ddSub(a, b) is add(a, -b): dd.ts forms it so) */
function add(a0: number, a1: number, b0: number, b1: number, on: boolean): void {
  const s = a0 + b0;
  if (!on || !Number.isFinite(s)) {
    H = s;
    L = 0;
    return;
  }
  const bb = s - a0;
  const e = a0 - (s - bb) + (b0 - bb);
  const t = a1 + b1;
  const cc = t - a1;
  const f = a1 - (t - cc) + (b1 - cc);
  const u = e + t;
  const v = s + u;
  const w = u - (v - s) + f;
  H = v + w;
  L = w - (H - v);
}

/** The values s_k v_k: ddMulNum(s_k, v_k) for every k, s_k = 1 without s */
export function scaledSplit(s: Split | undefined, v: ArrayLike<number>): Split {
  const on = isDoubleDouble();
  const n = v.length;
  const h = new Float64Array(n);
  const l = new Float64Array(n);
  if (s === undefined) {
    // (the product with 1 is the value, -0 as 0 with a sum behind it)
    for (let k = 0; k < n; k++) h[k] = on ? v[k]! + 0 : v[k]!;
    return { h, l };
  }
  for (let k = 0; k < n; k++) {
    mulNum(s.h[k]!, s.l[k]!, v[k]!, on);
    h[k] = H;
    l[k] = L;
  }
  return { h, l };
}

/** f_i = ddAdd(f_i, ddMulNum(c, x[i][j])) for every row i */
export function addColumn(f: Split, c: DD, x: readonly (readonly number[])[], j: number): void {
  const on = isDoubleDouble();
  const [c0, c1] = c;
  const tc = SPLITTER * c0;
  const ch = tc - (tc - c0);
  const cl = c0 - ch;
  const { h, l } = f;
  for (let i = 0; i < h.length; i++) {
    // mulNum and add written out for the finite steps
    const b = x[i]![j]!;
    const p = c0 * b;
    const tb = SPLITTER * b;
    const bh = tb - (tb - b);
    const bl = b - bh;
    const e0 = ch * bh - p + ch * bl + cl * bh + cl * bl;
    const h0 = h[i]!;
    const l0 = l[i]!;
    const q = e0 + c1 * b;
    const mh = p + q;
    const ml = q - (mh - p);
    const s1 = h0 + mh;
    const bb = s1 - h0;
    const e = h0 - (s1 - bb) + (mh - bb);
    const t = l0 + ml;
    const cc = t - l0;
    const g = l0 - (t - cc) + (ml - cc);
    const u = e + t;
    const v = s1 + u;
    const r = u - (v - s1) + g;
    const hi = v + r;
    if (on && Number.isFinite(e0) && Number.isFinite(s1)) {
      h[i] = hi;
      l[i] = r - (hi - v);
      continue;
    }
    mulNum(c0, c1, x[i]![j]!, on);
    add(h[i]!, l[i]!, H, L, on);
    h[i] = H;
    l[i] = L;
  }
}

/** The mean of f over rows with the weights w (1 without w): sum ddMulNum(f_i, w_k) / sum w_k */
export function weightedMean(f: Split, rows: readonly number[], w: readonly number[] | undefined): DD {
  const on = isDoubleDouble();
  let w0 = 0;
  let w1 = 0;
  let s0 = 0;
  let s1 = 0;
  if (on && w === undefined) {
    // (the product with 1 leaves the pair renormalized)
    let t0 = 0;
    let t1 = 0;
    for (let k = 0; k < rows.length; k++) {
      const i = rows[k]!;
      const f0 = f.h[i]!;
      const f1 = f.l[i]!;
      const mh = f0 + f1;
      const ml = f1 - (mh - f0);
      const s1 = t0 + mh;
      const bb = s1 - t0;
      const e = t0 - (s1 - bb) + (mh - bb);
      const t = t1 + ml;
      const cc = t - t1;
      const g = t1 - (t - cc) + (ml - cc);
      const u = e + t;
      const v = s1 + u;
      const r = u - (v - s1) + g;
      t0 = v + r;
      t1 = r - (t0 - v);
    }
    // (a sum that is not finite is taken by the loop below, as add does)
    if (Number.isFinite(t0) && Number.isFinite(t1)) return ddDiv([t0, t1], [rows.length, 0]);
  }
  for (let k = 0; k < rows.length; k++) {
    const i = rows[k]!;
    const wk = w === undefined ? 1 : w[k]!;
    add(w0, w1, wk, 0, on);
    w0 = H;
    w1 = L;
    mulNum(f.h[i]!, f.l[i]!, wk, on);
    add(s0, s1, H, L, on);
    s0 = H;
    s1 = L;
  }
  return ddDiv([s0, s1], [w0, w1]);
}

/** sum ddMulNum(d d, w_k), d = ddSub(f_i, center), over rows */
export function weightedSquares(f: Split, center: DD, rows: readonly number[], w: readonly number[] | undefined): DD {
  const on = isDoubleDouble();
  let s0 = 0;
  let s1 = 0;
  if (on && w === undefined) {
    const n = rows.length;
    const d: Split = { h: new Float64Array(n), l: new Float64Array(n) };
    let finite = true;
    const c0 = -center[0];
    const c1 = -center[1];
    for (let k = 0; k < n; k++) {
      const i = rows[k]!;
      const f0 = f.h[i]!;
      const f1 = f.l[i]!;
      const s1 = f0 + c0;
      const bb = s1 - f0;
      const e = f0 - (s1 - bb) + (c0 - bb);
      const t = f1 + c1;
      const cc = t - f1;
      const g = f1 - (t - cc) + (c1 - cc);
      const u = e + t;
      const v = s1 + u;
      const r = u - (v - s1) + g;
      const hi = v + r;
      d.h[k] = hi;
      d.l[k] = r - (hi - v);
      if (!Number.isFinite(d.l[k]!)) finite = false;
    }
    if (finite) {
      const sum = dot(d.h, d.l, d.h, d.l, 0, n);
      if (Number.isFinite(sum[0])) return sum;
    }
  }
  for (let k = 0; k < rows.length; k++) {
    const i = rows[k]!;
    add(f.h[i]!, f.l[i]!, -center[0], -center[1], on);
    mul(H, L, H, L, on);
    mulNum(H, L, w === undefined ? 1 : w[k]!, on);
    add(s0, s1, H, L, on);
    s0 = H;
    s1 = L;
  }
  return [s0, s1];
}

/** The high parts of ddSub([y_i, 0], f_i) */
export function residualsOf(y: readonly number[], f: Split): number[] {
  const on = isDoubleDouble();
  const out = new Array<number>(y.length);
  for (let i = 0; i < y.length; i++) {
    add(y[i]!, 0, -f.h[i]!, -f.l[i]!, on);
    out[i] = H;
  }
  return out;
}

/** {@link ddSumSquares} of values held as high and low parts */
export function sumSquaresSplit({ h, l }: Split, from = 0): DD {
  const on = isDoubleDouble();
  if (on) return dot(h, l, h, l, from, h.length);
  let s0 = 0;
  let s1 = 0;
  for (let i = from; i < h.length; i++) {
    mul(h[i]!, l[i]!, h[i]!, l[i]!, on);
    add(s0, s1, H, L, on);
    s0 = H;
    s1 = L;
  }
  return [s0, s1];
}
