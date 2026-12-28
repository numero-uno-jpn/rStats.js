// The Laplace deviance of a generalised linear mixed model (lme4's glmer) at given parameters: the conditional mode
// of the spherical random effects by penalised iteratively reweighted least squares (PIRLS), the log determinant of
// L_θ at the mode, and the family's aic term. Nothing is optimised here. At the end of the file: the Gauss-Hermite
// rule and the adaptive Gauss-Hermite quadrature deviance of nAGQ > 1 (stage 2e), built on the mode of nAGQ = 1.
//
// Written for rStats.js (no ported code) from oracle/glmer-behaviour.md ("The Laplace deviance", stage 2a) and the
// notation of D. Bates, M. Mächler, B. Bolker, S. Walker (2015), "Fitting Linear Mixed-Effects Models Using lme4",
// Journal of Statistical Software 67(1).
//
// With M = ZΛ_θ, η = o + Xβ + M u and μ = μ(η), the conditional mode ũ minimises the penalised deviance
// pdev(u) = Σ d_i + ‖u‖² (for nAGQ = 0, (ũ, β̃) minimise it jointly). Each PIRLS iteration is a Fisher scoring step,
// written here as an increment: with the working weights W_i = w_i μ'_i² / V(μ_i) and the score
// s_i = w_i (y_i − μ_i) μ'_i / V(μ_i),
//   (M'WM + I) δu = M's − u                                        (nAGQ = 1)
//   [M'WM + I, M'WX; X'WM, X'WX] (δu, δβ) = (M's − u, X's)          (nAGQ = 0)
// which is lme4's update u_new = (M'WM + I)⁻¹ M'W z (z the working response) in exact arithmetic, but whose fixed
// point (the score equations) does not depend on the accuracy of the solve. M'WM + I is factorised sparsely with the
// pattern of lmer's Λ'Z'ZΛ + I (src/models/mixedDeviance.ts), Z'WZ formed by blocks at each iteration.
//
// Unlike lme4, which stops when the relative change of pdev is below 1e-7 and takes the log determinant from the
// weights of the means before its last update (so that its deviance is off by up to about 1e-5), the iteration goes
// on to the exact mode: until the Fisher step is below 1e-13 (relative to the largest element of u and β, at least
// 1), or stops shrinking once below 1e-10 (rounding); the weights, the factor and the aic term are then those at the
// mode. Every evaluation starts from the same point, whatever was evaluated before: u = 0 for nAGQ = 1 (or, where the
// means at u = 0 are outside the family's range so that pdev is not finite there, the caller's `uStart`: with the
// identity link of the binomial or the inverse link of Gamma the fixed part alone may give a probability above 1 or a
// negative mean; 1.35.0, BUG-metafor-1); for
// nAGQ = 0, the first step is lme4's first PIRLS step from the family's starting means (η0 = o + g(μ0)), or, where
// the iteration from there fails (an offset far from the data: lme4 fails too), glm.fit's (η0 = g(μ0)). A step that
// makes pdev NaN or larger is halved (up to 20 times, towards the previous iterate; the first step of nAGQ = 0, which
// has no previous pdev, only for NaN, towards u = 0, β = 0), with lme4's errors where that fails (an increase beyond
// 1e-7 relative to pdev, where lme4's tolerance is absolute). A step that stops shrinking while the decrease of pdev it
// predicts is at the level of rounding (nearly collinear predictors) ends the iteration too. The working weights and
// scores are formed from the powers of μ where μ'² or V overflow (src/models/glmerFamily.ts).

import { potf2 } from "../linalg/chol.js";
import { Warnings, withWarnings } from "../internal/warnings.js";
import { familyAic } from "./glmFamily.js";
import { workingScore, workingWeight } from "./glmerFamily.js";
import type { GlmerStructure } from "./glmerStructure.js";
import { isCanonical, laplaceGradient, rowWeights } from "./glmerGradient.js";
import {
  addXTimes,
  backSolve,
  blocksOf,
  blocksOfA,
  factorise,
  forwardSolve,
  lambdaTimes,
  lambdaTransposeTimes,
  schurOfX,
  solveL,
  solveLt,
  sparseSystemOf,
  weightedColumns,
  weightedCrossProduct,
  xTransposeTimes,
  zTimes,
  zTransposeTimes,
} from "./mixedDeviance.js";

/** The Laplace deviance and the conditional mode at given parameters. */
export interface GlmerDeviance {
  /** The deviance ldL2 + ussq + aic (−2 times the Laplace approximation of the log-likelihood). */
  deviance: number;
  /** The fixed effects: the given ones (nAGQ = 1), those of the joint mode (nAGQ = 0). */
  beta: number[];
  /** The conditional mode ũ of the spherical random effects. */
  u: number[];
  /** The random effects b = Λ_θ ũ. */
  b: number[];
  /** The conditional means μ (one per row used). */
  mu: number[];
  /** The linear predictor η = o + Xβ + ZΛ_θ ũ at the mode (one per row used). */
  eta: number[];
  /** The sum of the deviance residuals at μ. */
  devResid: number;
  /** ‖ũ‖². */
  ussq: number;
  /** The penalised deviance devResid + ussq. */
  pdev: number;
  /** log det(Λ_θ' Z'WZ Λ_θ + I), W the working weights at the mode. */
  ldL2: number;
  /** The family's aic term at μ (−2 log-likelihood; the dispersion from the deviance for Gamma, inverse.gaussian, gaussian). */
  aic: number;
  /** The number of PIRLS iterations. */
  iterations: number;
  /**
   * nAGQ = 0: whether the iteration ended on separated data, where pdev decreases towards a limit as the linear
   * predictor of some rows goes to ±Infinity (no finite mode; the point is where pdev stopped changing).
   */
  separated: boolean;
  /** R's warnings of the evaluation (poisson's non-integer counts). */
  warnings: string[];
  /**
   * R_X'R_X = X'WX − X'WZΛ (Λ'Z'WZΛ + I)⁻¹ Λ'Z'WX with the working weights at the mode (array of rows), when asked
   * for (`{ rx: true }`).
   */
  rxtrx?: number[][];
  /**
   * The gradient of the deviance (src/models/glmerGradient.ts), when asked for (`{ gradient: true }`): with respect to
   * (θ, β) for nAGQ = 1 (and nAGQ > 1), θ for nAGQ = 0.
   */
  gradient?: number[];
}

/**
 * The mode of the last evaluation of a minimisation, from which the next one starts for the binomial with
 * the logit link and the poisson with the log: pdev is strictly convex in u there, over all of the linear predictor (that
 * of the canonical links of Gamma and inverse.gaussian has a bound) (and convex in (u, β)), so that the iteration ends at the same mode from any start. The
 * evaluations of a minimisation are close together (those of a Hessian by differences 1e-4 apart): two or three
 * iterations for six
 */
export interface LastMode {
  u?: Float64Array;
  beta?: Float64Array;
}

/** lme4's maximum number of step halvings */
const MAX_HALVINGS = 20;
/** The largest number of iterations (more than lme4's 100: Fisher scoring converges linearly for non-canonical links) */
const MAX_ITERATIONS = 500;
/** An evaluation that took more is not one near a mode of well-conditioned data: neither it nor the next starts from another */
const MAX_NEAR_ITERATIONS = 12;
const NEAR_BOUND = 1e-6;
/** The step (relative to the largest element of u and β, at least 1) at which the mode is reached */
const STEP_TOLERANCE = 1e-13;
/** Below this step, a step that does not shrink means rounding: the mode is reached */
const ROUNDING_STEP = 1e-10;
/** A step that does not shrink and predicts a decrease of pdev below this (relative) means rounding too */
const FLAT_DECREASE = 1e-13;
/** A step at the level of rounding of pdev that moves η by this or more means separated data (see iterate) */
const SEPARATION_ETA_STEP = 0.01;
/**
 * lme4's tolPwrss, here relative: an increase of pdev larger than this times pdev after the halvings is an error.
 * (lme4's is absolute, which made the rounding of a pdev of 1e10, prior weights 2^30, an error: the deviance scales
 * with the weights)
 */
const TOL_PWRSS = 1e-7;

/**
 * The Laplace deviance of a generalised linear mixed model at `theta` (and `beta` for nAGQ = 1), at the exact
 * conditional mode (oracle/glmer-behaviour.md, stage 2a). Internal: not exported from the package.
 *
 * @param structure The structure from {@link glmerStructure}.
 * @param theta The covariance parameters (finite, of the length of `structure.theta`; values below the lower bounds
 *   are accepted).
 * @param beta The fixed effects (one per column of X) for nAGQ = 1; ignored for nAGQ = 0.
 * @param nAGQ 1: the deviance is a function of (θ, β), the mode is found for u; 0: a function of θ, the mode is found
 *   for u and β jointly.
 * @param options `rx`: also return R_X'R_X at the mode (for the covariance of the fixed effects); `gradient`: also
 *   return the gradient of the deviance; `uStart` (nAGQ = 1): the start of the iteration where pdev is not finite at
 *   u = 0 (a mode found before, of the length of u); `last`: the mode of the last evaluation, kept for the next.
 */
export function glmerDeviance(
  structure: GlmerStructure,
  theta: readonly number[],
  beta: readonly number[] | undefined,
  nAGQ: 0 | 1 = 1,
  options: { rx?: boolean; gradient?: boolean; uStart?: readonly number[]; last?: LastMode } = {},
): GlmerDeviance {
  if (nAGQ !== 0 && nAGQ !== 1) throw new RangeError("nAGQ must be 0 or 1 here");
  if (theta.length !== structure.theta.length) throw new RangeError(`theta must have length ${structure.theta.length}, not ${theta.length}`);
  if (theta.some((v) => !Number.isFinite(v))) throw new RangeError("theta must be finite");
  const sys = sparseSystemOf(structure);
  const { n, p, q } = sys;
  if (nAGQ === 1) {
    if (beta === undefined || beta.length !== p) throw new RangeError(`beta must have length ${p}`);
    if (beta.some((v) => !Number.isFinite(v))) throw new RangeError("beta must be finite");
  }
  const joint = nAGQ === 0;
  const fam = structure.family;
  const { y, weights: w, offset } = structure;
  const t = blocksOf(sys, theta);
  const warnings = new Warnings();

  return withWarnings(warnings, () => {
    /** A point of the iteration: u, β, the linear predictor, the means and pdev */
    interface Point {
      u: Float64Array;
      beta: Float64Array;
      eta: Float64Array;
      mu: Float64Array;
      devResid: number;
      pdev: number;
    }
    const pointAt = (u: Float64Array, b: Float64Array): Point => {
      const eta = zTimes(sys, lambdaTimes(sys, t, u));
      for (let i = 0; i < n; i++) eta[i] = offset[i]! + eta[i]!;
      addXTimes(sys, b, eta);
      const mu = new Float64Array(n);
      let devResid = 0;
      for (let i = 0; i < n; i++) {
        const m = fam.linkinv(eta[i]!);
        mu[i] = m;
        devResid += fam.devResid(y[i]!, m, w[i]!);
      }
      let ussq = 0;
      for (const v of u) ussq += v * v;
      return { u, beta: b, eta, mu, devResid, pdev: devResid + ussq };
    };

    /** The working weights and W(η − o − Xβ_base) + s (the right-hand side's data part) at η, μ */
    const weightsAt = (eta: Float64Array, mu: Float64Array): { ww: Float64Array; score: Float64Array } => {
      const ww = new Float64Array(n);
      const score = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const wi = w[i]!;
        if (wi === 0) continue;
        const me = fam.muEta(eta[i]!);
        ww[i] = workingWeight(fam, wi, me, mu[i]!);
        score[i] = workingScore(fam, wi, y[i]!, me, mu[i]!);
      }
      return { ww, score };
    };

    /**
     * Factorises the system at the weights `ww` and returns its factor L and the solver of the step: overwrites gu
     * with δu (and gb with δβ for nAGQ = 0)
     */
    const systemAt = (ww: Float64Array): { l: Float64Array; solve: (gu: Float64Array, gb: Float64Array) => void } => {
      const l = factorise(sys, blocksOfA(sys, t, weightedCrossProduct(sys, structure, ww)));
      if (!joint) {
        return {
          l,
          solve: (gu) => {
            solveL(sys, l, gu);
            solveLt(sys, l, gu);
          },
        };
      }
      // C = L⁻¹ Λ'Z'WX (q × p, column-major) and R_X'R_X = X'WX − C'C (the matrix of the step only: its accuracy
      // affects the speed of the iteration, not its fixed point)
      const c = new Float64Array(q * p);
      const wx = weightedColumns(sys, ww);
      for (let k = 0; k < p; k++) {
        const col = lambdaTransposeTimes(sys, t, zTransposeTimes(sys, wx[k]!));
        solveL(sys, l, col);
        c.set(col, k * q);
      }
      const rx = schurOfX(sys, wx, c);
      if (p > 0 && potf2({ nrow: p, ncol: p, data: rx }) > 0) {
        throw new Error("the fixed-effects matrix of the penalised least squares is not positive definite");
      }
      return {
        l,
        solve: (gu, gb) => {
          solveL(sys, l, gu);
          for (let k = 0; k < p; k++) {
            let sum = gb[k]!;
            for (let i = 0; i < q; i++) sum -= c[i + k * q]! * gu[i]!;
            gb[k] = sum;
          }
          forwardSolve(rx, p, gb);
          backSolve(rx, p, gb);
          for (let k = 0; k < p; k++) {
            const bk = gb[k]!;
            for (let i = 0; i < q; i++) gu[i]! -= c[i + k * q]! * bk;
          }
          solveLt(sys, l, gu);
        },
      };
    };

    const infNorm = (v: Float64Array): number => {
      let m = 0;
      for (const e of v) m = Math.max(m, Math.abs(e));
      return m;
    };
    const fixedBeta = Float64Array.from(beta ?? new Array<number>(p).fill(0));
    /** The change of the linear predictor by a step (δu, δβ) */
    const etaChange = (du: Float64Array, db: Float64Array): Float64Array => {
      const d = zTimes(sys, lambdaTimes(sys, t, du));
      addXTimes(sys, db, d);
      return d;
    };
    let separated = false;

    /**
     * The iteration to the mode from its starting point: u = 0 (nAGQ = 1); for nAGQ = 0, η0 = o + g(μ0) (lme4's), or
     * η0 = g(μ0) without the offset (glm.fit's) when `withOffset` is false; η0 is not of the form o + Xβ + Mu: the
     * first step solves for (u, β) from it (base u = 0, β = 0)
     */
    const iterate = (withOffset: boolean, from?: LastMode): { cur: Point; l: Float64Array; iterations: number } => {
      let cur: Point;
      let first = joint;
      if (from?.u !== undefined) {
        cur = pointAt(from.u, joint ? from.beta! : fixedBeta);
        first = false;
        if (!Number.isFinite(cur.pdev)) throw new Error("no start");
      } else if (joint) {
        const eta = Float64Array.from(structure.mustart, (m, i) => (withOffset ? offset[i]! : 0) + fam.linkfun(m));
        const mu = eta.map((e) => fam.linkinv(e));
        cur = { u: new Float64Array(q), beta: new Float64Array(p), eta, mu, devResid: NaN, pdev: Infinity };
      } else {
        cur = pointAt(new Float64Array(q), fixedBeta);
        const uStart = options.uStart;
        if (!Number.isFinite(cur.pdev) && uStart !== undefined && uStart.length === q && uStart.every(Number.isFinite)) {
          const other = pointAt(Float64Array.from(uStart), fixedBeta);
          if (Number.isFinite(other.pdev)) cur = other;
        }
      }

      let prevSize = Infinity;
      let l: Float64Array | undefined;
      let iterations = 0;
      for (;;) {
        if (iterations >= MAX_ITERATIONS) throw new Error(
            `pwrssUpdate did not converge in (maxit) iterations (${MAX_ITERATIONS}: the iteration to the mode of the random effects keeps ` +
              "moving slowly, as with a response far beyond the others or an extreme prior weight under a non-canonical link, or separated data; " +
              "lme4 returns a fit there that is often unusable. Check the extreme rows, rescale the response or use another link)",
          );
        const { ww, score } = weightsAt(cur.eta, cur.mu);
        const system = systemAt(ww);
        l = system.l;
        // the right-hand side: (M's − u, X's); for the first step of nAGQ = 0 (from η0, base 0) (M'r, X'r) with
        // r = W(η0 − o) + s, the working response times the weights
        let rhs = score;
        if (first) rhs = score.map((s, i) => s + ww[i]! * (cur.eta[i]! - offset[i]!));
        const du = lambdaTransposeTimes(sys, t, zTransposeTimes(sys, rhs));
        if (!first) for (let i = 0; i < q; i++) du[i]! -= cur.u[i]!;
        const db = joint ? xTransposeTimes(sys, rhs) : new Float64Array(p);
        const gu = du.slice();
        const gb = db.slice();
        system.solve(du, db);
        iterations++;

        const base = first ? { u: new Float64Array(q), beta: new Float64Array(p) } : cur;
        if (!first) {
          const size = Math.max(infNorm(du) / Math.max(1, infNorm(cur.u)), joint ? infNorm(db) / Math.max(1, infNorm(cur.beta)) : 0);
          // the mode: the step is negligible, or has stopped shrinking at the level of rounding
          if (size <= STEP_TOLERANCE || (size < ROUNDING_STEP && size >= prevSize)) break;
          let decrease = 0;
          for (let i = 0; i < q; i++) decrease += gu[i]! * du[i]!;
          for (let k = 0; k < p; k++) decrease += gb[k]! * db[k]!;
          const flat = decrease <= FLAT_DECREASE * Math.abs(cur.pdev);
          // a step that has stopped shrinking above that level, along a direction in which pdev is flat (nearly
          // collinear columns of X: the steps wander along it, by the rounding of the solve, while pdev does not
          // change): the mode is reached where the decrease of pdev that the step predicts, g'δ, is at the
          // level of rounding of pdev (only here: the steps of an ordinary iteration shrink to the tolerance)
          if (flat && size >= prevSize) break;
          // Separated data (nAGQ = 0: a level of a factor whose responses are all 0): pdev decreases towards a limit
          // as a fixed effect goes to −∞, and the steps go on moving the linear predictor of those rows by about 1
          // (logit) while the means approach 0, so that the relative step shrinks only as 1/k. The mode is reached,
          // to the precision of pdev, where the decrease predicted is at its level of rounding while the step still
          // moves the linear predictor by 0.01 or more (an ordinary iteration with so small a decrease moves η by
          // about 1e-6 at most). 1.35.0, BUG-emmixed-14 (before: "pwrssUpdate did not converge" for logit and
          // cloglog; lme4 stops at its tolerance of pdev, 1e-7)
          if (flat && joint && infNorm(etaChange(du, db)) >= SEPARATION_ETA_STEP) {
            separated = true;
            break;
          }
          prevSize = size;
        }
        const candidate = (): Point => {
          const u = base.u.map((v, i) => v + du[i]!);
          const b = joint ? base.beta.map((v, k) => v + db[k]!) : fixedBeta;
          return pointAt(u, b);
        };
        let next = candidate();
        // step halving: for NaN, or (after the first step of nAGQ = 0) an increase beyond rounding
        const pdevOld = cur.pdev;
        const slack = Number.isFinite(pdevOld) ? 1e-13 * pdevOld : 0;
        for (let k = 0; k < MAX_HALVINGS && (Number.isNaN(next.pdev) || next.pdev > pdevOld + slack); k++) {
          for (let i = 0; i < q; i++) du[i]! /= 2;
          for (let i = 0; i < p; i++) db[i]! /= 2;
          next = candidate();
        }
        if (Number.isNaN(next.pdev)) throw new Error("PIRLS loop resulted in NaN value");
        if (next.pdev - pdevOld > TOL_PWRSS * Math.abs(pdevOld)) throw new Error("(maxstephalfit) PIRLS step-halvings failed to reduce deviance in pwrssUpdate");
        cur = next;
        first = false;
      }
      return { cur, l, iterations };
    };

    let mode: { cur: Point; l: Float64Array; iterations: number } | undefined;
    const last = isCanonical(fam) && (fam.family === "binomial" || fam.family === "poisson") ? options.last : undefined;
    if (last?.u !== undefined) {
      try {
        mode = iterate(true, last);
      } catch {
        // (from the usual start, below)
      }
      if (separated || (mode !== undefined && mode.iterations > MAX_NEAR_ITERATIONS)) mode = undefined;
      separated = false;
    }
    try {
      mode ??= iterate(true);
    } catch (e) {
      // nAGQ = 0 with an offset far from the data (log(exposure), a constant −4: μ0 times e^o): lme4's start fails
      // (lme4 fails there too), glm.fit's start η0 = g(μ0) leads to the same mode. Where both fail, lme4's error
      if (!joint || !(e instanceof Error) || e.constructor !== Error || offset.every((o) => o === 0)) throw e;
      try {
        mode = iterate(false);
      } catch {
        throw e;
      }
    }
    const { cur, l, iterations } = mode;
    if (last !== undefined) {
      // (means at their bound: data that may be separated, whose estimates are where the search stops, not a maximum)
      const atBound = cur.mu.some((m, i) => w[i]! > 0 && (m < NEAR_BOUND || (fam.family === "binomial" && m > 1 - NEAR_BOUND)));
      if (separated || atBound || iterations > MAX_NEAR_ITERATIONS) delete last.u;
      else Object.assign(last, { u: cur.u, beta: cur.beta });
    }

    // at the mode: the factor of the last iteration was formed with the weights at the mode
    let ldL2 = 0;
    for (let j = 0; j < q; j++) ldL2 += Math.log(l[sys.colStart[j]!]!);
    ldL2 *= 2;
    const mu = Array.from(cur.mu);
    const aic = familyAic(fam.glm, y, mu, w, structure.size, cur.devResid, warnings);
    let ussq = 0;
    for (const v of cur.u) ussq += v * v;
    let rxtrx: number[][] | undefined;
    if (options.rx === true) {
      // X'WX − C'C with C = L⁻¹ Λ'Z'WX, L the factor at the weights of the mode (that of the last iteration)
      const wx = weightedColumns(sys, weightsAt(cur.eta, cur.mu).ww);
      const c = Array.from({ length: p }, (_, k) => {
        const col = lambdaTransposeTimes(sys, t, zTransposeTimes(sys, wx[k]!));
        solveL(sys, l, col);
        return col;
      });
      rxtrx = Array.from({ length: p }, (_, k) =>
        Array.from({ length: p }, (_, m) => {
          let sum = 0;
          for (let i = 0; i < n; i++) sum += wx[k]![i]! * sys.xColumns[m]![i]!;
          for (let i = 0; i < q; i++) sum -= c[k]![i]! * c[m]![i]!;
          return sum;
        }),
      );
    }
    const gradient =
      options.gradient === true
        ? laplaceGradient({ structure, sys, t, l, u: cur.u, eta: cur.eta, mu: cur.mu, devResid: cur.devResid, joint })
        : undefined;
    return {
      deviance: ldL2 + ussq + aic,
      beta: Array.from(cur.beta),
      u: Array.from(cur.u),
      b: Array.from(lambdaTimes(sys, t, cur.u)),
      mu,
      eta: Array.from(cur.eta),
      devResid: cur.devResid,
      ussq,
      pdev: cur.devResid + ussq,
      ldL2,
      aic,
      iterations,
      separated,
      warnings: warnings.list,
      ...(rxtrx === undefined ? {} : { rxtrx }),
      ...(gradient === undefined ? {} : { gradient }),
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Adaptive Gauss-Hermite quadrature (nAGQ > 1; oracle/glmer-behaviour.md, "Adaptive Gauss-Hermite quadrature (stage
// 2e)"): the rule for the standard normal density, computed here (no table), and the AGQ deviance at given (θ, β).

/** A Gauss-Hermite rule for the standard normal density: nodes in increasing order and their weights (sum 1). */
export interface GaussHermiteRule {
  nodes: number[];
  weights: number[];
}

const ruleCache = new Map<number, GaussHermiteRule>();

/**
 * The deviance residual at a node of the quadrature: +Infinity where the node's mean is outside the family's range
 * (the identity link of the binomial: a probability below 0 or above 1 has likelihood 0, so the node adds nothing to
 * the integral; R's deviance residual is NaN there. 1.35.0, BUG-metafor-1)
 */
function nodeDevResid(fam: GlmerStructure["family"], y: number, mu: number, w: number): number {
  const d = fam.devResid(y, mu, w);
  return Number.isNaN(d) ? Infinity : d;
}

/**
 * The orthonormal Hermite polynomials h_j = He_j / √(j!) at x for j = 0..K by their recurrence
 * h_(j+1) = (x h_j − √j h_(j−1)) / √(j+1): returns h_K, h_(K−1) and Σ_(j<K) h_j²
 */
function hermiteAt(x: number, k: number): { hk: number; hk1: number; sum: number } {
  let prev = 0;
  let cur = 1;
  let sum = 0;
  for (let j = 0; j < k; j++) {
    sum += cur * cur;
    const next = (x * cur - Math.sqrt(j) * prev) / Math.sqrt(j + 1);
    prev = cur;
    cur = next;
  }
  return { hk: cur, hk1: prev, sum };
}

/**
 * The K-point Gauss-Hermite rule for the standard normal density (K = 1..100): the nodes are the zeros of the
 * probabilists' Hermite polynomial He_K, the weights 1 / Σ_(j<K) He_j(z)² / j!. The positive zeros are bracketed by a
 * scan of the sign of He_K (step 0.01, well below the smallest spacing of the zeros, about π / √(2K + 1) = 0.22 for
 * K = 100), narrowed by bisection and finished by Newton's method (He_K' = K He_(K−1)); the negative nodes are their
 * mirror images and the middle node of an odd rule is exactly 0, so the rule is symmetric as lme4's symmetrised table
 * is. Cached per K.
 */
export function gaussHermiteRule(k: number): GaussHermiteRule {
  const cached = ruleCache.get(k);
  if (cached !== undefined) return cached;
  if (!Number.isInteger(k) || k < 1 || k > 100) throw new RangeError("the number of quadrature points must be an integer from 1 to 100");
  const positive: number[] = [];
  // (the largest zero of He_K is below √(4K + 2))
  const end = Math.sqrt(4 * k + 2) + 0.5;
  const step = 0.01;
  const valueAt = (x: number): number => hermiteAt(x, k).hk;
  let a = k % 2 === 1 ? step / 2 : 0;
  let fa = valueAt(a);
  while (a < end && positive.length < Math.floor(k / 2)) {
    const b = a + step;
    const fb = valueAt(b);
    if (fb === 0 || Math.sign(fa) !== Math.sign(fb)) {
      // bisection to a bracket of 1e-6, then Newton's method to convergence
      let lo = a;
      let hi = b;
      let flo = fa;
      while (hi - lo > 1e-6) {
        const mid = (lo + hi) / 2;
        const fm = valueAt(mid);
        if (Math.sign(fm) === Math.sign(flo)) {
          lo = mid;
          flo = fm;
        } else hi = mid;
      }
      let z = (lo + hi) / 2;
      for (let it = 0; it < 20; it++) {
        const { hk, hk1 } = hermiteAt(z, k);
        const dz = hk / (Math.sqrt(k) * hk1);
        z -= dz;
        if (Math.abs(dz) <= 1e-17 * Math.max(1, Math.abs(z))) break;
      }
      positive.push(z);
    }
    a = b;
    fa = fb;
  }
  if (positive.length !== Math.floor(k / 2)) throw new Error(`gaussHermiteRule: found ${positive.length} positive zeros for K = ${k}`);
  const weightOf = (z: number): number => 1 / hermiteAt(z, k).sum;
  const nodes = [...positive.map((z) => -z).reverse(), ...(k % 2 === 1 ? [0] : []), ...positive];
  const weights = nodes.map((z) => weightOf(Math.abs(z)));
  const rule = { nodes, weights };
  ruleCache.set(k, rule);
  return rule;
}

/** The AGQ deviance and the conditional mode at given parameters. */
export interface GlmerAgqDeviance extends GlmerDeviance {
  /**
   * The AGQ deviance devResid + ussq + ldL2 + quad (no aic term: lme4's likelihood relative to the saturated model,
   * with the dispersion held at 1).
   */
  deviance: number;
  /** −2 Σ_j log Σ_k w_k exp(z_k²/2 − Δ_jk/2), the quadrature's term. */
  quad: number;
  /** The conditional standard deviations σ_j = 1 / L_j of the levels. */
  condSd: number[];
}

/**
 * The adaptive Gauss-Hermite quadrature deviance D_K(θ, β) of a model with one scalar random-effects term, at the
 * exact conditional mode (that of nAGQ = 1, {@link glmerDeviance}) with the rule of {@link gaussHermiteRule}
 * (oracle/glmer-behaviour.md, "The deviance at given (θ, β)"). Internal: not exported from the package.
 *
 * @param structure The structure (one random-effects term with one column).
 * @param theta θ (one value).
 * @param beta The fixed effects.
 * @param nAGQ The number of points K (2 to 100).
 * @param options `rx`: also return R_X'R_X at the mode; `gradient`: also the gradient in (θ, β); `uStart`: as
 *   {@link glmerDeviance}'s.
 */
export function glmerAgqDeviance(
  structure: GlmerStructure,
  theta: readonly number[],
  beta: readonly number[],
  nAGQ: number,
  options: { rx?: boolean; gradient?: boolean; uStart?: readonly number[]; last?: LastMode } = {},
): GlmerAgqDeviance {
  if (structure.terms.length !== 1 || structure.terms[0]!.columns.length !== 1) throw new RangeError("AGQ only defined for a single scalar random-effects term");
  const rule = gaussHermiteRule(nAGQ);
  const mode = glmerDeviance(structure, theta, beta, 1, { ...(options.rx === true ? { rx: true } : {}), ...(options.uStart === undefined ? {} : { uStart: options.uStart }), ...(options.last === undefined ? {} : { last: options.last }) });
  const fam = structure.family;
  const { y, weights: w } = structure;
  const th = theta[0]!;
  // (the log weights plus z²/2, which stay below 0 for every K ≤ 100)
  const logWeights = rule.nodes.map((z, k) => Math.log(rule.weights[k]!) + (z * z) / 2);
  let ldL2 = 0;
  let quad = 0;
  // the gradient (options.gradient): ∂D_K/∂e_i and ∂D_K/∂c_i for the fixed part e_i = o_i + x_i'β and c_i = z_i θ of
  // each row (see gradientOfLevel), then by the chain rule in β and θ; a row outside every level only through d_i
  const grad = options.gradient === true ? { ...rowWeights(structure, mode.eta, mode.mu), ge: new Float64Array(y.length), gc: new Float64Array(y.length) } : undefined;
  if (grad !== undefined) for (let i = 0; i < y.length; i++) grad.ge[i] = -2 * grad.score[i]!;
  const condSd = structure.z.map((col, j) => {
    const uj = mode.u[j]!;
    const c = col.values.map((v) => v * th);
    // L_j² = 1 + Σ W_i c_i² with the Fisher weights at the mode
    let l2 = 1;
    col.rows.forEach((i, m) => {
      if (w[i] === 0) return;
      l2 += workingWeight(fam, w[i]!, fam.muEta(mode.eta[i]!), mode.mu[i]!) * c[m]! * c[m]!;
    });
    ldL2 += Math.log(l2);
    const sd = 1 / Math.sqrt(l2);
    const d0 = col.rows.map((i) => fam.devResid(y[i]!, mode.mu[i]!, w[i]!));
    let sum = 0;
    rule.nodes.forEach((z, k) => {
      let delta = 0;
      if (z !== 0) {
        const t = z * sd;
        delta = t * (2 * uj + t);
        col.rows.forEach((i, m) => {
          if (c[m] === 0) return;
          delta += nodeDevResid(fam, y[i]!, fam.linkinv(mode.eta[i]! + c[m]! * t), w[i]!) - d0[m]!;
        });
      }
      sum += Math.exp(logWeights[k]! - delta / 2);
    });
    quad -= 2 * Math.log(sum);
    if (grad !== undefined) gradientOfLevel(structure, rule, logWeights, col.rows, c, uj, l2, mode.eta, grad);
    return sd;
  });
  let gradient: number[] | undefined;
  if (grad !== undefined) {
    // β: Σ ∂D/∂e_i x_i; θ: Σ ∂D/∂c_i z_i
    const p = beta.length;
    gradient = new Array<number>(1 + p).fill(0);
    for (let i = 0; i < y.length; i++) for (let k = 0; k < p; k++) gradient[1 + k]! += grad.ge[i]! * structure.x[i]![k]!;
    for (const col of structure.z) col.rows.forEach((i, m) => (gradient![0]! += grad.gc[i]! * col.values[m]!));
  }
  return { ...mode, deviance: mode.devResid + mode.ussq + ldL2 + quad, ldL2, quad, condSd, ...(gradient === undefined ? {} : { gradient }) };
}

/**
 * The derivatives of one level's part of the AGQ deviance with respect to e_i = o_i + x_i'β and c_i = z_i θ of its
 * rows (oracle/glmer-behaviour.md, "The gradient (rStats.js)"). The level's part is
 *   D_j = log L² − 2 log Σ_k ω_k exp(−P(v_k) / 2),  v_k = u + z_k / L,  ω_k = w_k exp(z_k² / 2),
 * with P(v) = Σ d_i(e_i + c_i v) + v², L² = 1 + Σ W_i c_i² at the mode u, which solves Σ s_i c_i = u. With π_k the
 * normalised terms, P'(v) = 2v − 2 Σ s_i c_i, κ = Σ π_k P'(v_k) z_k / (2L³) and H = 1 + Σ Ŵ_i c_i²:
 *   ∂D_j/∂e_i = (1/L² − κ) W'_i c_i² − 2 Σ_k π_k s_i(v_k) + A_u ∂u/∂e_i,     ∂u/∂e_i = −Ŵ_i c_i / H,
 *   ∂D_j/∂c_i = (1/L² − κ)(W'_i c_i² u + 2 W_i c_i) − 2 Σ_k π_k s_i(v_k) v_k + A_u ∂u/∂c_i,  ∂u/∂c_i = (s_i − Ŵ_i c_i u) / H,
 *   A_u = (1/L² − κ) Σ W'_i c_i³ + Σ_k π_k P'(v_k)  (the derivative in u at fixed e and c).
 * Writes ge and gc of the level's rows.
 */
function gradientOfLevel(
  structure: GlmerStructure,
  rule: GaussHermiteRule,
  logWeights: readonly number[],
  rows: readonly number[],
  c: readonly number[],
  u: number,
  l2: number,
  eta: readonly number[],
  grad: { ww: Float64Array; dww: Float64Array; observed: Float64Array; score: Float64Array; ge: Float64Array; gc: Float64Array },
): void {
  const fam = structure.family;
  const { y, weights: w } = structure;
  const lv = Math.sqrt(l2);
  const nr = rows.length;
  const d0 = rows.map((i) => fam.devResid(y[i]!, fam.linkinv(eta[i]!), w[i]!));
  // the terms of each node: log of ω_k exp(−(P(v_k) − P(u)) / 2), P'(v_k), and the scores at the node
  const nodes = rule.nodes.length;
  const logTerm = new Float64Array(nodes);
  const slope = new Float64Array(nodes);
  const scores: Float64Array[] = [];
  rule.nodes.forEach((z, k) => {
    const t = z / lv;
    let delta = t * (2 * u + t);
    let sc = 0;
    const sk = new Float64Array(nr);
    rows.forEach((i, m) => {
      if (w[i] === 0) return;
      const e = eta[i]! + c[m]! * t;
      const mu = fam.linkinv(e);
      if (c[m] !== 0 && z !== 0) delta += nodeDevResid(fam, y[i]!, mu, w[i]!) - d0[m]!;
      const s = workingScore(fam, w[i]!, y[i]!, fam.muEta(e), mu);
      sk[m] = s;
      sc += s * c[m]!;
    });
    logTerm[k] = logWeights[k]! - delta / 2;
    slope[k] = 2 * (u + t) - 2 * sc;
    scores.push(sk);
  });
  let top = -Infinity;
  for (const v of logTerm) top = Math.max(top, v);
  let total = 0;
  const pi = logTerm.map((v) => Math.exp(v - top));
  for (const v of pi) total += v;
  let kappa = 0;
  let slopeMean = 0;
  rule.nodes.forEach((z, k) => {
    pi[k]! /= total;
    // (a node of weight 0, outside the family's range: nodeDevResid, adds nothing, also where its scores are NaN)
    if (pi[k] === 0) return;
    kappa += (pi[k]! * slope[k]! * z) / (2 * l2 * lv);
    slopeMean += pi[k]! * slope[k]!;
  });
  const factor = 1 / l2 - kappa;
  let h = 1;
  let cubic = 0;
  rows.forEach((i, m) => {
    h += grad.observed[i]! * c[m]! * c[m]!;
    cubic += grad.dww[i]! * c[m]! * c[m]! * c[m]!;
  });
  const au = factor * cubic + slopeMean;
  rows.forEach((i, m) => {
    let sMean = 0;
    let svMean = 0;
    rule.nodes.forEach((z, k) => {
      if (pi[k] === 0) return;
      const s = scores[k]![m]!;
      sMean += pi[k]! * s;
      svMean += pi[k]! * s * (u + z / lv);
    });
    const ci = c[m]!;
    const wd = grad.dww[i]!;
    grad.ge[i] = factor * wd * ci * ci - 2 * sMean + (au * -grad.observed[i]! * ci) / h;
    grad.gc[i] = factor * (wd * ci * ci * u + 2 * grad.ww[i]! * ci) - 2 * svMean + (au * (grad.score[i]! - grad.observed[i]! * ci * u)) / h;
  });
}
