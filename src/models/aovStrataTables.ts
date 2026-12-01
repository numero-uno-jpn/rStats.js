// proj, model.tables and se.contrast for aov fits with Error() strata (R's proj.aovlist, model.tables.aovlist and
// se.contrast.aovlist).
//
// Written for rStats.js from R's help pages and the output of R's functions on designed inputs (experiments/rest133-log.md,
// sections 1.4, 1.6 and 2.1; experiments/rest133-secontrast-strata.R and -strata2.R, session 52). The fit keeps its
// treatment design and an orthonormal basis of each error stratum in the space of the observations (the columns of the
// error model orthogonalised in their pivoted order and grouped by term, the rest "Within"). In each stratum the response
// and the treatment columns are projected onto it, the columns whose projection is not rounding are kept, and the
// projected response is fitted on them in order (the pivoting QR of lm): the projection of a term is the part of the
// fitted values on its columns, the stratum's residuals the rest, so the columns of all strata add up to y.
// model.tables: the effects of a term are the cell means of its projection, in the stratum where it lives (a term in
// two strata: R's "design is unbalanced so cannot proceed"); their standard errors sigma_s / sqrt(r) with the stratum's
// residual standard deviation; "means" have no standard errors (R's warning). se.contrast: the contrast w on the
// observations is first projected onto the treatment space (R ignores a part outside it: a pure block contrast added to
// a treatment contrast leaves R's value unchanged), then sigma_s |w|^2 / |P_s w| in the last stratum where its projection
// P_s w is not zero (R uses that stratum even where most of the contrast's information lies in an earlier one: B:C with
// efficiency 3/4 between blocks and 1/4 within takes the within stratum's sigma).
import { qr, qrQty, qrQy } from "../linalg/qr.js";
import type { Design } from "./modelMatrix.js";

/** What a multistratum fit keeps for its helpers */
export interface StrataState {
  /** The response of the rows used. */
  y: number[];
  /** The treatment design (rows), its columns' terms (0 the intercept) and labels. */
  x: number[][];
  assign: number[];
  termLabels: string[];
  colNames: string[];
  /** The design of the treatment formula (its frame gives the factors). */
  design: Design;
  /** The strata in order: the orthonormal basis vectors of each (null for "Within": the rest). */
  strata: { name: string; basis: number[][] | null; dim: number }[];
}

/** Fits with Error() strata and their state (set by aovStrataFit) */
export const strataState = new WeakMap<object, StrataState>();

/** The fit of one stratum: the projection of each term present, the residuals, and their degrees of freedom */
export interface StratumProjection {
  name: string;
  /** The terms (labels, "(Intercept)" for the intercept) with columns in the stratum, in order. */
  terms: string[];
  /** The projection of each term (observations), and its df. */
  termProj: number[][];
  termDf: number[];
  /** The stratum's residuals (observations) and their df. */
  residuals: number[];
  dfResidual: number;
  /** The coefficients' names (in the order of the pivoted fit, the first `rank`) and each one's projection. */
  coefNames: string[];
  coefProj: number[][];
}

const dot = (a: readonly number[], b: readonly number[]): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
};

/** The projector onto a stratum applied to v */
function project(st: StrataState, s: number, v: readonly number[]): number[] {
  const g = st.strata[s]!;
  if (g.basis !== null) {
    const out = new Array<number>(v.length).fill(0);
    for (const b of g.basis) { const c = dot(b, v); for (let i = 0; i < v.length; i++) out[i]! += c * b[i]!; }
    return out;
  }
  // Within: v less its projections onto the other strata
  const out = Array.from(v);
  for (const h of st.strata) {
    if (h.basis === null) continue;
    for (const b of h.basis) { const c = dot(b, v); for (let i = 0; i < v.length; i++) out[i]! -= c * b[i]!; }
  }
  return out;
}

/** The fits of all strata */
export function strataProjections(st: StrataState): StratumProjection[] {
  const n = st.y.length, p = st.colNames.length;
  const cols = Array.from({ length: p }, (_, j) => st.x.map((r) => r[j]!));
  const colSS = cols.map((c) => dot(c, c));
  return st.strata.map((g, s) => {
    const ys = project(st, s, st.y);
    const xs = cols.map((c) => project(st, s, c));
    // the columns not orthogonal to the stratum (up to rounding), in their order
    const kept = xs.flatMap((c, j) => (dot(c, c) > 1e-14 * colSS[j]! ? [j] : []));
    const termNames: string[] = [], termProj: number[][] = [], termDf: number[] = [], coefNames: string[] = [], coefProj: number[][] = [];
    let fitted = new Array<number>(n).fill(0);
    let rank = 0;
    if (kept.length > 0) {
      const q = qr(Array.from({ length: n }, (_, i) => kept.map((j) => xs[j]![i]!)));
      rank = q.rank;
      const eff = qrQty(q, ys);
      const piece = (idx: readonly number[]): number[] => {
        const e = new Array<number>(n).fill(0);
        for (const k of idx) e[k] = eff[k]!;
        return qrQy(q, e);
      };
      const order = q.pivot.slice(0, rank).map((k) => kept[k]!);
      const terms = [...new Set(order.map((j) => st.assign[j]!))].sort((a, b) => a - b);
      for (const t of terms) {
        const idx = order.flatMap((j, k) => (st.assign[j] === t ? [k] : []));
        const v = piece(idx);
        termNames.push(t === 0 ? "(Intercept)" : st.termLabels[t - 1]!);
        termProj.push(v);
        termDf.push(idx.length);
        fitted = fitted.map((f, i) => f + v[i]!);
      }
      order.forEach((j, k) => { coefNames.push(st.colNames[j]!); coefProj.push(piece([k])); });
    }
    return {
      name: g.name, terms: termNames, termProj, termDf, residuals: ys.map((v, i) => v - fitted[i]!), dfResidual: g.dim - rank,
      coefNames, coefProj,
    };
  });
}

/** The residual standard deviation of each stratum (NaN without residual df) */
export function strataSigma(fits: readonly StratumProjection[]): number[] {
  return fits.map((f) => (f.dfResidual > 0 ? Math.sqrt(dot(f.residuals, f.residuals) / f.dfResidual) : NaN));
}

/** The standard error of contrasts (columns of weights on the observations) in a multistratum fit */
export function strataSeContrast(st: StrataState, ws: readonly (readonly number[])[]): number[] {
  const fits = strataProjections(st);
  const sigma = strataSigma(fits);
  const n = st.y.length;
  const qx = qr(st.x);
  return ws.map((w) => {
    // the part of the contrast in the treatment space
    const e = qrQty(qx, w);
    const keep = e.map((v, k) => (k < qx.rank ? v : 0));
    const wt = qrQy(qx, keep);
    const ww = dot(wt, wt);
    if (!(ww > 0)) return 0;
    for (let s = st.strata.length - 1; s >= 0; s--) {
      const ps = project(st, s, wt);
      const c = dot(ps, ps);
      if (c > 1e-10 * ww) return (sigma[s]! * ww) / Math.sqrt(c);
    }
    return 0;
  }).map((v) => (n > 0 ? v : NaN));
}
