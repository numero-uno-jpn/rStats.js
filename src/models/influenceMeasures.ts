// Regression influence diagnostics of lm and glm: R's lm.influence, dfbeta, dfbetas, dffits, covratio,
// influence.measures, and rstudent for glm (stats).
//
// Written for rStats.js from the textbook definitions (Belsley, Kuh and Welsch 1980; Cook and Weisberg 1982) and the
// help page of influence.measures, checked against R 4.6's output (experiments/core129-log.md, sections 1 and 7).
// With the weighted residuals r (lm: sqrt(w) e; glm: sqrt(working weights) times the working residuals, R's
// weighted.residuals), the leverages h, the rank p, d the residual degrees of freedom, s^2 = sum(r^2) / d and
//   sigma(i)^2 = (d s^2 - r_i^2 / (1 - h_i)) / (d - 1)   (the residual standard error without row i),
//   dfbeta_i = (X'WX)^-1 sqrt(w_i) x_i r_i / (1 - h_i) = R^-1 q_i r_i / (1 - h_i)   (X W^1/2 = Q R, q_i row i of Q),
//   dfbetas_ij = dfbeta_ij / (sigma(i) sqrt(((X'WX)^-1)_jj)),
//   rstudent_i = r_i / (sigma(i) sqrt(1 - h_i))   (glm: the Pearson residual in place of r_i),
//   dffits_i = r_i sqrt(h_i) / (sigma(i) (1 - h_i)),
//   covratio_i = 1 / ((1 - h_i) ((d - 1 + t_i^2) / d)^p), t_i = r_i / (sigma(i) sqrt(1 - h_i)) (with r, also for glm;
//   for lm and an estimated dispersion the same as (sigma(i) / s)^(2p) / (1 - h_i)).
// For binomial and poisson fits (dispersion 1) sigma(i) is 1 in dfbetas, dffits and rstudent, as R 4.6.
// A row with leverage 1 (it alone determines a coefficient): dfbeta and dfbetas 0, sigma(i) = s (leaving it out
// removes a coefficient too), and NaN for the rest. With one residual degree of freedom, sigma(i) has no value (0 / 0:
// R gives NaN or Inf as rounding falls) and the measures that need it are NaN (Choice 1 of oracle/core129-behaviour.md).
import { median } from "../internal/denseHelpers.js";
import { chol2invColumns } from "../internal/scaledInverse.js";
import { ldexp } from "../internal/summary.js";
import { qrQy, type QR } from "../linalg/qr.js";
import { pf } from "../distributions/f.js";
import type { LmResult } from "./lm.js";
import { lmCooksDistanceRows, checkLmFit, leftOutRatio, wholeLeverages } from "./lmInfluence.js";
import {
  familyOf,
  glmCooksDistanceRows,
  glmHatvaluesRows,
  glmQrRows,
  glmResidualsRows,
  scaledView,
  type GlmResult,
} from "./glm.js";
import { padOut } from "./naAction.js";
import { inheritUsage } from "../internal/dataUsage.js";
import type { DataUsageResult } from "../internal/dataUsage.js";

const EPS = 2 ** -52;

/** What the measures are computed from: one entry per row of non-zero (prior) weight */
interface InfluenceBase {
  h: number[];
  /** the weighted residuals (R's wt.res) */
  r: number[];
  /** the residuals of rstudent (glm: Pearson's) */
  rs: number[];
  /** each row's row in the QR (-1 for a row it left out) */
  qrRow: number[];
  qr: QR | undefined;
  /** the rows of Q (qRows), for the leverages and the changes of the coefficients */
  Q: number[][];
  rank: number;
  d: number;
  /** the dispersion is known (1): sigma(i) is 1 in dfbetas, dffits and rstudent */
  fixed: boolean;
  /** 2^k: dfbeta's scale (a glm fitted to the response scaled by 2^-k) */
  coefScale: number;
  coefNames: string[];
}

/** The leverages from the rows of Q (the first `rank` columns) */
function qRows(qr: QR | undefined, rank: number): number[][] {
  if (qr === undefined || rank === 0) return [];
  const m = qr.qr.length;
  const ident = Array.from({ length: m }, (_, i) => Array.from({ length: rank }, (_, j) => (i === j ? 1 : 0)));
  return qrQy(qr, ident);
}

function lmBase(fit: LmResult): InfluenceBase {
  checkLmFit(fit);
  const w = fit.weights;
  const Q = qRows(fit.qr, fit.rank);
  const h: number[] = [], r: number[] = [], qrRow: number[] = [];
  let k = 0;
  fit.residuals.forEach((e, i) => {
    const wi = w?.[i] ?? 1;
    if (!(wi > 0)) return;
    const row = k++;
    const hi = (Q[row] ?? []).reduce((s, v) => s + v * v, 0);
    h.push(hi);
    r.push(Math.sqrt(wi) * e);
    qrRow.push(row);
  });
  const piv = fit.qr.pivot.slice(0, fit.rank).sort((a, b) => a - b);
  const names = (fit as LmResult & { coefNames?: string[] }).coefNames;
  return {
    h: wholeLeverages(h, r, fit.sigma), r: zeroTiny(r, fit.rank), rs: r, qrRow, qr: fit.qr, Q, rank: fit.rank, d: fit.dfResidual, fixed: false, coefScale: 1,
    coefNames: piv.map((j) => names?.[j] ?? (fit.intercept && j === 0 ? "(Intercept)" : `x${fit.intercept ? j : j + 1}`)),
  };
}

/** Residuals below 100 eps times their median absolute value are 0, as R's lm.influence (only with columns) */
function zeroTiny(r: number[], rank: number): number[] {
  if (rank === 0) return r;
  const small = 100 * EPS * median(r.map(Math.abs));
  return r.map((v) => (Math.abs(v) < small ? 0 : v));
}

function glmBase(given: GlmResult): InfluenceBase {
  if ((given as { priorWeights?: unknown }).priorWeights === undefined) throw new TypeError("This function is for a glm fit; for an lm fit use the lm functions (lmInfluence, lmCooksDistance, ...)");
  // on the scaled fit (scaledView): every measure but dfbeta has no units; dfbeta is scaled back by 2^k
  const { fit, k } = scaledView(given);
  const Q = qRows(fit.qr, fit.rank);
  const h = glmHatvaluesRows(fit, Q);
  const qrRow = glmQrRows(fit);
  const pearson = glmResidualsRows(fit, { type: "pearson" });
  const r: number[] = [], rs: number[] = [];
  fit.priorWeights.forEach((pw, i) => {
    if (!(pw > 0)) return;
    r.push(Math.sqrt(fit.weights[i]!) * fit.residuals[i]!);
    rs.push(pearson[i]!);
  });
  const piv = fit.qr === undefined ? [] : fit.qr.pivot.slice(0, fit.rank).sort((a, b) => a - b);
  const names = fit.model.columnNames;
  return {
    h, r: zeroTiny(r, fit.rank), rs, qrRow, qr: fit.qr, Q, rank: fit.rank, d: fit.dfResidual,
    // (binomial and poisson only: on a fit of glmNb, whose summary holds the dispersion at 1, R's rstudent, dffits,
    // covratio and dfbetas still divide by the leave-one-out sigma)
    fixed: familyOf(fit).fixedDispersion === true && fit.family !== "negative.binomial", coefScale: 2 ** k, coefNames: piv.map((j) => names[j] ?? `x${j}`),
  };
}

/** sigma(i) of every row, in units of s: NaN without two residual degrees of freedom (Choice 1) */
function sigmaRatios(b: InfluenceBase): { s: number; ratio: number[] } {
  const { h, r, d } = b;
  const ss = r.reduce((a, v) => a + v * v, 0);
  // where the sum of squares overflows, or falls so low that digits are lost in it (a response near 1e-160): in units of
  // the largest residual
  const big = r.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const s = Number.isFinite(ss) && (ss > 2 ** -900 || big === 0) ? Math.sqrt(ss / d) : big * Math.sqrt(r.reduce((a, v) => a + (v / big) ** 2, 0) / d);
  const ratio = r.map((v, i) => {
    if (!(d > 1)) return NaN;
    if (!(h[i]! < 1)) return 1;
    const u = v / s;
    return leftOutRatio(d, u, h[i]!);
  });
  return { s, ratio };
}

/** R^-1 q_i for each row, as columns of the coefficients in their order (the aliased ones left out) */
function rInvQ(b: InfluenceBase): number[][] {
  const { qr, Q, rank, qrRow } = b;
  if (qr === undefined || rank === 0) return qrRow.map(() => []);
  const R = qr.qr;
  // the order of the output columns: the pivoted positions sorted by their column
  const order = Array.from({ length: rank }, (_, j) => j).sort((a, c) => qr.pivot[a]! - qr.pivot[c]!);
  return qrRow.map((row) => {
    if (row < 0) return new Array<number>(rank).fill(0);
    const q = Q[row]!;
    const x = new Array<number>(rank).fill(0);
    for (let j = rank - 1; j >= 0; j--) {
      let v = q[j]!;
      for (let l = j + 1; l < rank; l++) v -= R[j]![l]! * x[l]!;
      x[j] = v / R[j]![j]!;
    }
    return order.map((j) => x[j]!);
  });
}

/** sqrt(((X'WX)^-1)_jj) in the output order */
function coefScales(b: InfluenceBase): number[] {
  const { qr, rank } = b;
  if (qr === undefined || rank === 0) return [];
  const { inv, e } = chol2invColumns(qr.qr.slice(0, rank).map((row) => row.slice(0, rank)));
  const order = Array.from({ length: rank }, (_, j) => j).sort((a, c) => qr.pivot[a]! - qr.pivot[c]!);
  return order.map((j) => ldexp(Math.sqrt(inv[j]![j]!), -e[j]!));
}

function dfbetaOf(b: InfluenceBase): number[][] {
  const g = rInvQ(b);
  return g.map((row, i) => {
    const hi = b.h[i]!;
    if (!(hi < 1)) return row.map(() => 0);
    const f = b.r[i]! / (1 - hi);
    return row.map((v) => v * f * b.coefScale);
  });
}

function dfbetasOf(b: InfluenceBase): number[][] {
  const g = rInvQ(b);
  const c = coefScales(b);
  const { s, ratio } = sigmaRatios(b);
  return g.map((row, i) => {
    const hi = b.h[i]!;
    // 0 for a row of leverage 1 (D0893); NaN without residual degrees of freedom, where s and every sigma(i) are 0 / 0,
    // as R (1.34.0, experiments/check134-X3-log.md)
    if (!(hi < 1)) return row.map(() => (b.fixed || b.d > 0 ? 0 : NaN));
    // r / sigma(i) in units of s (sigma(i) 1 for a known dispersion)
    const f = b.fixed ? b.r[i]! / (1 - hi) : b.r[i]! / s / ratio[i]! / (1 - hi);
    // dfbeta_j / sqrt(c_jj) with the coefficient's scale 1/sqrt(c_jj) of the scaled fit (coefScale cancels)
    return row.map((v, j) => (v * f) / c[j]!);
  });
}

function rstudentOf(b: InfluenceBase): number[] {
  const { s, ratio } = sigmaRatios(b);
  return b.rs.map((v, i) => {
    const hi = b.h[i]!;
    if (!(hi < 1)) return NaN;
    return b.fixed ? v / Math.sqrt(1 - hi) : v / s / ratio[i]! / Math.sqrt(1 - hi);
  });
}

function dffitsOf(b: InfluenceBase): number[] {
  const { s, ratio } = sigmaRatios(b);
  return b.r.map((v, i) => {
    const hi = b.h[i]!;
    if (!(hi < 1)) return NaN;
    const t = b.fixed ? v / Math.sqrt(1 - hi) : v / s / ratio[i]! / Math.sqrt(1 - hi);
    return t * Math.sqrt(hi / (1 - hi));
  });
}

function covratioOf(b: InfluenceBase): number[] {
  // t from the weighted residuals (for glm not the Pearson residuals of rstudent: 1e-5 apart, log 8)
  const t = rstudentOf({ ...b, rs: b.r });
  const { d, rank: p } = b;
  return t.map((ti, i) => 1 / ((1 - b.h[i]!) * ((d - 1 + ti * ti) / d) ** p));
}

/**
 * Result of {@link lmInfluence} and {@link glmInfluence}: R's `lm.influence()`, one entry per row of non-zero weight.
 *
 * @category Linear models and ANOVA
 */
export interface LmInfluence extends DataUsageResult {
  /** The leverages (R's `hat`). */
  hat: number[];
  /**
   * The change of the coefficients when each row is left out (R's `coefficients`, the same as `dfbeta`): one row per
   * observation, one column per coefficient that is not aliased (see `names`).
   */
  coefficients: number[][];
  /** The names of the coefficients, in the order of the columns. */
  names: string[];
  /** The residual standard error of the fit without each row (R's `sigma`). */
  sigma: number[];
  /** The weighted residuals (R's `wt.res`; for glm, the working residuals times the square roots of the weights). */
  wtRes: number[];
}

function influenceOf(b: InfluenceBase): LmInfluence {
  const { s, ratio } = sigmaRatios(b);
  // sigma and the weighted residuals have the units of the response: a glm fitted to the response scaled by 2^-k
  // (gaussian on the identity link, scaledView) gave them 2^-k times R's (1.35.1 P3v, experiments/fuzz1351-tests-Binf.json:
  // sigma 0.1702 for R's 1.3613); coefScale is that 2^k (1 for lm)
  const u = b.coefScale;
  return { hat: b.h, coefficients: dfbetaOf(b), names: b.coefNames, sigma: ratio.map((v) => v * s * u), wtRes: b.r.map((v) => v * u) };
}

/**
 * The influence quantities padded for a fit made with naAction "exclude" as R's lm.influence() and influence() pad them
 * (1.43.0, experiments/na143-probe3.txt): the hat values and the coefficient changes with 0, sigma with the residual
 * standard error of the whole fit (the square root of the weighted residuals' sum of squares over the residual degrees
 * of freedom, also for glm) and the weighted residuals with NaN (R's NA)
 */
function padInfluence(fit: object, b: InfluenceBase): LmInfluence {
  const inf = influenceOf(b);
  const w = rowWeights(fit);
  return {
    ...inf, hat: padOut(fit, inf.hat, 0, w), coefficients: padOut(fit, inf.coefficients, 0, w),
    sigma: padOut(fit, inf.sigma, sigmaRatios(b).s * b.coefScale, w), wtRes: padOut(fit, inf.wtRes, undefined, w),
  };
}

/**
 * The basic quantities of the influence diagnostics of a linear model: the leverages, the change of the coefficients
 * when each row is left out, the residual standard error without each row and the weighted residuals, one entry per
 * row of non-zero weight. Equivalent to R's `lm.influence()` and `influence()`. For an `lm` fit; with one residual
 * degree of freedom `sigma` is NaN.
 *
 * @example
 * ```ts
 * const inf = lmInfluence(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * inf.coefficients[4]; // the change of the intercept and the slope without the last point
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmInfluence(fit: LmResult): LmInfluence {
  return inheritUsage(padInfluence(fit, lmBase(fit)), [fit]);
}

/** lmInfluence without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmInfluenceRows(fit: LmResult): LmInfluence {
  return influenceOf(lmBase(fit));
}

/**
 * The change of each coefficient when each row is left out (one row per observation of non-zero weight, one column per
 * coefficient that is not aliased). Equivalent to R's `dfbeta()`. For an `lm` fit.
 *
 * @example
 * ```ts
 * lmDfbeta(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmDfbeta(fit: LmResult): number[][] {
  return padOut(fit, lmDfbetaRows(fit), 0, fit.weights);
}

/** lmDfbeta without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmDfbetaRows(fit: LmResult): number[][] {
  return dfbetaOf(lmBase(fit));
}

/**
 * The change of each coefficient when each row is left out, in units of its standard error from the fit without that
 * row. Equivalent to R's `dfbetas()`. For an `lm` fit; 0 for a row of leverage 1, NaN with one residual degree of
 * freedom.
 *
 * @example
 * ```ts
 * lmDfbetas(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmDfbetas(fit: LmResult): number[][] {
  return padOut(fit, lmDfbetasRows(fit), 0, fit.weights);
}

/** lmDfbetas without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmDfbetasRows(fit: LmResult): number[][] {
  return dfbetasOf(lmBase(fit));
}

/**
 * The change of each fitted value when its row is left out, in units of its standard error (DFFITS), one per row of
 * non-zero weight. Equivalent to R's `dffits()`. For an `lm` fit; NaN for a row of leverage 1 and with one residual
 * degree of freedom.
 *
 * @example
 * ```ts
 * lmDffits(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmDffits(fit: LmResult): number[] {
  return padOut(fit, lmDffitsRows(fit), undefined, fit.weights);
}

/** lmDffits without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmDffitsRows(fit: LmResult): number[] {
  return dffitsOf(lmBase(fit));
}

/**
 * The ratio of the determinants of the coefficients' covariance matrices without and with each row (COVRATIO), one per
 * row of non-zero weight. Equivalent to R's `covratio()`. For an `lm` fit; NaN for a row of leverage 1 and with one
 * residual degree of freedom.
 *
 * @example
 * ```ts
 * lmCovratio(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmCovratio(fit: LmResult): number[] {
  return padOut(fit, lmCovratioRows(fit), undefined, fit.weights);
}

/** lmCovratio without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmCovratioRows(fit: LmResult): number[] {
  return covratioOf(lmBase(fit));
}

/**
 * Result of {@link lmInfluenceMeasures} and {@link glmInfluenceMeasures}: R's `influence.measures()`, one entry per
 * row of non-zero weight.
 *
 * @category Linear models and ANOVA
 */
export interface InfluenceMeasures extends DataUsageResult {
  /** dfbetas, one column per coefficient that is not aliased (R's `dfb.*` columns). */
  dfbetas: number[][];
  /** The names of the coefficients, in the order of the columns of `dfbetas`. */
  names: string[];
  /** DFFITS (R's `dffit`). */
  dffit: number[];
  /** COVRATIO (R's `cov.r`). */
  covRatio: number[];
  /** Cook's distances (R's `cook.d`). */
  cookD: number[];
  /** The leverages (R's `hat`). */
  hat: number[];
  /**
   * Which values are influential (R's `is.inf`), by R's rules: |dfbetas| > 1, |dffit| > 3 sqrt(p / (n - p)),
   * |1 - cov.r| > 3 p / (n - p), the F(p, n - p) distribution function at cook.d > 0.5, hat > 3 p / n. `null` where the
   * value is NaN (R: NA).
   */
  isInfluential: {
    /** Flags of `dfbetas`, one row per observation, columns as in `dfbetas`; `null` where the value is NaN. */
    dfbetas: (boolean | null)[][];
    /** Flags of `dffit`, one per observation; `null` where the value is NaN. */
    dffit: (boolean | null)[];
    /** Flags of `covRatio`, one per observation; `null` where the value is NaN. */
    covRatio: (boolean | null)[];
    /** Flags of `cookD`, one per observation; `null` where the value is NaN. */
    cookD: (boolean | null)[];
    /** Flags of `hat`, one per observation. */
    hat: boolean[];
  };
}

function measuresOf(b: InfluenceBase, cook: number[]): InfluenceMeasures {
  const dfbetas = dfbetasOf(b);
  const dffit = dffitsOf(b);
  const covRatio = covratioOf(b);
  const p = b.rank, n = b.h.length, d = b.d;
  const flag = (v: number, test: (v: number) => boolean): boolean | null => (Number.isNaN(v) ? null : test(v));
  return {
    dfbetas, names: b.coefNames, dffit, covRatio, cookD: cook, hat: b.h,
    isInfluential: {
      dfbetas: dfbetas.map((row) => row.map((v) => flag(v, (x) => Math.abs(x) > 1))),
      dffit: dffit.map((v) => flag(v, (x) => Math.abs(x) > 3 * Math.sqrt(p / d))),
      covRatio: covRatio.map((v) => flag(v, (x) => Math.abs(1 - x) > (3 * p) / d)),
      cookD: cook.map((v) => flag(v, (x) => (pf(x, p, d) as number) > 0.5)),
      hat: b.h.map((v) => v > (3 * p) / n),
    },
  };
}

/** The prior weights of the rows used (glm's priorWeights, lm's weights), for the outputs without the rows of weight 0 */
function rowWeights(fit: object): number[] | undefined {
  const f = fit as { priorWeights?: number[]; weights?: number[] };
  return f.priorWeights ?? f.weights;
}

/**
 * The influence measures padded for a fit made with naAction "exclude", field by field (never by the length of a
 * field: the names of the coefficients can have the number of rows, 1.43.0 review), as R's influence.measures() at
 * the rows left out (experiments/na143-review-probe1.txt): dfbetas and hat 0, dffit and cook.d NA, cov.r 1 for lm and
 * NA for glm; the flags FALSE where the value is a number and NA (here `null`) where it is NA. The rows of weight 0
 * stay out, as R's.
 */
function padMeasures(fit: object, m: InfluenceMeasures, weights: number[] | undefined, covRatioFill: number): InfluenceMeasures {
  const pad = <T>(v: T, fill: number | boolean | null): T => padOut(fit, v, fill, weights);
  const covFlag = Number.isNaN(covRatioFill) ? null : false;
  return {
    ...m,
    dfbetas: pad(m.dfbetas, 0), dffit: pad(m.dffit, NaN), covRatio: pad(m.covRatio, covRatioFill), cookD: pad(m.cookD, NaN), hat: pad(m.hat, 0),
    isInfluential: {
      dfbetas: pad(m.isInfluential.dfbetas, false), dffit: pad(m.isInfluential.dffit, null),
      covRatio: pad(m.isInfluential.covRatio, covFlag), cookD: pad(m.isInfluential.cookD, null), hat: pad(m.isInfluential.hat, false),
    },
  };
}

/**
 * The influence diagnostics of a linear model in one table: dfbetas, DFFITS, COVRATIO, Cook's distances and the
 * leverages, with R's flags of the influential values. Equivalent to R's `influence.measures()`. For an `lm` fit.
 *
 * @example
 * ```ts
 * const im = lmInfluenceMeasures(lm([1, 2, 3, 4, 10], [1.1, 1.9, 3.2, 3.9, 7]));
 * im.isInfluential.hat; // the last point's leverage is flagged
 * ```
 *
 * @param fit Result returned by {@link lm}.
 * @category Linear models and ANOVA
 */
export function lmInfluenceMeasures(fit: LmResult): InfluenceMeasures {
  return inheritUsage(padMeasures(fit, lmInfluenceMeasuresRows(fit), fit.weights, 1), [fit]);
}

/** lmInfluenceMeasures without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function lmInfluenceMeasuresRows(fit: LmResult): InfluenceMeasures {
  return measuresOf(lmBase(fit), lmCooksDistanceRows(fit));
}

/**
 * The basic quantities of the influence diagnostics of a generalized linear model (from its last weighted least
 * squares step): the leverages, the change of the coefficients when each row is left out, the residual standard error
 * without each row (from the weighted working residuals) and the weighted working residuals, one entry per row of
 * non-zero prior weight. Equivalent to R's `lm.influence()` and `influence()`. For a `glm` fit, with R 4.6's definitions.
 *
 * @example
 * ```ts
 * const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
 * glmInfluence(fit).coefficients;
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmInfluence(fit: GlmResult): LmInfluence {
  return inheritUsage(padInfluence(fit, glmBase(fit)), [fit]);
}

/** glmInfluence without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmInfluenceRows(fit: GlmResult): LmInfluence {
  return influenceOf(glmBase(fit));
}

/**
 * The approximate change of each coefficient when each row is left out (one step of the weighted least squares), for
 * a `glm` fit. Equivalent to R's `dfbeta()`. As R 4.6, from the working residuals and weights.
 *
 * @example
 * ```ts
 * glmDfbeta(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmDfbeta(fit: GlmResult): number[][] {
  return padOut(fit, glmDfbetaRows(fit), 0, fit.priorWeights);
}

/** glmDfbeta without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmDfbetaRows(fit: GlmResult): number[][] {
  return dfbetaOf(glmBase(fit));
}

/**
 * dfbeta in units of the standard errors, for a `glm` fit. Equivalent to R's `dfbetas()`. As R 4.6: the standard error
 * without the row for an estimated dispersion, with the dispersion 1 for binomial and poisson.
 *
 * @example
 * ```ts
 * glmDfbetas(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmDfbetas(fit: GlmResult): number[][] {
  return padOut(fit, glmDfbetasRows(fit), 0, fit.priorWeights);
}

/** glmDfbetas without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmDfbetasRows(fit: GlmResult): number[][] {
  return dfbetasOf(glmBase(fit));
}

/**
 * DFFITS of a generalized linear model, from the weighted working residuals. Equivalent to R's `dffits()`. As R 4.6,
 * for a `glm` fit.
 *
 * @example
 * ```ts
 * glmDffits(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmDffits(fit: GlmResult): number[] {
  return padOut(fit, glmDffitsRows(fit), undefined, fit.priorWeights);
}

/** glmDffits without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmDffitsRows(fit: GlmResult): number[] {
  return dffitsOf(glmBase(fit));
}

/**
 * COVRATIO of a generalized linear model, 1 / ((1 - h) ((d - 1 + t^2) / d)^p) with t the weighted working residual over
 * sigma(i) sqrt(1 - h) (sigma(i) 1 for binomial and poisson).
 * Equivalent to R's `covratio()`. As R 4.6, for a `glm` fit.
 *
 * @example
 * ```ts
 * glmCovratio(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmCovratio(fit: GlmResult): number[] {
  return padOut(fit, glmCovratioRows(fit), undefined, fit.priorWeights);
}

/** glmCovratio without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmCovratioRows(fit: GlmResult): number[] {
  return covratioOf(glmBase(fit));
}

/**
 * The studentized residuals of a generalized linear model: the Pearson residuals over sigma(i) sqrt(1 - h) (sigma(i)
 * from the fit's weighted working residuals without the row; 1 for binomial and poisson), one per row of non-zero
 * prior weight. Equivalent to R's `rstudent()`. As R 4.6, for a `glm` fit; NaN for a row of leverage 1.
 *
 * @example
 * ```ts
 * glmRstudent(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmRstudent(fit: GlmResult): number[] {
  return padOut(fit, glmRstudentRows(fit), undefined, fit.priorWeights);
}

/** glmRstudent without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmRstudentRows(fit: GlmResult): number[] {
  return rstudentOf(glmBase(fit));
}

/**
 * The influence diagnostics of a generalized linear model in one table, with R's flags. Equivalent to R's
 * `influence.measures()`. As R 4.6, for a `glm` fit.
 *
 * @example
 * ```ts
 * const im = glmInfluenceMeasures(glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" }));
 * im.cookD;
 * ```
 *
 * @param fit Result returned by {@link glm}.
 * @category Generalized linear models
 */
export function glmInfluenceMeasures(fit: GlmResult): InfluenceMeasures {
  return inheritUsage(padMeasures(fit, glmInfluenceMeasuresRows(fit), fit.priorWeights, NaN), [fit]);
}

/** glmInfluenceMeasures without the padding of naAction "exclude" (one value per row used), for the internal callers */
export function glmInfluenceMeasuresRows(fit: GlmResult): InfluenceMeasures {
  return measuresOf(glmBase(fit), glmCooksDistanceRows(fit));
}
