// The estimability of linear functions of the coefficients of a model with aliased columns, for the estimated marginal
// means. Written for rStats.js (no ported code).

import { designBasis, ILL_CONDITIONED, rowOnBasis } from "./designBasis.js";
import { columnScale, dot } from "./emmLinalg.js";
import { maxOf } from "../internal/extremes.js";

/** The null basis of a model matrix, and how a linear function is compared with it */
export interface NullBasis {
  /** The null vectors (of length 1), in the columns divided by `scales` */
  basis: number[][];
  scales: number[];
  /**
   * For the vectors whose column is a combination of nearly collinear ones: the coordinates in which a linear function
   * is judged (see {@link nullBasisOf}); undefined for a vector judged by its product with the function
   */
  judged?: (JudgedVector | undefined)[];
}

interface JudgedVector {
  /** The columns of the model, in the order of `r` */
  order: number[];
  /** R of the orthogonal basis of those columns */
  r: number[][];
  /** The place of the aliased column in `order` */
  at: number;
  /** The least distance from the relation of the columns that counts, for a function of size 1 in the basis */
  tolerance: number;
}

/** A model matrix of full column rank */
export const NO_NULL: NullBasis = { basis: [], scales: [] };

/**
 * The null basis of a model matrix of full column count p with aliased columns (those with NaN coefficients), in the
 * space of the columns divided by powers of two near their largest values (where the estimability of a linear function
 * does not depend on the columns' units): for each aliased column j the vector with 1 at j and −b at the kept columns, b
 * the least-squares coefficients of column j on the kept ones. A linear function l is estimable when (l / scale) · n = 0
 * for every such n (log 7.8: x + 1e15 aliased with the intercept makes its slope non-estimable).
 *
 * Where the columns are nearly collinear (a calendar year and its square, or the year and the constant), X'X has lost
 * digits that this comparison needs: b comes from an orthogonal basis of the columns. If j is a combination of them to rounding, l is
 * also judged in that basis: how far l_j is from the relation, beside the spread of column j and the size of l there. The
 * product with n compares it with the values of the columns, beside which a departure of a few days in a date is small.
 */
export function nullBasisOf(x: readonly (readonly number[])[], aliased: readonly boolean[]): NullBasis {
  const p = aliased.length;
  const kept = aliased.flatMap((a, j) => (a ? [] : [j]));
  const scales = Array.from({ length: p }, (_, j) => columnScale(x.map((r) => r[j]!)));
  const xs = x.map((r) => r.map((v, j) => v / scales[j]!));
  const order = [...kept, ...aliased.flatMap((a, j) => (a ? [j] : []))];
  const own = designBasis(xs.map((r) => order.map((j) => r[j]!)));
  const spreads = scales.map((_, j) => maxOf(xs.map((r) => Math.abs(r[j]! - xs[0]![j]!))));
  // (a scaled column has its largest value near 1: a covariate far from 0 is nearly a constant)
  const near = own.smallest < ILL_CONDITIONED || spreads.some((v) => v > 0 && v < ILL_CONDITIONED);
  const basis: number[][] = [];
  const judged: (JudgedVector | undefined)[] = [];
  const inv = near ? [] : symInv(kept.map((a) => kept.map((b) => xs.reduce((s, r) => s + r[a]! * r[b]!, 0))));
  aliased.forEach((a, j) => {
    if (!a) return;
    const at = order.indexOf(j);
    let b: number[];
    if (near) {
      // (the coefficients on the kept columns alone, those before j in `order`)
      const { r } = own.aliased.has(at) ? own : designBasis(xs.map((row) => [...kept, j].map((k) => row[k]!)));
      const column = own.aliased.has(at) ? at : kept.length;
      b = new Array<number>(kept.length).fill(0);
      for (let i = kept.length - 1; i >= 0; i--) {
        let s = r[i]![column]!;
        for (let k = i + 1; k < kept.length; k++) s -= r[i]![k]! * b[k]!;
        b[i] = s / r[i]![i]!;
      }
    } else {
      const rhs = kept.map((k) => xs.reduce((s, r) => s + r[k]! * r[j]!, 0));
      b = inv.map((row) => dot(row, rhs));
    }
    const v = new Array<number>(p).fill(0);
    v[j] = 1;
    kept.forEach((k, i) => {
      v[k] = -b[i]!;
    });
    // (a column that is nearly a constant, such as a date, is judged by its spread below)
    const varies = spreads[j]! === 0 || spreads[j]! >= ILL_CONDITIONED;
    const sparse = varies && own.aliased.has(at) ? relationWithout(own.r, at, kept.map((_, i) => Math.abs(b[i]!)), kept.map((k) => spreads[k]!)) : undefined;
    if (sparse !== undefined) kept.forEach((k, i) => (v[k] = sparse[i]! === 0 ? 0 : -sparse[i]!));
    const norm = Math.hypot(...v);
    basis.push(v.map((t) => t / norm));
    if (!near || !own.aliased.has(at) || sparse !== undefined) return void judged.push(undefined);
    // (rounding: a value of a column has an error of about 1e-16 of the largest, multiplied by its coefficient)
    judged.push({ order, r: own.r, at, tolerance: 1e-8 * spreads[j]! + 1e-13 * maxOf(v.map(Math.abs)) });
  });
  return { basis, scales, ...(judged.some((t) => t !== undefined) ? { judged } : {}) };
}

/**
 * The coefficients of an aliased column on the kept ones (the first columns of `r`) when some of them have no part in the
 * relation: exactly 0 there. Those with a coefficient that looks like rounding are left out, and the column must still be
 * a combination of the others, which must be far from collinear; otherwise undefined. Without this, the rounding of the
 * coefficient of a covariate, times its value far from the data, hides an empty cell or makes one (1.52.4)
 */
function relationWithout(r: readonly (readonly number[])[], at: number, size: readonly number[], spreads: readonly number[]): number[] | undefined {
  const inside = size.flatMap((b, i) => (b > 1e-9 && (spreads[i] === 0 || b * spreads[i]! > 1e-9) ? [i] : []));
  if (inside.length === size.length || inside.length === 0) return undefined;
  // (the rows of R have the products of the columns themselves; the diagonal of an aliased column is a mark, not a value)
  const rows = r.slice(0, size.length);
  const own = designBasis(rows.map((row) => [...inside, at].map((j) => row[j]!)));
  const last = inside.length;
  if (own.aliased.size !== 1 || !own.aliased.has(last) || own.smallest < ILL_CONDITIONED) return undefined;
  const b = new Array<number>(last).fill(0);
  for (let i = last - 1; i >= 0; i--) {
    let t = own.r[i]![last]!;
    for (let k = i + 1; k < last; k++) t -= own.r[i]![k]! * b[k]!;
    b[i] = t / own.r[i]![i]!;
  }
  const out = new Array<number>(size.length).fill(0);
  inside.forEach((j, i) => (out[j] = b[i]!));
  return out;
}

/** The null basis of a model of k responses with the same model matrix, its coefficients stacked by response */
export function stackedNullBasis(of: NullBasis, k: number): NullBasis {
  const p = of.scales.length;
  const block = (v: readonly number[], j: number): number[] => Array.from({ length: k * p }, (_, i) => (Math.floor(i / p) === j ? v[i % p]! : 0));
  const responses = Array.from({ length: k }, (_, j) => j);
  return {
    basis: responses.flatMap((j) => of.basis.map((v) => block(v, j))),
    scales: responses.flatMap(() => of.scales),
    ...(of.judged === undefined ? {} : { judged: responses.flatMap((j) => of.judged!.map((t) => (t === undefined ? t : { ...t, order: t.order.map((i) => j * p + i) }))) }),
  };
}

/** The rounding of a linear function beside its largest entry, whatever the relation */
const FUNCTION_ROUNDING = 1e-13;

/** The components of a linear function along the null vectors, 0 where they are rounding: all 0 for an estimable one */
export function nullComponents(of: Pick<NullBasis, "basis" | "scales">, l: readonly number[]): number[] {
  // (a grid's type, which is public, does not show `judged`)
  const { judged } = of as NullBasis;
  // (in the scaled columns: l / scale)
  const ls = l.map((v, j) => v / of.scales[j]!);
  const size = maxOf(ls.map(Math.abs));
  return of.basis.map((n, i) => {
    const t = judged?.[i];
    if (t === undefined) {
      const v = dot(ls, n);
      // (beside the entries in the columns of the relation: a covariate far from the data with no part in it does not count)
      const among = maxOf(ls.map((t, j) => (n[j] === 0 ? 0 : Math.abs(t))));
      return Math.abs(v) > Math.max(1e-8 * among, FUNCTION_ROUNDING * size) ? v : 0;
    }
    const m = rowOnBasis(t.r, t.order.map((j) => ls[j]!));
    return Math.abs(m[t.at]!) > t.tolerance * maxOf(m.map(Math.abs)) ? m[t.at]! * n[t.order[t.at]!]! : 0;
  });
}

export function symInv(a: number[][]): number[][] {
  const n = a.length;
  // Gauss-Jordan with partial pivoting (small matrices)
  const m = a.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[piv]![c]!)) piv = r;
    [m[c], m[piv]] = [m[piv]!, m[c]!];
    const d = m[c]![c]!;
    for (let j = 0; j < 2 * n; j++) m[c]![j]! /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r]![c]!;
      if (f === 0) continue;
      for (let j = 0; j < 2 * n; j++) m[r]![j]! -= f * m[c]![j]!;
    }
  }
  return m.map((r) => r.slice(n));
}
