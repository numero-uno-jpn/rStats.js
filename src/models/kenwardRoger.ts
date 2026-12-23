// The Kenward-Roger approximation for linear mixed models fitted by lmer (1.23.0): the adjusted covariance of the
// fixed effects and the denominator degrees of freedom of a linear hypothesis L β = 0, as pbkrtest's vcovAdj and
// get_Lb_ddf (and emmeans' default for lmer fits).
//
// Written for rStats.js (no ported code) from M. G. Kenward and J. H. Roger (1997), "Small sample inference for fixed
// effects from restricted maximum likelihood", Biometrics 53, 983-997, and U. Halekoh and S. Højsgaard (2014), "A
// Kenward-Roger approximation and parametric bootstrap methods for tests in linear mixed models - the R package
// pbkrtest", Journal of Statistical Software 59(9); behaviour from oracle/emmeans-behaviour.md (log 4-5).
//
// The covariance of y is V = σ² I + Σ_k Z_k (I ⊗ Σ_k) Z_k', linear in the variance parameters σ_i (the elements of
// each Σ_k, lower triangle by columns, then σ²): V = Σ_i σ_i G_i, so that the second derivatives R_ij vanish. With
// Φ = (X'V⁻¹X)⁻¹, P_i = −X'V⁻¹G_iV⁻¹X, Q_ij = X'V⁻¹G_iV⁻¹G_jV⁻¹X and W the inverse of the REML information
// ½ tr(Π G_i Π G_j) (Π = V⁻¹ − V⁻¹XΦX'V⁻¹), the adjusted covariance is Φ_A = Φ + 2 Φ Λ Φ, Λ = Σ_ij W_ij (Q_ij −
// P_i Φ P_j). The df of L (rank ℓ) follow Kenward and Roger's moment matching (A1, A2, B, g, c1..c3, E*, V*, ρ, m).
//
// Scale: every product is formed on a standardised problem (σ² = 1, the columns of X and of each Z_k divided by a
// power of two near their largest value), which is exact in floating point, so that responses and covariates of any
// magnitude give the same df and an adjusted covariance scaled back by the same powers.
//
// V is n × n (as in pbkrtest): the cost is about n² (q + p) for n rows and q random effects.

import { plainArrays } from "../internal/typed.js";
import { lmer, lmerInternals, withoutZeroWeightRows, type LmerResult } from "./lmer.js";
import type { MixedModelStructure } from "./mixedStructure.js";
import { basisView } from "./mixedBasis.js";
import { add, columnScale, crossMul, identity, mul, scale, symInverse, trace, transpose, zeros, type Mat } from "./emmLinalg.js";
import { reported, unreported } from "../internal/warnings.js";
import { attachState, stateOf } from "../internal/fitState.js";
import { inheritUsage } from "../internal/dataUsage.js";
import type { DataUsageResult } from "../internal/dataUsage.js";

/** A variance parameter's G = U S U' (U undefined: the identity, the residual variance) */
interface Param {
  u: Mat | undefined;
  s: Mat | undefined;
  /** The factor from the standardised parameter to σ_i (σ² / (s_a s_b)) */
  toReal: number;
}

/**
 * The Kenward-Roger quantities of a fit, on the standardised scale
 *
 * @category Estimated marginal means
 */
export interface KenwardRoger extends DataUsageResult {
  /** The adjusted covariance of the fixed effects (R's vcovAdj), one row per fixed effect */
  vcovAdj: number[][];
  /** The unadjusted covariance Φ (equal to the fit's vcov) */
  vcov: number[][];
  /** The covariance of the variance parameters (pbkrtest's W), in the order: each term's Σ_k by columns, then σ² */
  W: number[][];
  /** The denominator df for the rows of L (ℓ = rank of L); NaN when they cannot be computed */
  ddf: (L: readonly (readonly number[])[]) => number;
  /**
   * Kenward and Roger's scaling λ of the F statistic of the rows of L (pbkrtest's `F.scaling`, by which lmerTest's
   * `ddf = "Kenward-Roger"` multiplies the Wald F of the adjusted covariance); 1 for one row, NaN when it cannot be
   * computed
   */
  fScaling: (L: readonly (readonly number[])[]) => number;
  /**
   * R's warnings, each once, in R's order (an empty array when there are none): those of the fit, then those of its
   * REML refit (an ML fit). pbkrtest gives none of its own here (experiments/emmeans123-lmer.json).
   */
  warnings: string[];
}

/** The cache of the Kenward-Roger quantities, kept with the fit (attachState: `ddf` is a function) */
const CACHE = "kenwardRoger";

/**
 * The Kenward-Roger approximation of an lmer fit: the adjusted covariance of the fixed effects (`vcovAdj`), the
 * covariance of the variance parameters (`W`) and the denominator df of a hypothesis L β = 0 (`ddf(L)`), which
 * emmeans uses for lmer fits by default. An ML fit is refitted by REML for the variance parameters, its own
 * covariance kept in the df (as pbkrtest). V is n × n: the cost grows as n² times the number of random effects.
 * The values do not depend on the units of the data. pbkrtest's do where the information of the variance parameters
 * is nearly singular in the units of the data (a random slope of a covariate near 1e-4 or 1000, say): it then takes a
 * generalised inverse (its smallest absolute eigenvalue at most 1e-10), which drops that variance, or fails ("system
 * is computationally singular"); rStats.js's values are R's with the covariate in units near 1.
 * Equivalent to `pbkrtest::vcovAdj()` and `pbkrtest::get_Lb_ddf()` in R.
 *
 * @param fit The object returned by lmer (not a copy).
 * @returns The adjusted covariance, W and the df function.
 *
 * @example
 * ```ts
 * const d = {
 *   y: [9.1, 10.2, 11.0, 8.7, 9.9, 11.4, 10.3, 11.1, 12.6, 9.5, 10.8, 11.9],
 *   t: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2],
 *   s: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"],
 * };
 * const kr = kenwardRoger(lmer("y ~ t + (1 | s)", d));
 * kr.ddf([[0, 1]]); // the df of the slope
 * ```
 *
 * @category Estimated marginal means
 */
export function kenwardRoger(fit: LmerResult): KenwardRoger {
  const cached = stateOf<KenwardRoger>(fit, CACHE);
  if (cached !== undefined) return inheritUsage(copyOf(cached), [fit]);
  const internals = lmerInternals(fit);
  let reml = fit;
  if (!internals.reml) reml = unreported(() => lmer(fit.formula, internals.snapshot, { ...internals.options, REML: true }));
  const ri = lmerInternals(reml);
  // (a weighted fit: its whitened structure, whose V is σ² I + Z'GZ' (Var(y') = W^½ Var(y) W^½), without the rows of
  // weight 0: as rows of zeros they would be observations of σ² in the information)
  const kr = kenwardRogerOnBases(withoutZeroWeightRows(ri.structure, ri.weights), ri.theta, reml.sigma, internals.reml ? undefined : fit.vcov);
  kr.warnings = [...new Set([...fit.warnings, ...(reml === fit ? [] : reml.warnings)])];
  reported("kenwardRoger", kr, fit);
  attachState(fit, CACHE, kr);
  return inheritUsage(copyOf(kr), [fit]);
}

/**
 * {@link kenwardRogerAt}, computed on orthogonal bases where the columns of X or of a random-effects term are nearly
 * collinear (a covariate far from 0 next to an intercept: a year), and taken back to the given columns: the model is the
 * same, and the information of the variance parameters, whose condition is the fourth power of mean / sd, lost its
 * digits (the df of a slope on year with (year | g) were wrong by a factor of 2; experiments/fix1492/J3)
 */
function kenwardRogerOnBases(s: MixedModelStructure, theta: readonly number[], sigma: number, phiForDf?: readonly (readonly number[])[]): KenwardRoger {
  const view = basisView(s, theta, KR_LIMIT);
  if (view === undefined) return kenwardRogerAt(s, theta, sigma, phiForDf);
  // (Φ of the basis is R Φ R')
  const phi = phiForDf === undefined ? undefined : view.fixedCovarianceOnBasis(phiForDf);
  const kr = kenwardRogerAt(view.structure, view.theta, sigma, phi);
  const map = view.varianceMap();
  const checked = (L: readonly (readonly number[])[]): number[][] => {
    const rows = plainArrays(L);
    if (rows.some((row) => row.length !== s.xColNames.length)) throw new RangeError("non-conformable arguments");
    return view.contrasts(rows);
  };
  return {
    vcovAdj: view.fixedCovariance(kr.vcovAdj),
    vcov: view.fixedCovariance(kr.vcov),
    W: mul(mul(map, kr.W), transpose(map)),
    ddf: (L) => kr.ddf(checked(L)),
    fScaling: (L) => kr.fScaling(checked(L)),
    warnings: kr.warnings,
  };
}

/** The part of a column outside those before it, over its norm, below which {@link kenwardRogerOnBases} uses bases */
const KR_LIMIT = 0.05;

/** A copy of the cached quantities (its matrices too): a caller that changes them does not change what later calls
 * and emmeans see for the fit (1.44.3) */
function copyOf(k: KenwardRoger): KenwardRoger {
  return { ...k, vcovAdj: k.vcovAdj.map((r) => [...r]), vcov: k.vcov.map((r) => [...r]), W: k.W.map((r) => [...r]), warnings: [...k.warnings] };
}

/**
 * The Kenward-Roger quantities at θ and σ of a REML fit's structure; `phiForDf` replaces Φ in the df (an ML fit's
 * covariance, with P and W of its REML refit, as pbkrtest's get_Lb_ddf; log, implementation 1). Internal: the tests evaluate it at
 * lme4's optimum too, and with `informationInverse` (W from the information ½ tr(Π G_i Π G_j) on the standardised
 * scale and the factors σ_i / σ_i(standardised)) in place of its inverse: R's rule in the test that explains R's values
 * where the information is nearly singular in the units of the data (1.35.0, NEW-emmixed-3; not used by the fits).
 */
export function kenwardRogerAt(
  s: MixedModelStructure,
  theta: readonly number[],
  sigma: number,
  phiForDf?: readonly (readonly number[])[],
  informationInverse?: (info: Mat, toReal: readonly number[]) => Mat,
): KenwardRoger {
  const sigma2 = sigma * sigma;
  const n = s.x.length;
  const p = s.xColNames.length;
  // X with its columns divided by powers of two
  const sx = Array.from({ length: p }, (_, j) => columnScale(s.x.map((r) => r[j]!)));
  const X = s.x.map((r) => r.map((v, j) => v / sx[j]!));

  // the random-effects columns (standardised) and the factor F = Ž (D T) per level (n × q), V = I + F F'
  const params: Param[] = [];
  const fCols: number[][] = [];
  for (const term of s.terms) {
    const m = term.columns.length;
    const codes = s.groups[term.group]!.codes;
    const L = term.nLevels;
    const sz = Array.from({ length: m }, (_, a) => columnScale(term.matrix.map((r) => r[a]!)));
    const z = term.matrix.map((r) => r.map((v, a) => v / sz[a]!));
    // T (lower, m × m) from θ by columns
    const T = zeros(m, m);
    let k = term.thetaOffset;
    for (let b = 0; b < m; b++) for (let a = b; a < m; a++) T[a]![b] = theta[k++]!;
    const DT = T.map((row, a) => row.map((v) => v * sz[a]!));
    for (let l = 0; l < L; l++) {
      for (let b = 0; b < m; b++) {
        const col = new Array<number>(n).fill(0);
        for (let i = 0; i < n; i++) {
          if (codes[i] !== l) continue;
          let v = 0;
          for (let a = 0; a < m; a++) v += z[i]![a]! * DT[a]![b]!;
          col[i] = v;
        }
        fCols.push(col);
      }
    }
    // the parameters of Σ_k: (a, b) with a ≥ b, by columns
    const levelCols = (a: number): Mat => {
      const u = zeros(n, L);
      for (let i = 0; i < n; i++) u[i]![codes[i]!] = z[i]![a]!;
      return u;
    };
    const cols = Array.from({ length: m }, (_, a) => levelCols(a));
    for (let b = 0; b < m; b++) {
      for (let a = b; a < m; a++) {
        const toReal = sigma2 / (sz[a]! * sz[b]!);
        if (a === b) params.push({ u: cols[a], s: undefined, toReal });
        else {
          const u = cols[a]!.map((row, i) => [...row, ...cols[b]![i]!]);
          const sm = zeros(2 * L, 2 * L);
          for (let l = 0; l < L; l++) {
            sm[l]![L + l] = 1;
            sm[L + l]![l] = 1;
          }
          params.push({ u, s: sm, toReal });
        }
      }
    }
  }
  params.push({ u: undefined, s: undefined, toReal: sigma2 });

  // V⁻¹ = I − F (I + F'F)⁻¹ F'
  const q = fCols.length;
  const F = transpose(fCols, n);
  const M = add(identity(q), crossMul(F, F));
  const Minv = symInverse(M) ?? identity(q).map((r) => r.map(() => NaN));
  const FM = mul(F, Minv);
  const Vinv = identity(n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let v = 0;
      for (let l = 0; l < q; l++) v += FM[i]![l]! * F[j]![l]!;
      Vinv[i]![j]! -= v;
      if (j !== i) Vinv[j]![i] = Vinv[i]![j]!;
    }
  }
  const VX = mul(Vinv, X);
  const phi = symInverse(crossMul(X, VX)) ?? zeros(p, p).map((r) => r.map(() => NaN));
  // Π = V⁻¹ − V⁻¹ X Φ X' V⁻¹
  const VXphi = mul(VX, phi);
  const Pi = Vinv.map((row, i) => row.map((v, j) => {
    let s2 = 0;
    for (let k = 0; k < p; k++) s2 += VXphi[i]![k]! * VX[j]![k]!;
    return v - s2;
  }));

  // per parameter: V⁻¹U, X'V⁻¹U, ΠU
  const left = (u: Mat | undefined, a: Mat): Mat => (u === undefined ? a : crossMul(u, a)); // U'a
  const right = (a: Mat, u: Mat | undefined): Mat => (u === undefined ? a : mul(a, u)); // a U
  const withS = (a: Mat, sm: Mat | undefined): Mat => (sm === undefined ? a : mul(a, sm));
  const VU = params.map((pr) => right(Vinv, pr.u));
  const XVU = VU.map((a) => crossMul(X, a)); // p × r
  const PiU = params.map((pr) => right(Pi, pr.u));
  const P = params.map((pr, i) => scale(mul(withS(XVU[i]!, pr.s), transpose(XVU[i]!)), -1));
  const r = params.length;
  const info = zeros(r, r);
  const Q: Mat[][] = params.map(() => []);
  for (let i = 0; i < r; i++) {
    for (let j = i; j < r; j++) {
      const Cij = left(params[i]!.u, PiU[j]!);
      const Cji = i === j ? Cij : left(params[j]!.u, PiU[i]!);
      info[i]![j] = 0.5 * traceProduct(withS(Cij, params[j]!.s), withS(Cji, params[i]!.s));
      info[j]![i] = info[i]![j]!;
      const UVU = left(params[i]!.u, VU[j]!);
      const qij = mul(mul(withS(XVU[i]!, params[i]!.s), withS(UVU, params[j]!.s)), transpose(XVU[j]!));
      Q[i]![j] = qij;
      Q[j]![i] = transpose(qij);
    }
  }
  const W = informationInverse?.(info, params.map((pr) => pr.toReal)) ?? symInverse(info) ?? info.map((row) => row.map(() => NaN));
  // Λ = Σ W_ij (Q_ij − P_i Φ P_j)
  let Lam = zeros(p, p);
  const PPhi = P.map((pi) => mul(pi, phi));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < r; j++) {
      const w = W[i]![j]!;
      if (w === 0) continue;
      Lam = add(Lam, add(Q[i]![j]!, mul(PPhi[i]!, P[j]!), -1), w);
    }
  }
  const phiA = add(phi, scale(mul(mul(phi, Lam), phi), 2));
  // the Φ of the df: the fit's own (an ML fit's vcov with the REML refit's P and W, as get_Lb_ddf; log, implementation 1)
  const phiDf = phiForDf === undefined ? phi : phiForDf.map((row, i) => row.map((v, j) => (v * sx[i]! * sx[j]!) / sigma2));
  const unscale = (a: Mat): number[][] => a.map((row, i) => row.map((v, j) => (sigma2 * v) / (sx[i]! * sx[j]!)));
  const Wreal = W.map((row, i) => row.map((v, j) => v * params[i]!.toReal * params[j]!.toReal));

  /** A1, A2 and ℓ of the rows of L (undefined where L Φ L' is not invertible) */
  const moments = (L0: readonly (readonly number[])[]): { ell: number; A1: number; A2: number } | undefined => {
    // (a row of L as wide as the fixed effects, as pbkrtest's error: it gave NaN; 1.44.3)
    if (L0.some((row) => row.length !== sx.length)) throw new RangeError("non-conformable arguments");
    const L = L0.map((row) => row.map((v, j) => v / sx[j]!));
    const phi = phiDf;
    const ell = L.length;
    if (ell === 0) return undefined;
    const LPL = mul(mul(L, phi), transpose(L));
    const inv = symInverse(LPL);
    if (inv === undefined) return undefined;
    const theta = mul(mul(transpose(L), inv), L);
    const TP = mul(theta, phi);
    const ThPhiPPhi = P.map((pi) => mul(mul(TP, pi), phi));
    const tr = ThPhiPPhi.map((a) => trace(a));
    let A1 = 0;
    let A2 = 0;
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < r; j++) {
        const w = W[i]![j]!;
        A1 += w * tr[i]! * tr[j]!;
        A2 += w * traceProduct(ThPhiPPhi[i]!, ThPhiPPhi[j]!);
      }
    }
    return { ell, A1, A2 };
  };
  const ddf = (L1: readonly (readonly number[])[]): number => {
    const L0 = plainArrays(L1);
    const m = moments(L0);
    return m === undefined ? NaN : krDf(m.ell, m.A1, m.A2);
  };
  const fScaling = (L0: readonly (readonly number[])[]): number => {
    const m = moments(L0);
    return m === undefined ? NaN : krScaling(m.ell, m.A1, m.A2);
  };

  return { vcovAdj: unscale(phiA), vcov: unscale(phi), W: Wreal, ddf, fScaling, warnings: [] };
}

/** tr(a b) */
function traceProduct(a: Mat, b: Mat): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i]!;
    for (let j = 0; j < ai.length; j++) s += ai[j]! * b[j]![i]!;
  }
  return s;
}

/**
 * Kenward and Roger's scaling λ of the Wald F statistic from A1, A2 and the rank ℓ (pbkrtest's `F.scaling`): λ = m /
 * (E* (m − 2)) with m the denominator df and E* = 1 / (1 − A2 / ℓ); 1 for one row (the F test is then the t-test of
 * the adjusted covariance)
 */
export function krScaling(ell: number, A1: number, A2: number): number {
  if (ell === 1) return 1;
  const m = krDf(ell, A1, A2);
  const Estar = 1 / (1 - A2 / ell);
  return m / (Estar * (m - 2));
}

/** Kenward and Roger's denominator df from A1, A2 and the rank ℓ */
export function krDf(ell: number, A1: number, A2: number): number {
  // (one row: A1 = A2 = A in exact arithmetic (the matrices are of rank 1), and the formula below reduces to 2 / A; in
  // floating point its factors 1 − A2 and 1 − c2 B both vanish where A is 1, so that rounding of θ at 1e-16 moved the
  // df from 2 to 1.86 or NaN (lmer y ~ B + (1 | g) with two groups per level; 1.34.1, experiments/check135-fixemmixed-log.md))
  if (ell === 1) return 2 / A2;
  const B = (A1 + 6 * A2) / (2 * ell);
  const g = ((ell + 1) * A1 - (ell + 4) * A2) / ((ell + 2) * A2);
  const den = 3 * ell + 2 * (1 - g);
  const c1 = g / den;
  const c2 = (ell - g) / den;
  const c3 = (ell + 2 - g) / den;
  const Estar = 1 / (1 - A2 / ell);
  const Vstar = (2 / ell) * ((1 + c1 * B) / ((1 - c2 * B) ** 2 * (1 - c3 * B)));
  const rho = Vstar / (2 * Estar * Estar);
  return 4 + (ell + 2) / (ell * rho - 1);
}
