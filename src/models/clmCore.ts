// The numerical core of the cumulative link models (1.25.0): the five links, the structured thresholds, the
// probability of a category and its derivatives, the negative log-likelihood of clm with its exact gradient and
// Hessian, and the regularised Newton-Raphson iteration with step halving. Shared by clm and clmm.
//
// Written for rStats.js (no ported code) from R. H. B. Christensen, "Cumulative Link Models for Ordinal Regression
// with the R Package ordinal" (the vignette clm_article: the model, the Jacobians of the threshold structures, the
// algorithm of its appendix A), McCullagh (1980), Agresti (2010), and experiments/ordinal125-log.md.

import { pnorm1, qnorm } from "../distributions/normal.js";
import { qlogis } from "../distributions/logistic.js";
import { qcauchy } from "../distributions/cauchy.js";
import { chol, chol2inv } from "../linalg/chol.js";
import { eigen } from "../linalg/eigen.js";
import { qr, qrCoef, qrResid } from "../linalg/qr.js";
import { maxOf, minOf } from "../internal/extremes.js";
import { DRAWN, rowsDrawn, rowsKept } from "../internal/deletions.js";

/**
 * The link of a cumulative link model: the inverse of the cumulative distribution of the latent variable (logistic,
 * normal, Gumbel min, Gumbel max, Cauchy)
 *
 * @category Regression
 */
export type ClmLink = "logit" | "probit" | "cloglog" | "loglog" | "cauchit";

/**
 * The structure of the thresholds of a cumulative link model
 *
 * @category Regression
 */
export type ClmThreshold = "flexible" | "symmetric" | "symmetric2" | "equidistant";

export const CLM_LINKS: readonly ClmLink[] = ["logit", "probit", "cloglog", "loglog", "cauchit"];
export const CLM_THRESHOLDS: readonly ClmThreshold[] = ["flexible", "symmetric", "symmetric2", "equidistant"];

const LN2 = Math.LN2;
const HALF_LOG_2PI = 0.5 * Math.log(2 * Math.PI);

const softplus = (x: number): number => (x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x)));

/** log(1 − e^x) for x ≤ 0 */
export function log1mexp(x: number): number {
  if (x > 0) return NaN;
  if (x === 0) return -Infinity;
  return x < -LN2 ? Math.log1p(-Math.exp(x)) : Math.log(-Math.expm1(x));
}

/** log F(t) (or log(1 − F(t)) with upper), stable in both tails */
export function linkLogCdf(t: number, link: ClmLink, upper = false): number {
  if (Number.isNaN(t)) return NaN;
  if (t === Infinity) return upper ? -Infinity : 0;
  if (t === -Infinity) return upper ? 0 : -Infinity;
  switch (link) {
    case "logit":
      return upper ? -softplus(t) : -softplus(-t);
    case "probit":
      return pnorm1(t, 0, 1, !upper, true);
    case "cauchit": {
      // F(t) = 1/2 + atan(t)/π; the smaller tail is atan(1/|t|)/π
      const s = upper ? -t : t;
      if (s === 0) return -LN2;
      if (s > 0) return Math.log1p(-Math.atan(1 / s) / Math.PI);
      return Math.log(Math.atan(-1 / s)) - Math.log(Math.PI);
    }
    case "cloglog":
      // F(t) = 1 − exp(−e^t)
      return upper ? -Math.exp(t) : log1mexp(-Math.exp(t));
    case "loglog":
      // F(t) = exp(−e^−t)
      return upper ? log1mexp(-Math.exp(-t)) : -Math.exp(-t);
  }
}

/** F(t) */
export function linkCdf(t: number, link: ClmLink, upper = false): number {
  return Math.exp(linkLogCdf(t, link, upper));
}

/** log f(t), the density of the latent distribution */
export function linkLogDensity(t: number, link: ClmLink): number {
  if (!Number.isFinite(t)) return Number.isNaN(t) ? NaN : -Infinity;
  switch (link) {
    case "logit":
      return -softplus(-t) - softplus(t);
    case "probit":
      return -0.5 * t * t - HALF_LOG_2PI;
    case "cauchit": {
      const a = Math.abs(t);
      // (1 + t² overflows from |t| = 1.3e154: log(t²(1 + 1/t²)))
      return -Math.log(Math.PI) - (a > 1e150 ? 2 * Math.log(a) : Math.log1p(t * t));
    }
    case "cloglog":
      return t - Math.exp(t);
    case "loglog":
      return -t - Math.exp(-t);
  }
}

/** f'(t)/f(t) */
export function linkDlogDensity(t: number, link: ClmLink): number {
  switch (link) {
    case "logit":
      return -Math.tanh(t / 2);
    case "probit":
      return -t;
    case "cauchit": {
      const a = Math.abs(t);
      return a > 1e150 ? -2 / t : (-2 * t) / (1 + t * t);
    }
    case "cloglog":
      return 1 - Math.exp(t);
    case "loglog":
      return Math.exp(-t) - 1;
  }
}

/** f''(t)/f(t) */
export function linkD2LogDensity(t: number, link: ClmLink): number {
  const e = linkDlogDensity(t, link);
  switch (link) {
    case "logit":
      return e * e - (1 - e * e) / 2;
    case "probit":
      return t * t - 1;
    case "cauchit": {
      const a = Math.abs(t), d = 1 + t * t;
      return a > 1e70 ? 6 / t / t : (6 * t * t - 2) / d / d;
    }
    case "cloglog":
      return e * e - Math.exp(t);
    case "loglog":
      return e * e - Math.exp(-t);
  }
}

/** F⁻¹(p) */
export function linkQuantile(p: number, link: ClmLink): number {
  switch (link) {
    case "logit":
      return qlogis(p) as number;
    case "probit":
      return qnorm(p) as number;
    case "cauchit":
      return qcauchy(p) as number;
    case "cloglog":
      return Math.log(-Math.log1p(-p));
    case "loglog":
      return -Math.log(-Math.log(p));
  }
}

/** log(F(u) − F(l)) for l < u, from the tail where it is accurate; −Infinity when l ≥ u */
export function logCategoryProbability(u: number, l: number, link: ClmLink): number {
  if (!(u > l)) return -Infinity;
  if (u === Infinity) return linkLogCdf(l, link, true);
  if (l === -Infinity) return linkLogCdf(u, link);
  const lFl = linkLogCdf(l, link);
  if (lFl > -LN2) {
    // both above the median: the upper tails S(l) − S(u)
    const sL = linkLogCdf(l, link, true), sU = linkLogCdf(u, link, true);
    return sL + log1mexp(sU - sL);
  }
  const lFu = linkLogCdf(u, link);
  return lFu + log1mexp(lFl - lFu);
}

/**
 * The terms of the derivatives of log P, P = F(η_u) − F(η_l): r = f(η)/P and g = f'(η)/P at both ends (0 at an
 * infinite end), so that ∂ log P/∂η_u = r_u, ∂/∂η_l = −r_l, ∂²/∂η_u² = g_u − r_u², ∂²/∂η_l² = −g_l − r_l²,
 * ∂²/∂η_u∂η_l = r_u r_l. Undefined when P is 0 (η_u ≤ η_l).
 */
export interface CategoryTerms {
  logP: number;
  ru: number;
  rl: number;
  gu: number;
  gl: number;
}

export function categoryTerms(u: number, l: number, link: ClmLink): CategoryTerms | undefined {
  const logP = logCategoryProbability(u, l, link);
  if (!(logP > -Infinity) || Number.isNaN(logP)) return undefined;
  let ru = 0, gu = 0, rl = 0, gl = 0;
  // (beyond +-709 f'/f of cloglog and loglog overflows, where f, and with it f', is 0)
  if (u < Infinity) {
    ru = Math.exp(linkLogDensity(u, link) - logP);
    if (ru > 0) gu = ru * linkDlogDensity(u, link);
  }
  if (l > -Infinity) {
    rl = Math.exp(linkLogDensity(l, link) - logP);
    if (rl > 0) gl = rl * linkDlogDensity(l, link);
  }
  return { logP, ru, rl, gu, gl };
}

/** The probabilities of the categories at a vector of thresholds (rows of Θ), from the log scale */
export function categoryProbabilities(thresholds: readonly number[], location: number, sigma: number, link: ClmLink): number[] {
  const m = thresholds.length;
  const out = new Array<number>(m + 1);
  for (let j = 0; j <= m; j++) {
    const u = j === m ? Infinity : (thresholds[j]! - location) / sigma;
    const l = j === 0 ? -Infinity : (thresholds[j - 1]! - location) / sigma;
    const lp = logCategoryProbability(u, l, link);
    // (thresholds out of order give a negative "probability", as R's predict does)
    out[j] = u > l ? Math.exp(lp) : u === l ? 0 : -Math.exp(logCategoryProbability(l, u, link));
  }
  return out;
}

/**
 * The Jacobian of a threshold structure for m thresholds (rows thresholds, columns parameters: ordinal's tJac) and the
 * names of the parameters (experiments/ordinal125-log.md, 1.2 and 2.5)
 */
export function thresholdStructure(m: number, threshold: ClmThreshold, flexibleNames: readonly string[]): { tJac: number[][]; names: string[] } {
  const zeros = (a: number): number[][] => Array.from({ length: m }, () => new Array<number>(a).fill(0));
  if (threshold === "flexible") {
    const tJac = zeros(m);
    for (let j = 0; j < m; j++) tJac[j]![j] = 1;
    return { tJac, names: flexibleNames.slice() };
  }
  if (m < 2) {
    const what = threshold === "equidistant" ? "equidistant" : "symmetric";
    throw new RangeError(`${what} thresholds are only meaningful for responses with 3 or more levels`);
  }
  if (threshold === "equidistant") {
    const tJac = zeros(2);
    for (let j = 0; j < m; j++) { tJac[j]![0] = 1; tJac[j]![1] = j; }
    return { tJac, names: ["threshold.1", "spacing"] };
  }
  if (threshold === "symmetric") {
    if (m % 2 === 1) {
      // θ_mid = c, θ_mid±k = c ± s_k
      const h = (m - 1) / 2, mid = h;
      const tJac = zeros(1 + h);
      for (let j = 0; j < m; j++) tJac[j]![0] = 1;
      for (let k = 1; k <= h; k++) { tJac[mid - k]![k] = -1; tJac[mid + k]![k] = 1; }
      return { tJac, names: ["central", ...Array.from({ length: h }, (_, k) => `spacing.${k + 1}`)] };
    }
    // θ_{m/2} = c1, θ_{m/2+1} = c2, θ_{m/2−k} = c1 − s_k, θ_{m/2+1+k} = c2 + s_k (1-based)
    const h = m / 2 - 1, lo = m / 2 - 1, hi = m / 2;
    const tJac = zeros(2 + h);
    for (let j = 0; j <= lo; j++) tJac[j]![0] = 1;
    for (let j = hi; j < m; j++) tJac[j]![1] = 1;
    for (let k = 1; k <= h; k++) { tJac[lo - k]![1 + k] = -1; tJac[hi + k]![1 + k] = 1; }
    return { tJac, names: ["central.1", "central.2", ...Array.from({ length: h }, (_, k) => `spacing.${k + 1}`)] };
  }
  // symmetric2: the thresholds symmetric around 0
  if (m % 2 === 1) {
    const h = (m - 1) / 2, mid = h;
    const tJac = zeros(h);
    for (let k = 1; k <= h; k++) { tJac[mid - k]![k - 1] = -1; tJac[mid + k]![k - 1] = 1; }
    return { tJac, names: Array.from({ length: h }, (_, k) => `spacing.${k + 1}`) };
  }
  const h = m / 2, lo = m / 2 - 1, hi = m / 2;
  const tJac = zeros(h);
  for (let k = 1; k <= h; k++) { tJac[lo + 1 - k]![k - 1] = -1; tJac[hi - 1 + k]![k - 1] = 1; }
  return { tJac, names: Array.from({ length: h }, (_, k) => `spacing.${k + 1}`) };
}

/**
 * A vector v with tJac v = 1 (a common shift of every threshold), if the structure has one (all but symmetric2):
 * the shift of the location that centring a covariate needs
 */
export function commonShift(tJac: readonly (readonly number[])[]): number[] | undefined {
  const a = tJac[0]?.length ?? 0;
  // the structures' first column is 1 for every threshold (flexible: the identity, so v = 1)
  if (a === tJac.length && tJac.every((row, j) => row.every((v, k) => v === (j === k ? 1 : 0)))) return new Array<number>(a).fill(1);
  if (tJac.every((row) => row[0] === 1)) return Array.from({ length: a }, (_, k) => (k === 0 ? 1 : 0));
  // symmetric with an even number: central.1 and central.2 both 1
  if (a >= 2 && tJac.every((row) => row[0]! + row[1]! === 1)) return Array.from({ length: a }, (_, k) => (k < 2 ? 1 : 0));
  return undefined;
}

/** The data of a cumulative link model in the coordinates of the fit (columns scaled, weights normalised) */
export interface ClmProblem {
  link: ClmLink;
  /** The category (0-based) of each row */
  y: readonly number[];
  /** Number of categories */
  J: number;
  /** The threshold structure (J − 1 rows) */
  tJac: readonly (readonly number[])[];
  /** The nominal model matrix (its intercept first; one column [1] without nominal effects) */
  N: readonly (readonly number[])[];
  /** The location model matrix, without an intercept */
  X: readonly (readonly number[])[];
  /** The scale model matrix, without an intercept */
  S: readonly (readonly number[])[];
  offset: readonly number[];
  scaleOffset: readonly number[];
  weights: readonly number[];
  /**
   * The centres taken out of the columns of S, in their units. With them (alpha, beta) are those of the model divided by
   * exp(kappa), kappa = sum of centre_t zeta_t, and the offset enters divided by exp(kappa) too
   */
  sCentre?: readonly number[];
  /** With `sCentre`: the log of what the offset is to be multiplied by (an offset of any size, a held slope of 1e200) */
  offsetLog?: number;
  /**
   * The columns of S that N holds too (`scaleInThresholds`): with a flag set, alpha is that of the model divided by the
   * column's part of the scale, so that a scale that runs to 0 or infinity leaves the thresholds in place
   */
  inThresholds?: readonly boolean[];
}

export interface ClmEvaluation {
  /** The negative log-likelihood (Infinity where a probability is 0) */
  value: number;
  gradient: number[];
  hessian: number[][];
}

/** The number of parameters: alpha (one set per nominal column), beta, zeta */
export const clmSizes = (p: ClmProblem): { nA: number; a: number; nN: number; pX: number; pS: number; total: number } => {
  const a = p.tJac[0]?.length ?? 0, nN = p.N[0]?.length ?? 1, pX = p.X[0]?.length ?? 0, pS = p.S[0]?.length ?? 0;
  return { nA: a * nN, a, nN, pX, pS, total: a * nN + pX + pS };
};

/**
 * The negative log-likelihood −Σ w log P_i of a cumulative link model and (with derivatives) its exact gradient and
 * Hessian in the parameters (alpha, beta, zeta): η = (θ_i − x_iβ − o_i) / exp(z_iζ + o_si), θ_ij = Σ_c N_ic (Jα_c)_j
 */
export function clmEvaluate(p: ClmProblem, psi: readonly number[], derivatives = true): ClmEvaluation {
  const c = p.sCentre;
  if (c === undefined || p.offset.every((o) => o === 0)) return evaluateProblem(p, psi, derivatives);
  // the offset as a column whose coefficient is gamma = exp(-kappa): the derivatives in zeta through it by the chain rule
  const { nA, pX, pS, total } = clmSizes(p), at = nA + pX;
  const gamma = Math.exp((p.offsetLog ?? 0) - c.reduce((s, v, t) => s + v * psi[at + t]!, 0));
  const e = evaluateProblem(offsetAsColumn(p), [...psi.slice(0, at), gamma, ...psi.slice(at)], derivatives);
  if (!derivatives) return e;
  // (the column of gamma, times d gamma / d zeta_t, added to that of zeta_t; `0 +`: no -0)
  const G = e.gradient, H = e.hessian, by = c.map((v) => -v * gamma);
  const gradient = new Array<number>(total);
  for (let j = 0; j < at; j++) gradient[j] = 0 + G[j]!;
  for (let t = 0; t < pS; t++) gradient[at + t] = by[t] === 0 ? 0 + G[at + 1 + t]! : by[t]! * G[at]! + G[at + 1 + t]!;
  const inZeta = H.map((r) => {
    const row = new Array<number>(total);
    for (let j = 0; j < at; j++) row[j] = r[j]!;
    for (let t = 0; t < pS; t++) row[at + t] = by[t] === 0 ? r[at + 1 + t]! : r[at]! * by[t]! + r[at + 1 + t]!;
    return row;
  });
  const hessian = Array.from({ length: total }, (_, k) => {
    const row = new Array<number>(total);
    if (k < at) { for (let j = 0; j < total; j++) row[j] = 0 + inZeta[k]![j]!; return row; }
    const f = by[k - at]!, own = inZeta[k + 1]!, first = inZeta[at]!;
    for (let j = 0; j < total; j++) row[j] = (f === 0 ? own[j]! : f * first[j]! + own[j]!) + (j >= at ? G[at]! * c[k - at]! * c[j - at]! * gamma : 0);
    return row;
  });
  return { value: e.value, gradient, hessian };
}

/** The problems of {@link clmEvaluate} with the offset as a column of X, by the problem they are made from */
const WIDE = new WeakMap<ClmProblem, ClmProblem>();

function offsetAsColumn(p: ClmProblem): ClmProblem {
  let wide = WIDE.get(p);
  if (wide === undefined) {
    const { sCentre: _c, ...rest } = p;
    void _c;
    wide = { ...rest, X: p.X.map((r, i) => [...r, p.offset[i]!]), offset: p.offset.map(() => 0) };
    WIDE.set(p, wide);
  }
  return wide;
}

/**
 * The likelihood of {@link clmEvaluate}, the inner loop of the searches of clm and clmConfint (up to 1e5 calls for a
 * limit). What rows share (the thresholds, exp of a scale) is computed once, and terms that are 0 are not added; the
 * operations and their order are otherwise those of the formulas, so that the sums do not depend on it
 */
function evaluateProblem(p: ClmProblem, psi: readonly number[], derivatives: boolean): ClmEvaluation {
  const { nA, a, nN, pX, pS, total } = clmSizes(p);
  const m = p.J - 1, at = nA + pX, n = p.y.length, { tJac, link } = p;
  const g = derivatives ? new Array<number>(total).fill(0) : [];
  const h = new Float64Array(derivatives ? total * total : 0);
  const hessian = (): number[][] => (derivatives ? Array.from({ length: total }, (_, s) => {
    const row = new Array<number>(total);
    for (let t = 0; t < total; t++) row[t] = h[s * total + t]!;
    return row;
  }) : []);
  const inside = p.inThresholds?.some((v) => v) === true ? p.inThresholds : undefined;
  const dU = new Float64Array(derivatives ? total : 0), dL = new Float64Array(derivatives ? total : 0), active = new Int32Array(derivatives ? total : 0);
  const theta = (Ni: readonly number[], j: number): number => {
    let s = 0;
    const row = tJac[j]!;
    for (let c = 0; c < nN; c++) {
      const nc = Ni[c]!;
      if (nc === 0) continue;
      for (let q = 0; q < a; q++) s += nc * row[q]! * psi[c * a + q]!;
    }
    return s;
  };
  // (without nominal effects the rows share their thresholds)
  const shared = new Float64Array(nN === 1 ? m : 0);
  let sharedN = NaN, logSigma = NaN, sigma = NaN, value = 0;
  for (let i = 0; i < n; i++) {
    const w = p.weights[i]!;
    if (w === 0) continue;
    const k = p.y[i]!;
    const Ni = p.N[i]!, Xi = p.X[i]!, Si = p.S[i]!;
    if (nN === 1 && Ni[0] !== sharedN) {
      sharedN = Ni[0]!;
      for (let j = 0; j < m; j++) shared[j] = theta(Ni, j);
    }
    let lin = p.offset[i]!;
    for (let r = 0; r < pX; r++) lin += Xi[r]! * psi[nA + r]!;
    let ls = p.scaleOffset[i]!;
    for (let t = 0; t < pS; t++) ls += Si[t]! * psi[at + t]!;
    if (ls !== logSigma) { logSigma = ls; sigma = Math.exp(ls); }
    // (the scale of the thresholds, and of the rest)
    let sigmaT = sigma, etaL = 0;
    if (inside !== undefined) {
      let lt = p.scaleOffset[i]!;
      for (let t = 0; t < pS; t++) if (inside[t] !== true) lt += Si[t]! * psi[at + t]!;
      sigmaT = Math.exp(lt);
      if (lin !== 0) etaL = lin / sigma;
    }
    let u = Infinity, l = -Infinity;
    if (k < m) { const th = nN === 1 ? shared[k]! : theta(Ni, k); u = inside === undefined ? (th - lin) / sigma : th / sigmaT - etaL; }
    if (k > 0) { const th = nN === 1 ? shared[k - 1]! : theta(Ni, k - 1); l = inside === undefined ? (th - lin) / sigma : th / sigmaT - etaL; }
    if (!derivatives) {
      const logP = logCategoryProbability(u, l, link);
      if (!(logP > -Infinity)) return { value: Infinity, gradient: g, hessian: [] };
      value -= w * logP;
      continue;
    }
    const ct = categoryTerms(u, l, link);
    if (ct === undefined) return { value: Infinity, gradient: g, hessian: hessian() };
    value -= w * ct.logP;
    // dη/dψ at both ends (0 at an infinite end)
    for (let end = 0; end < 2; end++) {
      const d = end === 0 ? dU : dL, j = end === 0 ? k : k - 1, eta = end === 0 ? u : l;
      if (j < 0 || j >= m) { d.fill(0); continue; }
      const row = tJac[j]!;
      for (let c = 0; c < nN; c++) for (let q = 0; q < a; q++) d[c * a + q] = (Ni[c]! * row[q]!) / sigmaT;
      for (let r = 0; r < pX; r++) d[nA + r] = -Xi[r]! / sigma;
      for (let t = 0; t < pS; t++) d[at + t] = (inside?.[t] === true ? etaL : -eta) * Si[t]!;
    }
    const { ru, rl } = ct, Auu = ct.gu - ru * ru, All = -ct.gl - rl * rl, Aul = ru * rl;
    // the parameters that the row depends on (all of them where a product overflows, whose product with 0 is NaN)
    let count = 0, finite = Number.isFinite(Auu) && Number.isFinite(All) && Number.isFinite(Aul);
    for (let s = 0; s < total; s++) {
      const us = dU[s]!, vs = dL[s]!;
      if (us === 0 && vs === 0) continue;
      active[count++] = s;
      if (!Number.isFinite(Auu * us) || !Number.isFinite(All * vs) || !Number.isFinite(us) || !Number.isFinite(vs)) finite = false;
    }
    if (!finite) for (count = 0; count < total; count++) active[count] = count;
    for (let x = 0; x < count; x++) {
      const s = active[x]!, us = dU[s]!, vs = dL[s]!, uu = Auu * us, ll = All * vs, base = s * total;
      g[s] = g[s]! - w * (ru * us - rl * vs);
      for (let y = 0; y <= x; y++) {
        const t = active[y]!, ut = dU[t]!, lt = dL[t]!;
        h[base + t] = h[base + t]! - w * (uu * ut + ll * lt + Aul * (us * lt + vs * ut));
      }
    }
    // the second derivatives of η: [linear, ζ_t] = −(∂η/∂linear) z_t, [ζ_s, ζ_t] = η z_s z_t
    if (pS > 0) for (let end = 0; end < 2; end++) {
      const d = end === 0 ? dU : dL, eta = end === 0 ? u : l, coef = end === 0 ? ru : -rl;
      if (coef === 0 || (end === 0 ? k >= m : k <= 0)) continue;
      const wc = w * coef;
      for (let t = 0; t < pS; t++) {
        const zt = Si[t]!, base = (at + t) * total;
        if (zt === 0 && finite && Number.isFinite(wc) && Number.isFinite(wc * eta) && Number.isFinite(wc * etaL)) continue;
        for (let s = inside?.[t] === true ? nA : 0; s < at; s++) h[base + s] = h[base + s]! - wc * (-d[s]! * zt);
        for (let v = 0; v <= t; v++) h[base + at + v] = h[base + at + v]! - wc * (inside !== undefined && (inside[t] === true || inside[v] === true) ? -etaL : eta) * zt * Si[v]!;
      }
    }
  }
  if (derivatives) for (let s = 0; s < total; s++) for (let t = 0; t < s; t++) h[t * total + s] = h[s * total + t]!;
  return { value, gradient: g, hessian: hessian() };
}

const maxAbs = (v: readonly number[]): number => v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

/** Solve H x = b by Cholesky, or undefined when H is not positive definite */
export function cholSolve(H: readonly (readonly number[])[], b: readonly number[]): number[] | undefined {
  try {
    const inv = chol2inv(chol(H as number[][]));
    return inv.map((row) => row.reduce((s, v, j) => s + v * b[j]!, 0));
  } catch {
    return undefined;
  }
}

/** The extreme eigenvalues of a symmetric matrix */
export function eigenRange(H: readonly (readonly number[])[]): { min: number; max: number } {
  if (H.length === 0) return { min: NaN, max: NaN };
  if (H.some((row) => row.some((v) => !Number.isFinite(v)))) return { min: NaN, max: NaN };
  const values = eigen(H as number[][], { symmetric: true, onlyValues: true }).values;
  return { min: minOf(values), max: maxOf(values) };
}

/**
 * The centre and the exponent of the scale of the bulk of a column (between its 10% and 90% points), where its range is
 * more than 16 times that: beside a value typed 10002 for 2, the middle of the range and its half leave the other values
 * a constant, and the information on the coefficient next to nothing. Else undefined.
 */
export function bulkScale(c: readonly number[]): { centre: number; exp: number } | undefined {
  const s = c.slice().sort((a, b) => a - b), m = s.length - 1;
  if (m < 1) return undefined;
  const lo = s[Math.round(0.1 * m)]!, hi = s[Math.round(0.9 * m)]!, half = hi / 2 - lo / 2;
  return half > 0 && s[m]! / 2 - s[0]! / 2 > 16 * half ? { centre: lo / 2 + hi / 2, exp: Math.round(Math.log2(half)) } : undefined;
}

export interface NewtonResult {
  psi: number[];
  evaluation: ClmEvaluation;
  /** Newton iterations and step halvings */
  niter: [number, number];
  /** 0 converged; 1 iteration limit; 2 no step decreased the objective */
  status: number;
}

/**
 * Newton-Raphson with step halving and the regularisation H + (1 + |min eigenvalue|) I when H is not positive definite
 * (ordinal's algorithm, vignette appendix A), iterated to the optimum: until the Newton step is below 1e−10 relative to
 * the parameters (two in a row), not ordinal's stopping at |g| < 1e−6. Parameters in `fixed` stay at their values.
 * `ridge` is the 1 of the regularisation in the objective's own units: a caller that scaled the weights by 2^−e passes
 * 2^−e, so that the regularisation is R's in R's units (with the 1 a weight of 1e8 scaled down to 14 left a Hessian of
 * 1e−3 under a shift of 1: steps of the gradient's size, thousands of iterations; 1.35.1, the ordinal models' seed
 * 1351015, case 2331).
 */
export function newtonFit(
  evaluate: (psi: readonly number[]) => ClmEvaluation,
  start: readonly number[],
  options: { maxIter?: number; fixed?: readonly boolean[]; ridge?: number } = {},
): NewtonResult {
  const maxIter = options.maxIter ?? 200;
  const ridge = options.ridge ?? 1;
  const free = start.map((_, j) => !(options.fixed?.[j] ?? false));
  const idx = free.flatMap((f, j) => (f ? [j] : []));
  let psi = start.slice();
  let ev = evaluate(psi);
  if (!Number.isFinite(ev.value)) throw new RangeError("the likelihood is 0 at the starting values");
  let halvings = 0, small = 0, iter = 0, status = 1;
  for (; iter < maxIter; iter++) {
    const gr = idx.map((j) => ev.gradient[j]!);
    if (idx.length === 0 || gr.every((v) => v === 0)) { status = 0; break; }
    const Hr = idx.map((i) => idx.map((j) => ev.hessian[i]![j]!));
    let h = cholSolve(Hr, gr);
    let regularised = false;
    if (h === undefined || h.some((v) => !Number.isFinite(v))) {
      const { min } = eigenRange(Hr);
      const shift = (Number.isFinite(min) ? Math.abs(min) : 0) + ridge;
      h = cholSolve(Hr.map((row, i) => row.map((v, j) => (i === j ? v + shift : v))), gr);
      regularised = true;
      if (h === undefined) { status = 2; break; }
    }
    let step = 1, accepted = false;
    let cand = psi, cev = ev;
    for (let b = 0; b < 60; b++, step /= 2) {
      cand = psi.slice();
      idx.forEach((j, k) => { cand[j] = psi[j]! - step * h![k]!; });
      cev = evaluate(cand);
      const allowance = 64 * Number.EPSILON * Math.max(1, Math.abs(ev.value));
      if (cev.value <= ev.value || (cev.value <= ev.value + allowance && maxAbs(idx.map((j) => cev.gradient[j]!)) < maxAbs(gr))) {
        accepted = true;
        break;
      }
      halvings++;
    }
    if (!accepted) { status = 2; break; }
    const rel = maxAbs(idx.map((j, k) => (step * h![k]!) / Math.max(1, Math.abs(psi[j]!))));
    psi = cand;
    ev = cev;
    if (!regularised && step === 1 && rel < 1e-10) {
      if (++small >= 2) { status = 0; iter++; break; }
    } else small = 0;
  }
  return { psi, evaluation: ev, niter: [iter, halvings], status };
}

/**
 * The highest of the maxima that the search comes to from `start` and from the fits to half of the rows of {@link rowsKept},
 * for the cauchit link, whose likelihood has several: with a far observation in a covariate the search from the probit fit
 * (R's) ends at a lower one in about 1 of 10 random data sets. In a small table the starts are also the fits to samples of
 * the rows ({@link rowsDrawn}), unless `draw` is false (clmm: a higher maximum without its random effects led it lower).
 * `maxIter` bounds the iterations from each start.
 */
export function highestFit(problem: ClmProblem, start: readonly number[], first: NewtonResult, ridge: number, draw = true, maxIter = 200): NewtonResult {
  const { N, X, S } = problem, evaluate = (psi: readonly number[]) => clmEvaluate(problem, psi);
  let best = first;
  const columns = problem.y.map((_, i) => [...N[i]!, ...X[i]!, ...S[i]!]), once = columns.map(() => 1);
  const drawn = !draw || columns.length > DRAWN.rows ? []
    : rowsDrawn(columns.map((r, i) => [...r, problem.offset[i]!, problem.scaleOffset[i]!, problem.y[i]!, problem.weights[i]!]), DRAWN.samples);
  const parts = [...rowsKept(columns).map((rows) => ({ rows, times: once })),
    ...drawn.map((times) => ({ rows: times.flatMap((t, i) => (t > 0 ? [i] : [])), times }))];
  for (const { rows, times } of parts) {
    const of = <T>(v: readonly T[]): T[] => rows.map((i) => v[i]!), y = of(problem.y), weights = rows.map((i) => problem.weights[i]! * times[i]!);
    if (new Set(y.filter((_, i) => weights[i]! > 0)).size < problem.J) continue;
    const half: ClmProblem = { ...problem, y, weights, N: of(N), X: of(X), S: of(S), offset: of(problem.offset), scaleOffset: of(problem.scaleOffset) };
    try {
      const { psi } = newtonFit((v) => clmEvaluate(half, v), start, { ridge, maxIter: 30 }), fit = newtonFit(evaluate, psi, { ridge, maxIter });
      if (fit.status === 0 && fit.evaluation.value < best.evaluation.value - 1e-9 * Math.max(1, Math.abs(best.evaluation.value))) best = fit;
    } catch {
      // (a start without a likelihood)
    }
  }
  return best;
}

/**
 * Which columns s_t of S keep the thresholds of the model the thresholds of the model: s_t N lies in the space of N (a
 * factor of the scale that is in the nominal effects too)
 */
export function scaleInThresholds(p: Pick<ClmProblem, "N" | "S">): boolean[] {
  const { S, N } = p, qrN = qr(N as number[][]);
  return S[0]!.map((_, t) => {
    const size = maxAbs(S.map((r) => r[t]!));
    if (!(size > 0) || qrN.rank < N[0]!.length) return false;
    return N[0]!.every((_c, c) => {
      const y = N.map((r, i) => (r[c]! * S[i]![t]!) / size);
      return maxAbs(qrResid(qrN, y)) < 1e-10 * maxAbs(N.map((r) => r[c]!));
    });
  });
}

/** The parameters `psi` of the model as those of `p`, whose `inThresholds` divides the thresholds by a part of the scale */
export function thresholdsInScale(p: ClmProblem, psi: readonly number[]): number[] {
  const { nA, a, nN, pX } = clmSizes(p), flags = p.inThresholds;
  if (flags?.some((v) => v) !== true) return psi.slice();
  const by = p.S.map((r) => Math.exp(-r.reduce((s, v, t) => (flags[t] === true ? s + v * psi[nA + pX + t]! : s), 0)));
  const qrN = qr(p.N as number[][]), out = psi.slice();
  for (let q = 0; q < a; q++) {
    const y = p.N.map((r, i) => by[i]! * r.reduce((s, v, c) => s + v * psi[c * a + q]!, 0));
    qrCoef(qrN, y).slice(0, nN).forEach((v, c) => { out[c * a + q] = v; });
  }
  return out;
}

/**
 * The parameters with other coefficients `zeta` of the scale, and the slopes and the place of the thresholds that go with
 * them: those with which the middle of the thresholds keeps its distance from each row's location in units of the row's
 * scale, by least squares. `of` is the problem that `psi` belongs to, where its offsets are others (a coefficient held)
 */
export function withScale(p: ClmProblem, psi: readonly number[], zeta: readonly number[], of: ClmProblem = p): number[] {
  const { nA, a, nN, pX } = clmSizes(p), at = nA + pX, out = [...psi.slice(0, at), ...zeta], m = p.tJac.length;
  const logs = (q: ClmProblem, v: readonly number[], thresholds: boolean): number[] =>
    q.S.map((r, i) => r.reduce((acc, x, t) => (thresholds && q.inThresholds?.[t] === true ? acc : acc + x * v[at + t]!), q.scaleOffset[i]!));
  const gamma = (q: ClmProblem, v: readonly number[]): number => (q.sCentre === undefined ? 1 : Math.exp((q.offsetLog ?? 0) - q.sCentre.reduce((acc, x, t) => acc + x * v[at + t]!, 0)));
  const jac = Array.from({ length: a }, (_, q) => p.tJac.reduce((acc, r) => acc + r[q]!, 0) / m);
  const middle = p.N.map((r) => { let v = 0; for (let c = 0; c < nN; c++) for (let q = 0; q < a; q++) v += r[c]! * jac[q]! * psi[c * a + q]!; return v; });
  const [before, after, beforeT, afterT] = [logs(of, psi, false), logs(p, out, false), logs(of, psi, true), logs(p, out, true)];
  const [g0, g1] = [gamma(of, psi), gamma(p, out)];
  // (a change of alpha that moves all thresholds by 1, where their structure has one)
  const jacQr = qr(p.tJac as number[][]), ones = p.tJac.map(() => 1), shift = maxAbs(qrResid(jacQr, ones)) < 1e-9 ? qrCoef(jacQr, ones) : undefined;
  const shifts = shift === undefined ? 0 : nN;
  // (each row in units of its new scale)
  const A = p.X.map((r, i) => [...r.map((v) => -v * Math.exp(-after[i]!)), ...p.N[i]!.slice(0, shifts).map((v) => v * Math.exp(-afterT[i]!))]);
  const y = p.X.map((r, i) => {
    const location = r.reduce((acc, v, j) => acc + v * psi[nA + j]!, of.offset[i]! * g0);
    const distance = middle[i]! * Math.exp(-beforeT[i]!) - location * Math.exp(-before[i]!);
    return distance - middle[i]! * Math.exp(-afterT[i]!) + p.offset[i]! * g1 * Math.exp(-after[i]!);
  });
  if (pX + shifts === 0 || !A.every((r) => r.every(Number.isFinite)) || !y.every(Number.isFinite)) return out;
  const fit = qr(A, { tol: 1e-14 });
  if (fit.rank < pX + shifts) return out;
  const found = qrCoef(fit, y);
  for (let j = 0; j < pX; j++) out[nA + j] = found[j]!;
  for (let c = 0; c < shifts; c++) for (let q = 0; q < a; q++) out[c * a + q] = psi[c * a + q]! + found[pX + c]! * shift![q]!;
  return out;
}

/**
 * The minimum of the negative log-likelihood where a parameter may run to infinity on the way (the scale of a group whose
 * slope is held at the wrong sign) or the start lies in a region of negative curvature: Newton steps on the absolute
 * eigenvalues of the Hessian, halved until the likelihood rises, until a step can no longer change the likelihood in its
 * doubles. `status` 0 there, 2 where no step goes up before that, 1 after the last iteration. `valueAt` is the value alone,
 * for the halved steps, of which most are not taken
 */
export function steadyNewton(evaluate: (psi: readonly number[]) => ClmEvaluation, valueAt: (psi: readonly number[]) => number, start: readonly number[], held?: number, maxIter = 300): NewtonResult {
  const all = start.flatMap((_, j) => (j === held ? [] : [j]));
  let psi = start.slice(), ev = evaluate(psi), halvings = 0, iter = 0, status = 1;
  if (!Number.isFinite(ev.value)) throw new RangeError("the likelihood is 0 at the starting values");
  for (; iter < maxIter; iter++) {
    // (a parameter so far out that the likelihood no longer changes with it, the threshold of a category that a group lacks,
    // stays: in the units below the rounding of the other steps would move it by 1e50)
    const own = all.map((j) => Math.abs(ev.hessian[j]![j]!)), least = 1e-28 * maxAbs(own);
    const idx = all.filter((j, i) => !(own[i]! < least && ev.gradient[j]! ** 2 <= 1e-16 * own[i]!));
    const g = idx.map((j) => ev.gradient[j]!), H = idx.map((i) => idx.map((j) => ev.hessian[i]![j]!));
    if (g.some((v) => !Number.isFinite(v)) || H.some((r) => r.some((v) => !Number.isFinite(v)))) { status = 2; break; }
    if (g.every((v) => v === 0)) { status = 0; break; }
    // (in units where the diagonal of the Hessian is 1)
    const unit = H.map((r, i) => { const v = Math.abs(r[i]!); return v > 0 ? 1 / Math.sqrt(v) : 1; });
    const e = eigen(H.map((r, i) => r.map((v, j) => v * unit[i]! * unit[j]!)), { symmetric: true });
    const top = maxAbs(e.values), scaled = g.map((v, i) => v * unit[i]!);
    const step = new Array<number>(idx.length).fill(0);
    let rise = 0;
    e.values.forEach((lambda, k) => {
      const along = scaled.reduce((s, v, i) => s + v * e.vectors![i]![k]!, 0), size = Math.max(Math.abs(lambda), 1e-12 * top, Number.MIN_VALUE);
      rise += (along * along) / size;
      step.forEach((_, i) => { step[i] = step[i]! + (along / size) * e.vectors![i]![k]! * unit[i]!; });
    });
    // (at a value of 1e30 no step changes the likelihood in its doubles, and the maximum is elsewhere)
    if (rise < 2 * Number.EPSILON * Math.max(1, Math.abs(ev.value))) { status = rise < 1e-3 ? 0 : 2; break; }
    let size = 1, next: ClmEvaluation | undefined, at = psi;
    for (let b = 0; b < 50; b++, size /= 2) {
      at = psi.slice();
      idx.forEach((j, i) => { at[j] = psi[j]! - size * step[i]!; });
      if (b === 0) {
        const got = evaluate(at);
        if (got.value < ev.value) { next = got; break; }
      } else if (valueAt(at) < ev.value) { next = evaluate(at); break; }
      halvings++;
    }
    // (near the end the rounding of the likelihood hides the rise)
    if (next === undefined) { status = rise < Math.min(1e-3, 1e-10 * Math.max(1, Math.abs(ev.value))) ? 0 : 2; break; }
    psi = at;
    ev = next;
  }
  return { psi, evaluation: ev, niter: [iter, halvings], status };
}
