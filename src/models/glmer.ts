// Generalized linear mixed models fitted by the Laplace approximation, by adaptive Gauss-Hermite quadrature or with the
// fixed effects from the penalised IRLS (lme4's glmer with nAGQ = 1, > 1 or 0): the exact minimiser of the deviance
// (Laplace or quadrature) computed at the exact
// conditional mode, and the fit's results at it (fixed effects and their covariance, the variance components, the
// conditional modes of the random effects, fitted values and the four kinds of residuals, log-likelihood and
// information criteria).
//
// Written for rStats.js (no ported code) from oracle/glmer-behaviour.md ("The fit and its results (stage 2c)",
// "Adaptive Gauss-Hermite quadrature (stage 2e)" and "rStats.js's choices") and D. Bates, M. Mächler, B. Bolker, S. Walker (2015), "Fitting Linear Mixed-Effects Models
// Using lme4", Journal of Statistical Software 67(1). The structure comes from src/models/glmerStructure.ts, the
// deviance at given parameters from src/models/glmerDeviance.ts and the minimiser from src/models/mixedMinimiser.ts
// (lmer's, with its treatment of the boundary: see the header of src/models/lmer.ts).
//
// The estimate (G6) minimises d₀(θ) (nAGQ = 0; β from the joint mode) or d₁(θ, β) (nAGQ = 1), not lme4's
// early-stopped values: first d₀ from the initial θ (or the start), as lme4's first phase; for nAGQ = 1 then d₁ from
// that θ and the β of the joint mode there (or the start); for nAGQ = K > 1 the same with the AGQ deviance D_K(θ, β)
// in place of d₁ (one scalar term; binomial and poisson only, G13). Each minimisation compares its local minimum with the
// boundary points of whole terms, as lmer's. The gradient is analytic (src/models/glmerGradient.ts: implicit
// differentiation through the conditional mode; oracle/glmer-behaviour.md, "The gradient (rStats.js)"), the Hessian
// of the Newton steps from central differences of it, with lmer's settings and glmer's safeguards of the minimiser
// (`robust`: failed boundary sub-problems left out, the best point of phase 1 where it fails, no stalling at the
// smallest trust radius). The minimisation is on X and Z with their columns divided by powers of 2 (θ' as lmer's,
// thetaColumnExponents; β' = 2^f β), and on β' in the metric of its approximate covariance, β' = β_s + R⁻¹ z with
// β_s the start and R the Cholesky factor of R_X'R_X / φ of the joint mode at the θ of nAGQ = 0, so that one step and
// one tolerance suit every element, whatever the scales, shifts and correlations of the predictors. An evaluation that
// fails (NaN, step halving that does not reduce the penalised deviance) counts as +Infinity.
//
// Before any of this, lme4's initial PIRLS (nAGQ = 0 at the structure's initial θ, from the family's starting means)
// is run: its errors are glmer's errors, with lme4's messages.
//
// vcov (G9): 2 [H⁻¹]_ββ with H the Hessian of d₁ (or D_K) in (θ, β) at the optimum, when lme4 uses its Hessian (nAGQ ≥ 1, the
// fit not singular, n < 10000, length(θ) + p < 20); H from 5-point differences of the analytic gradient (step 1e-3 of
// max(1, |x_j|) in the units of the minimisation), accurate to about 1e-11. Otherwise, and with R's warning when H is
// not positive definite, σ² (R_X'R_X)⁻¹ with the working weights at the mode.
//
// logLik for nAGQ > 1 (G12): R's is −D_K / 2, relative to the saturated model; here the saturated model's constant
// is added back so that it is the log-likelihood, comparable with nAGQ = 1 and with glm.

import { qr, qrCoef } from "../linalg/qr.js";
import { nonInteger } from "../distributions/poisson.js";
import { potf2, potri } from "../linalg/chol.js";
import { ldexp, ldexpAll } from "../internal/summary.js";
import { reported, Warnings } from "../internal/warnings.js";
import { attachState, stateOf } from "../internal/fitState.js";
import { familyAic, type GlmLinkName } from "./glmFamily.js";
import { pearsonResidualOf, workingResidualOf, workingWeight, type GlmerFamilyName } from "./glmerFamily.js";
import { glmerAgqDeviance, glmerDeviance, type GlmerDeviance, type LastMode } from "./glmerDeviance.js";
import { glmerStructure, type GlmerStructure } from "./glmerStructure.js";
import { checkLmerOptions, columnsOfTheta, exchangedTerms, thetaColumnExponents, type LmerContrastName, type LmerRanef, type LmerVarCorr } from "./lmer.js";
import { columnBasis, covarianceFromBasis, effectsFromBases, farOriginBases, onBases, slopeBases, solveUpper, thetaOnBases } from "./mixedBasis.js";
import { heldCoordinates, NEAR_ZERO, sizeOf, type Profile, type ProfileTarget } from "./mixedProfile.js";
import { LMER_SETTINGS, minimiseWithRestarts, type MinimiserProblem, type MinimiserResult, type MinimiserSettings } from "./mixedMinimiser.js";
import { backSolve, forwardSolve } from "./mixedDeviance.js";
import type { DataFrame } from "./modelFrame.js";
import { type NaActionOptions, type NaActionResult, withNaAction } from "./naAction.js";
import { failBeforeFit, formulaMissing } from "./naFail.js";
import { withoutNaAction } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import { withGroups } from "../internal/dataUsage.js";
import { withSubset, type MixedSubset } from "./mixedSubset.js";
import { snapshotOf } from "./wholeData.js";
import { controlSettings, type MixedControl } from "./mixedControl.js";
// Generated by `node scripts/option-keys.mjs --write` from the option types; do not edit (begin)
import { checkOptions, nestedOptions, notOptions } from "../internal/checkOptions.js";
const GLMER_KEYS = /* @__PURE__ */ new Set([
  "family", "link", "weights", "offset", "nAGQ", "start", "contrasts", "levels", "subset", "control", "mustart",
  "etastart", "naAction",
]);
const GLMER_START_KEYS = ["theta", "fixef"] as const;
const GLMER_CONTROL_KEYS = /* @__PURE__ */ new Set([
  "optimizer", "restart_edge", "boundary.tol", "calc.derivs", "use.last.params", "sparseX", "standardize.X",
  "autoscale", "check.nobs.vs.rankZ", "check.nobs.vs.nlev", "check.nlev.gtreq.5", "check.nlev.gtr.1",
  "check.nobs.vs.nRE", "check.rankX", "check.scaleX", "check.formula.LHS", "check.conv.nobsmax", "check.conv.nparmax",
  "check.conv.grad", "check.conv.hess", "check.conv.singular", "optCtrl", "mod.type", "tolPwrss", "compDev",
  "nAGQ0initStep", "check.response.not.const",
]);
const GLMER_CONTROL_CHECK_CONV_SINGULAR_KEYS = ["action", "tol"] as const;
// Generated by `node scripts/option-keys.mjs --write` (end)

/**
 * Options of {@link glmer}. Only the keys below are accepted: R's `na.action` (see `naAction`), `verbose` and
 * `devFunOnly` give the Error `glmer: argument '<key>' is not supported`, any
 * other key a RangeError (a key whose value is `undefined` included).
 *
 * @category Mixed models
 */
export interface GlmerOptions extends NaActionOptions {
  /**
   * The family: `"binomial"`, `"poisson"`, `"Gamma"`, `"inverse.gaussian"` or `"gaussian"` (default, as R's; with the
   * identity link it is a linear mixed model, a RangeError telling to use {@link lmer}). The quasi families are the
   * error `"quasi" families cannot be used in glmer`.
   */
  family?: GlmerFamilyName;
  /**
   * The link: any of `"logit"`, `"probit"`, `"cauchit"`, `"cloglog"`, `"identity"`, `"log"`, `"sqrt"`, `"1/mu^2"`,
   * `"inverse"` (default: the family's, as in R: binomial logit, poisson log, Gamma inverse, inverse.gaussian
   * 1/mu^2, gaussian identity).
   */
  link?: GlmLinkName;
  /**
   * Prior weights (non-negative): one per row of `data` (`null` or NaN is missing and drops the row), or the name of
   * a numeric column. For the binomial family with proportions as the response, the numbers of trials.
   */
  weights?: readonly (number | null)[] | Float64Array | string;
  /** Offset added to the linear predictor: one per row of `data` (`null` or NaN drops the row), or a column name. */
  offset?: readonly (number | null)[] | Float64Array | string;
  /**
   * 1 (default): the Laplace approximation, the deviance minimised over θ and β; 0: over θ only, with β from the
   * penalised IRLS (faster, less exact); 2 to 100: adaptive Gauss-Hermite quadrature with that many points, more
   * exact than the Laplace approximation. A non-integer is truncated as in R (−0.5 is 0); negative values after that
   * are a RangeError (R uses 0), above 100 R's error. Above 1 the model must have a single random-effects term with one column, such as
   * `(1 | g)` (otherwise R's errors `nAGQ > 1 is only available for models with a single, scalar random-effects
   * term` or `AGQ only defined for a single scalar random-effects term`), and the family must be binomial or
   * poisson: for Gamma, inverse.gaussian and gaussian it is a RangeError, since lme4 holds the dispersion at 1 there
   * and its estimates are not maximum likelihood (R fits them). With the identity link of the binomial, a node of the
   * quadrature whose probability is outside [0, 1] has likelihood 0 (it adds nothing to the integral); R's `logLik()`
   * is then −Inf and its estimates are those of nAGQ = 0, without a warning.
   */
  nAGQ?: number;
  /**
   * Where the search begins (it does not change the estimate unless the deviance has several minima): `theta`, the
   * covariance parameters (the length of θ, diagonal elements not negative), and `fixef`, the fixed effects (nAGQ = 1
   * only), each with R's error messages.
   */
  start?: {
    /** Starting values of θ (R's `start = list(theta = ...)`). */
    theta?: readonly number[];
    /**
     * Starting values of the fixed effects (R's `start = list(fixef = ...)`; not with nAGQ = 0, as in R). Where the
     * minimisation does not finish from the start given, it is made again from glmer's own start.
     */
    fixef?: readonly number[];
  };
  /**
   * A contrast per factor of the fixed-effects part, as in {@link lmer} (see {@link LmerContrastName}); the
   * random-effects terms always use treatment contrasts.
   */
  contrasts?: Record<string, LmerContrastName>;
  /**
   * The order of the levels of a factor (`{ A: ["c", "a", "b"] }`), as `factor(x, levels = ...)` in R. For a binomial
   * response given as strings, the first level is failure and the others success.
   */
  levels?: LevelsOption;
  /**
   * The rows of `data` to use, as lme4's `subset`: one boolean per row, or 0-based row indices (see {@link MixedSubset}).
   * The fit is that of the data restricted to those rows, with the bases of `poly()`, `ns()`,
   * `bs()` and `scale()` from all the rows, as in R; its `rows`, `naAction` and per-row outputs are relative to
   * the restricted data.
   */
  subset?: MixedSubset;
  /**
   * lme4's glmerControl() as an object, with R's names (see {@link MixedControl}): its checking options, the
   * singular-fit check, `calc.derivs`, `check.conv.nobsmax` and `check.conv.nparmax` (whether `vcov` comes from the
   * Hessian and whether the singular message is given, as lme4's convergence checks) change the result; the other
   * options of lme4's optimiser are accepted and change nothing (the estimate is the exact optimum).
   */
  control?: MixedControl;
  /**
   * Starting means of the initial penalised IRLS, as lme4's `mustart` (one per row of `data`, `null` or NaN missing;
   * a column name is read from `data`). They change where the search begins only: the estimate is the same unless
   * the deviance has several minima.
   */
  mustart?: readonly (number | null)[] | Float64Array | string;
  /** Starting linear predictors, as lme4's `etastart` (taken before `mustart` when both are given); as `mustart`. */
  etastart?: readonly (number | null)[] | Float64Array | string;
}

/**
 * Result of {@link glmer}: the fit of a generalized linear mixed model and the quantities of R's methods for it.
 *
 * @category Mixed models
 */
export interface GlmerResult extends NaActionResult {
  /** The formula. */
  formula: string;
  /** The family. */
  family: GlmerFamilyName;
  /** The link. */
  link: GlmLinkName;
  /** 1 (the Laplace approximation), 0 (β from the penalised IRLS) or the number of quadrature points (2 to 100). */
  nAGQ: number;
  /** Number of rows used (rows with prior weight 0 included; R's `nobs()`). */
  nObs: number;
  /** 0-based indices of the rows of `data` used (rows with a missing value in a variable, a weight or the offset dropped). */
  rows: number[];
  /** The estimate of the covariance parameters θ (R's `getME(fit, "theta")`): the lower triangles of the relative covariance factors, by term, column-major. */
  theta: number[];
  /** Names of the columns of the fixed-effects model matrix (aliased columns dropped). */
  fixefNames: string[];
  /** The fixed effects β̂ (R's `fixef()`). */
  fixef: number[];
  /** The coefficient table of the fixed effects (R's `coef(summary(fit))`, without the p-values). */
  coefTable: {
    /** Estimates (R's `Estimate`). */
    estimate: number[];
    /** Standard errors (R's `Std. Error`). */
    stdError: number[];
    /** Estimates over standard errors (R's `z value`; R labels it `t value` for Gamma, inverse.gaussian and gaussian). */
    zValue: number[];
  };
  /** The covariance matrix of the fixed effects (R's `vcov()`), array of rows. */
  vcov: number[][];
  /**
   * How `vcov` was computed: `"hessian"`, 2 times the block of the fixed effects of the inverse Hessian of the
   * deviance in (θ, β) (R's default for nAGQ = 1 when the fit is not singular, nObs < 10000 and there are fewer than
   * 20 parameters), or `"RX"`, σ² (R_X'R_X)⁻¹ of the penalised IRLS at the conditional mode.
   */
  vcovFrom: "hessian" | "RX";
  /**
   * R's `sigma()`: 1 for binomial and poisson; otherwise the square root of the sum of the squared Pearson residuals
   * plus the squared length of the spherical random effects, over the number of rows of positive prior weight (R divides
   * by nObs).
   */
  sigma: number;
  /** The variance components, one entry per random-effects term (R's `VarCorr()`; not scaled by sigma). */
  varCorr: LmerVarCorr[];
  /** The conditional modes of the random effects, one entry per grouping factor (R's `ranef()`). */
  ranef: LmerRanef[];
  /** The fitted means μ̂, one per row used (R's `fitted()`; for a binomial response the probabilities). */
  fitted: number[];
  /** The linear predictor η̂ = offset + Xβ̂ + Zb̂, one per row used (R's `predict()`). */
  linearPredictor: number[];
  /** The deviance residuals (R's `residuals()`, whose default type for glmer is `"deviance"`). */
  residuals: number[];
  /** The Pearson residuals √w (y − μ̂) / √V(μ̂) (R's `residuals(fit, "pearson")`). */
  pearsonResiduals: number[];
  /** The working residuals (y − μ̂) / μ'(η̂) (R's `residuals(fit, "working")`). */
  workingResiduals: number[];
  /** The response residuals y − μ̂ (R's `residuals(fit, "response")`; y the proportion for `cbind(s, f)`). */
  responseResiduals: number[];
  /** The sum of the squared deviance residuals (R's `deviance()`; not −2 logLik). */
  deviance: number;
  /**
   * The log-likelihood: of the Laplace approximation, −1/2 times the deviance minimised (R's `logLik()`), or with
   * nAGQ > 1 of the quadrature, including the constant of the saturated model that R's `logLik()` leaves out there
   * (so that it is comparable with nAGQ = 1 and with glm).
   */
  logLik: number;
  /** Degrees of freedom of the log-likelihood: the numbers of fixed effects and of θ, plus 1 for the families with a dispersion. */
  df: number;
  /** Akaike's information criterion (R's `AIC()`). */
  AIC: number;
  /** Schwarz's Bayesian information criterion (R's `BIC()`), with the number of rows of positive prior weight. */
  BIC: number;
  /**
   * Whether the fit is singular: a diagonal element of a relative covariance factor below 1e-4, as R's `isSingular()`,
   * but judged with each column of the random-effects terms scaled by a power of 2 to entries of size about 1, so that
   * the units of a covariate do not matter (R's changes with them).
   */
  singular: boolean;
  /** R's messages (a rank-deficient fixed-effects matrix, a singular fit). */
  messages: string[];
  /**
   * R's warnings (predictors on very different scales, the response, the fallback of vcov), and rStats.js's warning of
   * separated data (fitted means at 0 or 1 to the precision of the deviance: no finite estimates), which lme4 does not
   * give.
   */
  warnings: string[];
}

const GLMER_UNSUPPORTED = ["na.action", "verbose", "devFunOnly"];

/**
 * A column of X whose part outside the columns before it is below this times its norm is fitted on a basis: a covariate
 * whose mean is some 5 standard deviations from 0 or more. (1e-4 until 1.52.1: with a covariate near 1e5 the minimisation
 * failed or stopped above the minimum in some orders of the rows, given#4000005446; at 0.2 in none of 1,097 random fits,
 * at 2e-2 still in some, and it takes a third of the time.)
 */
const FIXED_FAR_ORIGIN = 0.2;

/**
 * That limit for the columns of a random-effects term, higher than lmer's: the Hessian of vcov from differences of the
 * gradient in the columns as given was up to 2 % off for a covariate with a mean of 200 to 500 standard deviations
 */
const SLOPE_FAR_ORIGIN = 2e-2;

const OPTIMISATION_FAILED = "glmer: the minimisation of the deviance did not converge";

const SINGULAR_MESSAGE = "boundary (singular) fit: see help('isSingular')";
export const VCOV_FALLBACK =
  "variance-covariance matrix computed from finite-difference Hessian is\nnot positive definite or contains NA values: falling back to var-cov estimated from RX";

/**
 * What a fit by {@link glmer} was made from and with (internal: not exported from the package), for the functions that
 * work on a fit beyond its result fields (glmerSummary, glmerAnova, prediction): the model's structure, the data object
 * (model comparison requires the same object) and its snapshot (prediction rebuilds the model from it), the options as
 * given (the weights and the offset as an array or a column name), and the estimate with R_X'R_X, the random effects,
 * the linear predictor and the means at it.
 */
export interface GlmerInternals {
  /** The structure of the model (X, Z, the terms, the family, the response, prior weights and offset of the rows used) */
  structure: GlmerStructure;
  /** The data frame given to glmer (the same object, not a copy: fits are compared on the same data object) */
  data: DataFrame;
  /** A copy of the columns of `data` at the time of the fit */
  snapshot: DataFrame;
  /** The options given to glmer (a copy; `weights` and `offset` as given, arrays copied) */
  options: GlmerOptions;
  /** The estimate θ̂ (a copy) */
  theta: number[];
  /** The fixed effects β̂ (a copy) */
  beta: number[];
  /**
   * R_X'R_X = X'WX − X'WZΛ (Λ'Z'WZΛ + I)⁻¹ Λ'Z'WX at θ̂ with the Fisher weights at the conditional mode (not scaled by
   * σ²; array of rows)
   */
  rxtrx: number[][];
  /**
   * A fit whose fixed effects are on an orthogonal basis (X = Q R, nearly collinear columns: x + I(x^2) far from 0): R,
   * and β̂, R_X'R_X and `vcov` of the basis, which keep the digits that those of the columns given have lost
   */
  fixedBasis?: { r: number[][]; beta: number[]; rxtrx: number[][]; vcov: number[][] };
  /** The random effects b̂ = Λ_θ̂ û at the conditional mode, in the order of the columns of Z (a copy) */
  b: number[];
  /**
   * The spherical conditional mode û (a copy; the same for the scaled columns of Z): the start of the penalised IRLS
   * where u = 0 is outside the family's range (glmerDeviance's `uStart`)
   */
  u: number[];
  /** The linear predictor η̂ at the mode, one per row used (a copy) */
  eta: number[];
  /** The fitted means μ̂ (lme4's inverse link), one per row used (a copy) */
  mu: number[];
  /** R's sigma (1 for binomial and poisson) */
  sigma: number;
}

/**
 * The internals of every result returned by {@link glmer}, kept with the result object itself (attachState: a copy has
 * none). Not a field: the structure holds the family's functions, and the data object given is compared by identity
 */
const INTERNALS = "glmerInternals";

/** Whether an object is a result returned by {@link glmer} (internal) */
export function isGlmerFit(fit: unknown): fit is GlmerResult {
  return typeof fit === "object" && fit !== null && stateOf<GlmerInternals>(fit, INTERNALS) !== undefined;
}

/**
 * The internals of a fit (see {@link GlmerInternals}). Internal. Throws a TypeError for an object that is not a result
 * returned by {@link glmer}.
 */
export function glmerInternals(fit: GlmerResult): GlmerInternals {
  const internals = typeof fit === "object" && fit !== null ? stateOf<GlmerInternals>(fit, INTERNALS) : undefined;
  if (internals === undefined) throw new TypeError("fit must be a result returned by glmer (not a copy of one)");
  return internals;
}

/** Step of the 5-point differences of the analytic gradient that give the Hessian of vcov, relative to max(1, |x_j|) */
const VCOV_HESSIAN_STEP = 1e-3;

/**
 * The minimiser's settings for glmer's analytic gradient: lmer's, except that an element held at 0 is released only
 * for a derivative above 1e-10 max(1, |deviance|) (the gradient at the exact mode is accurate to about 1e-12 of the
 * deviance, a little less than lmer's)
 */
const GLMER_SETTINGS: MinimiserSettings = { ...LMER_SETTINGS, releaseTolerance: 1e-10 };

/** lme4's thresholds for its use of the Hessian (and for the singular message) */
const HESSIAN_MAX_N = 10000;
const HESSIAN_MAX_PARAMETERS = 20;

/** The inverse of a small symmetric positive definite matrix (array of rows), or undefined if it is not (Cholesky) */
function spdInverse(a: readonly (readonly number[])[]): number[][] | undefined {
  const m = a.length;
  const data = new Float64Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) data[i + j * m] = a[i]![j]!;
  if (data.some((v) => !Number.isFinite(v))) return undefined;
  if (potf2({ nrow: m, ncol: m, data }) > 0) return undefined;
  potri({ nrow: m, ncol: m, data });
  return Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i <= j ? data[i + j * m]! : data[j + i * m]!)));
}

/** A number array option (start's theta or fixef) as numbers, with a TypeError for anything else */
function numbersOption(value: unknown, name: string): number[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) && !(value instanceof Float64Array)) throw new TypeError(`start.${name} must be an array of numbers`);
  const out = Array.from(value as ArrayLike<unknown>, (v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new TypeError(`start.${name} must be an array of finite numbers`);
    return v;
  });
  return out;
}

/** The exponent of 2 of the largest |value| of each column of X (0 for a column of zeros) */
function columnExponents(x: readonly (readonly number[])[], p: number): number[] {
  return Array.from({ length: p }, (_, k) => {
    let top = 0;
    for (const row of x) top = Math.max(top, Math.abs(row[k]!));
    return top > 0 && Number.isFinite(top) ? Math.floor(Math.log2(top)) : 0;
  });
}

/**
 * The structure with the columns of Z divided by 2^e (thetaColumnExponents) and those of X by 2^f (exact), with its
 * own sparse system
 */
function scaledStructure(s: GlmerStructure, ez: readonly number[], ex: readonly number[]): GlmerStructure {
  if (ez.every((v) => v === 0) && ex.every((v) => v === 0)) return s;
  return {
    ...s,
    x: s.x.map((row) => row.map((v, k) => ldexp(v, -ex[k]!))),
    z: s.z.map((col, j) => ({ rows: col.rows, values: col.values.map((v) => ldexp(v, -ez[j]!)) })),
    terms: s.terms.map((t) => ({ ...t, matrix: t.matrix.map((row) => row.map((v, i) => ldexp(v, -ez[t.zOffset + i]!))) })),
  };
}

/** The share of X'WX (W the prior weights) added to the information of the fixed effects on separated data */
const SEPARATED_INFORMATION = 1e-3;

/** m + c X'WX, W the prior weights */
function withFloor(m: readonly (readonly number[])[], x: readonly (readonly number[])[], weights: ArrayLike<number>, c: number): number[][] {
  return m.map((row, i) => row.map((v, j) => v + c * x.reduce((sum, xk, k) => sum + weights[k]! * xk[i]! * xk[j]!, 0)));
}

/**
 * The upper-triangular Cholesky factor R (column-major) of M / φ, M = R_X'R_X: the metric of the fixed effects in the
 * minimisation. Where M is not positive definite (to rounding), the diagonal of the square roots of its diagonal
 * (1 where that is not positive).
 */
function metricFactor(m: readonly (readonly number[])[], phi: number): Float64Array {
  const p = m.length;
  const data = new Float64Array(p * p);
  for (let j = 0; j < p; j++) for (let i = 0; i < p; i++) data[i + j * p] = m[i]![j]! / phi;
  if (data.every(Number.isFinite) && (p === 0 || potf2({ nrow: p, ncol: p, data }) === 0)) {
    for (let j = 0; j < p; j++) for (let i = j + 1; i < p; i++) data[i + j * p] = 0;
    return data;
  }
  data.fill(0);
  for (let k = 0; k < p; k++) {
    const v = Math.sqrt(m[k]![k]! / phi);
    data[k + k * p] = Number.isFinite(v) && v > 0 ? v : 1;
  }
  return data;
}

/**
 * Fit a generalized linear mixed model by the Laplace approximation (`nAGQ = 1`, default), by adaptive Gauss-Hermite
 * quadrature (`nAGQ` from 2 to 100) or with the fixed effects from the penalised IRLS (`nAGQ = 0`). Equivalent to `lme4::glmer()` in R. With the quantities of its methods:
 * `fixef()`, `coef(summary())` (without p-values), `vcov()`, `sigma()`, `VarCorr()`, `ranef()`, `fitted()`,
 * `predict()`, `residuals()` of the four types, `deviance()`, `logLik()`, `AIC()`, `BIC()` and `isSingular()`.
 *
 * The families are binomial, poisson, Gamma, inverse.gaussian and gaussian (not with the identity link: that is
 * {@link lmer}), with the links of {@link glm} and lme4's own inverse links and variance functions. The formula is
 * as in {@link lmer}; a binomial response may be 0/1 values, booleans, strings or a factor (the first level failure),
 * proportions with the numbers of trials as `weights`, or `cbind(successes, failures)` with two column names on the
 * left-hand side.
 *
 * The estimate is the exact minimiser of the Laplace deviance computed at the exact conditional mode of the random
 * effects (lme4's optimiser and its penalised IRLS stop early, so lme4's values typically differ in the 4th to 6th
 * significant digit, its standard errors by up to about 1%). Elements of θ on the boundary are exactly 0, and the fit
 * is then singular. lme4's warnings about its optimiser and its convergence checks are not given.
 * The deviance can have several local minima: without a `start`, further starts are tried and the lowest point found
 * is kept, so that the estimate does not depend on the unit of a random-slope covariate.
 *
 * The scale of the response: lme4's Laplace criterion leaves out the dispersion, so for the poisson,
 * inverse.gaussian and gaussian families it is not invariant to the scale of the response (or of the prior weights).
 * Where the information about the random effects at the start, Σ W z² of a column of Z (W the working weights at
 * the starting means), is above 2^40 (the penalised system then loses about 40 of its 53 bits), or below 2^-40 and
 * the fit fails or a term ends at θ = 0 on a criterion flat to rounding, the result is a RangeError saying so. For
 * data like the example below: poisson counts up to about 1e11 (prior weights up to about 2^34), inverse.gaussian
 * with the log link up to about 1e13, gaussian with the log link from about 1e-6 to 5e4 fit; beyond, the RangeError.
 * Gamma fits are not limited by the scale of the response (its criterion is invariant; with the log link a tiny
 * response is rescaled).
 *
 * Adaptive Gauss-Hermite quadrature (`nAGQ > 1`) needs a single scalar random-effects term such as `(1 | g)`, with
 * R's errors otherwise. It is offered for binomial and poisson only: for Gamma, inverse.gaussian and gaussian it is a
 * RangeError, since lme4 holds the dispersion at 1 there, so that its estimates would not be maximum likelihood. Its
 * `logLik`, `AIC` and `BIC` are those of the log-likelihood, unlike R's, which leave out the constant of the
 * saturated model (`aic − Σ` deviance residuals) for nAGQ > 1: they differ from R's by that constant and are
 * comparable with the Laplace fit's.
 *
 * @param formula A formula such as `"cbind(inc, notinc) ~ period + (1 | herd)"` or `"y ~ x + (1 | g)"`.
 * @param data The data frame: an object of columns.
 * @param options `family`, `link`, `weights`, `offset`, `nAGQ`, `start`, `mustart`, `etastart`, `subset`, `control`,
 *   `naAction`, and `contrasts` and `levels` as in {@link lmer} (see {@link GlmerOptions} for the keys accepted).
 *
 * @example
 * ```ts
 * // R: lme4::glmer(y ~ x + (1 | g), data, family = poisson)
 * const fit = glmer("y ~ x + (1 | g)", {
 *   y: [2, 3, 6, 7, 8, 1, 0, 3, 2, 5, 4, 6, 9, 8, 13, 0, 2, 1, 4, 3],
 *   x: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5],
 *   g: ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b", "c", "c", "c", "c", "c", "d", "d", "d", "d", "d"],
 * }, { family: "poisson" });
 * fit.fixef;              // [0.2512, 0.3242]
 * fit.coefTable.stdError; // [0.4183, 0.08098]
 * fit.varCorr[0].sd;      // [0.5423]
 * fit.ranef[0].values;    // [[0.2840], [-0.4170], [0.6920], [-0.4819]]
 * fit.logLik;             // -39.392
 * ```
 *
 * @category Mixed models
 */
export function glmer(formula: string, data: DataFrame, options?: GlmerOptions): GlmerResult {
  checkLmerOptions("glmer", options, GLMER_UNSUPPORTED);
  if (options === null || (typeof options !== "object" && options !== undefined)) options = notOptions(options, arguments[3], "glmer", ["nAGQ","family","family: ..."]); // generated: option-keys.mjs
  checkOptions(options, GLMER_KEYS, "glmer"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "start"), GLMER_START_KEYS, "glmer", "start"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "control"), GLMER_CONTROL_KEYS, "glmer", "control"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "control.check.conv.singular"), GLMER_CONTROL_CHECK_CONV_SINGULAR_KEYS, "glmer", "control.check.conv.singular"); // generated: option-keys.mjs
  ({ data, options } = withSubset(data, options, "glmer"));
  failBeforeFit(formula, data, options, "glmer");
  // (dataUsage, 1.46.0: one part per grouping factor, its levels left out with all their rows, as R's ngrps)
  const fit = withNaAction(() => glmerFit(formula, data, withoutNaAction(options)), options, data, "glmer", undefined, (u) => formulaMissing(formula, data, u, (options as { weights?: unknown } | undefined)?.weights));
  return withGroups(fit, data, fit.ranef.map((r) => r.group));
}

function glmerFit(formula: string, data: DataFrame, options?: GlmerOptions): GlmerResult {
  const o = options ?? {};
  try {
    return reported("glmer", fitGlmer(formula, data, o));
  } catch (err) {
    // (a start far from the optimum, from which the minimisation does not finish: the fit from glmer's own start, whose
    // estimate is the same unless the deviance has several minima. lme4 got there from start fixed effects of -6.5e5 and
    // 5e5 where rStats.js stopped; 1.48.0 B3b, experiments/w148/b3b/log.md)
    if ((err as Error).message !== OPTIMISATION_FAILED || o.start === undefined) throw err;
    const { start: _start, ...rest } = o;
    return reported("glmer", fitGlmer(formula, data, rest));
  }
}

/**
 * glmer started from given estimates, as lme4's `refit(fit, newresp)` (internal: the parametric bootstrap,
 * src/models/mixedBoot.ts): lme4's initial PIRLS at the initial θ, whose failure is glmer's error, is not run; the
 * minimisation starts at `from` (θ, and β for nAGQ ≥ 1). The estimate is the same exact optimum unless the deviance
 * has several minima. Throws as glmer does otherwise.
 */
export function glmerFrom(formula: string, data: DataFrame, options: GlmerOptions, from: { theta: readonly number[]; fixef: readonly number[] }): GlmerResult {
  return fitGlmer(formula, data, { ...options, start: { theta: from.theta, ...(options.nAGQ === 0 ? {} : { fixef: from.fixef }) } }, true);
}

/** A fit of a structure given, of which only the minimum is wanted: from `starts` (θ), and with `search` as glmer's own */
interface GlmerMinimum {
  structure: GlmerStructure;
  search: boolean;
  starts: readonly (readonly number[])[];
  /**
   * The random effects' parameters are a function of others, of which `starts` are values (a standard deviation or a
   * correlation has a given value): θ at them, and the derivatives in them from those in θ
   */
  held?: { at: (x: readonly number[]) => number[] | undefined; gradient: (x: readonly number[], g: readonly number[]) => number[] };
  /**
   * The fixed part of the linear predictor, X beta, of solutions near by: the start of the fixed effects where the joint
   * mode from the starting means fails (Gamma with the inverse link: means that are not above 0)
   */
  fixed?: readonly (readonly number[])[];
  found?: { theta: number[]; f: number; fixed: number[] };
}

/** X beta */
const timesBeta = (x: readonly (readonly number[])[], beta: readonly number[]): number[] => x.map((row) => row.reduce((sum, v, k) => sum + v * beta[k]!, 0));

/**
 * The deviance of a fit (Laplace, or the quadrature's for nAGQ > 1) profiled over everything but one fixed effect
 * (internal: confintGlmer): at the value v of the effect the model without its column and with v times the column in the
 * offset, fitted by glmer itself. Infinity where that fit fails. A point starts from the solutions of others; with
 * `search` it is glmer's whole search for the lowest minimum, whose solution, where it is another, is a start of all later ones
 */
export function glmerFixedProfile(fit: GlmerResult, column: number): Profile {
  const { structure: s, options, snapshot, theta } = glmerInternals(fit);
  const { start: _start, naAction: _na, ...rest } = options as GlmerOptions & { naAction?: unknown };
  const x = s.x.map((row) => row.filter((_, k) => k !== column));
  // (the part of the column outside the others: the rest only moves their coefficients)
  const own = s.x.map((row) => row[column]!);
  const basis = x[0]!.length === 0 ? undefined : columnBasis(x);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; basis !== undefined && j < x[0]!.length; j++) {
      const c = basis.q.reduce((sum, row, i) => sum + row[j]! * own[i]!, 0) / own.length;
      basis.q.forEach((row, i) => (own[i]! -= c * row[j]!));
    }
  }
  const without = { x, xColNames: s.xColNames.filter((_, k) => k !== column), xAssign: s.xAssign.filter((_, k) => k !== column) };
  let last: readonly number[] = theta;
  const others: number[][] = [];
  const estimated = timesBeta(s.x, fit.fixef);
  let lastFixed = estimated;
  const at = (value: number, search: boolean, starts: readonly (readonly number[])[]): GlmerMinimum["found"] => {
    const point: GlmerMinimum = { structure: { ...s, ...without, offset: s.offset.map((o, i) => o + own[i]! * value) }, search, starts, fixed: [lastFixed, estimated] };
    try {
      fitGlmer(fit.formula, snapshot, rest, false, point);
    } catch {
      return undefined;
    }
    return point.found;
  };
  return (value, search) => {
    let found = at(value, false, [last, ...others]);
    if (search || found === undefined) {
      const whole = at(value, true, [theta]);
      if (whole !== undefined && !(whole.f >= (found?.f ?? Infinity) - 1e-6)) {
        found = whole;
      }
      if (search && found !== undefined) others.push(found.theta);
    }
    if (found === undefined) return Infinity;
    last = found.theta;
    lastFixed = found.fixed;
    return found.f;
  };
}

/** The evaluations of the deviance that may fail in the minimisations of a profile's point */
const PROFILE_FAILURES = 25;

/** The minimisations of a searched point of {@link glmerVarianceProfile}, from the lowest of its starts */
const VARIANCE_SEARCH = 5;

/**
 * The deviance of a fit profiled over everything but a standard deviation or a correlation of its random effects (internal:
 * confintGlmer): glmer's minimisation over the fixed effects and the coordinates of src/models/mixedProfile.ts. As
 * {@link glmerFixedProfile}, but that `search` starts from the lowest of their list
 */
export function glmerVarianceProfile(fit: GlmerResult, target: Extract<ProfileTarget, { kind: "sd" | "cor" }>): Profile {
  const { structure: s, options, snapshot, theta } = glmerInternals(fit);
  const { start: _start, naAction: _na, ...rest } = options as GlmerOptions & { naAction?: unknown };
  const held = heldCoordinates(s, theta, target);
  const structure: GlmerStructure = { ...s, terms: held.normal.structure.terms, z: held.normal.structure.z };
  const estimated = timesBeta(s.x, fit.fixef);
  let lastFixed = estimated;
  const minimum = (value: number, starts: readonly (readonly number[])[], search: boolean): GlmerMinimum["found"] => {
    const point: GlmerMinimum = {
      structure, search, starts, fixed: [lastFixed, estimated],
      held: { at: (x) => held.at(x, value), gradient: (x, g) => held.gradient(x, value, g) },
    };
    try {
      fitGlmer(fit.formula, snapshot, rest, false, point);
    } catch {
      return undefined;
    }
    return point.found;
  };
  let last: readonly number[] | undefined;
  const others: number[][] = [];
  // A correlation is no matter where one of its two standard deviations is 0
  let without: number | undefined;
  const withoutOne = (): number => (without ??= target.kind === "sd" ? Infinity : Math.min(...[target.first, target.second].map((row) =>
    glmerVarianceProfile(fit, { kind: "sd", term: target.term, row })(NEAR_ZERO * sizeOf(s, target.term, row, 1), true))));
  const profile = (value: number, search: boolean): number => {
    let found = minimum(value, [last ?? held.starts(value)[0]!, ...others], false);
    if (search || found === undefined) {
      const whole = minimum(value, held.starts(value), true);
      if (whole !== undefined && !(whole.f >= (found?.f ?? Infinity) - 1e-6)) {
        found = whole;
      }
      // (kept: the points of the next search for the limit start from it too)
      if (search && found !== undefined) others.push(found.theta);
    }
    if (found !== undefined) {
      last = found.theta;
      lastFixed = found.fixed;
    }
    return Math.min(withoutOne(), found?.f ?? Infinity);
  };
  return target.kind === "sd" ? profile : Object.assign(profile, { ceiling: withoutOne });
}

function fitGlmer(formula: string, data: DataFrame, options: GlmerOptions, refit?: boolean): GlmerResult;
function fitGlmer(formula: string, data: DataFrame, options: GlmerOptions, refit: boolean, minimum: GlmerMinimum): undefined;
function fitGlmer(formula: string, data: DataFrame, options: GlmerOptions, refit = false, minimum?: GlmerMinimum): GlmerResult | undefined {
  const { family, link, weights, offset, nAGQ: nAGQgiven, contrasts, levels, mustart, etastart } = options;
  const control = controlSettings(options.control, "glmer");
  const c = (options.control ?? {}) as MixedControl;
  // (lme4's convergence checks, whose sizes decide the Hessian of vcov and the singular message; calc.derivs FALSE
  // leaves the Hessian out, TRUE computes it whatever the sizes)
  const maxN = typeof c["check.conv.nobsmax"] === "number" ? c["check.conv.nobsmax"] : HESSIAN_MAX_N;
  const maxParameters = typeof c["check.conv.nparmax"] === "number" ? c["check.conv.nparmax"] : HESSIAN_MAX_PARAMETERS;
  const calcDerivs = c["calc.derivs"];
  const s = minimum?.structure ?? glmerStructure(formula, data, {
    checks: control.checks,
    responseNotConst: control.responseNotConst,
    ...(mustart === undefined ? {} : { mustart }),
    ...(etastart === undefined ? {} : { etastart }),
    ...(family === undefined ? {} : { family }),
    ...(link === undefined ? {} : { link }),
    ...(weights === undefined ? {} : { weights }),
    ...(offset === undefined ? {} : { offset }),
    ...(nAGQgiven === undefined ? {} : { nAGQ: nAGQgiven }),
    ...(contrasts === undefined ? {} : { contrasts }),
    ...(levels === undefined ? {} : { levels }),
  });
  const nAGQ = s.nAGQ;
  if (nAGQ > 1 && s.family.family !== "binomial" && s.family.family !== "poisson") {
    // (G13: R fits these, but its AGQ deviance holds the dispersion at 1, so its estimates are not maximum likelihood)
    throw new RangeError(
      `glmer: nAGQ > 1 is not available for the ${s.family.family} family (lme4 holds the dispersion at 1 there, so its estimates would not be maximum likelihood)`,
    );
  }
  const n = s.y.length;
  const p = s.xColNames.length;
  const nTheta = s.theta.length;
  // Non-integer poisson counts: R's dpois is 0 there, so the aic term is +Infinity and the Laplace deviance infinite
  // at every θ and β (R warns "non-integer x = ..." at each evaluation and returns its starting values with logLik
  // −Inf): no estimate (rule 1). The quadrature deviance (nAGQ > 1) leaves the aic term out: R's estimates, with
  // R's warning and the log-likelihood −Inf (G12)
  const nonIntegerCount = s.family.family === "poisson" ? s.y.find((v, i) => s.weights[i]! > 0 && nonInteger(v)) : undefined;
  if (nonIntegerCount !== undefined && nAGQ <= 1) {
    throw new RangeError(
      `glmer: the poisson response has a non-integer count (${nonIntegerCount}), where the log-likelihood is -Inf for every parameter: no estimate (R warns "non-integer x = ${nonIntegerCount.toFixed(6)}" and returns its starting values)`,
    );
  }

  // the computation is on X and Z with their columns divided by powers of 2 (exact; the same model): θ' = 2^e θ as
  // lmer's (thetaColumnExponents) and β' = 2^f β, so that the steps and tolerances suit predictors of any scale and
  // no cross-product of X or Z overflows (a predictor times 1e160 made X'WX overflow, times 1e-160 the vcov)
  // (a random slope on a covariate far from 0 next to an intercept: on orthogonal bases of the columns, as lmer's)
  const extreme = thetaColumnExponents(s).z.some((v) => Math.abs(v) > 500) || columnExponents(s.x, p).some((v) => Math.abs(v) > 500);
  const bases = extreme ? undefined : farOriginBases(s, SLOPE_FAR_ORIGIN);
  // Without such a slope too where a column of X lies almost in the span of those before it (x + 2.46e6, a Julian day,
  // beside the intercept: the minimisation failed, and at x + 1e5 the standard errors were 20 % off; 1.49.2, K15)
  const fixedBasis = extreme || p === 0 ? undefined : columnBasis(s.x);
  const xBasis = fixedBasis !== undefined && (bases !== undefined || fixedBasis.smallest < FIXED_FAR_ORIGIN) ? fixedBasis : undefined;
  const onZ: GlmerStructure = bases === undefined ? s : { ...s, ...onBases(s, bases) };
  const sBasis: GlmerStructure = xBasis === undefined ? onZ : { ...onZ, x: xBasis.q };
  const exponents = thetaColumnExponents(sBasis);
  const xExponents = columnExponents(sBasis.x, p);
  // a Gamma response with the log link below 2^-40 is fitted divided by 2^ky (see responseExponent): the same model
  // with the offset shifted by −ky log 2, so that θ, β and b are those of the response as given
  const ky = responseExponent(s);
  const sy: GlmerStructure =
    ky === 0
      ? sBasis
      : { ...sBasis, y: ldexpAll(s.y, -ky), mustart: ldexpAll(s.mustart, -ky), offset: s.offset.map((o) => o - ky * Math.LN2) };
  const sc = scaledStructure(sy, exponents.z, xExponents);
  const toScaled = (theta: readonly number[]): number[] => theta.map((v, k) => ldexp(v, exponents.theta[k]!));
  /** θ in the units of the data on the scaled columns of the fit */
  const givenScaled = (theta: readonly number[]): number[] => toScaled(bases === undefined ? theta : thetaOnBases(s, bases, theta, false));
  const fromScaled = (theta: readonly number[]): number[] => theta.map((v, k) => ldexp(v, -exponents.theta[k]!));
  // The scale of the response against the Laplace criterion (G21): the information about the random effects at the
  // start, Σ W z² of the largest column of Z (startInformation). Above 2^40 it is an error at once: Λ'Z'WZΛ + I and
  // the fixed effects' system then lose about log2 of it of their 53 bits, so that the criterion is resolved to
  // 1e-4 or worse and whether the minimisation converges depends on the last bits of the platform's arithmetic
  // (prior weights 2^40 fitted on Linux x86_64 and failed on arm64; the θ of weights 2^38 differed at 1e-6). Below
  // 2^-40 it is checked where the fit fails or ends at θ = 0 (θ' far from 1 may still be resolved there)
  const information = startInformation(sc);
  const scaleError = (): RangeError =>
    new RangeError(
      `glmer: the scale of the response (or of the prior weights) is outside what the Laplace criterion can resolve: the information about the random effects at the start is ${information} (about 2^-40 to 2^40 is supported; lme4's Laplace criterion leaves out the dispersion, so for poisson, inverse.gaussian and gaussian it is not invariant to the scale of the response)`,
    );
  if (information > MAX_INFORMATION) throw scaleError();
  const fit = (): GlmerResult | undefined => {

    // lme4's initial PIRLS (nAGQ = 0 at the initial θ, from the starting means): its errors are glmer's. Where it fails
    // on columns of Z of extreme scale (θ = 1 for a column of 1e160 overflows), the minimisation starts from θ' = 1
    // instead (θ = 1 in the units of the scaled columns, as lmer's), if the PIRLS succeeds there
    let initialTheta = toScaled(s.theta);
    // (not for a refit from the estimates of a fit, as lme4's refit: glmerFrom)
    // (nor for a point of a profile that has its own starts)
    if (!refit && minimum?.search !== false && minimum?.held === undefined) try {
      glmerDeviance(sc, initialTheta, undefined, 0);
    } catch (e) {
      // (then from θ' = 1, 1/8 and 1/64 on the diagonals: far from the unit of a covariate, θ = 1 in the units of the
      // data can be a start where the PIRLS fails; and for Gamma with the inverse link it often gives negative means,
      // where lme4 stops with "PIRLS loop resulted in NaN value" although the maximum exists)
      const given = options.start?.theta;
      const own = isThetaOf(given, s) ? [givenScaled(Array.from(given))] : [];
      const smaller = [...own, ...[1, 1 / 8, 1 / 64].map((c) => s.theta.map((v) => v * c))].find((from) => {
        try {
          glmerDeviance(sc, from, undefined, 0);
          return true;
        } catch {
          return false;
        }
      });
      if (smaller === undefined) throw e;
      initialTheta = smaller;
    }

    // the start, with R's errors in R's order (checked in R: the names first, then θ's length and bounds, then β's
    // length)
    const start = options.start;
    if (start !== undefined && (typeof start !== "object" || start === null || Array.isArray(start))) {
      throw new TypeError("start must be an object with theta and fixef");
    }
    const startTheta = numbersOption(start?.theta, "theta");
    const startFixef = numbersOption(start?.fixef, "fixef");
    if (nAGQ === 0 && startFixef !== undefined) throw new RangeError(`'start' has invalid names "fixef"`);
    if (startTheta !== undefined && startTheta.length !== nTheta) throw new RangeError(`starting value of 'par' has length not equal to ${nTheta}`);
    if (startTheta?.some((v, j) => s.lower[j] === 0 && v < 0)) throw new RangeError("Starting values violate bounds");
    if (startFixef !== undefined && startFixef.length !== p) throw new RangeError(`starting value of 'fixef' has length not equal to ${p}`);

    const diagonal = s.lower.map((b) => b === 0);
    const columns = columnsOfTheta(s);
    const blocks = s.terms.map((t) => {
      const nc = t.columns.length;
      return Array.from({ length: (nc * (nc + 1)) / 2 }, (_, i) => t.thetaOffset + i);
    });

    /** The deviance and its gradient, undefined where the evaluation fails */
    const safely = (evaluate: () => { deviance: number; gradient: number[] }): { deviance: number; gradient: number[] } | undefined => {
      try {
        const r = evaluate();
        return Number.isFinite(r.deviance) && r.gradient.every(Number.isFinite) ? r : undefined;
      } catch (e) {
        // (glmerDeviance's failures: lme4's PIRLS errors, plain Errors, and RangeErrors; anything else is a bug)
        if (e instanceof RangeError || (e instanceof Error && e.constructor === Error)) return undefined;
        throw e;
      }
    };
    let failures = 0;
    /** The minimisation problem of a deviance of x (θ' first) with its analytic gradient */
    const problemOf = (f: (x: readonly number[]) => { deviance: number; gradient: number[] }, m: number): MinimiserProblem => { 
      let state: "new" | "started" | "failed" = "new";
      return {
      evaluate: (x) => {
        // (a point of a profile where the deviance cannot be evaluated, at the start or often, is given up, not searched
        // for minutes)
        const r = minimum !== undefined && (state === "failed" || failures > PROFILE_FAILURES) ? undefined : safely(() => f(x));
        if (r !== undefined) state = "started";
        else {
          failures++;
          if (state === "new") state = "failed";
        }
        return r === undefined ? { f: Infinity, g: new Array<number>(m).fill(NaN) } : { f: r.deviance, g: r.gradient };
      },
      diagonal: [...diagonal, ...new Array<boolean>(m - nTheta).fill(false)],
      columns,
      // (a point of a profile: only the deviance is wanted, whose error is the square of that of the point)
      settings: minimum === undefined ? GLMER_SETTINGS : { ...GLMER_SETTINGS, stepTolerance: 1e-7, stepFloor: 1e-6, gradientTolerance: 1e-7 },
      rejectNonFinite: true,
      failure: OPTIMISATION_FAILED,
      robust: true,
    }; };

    // nAGQ = 0: d₀(θ). For nAGQ ≥ 1 it only gives the start of d₁: where it fails (its region of evaluation may end
    // before its minimum), its best point is the start
    const lastJoint: LastMode = {};
    const d0 = (x: readonly number[]): { deviance: number; gradient: number[] } => {
      const r = glmerDeviance(sc, x, undefined, 0, { gradient: true, last: lastJoint });
      return { deviance: r.deviance, gradient: r.gradient! };
    };
    const thetaStart = startTheta === undefined ? initialTheta : givenScaled(startTheta);
    // (non-integer counts with nAGQ > 1: d₀ is infinite everywhere, so the start, as R's first phase ends there)
    // (1.35.0, BUG-mixed-1: where d₀ cannot be evaluated even at the start, as for a refit of a Gamma fit with the
    // inverse link, whose joint PIRLS from the starting means gives negative means, and fixed effects are given for
    // nAGQ ≥ 1, d₁ starts from them at the start of θ, as lme4's refit does)
    const fromGiven = nAGQ >= 1 && startFixef !== undefined && nonIntegerCount === undefined && safely(() => d0(thetaStart)) === undefined;
    /** The minimisation of d₀ from a start */
    /** The minimisers of d₀ so far, and those of d₁ with their fixed effects (not for the points of a profile) */
    const knownZero: { theta: number[]; f: number }[] = [];
    const knownOne: { theta: number[]; beta: number[]; f: number }[] = [];
    const stageZero = (from: readonly number[]): MinimiserResult => {
      const r = minimiseWithRestarts({ ...problemOf(d0, nTheta), known: knownZero }, from, blocks, { bestOnFailure: nAGQ >= 1 });
      if (minimum === undefined && r.converged && !knownZero.some((v) => v.f === r.f)) knownZero.push(r);
      return r;
    };
    const zero = minimum?.search === false || minimum?.held !== undefined || nonIntegerCount !== undefined || fromGiven ? undefined : stageZero(thetaStart);

    /** The estimate reached by the stage(s) after θ₀ */
    interface Estimate {
      thetaScaled: number[];
      betaScaled: number[] | undefined;
      /** The deviance minimised (d₀, d₁ or D_K) */
      f: number;
      vcovHessian?: () => number[][] | undefined;
      uStart?: number[];
      separatedStart: boolean;
    }
    const held = minimum?.held;
    const familyName = s.family.family;
    const isAtBoundary = (mu: ArrayLike<number>, separated: boolean | undefined): boolean =>
      (familyName === "binomial" || familyName === "poisson") &&
      (separated === true || Array.from(mu).some((m, i) => s.weights[i]! > 0 && (m < 1e-10 || (familyName === "binomial" && m > 1 - 1e-10))));
    /** Whether a mean at (θ', β') lies at the boundary of the family's range */
    const atBoundary = (theta: readonly number[], beta: readonly number[] | undefined, uStart: number[] | undefined): boolean => {
      if (familyName !== "binomial" && familyName !== "poisson") return false;
      const o = uStart === undefined ? {} : { uStart };
      const r = beta === undefined ? glmerDeviance(sc, theta, undefined, 0) : glmerDeviance(sc, theta, beta, 1, o);
      return isAtBoundary(r.mu, r.separated);
    };
    /** Whether a minimisation ended on separated data without a minimum */
    let endless = false;
    /** θ' at the first elements of x: themselves, or the function of them of a held parameter */
    const thetaOf = (x: readonly number[]): number[] => {
      const theta = held?.at(x);
      if (theta === undefined) throw new RangeError("outside the model");
      return toScaled(theta);
    };
    /** The joint mode at θ', and the fixed effects from which it was reached where those of the starting means fail */
    const jointAt = (theta: readonly number[]): { r0: ReturnType<typeof glmerDeviance>; from?: number[] } => {
      try {
        return { r0: glmerDeviance(sc, theta, undefined, 0, { rx: true }) };
      } catch (e) {
        for (const fixed of p === 0 ? [] : (minimum?.fixed ?? []).filter((v) => v.length === n && v.every(Number.isFinite))) {
          const from = qrCoef(qr(sc.x), Array.from(fixed)).map((v) => (Number.isNaN(v) ? 0 : v));
          try {
            return { r0: glmerDeviance(sc, theta, from, 1, { rx: true }), from };
          } catch {
            // (the next)
          }
        }
        throw e;
      }
    };
    /** `from`: θ', or the coordinates of a held parameter */
    const stageOne = (from: readonly number[], f0: number): Estimate => {
      const theta0 = held === undefined ? from : thetaOf(from);
      const nFirst = from.length;

    if (nAGQ === 0) return { thetaScaled: [...theta0], betaScaled: undefined, f: f0, separatedStart: false };
      // β' = β_s + R⁻¹ z, R the Cholesky factor of R_X'R_X / φ of the joint mode at θ₀ (φ the dispersion of the aic
      // term, Σ d_i / Σ w, which sets the curvature of the deviance in β; not lme4's sigma², which includes ‖u‖²): z
      // is β' in the metric of its approximate covariance, so that one step and one tolerance suit every element,
      // whatever the scales and the correlations of the predictors (shifting x by 2000 made the intercept and the
      // slope correlated by −1 and the minimisation crawl)
      // (fromGiven: the same metric from the Laplace mode at the given fixed effects)
      const givenBeta = (startFixef === undefined || xBasis === undefined ? startFixef : xBasis.r.map((row) => row.reduce((sum, v, k) => sum + v * startFixef[k]!, 0)))?.map((b, k) => ldexp(b, xExponents[k]!));
      const { r0, from: nearBeta } = fromGiven ? { r0: glmerDeviance(sc, theta0, givenBeta, 1, { rx: true }) } : jointAt(theta0);
      const betaStart = givenBeta ?? nearBeta ?? r0.beta;
      // the mode of d₀ at θ₀ is the start of the iterations to the mode of d₁ where u = 0 is outside the family's
      // range (the identity link of the binomial: rma.glmm's RD and PR; 1.35.0, BUG-metafor-1)
      /** The start of the conditional mode where u = 0 is outside the family's range (glmerDeviance's uStart) */
      const uStart = r0.u;
      const phi = s.family.family === "binomial" || s.family.family === "poisson" ? 1 : r0.devResid / s.weights.reduce((a, b) => a + b, 0);
      // (separated data: the information along a direction in which the coefficients have no finite maximum is about 0 at
      // the joint mode, and a small step of z along it changed the linear predictor by thousands, to where the deviance
      // cannot be evaluated: the trust region shrank to 1e-10 for every coefficient, and the search ended far from the
      // maximum, at its limit of iterations. There SEPARATED_INFORMATION of X'X is added; 1.52.2)
      const information = isAtBoundary(r0.mu, r0.separated) ? withFloor(r0.rxtrx!, sc.x, s.weights, SEPARATED_INFORMATION * phi) : r0.rxtrx!;
      const rFactor = metricFactor(information, phi);
      const betaOf = (x: readonly number[]): number[] => {
        const z = Float64Array.from(x.slice(nFirst));
        backSolve(rFactor, p, z);
        return betaStart.map((b, k) => b + z[k]!);
      };
      // d₁(θ, β), or the AGQ deviance D_K(θ, β) for nAGQ = K > 1, with the gradient in z = R (β' − β_s)
      const last: LastMode = {};
      const d1 = (x: readonly number[]): { deviance: number; gradient: number[] } => {
        const first = x.slice(0, nFirst);
        const theta = held === undefined ? first : thetaOf(first);
        const o = { gradient: true, uStart, last };
        const r = nAGQ === 1 ? glmerDeviance(sc, theta, betaOf(x), 1, o) : glmerAgqDeviance(sc, theta, betaOf(x), nAGQ, o);
        const g = r.gradient!;
        const gz = Float64Array.from(g.slice(nTheta));
        forwardSolve(rFactor, p, gz);
        const gFirst = g.slice(0, nTheta);
        return { deviance: r.deviance, gradient: [...(held === undefined ? gFirst : held.gradient(first, gFirst.map((v, k) => ldexp(v, exponents.theta[k]!)))), ...gz] };
      };
      /** z = R (β' − β_s) */
      const inMetric = (b: readonly number[]): number[] => b.map((_, k) => {
        let sum = 0;
        for (let m = k; m < p; m++) sum += rFactor[k + m * p]! * (b[m]! - betaStart[m]!);
        return sum;
      });
      const start = [...from, ...new Array<number>(p).fill(0)];
      const reached = held === undefined
        ? minimiseWithRestarts({ ...problemOf(d1, nTheta + p), known: knownOne.map((v) => ({ theta: [...v.theta, ...inMetric(v.beta)], f: v.f })), endless: (x) => atBoundary(x.slice(0, nTheta), betaOf(x), uStart) }, start, blocks, { bestOnFailure: true })
        : minimiseWithRestarts({ ...problemOf(d1, nFirst + p), diagonal: start.map(() => false), columns: [] }, start, [], { bestOnFailure: true });
      const best = reached.theta;
      // (no minimum: on separated data, whose estimates are infinite, the lowest point reached is the fit, with the warning
      // of the separation; else the failure. 50 s and an error for 40 rows before 1.52.2)
      if (held === undefined && !reached.converged) {
        if (!atBoundary(best.slice(0, nTheta), betaOf(best), uStart)) throw new Error(OPTIMISATION_FAILED);
        endless = true;
      }
      if (minimum === undefined && reached.converged && !knownOne.some((v) => v.f === reached.f)) knownOne.push({ theta: best.slice(0, nTheta), beta: betaOf(best), f: reached.f });
      // the Hessian of vcov in (θ', z) from 5-point differences of the analytic gradient, then 2 [H⁻¹]_ββ' =
      // 2 R⁻¹ [H⁻¹]_zz R⁻ᵀ (the scaling of θ does not enter); in the units of β'
      const vcovHessian = (): number[][] | undefined => {
        const cols = best.map((_, j) => {
          const h = VCOV_HESSIAN_STEP * Math.max(1, Math.abs(best[j]!));
          const g = (d: number): number[] => {
            const y = best.slice();
            y[j] = best[j]! + d;
            return safely(() => d1(y))?.gradient ?? new Array<number>(best.length).fill(NaN);
          };
          const gp1 = g(h);
          const gm1 = g(-h);
          const gp2 = g(2 * h);
          const gm2 = g(-2 * h);
          return gp1.map((_, i) => (8 * (gp1[i]! - gm1[i]!) - (gp2[i]! - gm2[i]!)) / (12 * h));
        });
        const hz = cols.map((col, a) => col.map((v, b) => (v + cols[b]![a]!) / 2));
        const inverse = spdInverse(hz);
        if (inverse === undefined) return undefined;
        const rInverse = Array.from({ length: p }, (_, k) => {
          const e = new Float64Array(p);
          e[k] = 1;
          backSolve(rFactor, p, e);
          return e; // column k of R⁻¹
        });
        // R⁻¹ M R⁻ᵀ: entry (a, b) = Σ_cd R⁻¹[a, c] M[c, d] R⁻¹[b, d]
        return Array.from({ length: p }, (_, a) =>
          Array.from({ length: p }, (_, b) => {
            let sum = 0;
            for (let c = 0; c < p; c++) {
              const rac = rInverse[c]![a]!;
              if (rac === 0) continue;
              for (let d = 0; d < p; d++) sum += rac * inverse[nTheta + c]![nTheta + d]! * rInverse[d]![b]!;
            }
            return 2 * sum;
          }),
        );
      };
      // (separatedStart: whether the joint mode of d₀ at θ₀ ended on separated data, glmerDeviance's `separated`)
      return { thetaScaled: best.slice(0, nFirst), betaScaled: betaOf(best), f: reached.f, vcovHessian, uStart, separatedStart: r0.separated };
    };

    let estimate: Estimate | undefined;
    let failure: unknown;
    try {
      if (minimum?.search !== false && minimum?.held === undefined) estimate = stageOne(zero?.theta ?? thetaStart, zero?.f ?? Infinity);
    } catch (e) {
      failure = e;
    }
    // The deviance may have more than one local minimum, and θ = 1 in the units of the data is far from θ = 1 of the
    // scaled columns for a covariate of a large or a small unit: further starts, whose estimate is kept only where it is
    // clearly lower (also where the first start fails). Not for a start given by the user or for a refit
    // Nor where the criterion cannot resolve θ (the scale checks below), where another point is no estimate either
    const resolved = information >= MIN_INFORMATION && (estimate === undefined || !(information < FLAT_INFORMATION * Math.abs(estimate.f)));
    const further = minimum?.search !== false && minimum?.held === undefined && resolved && startTheta === undefined && startFixef === undefined && !refit && nonIntegerCount === undefined;
    /** Whether an estimate lies where the means reach the boundary (separated data: its deviance falls without end) */
    const separated = (e: Estimate): boolean => {
      if (e.separatedStart) return true;
      return atBoundary(e.thetaScaled, e.betaScaled, e.uStart);
    };
    // (of a point of a profile: the coefficient that is held may separate the data)
    let fallback: Estimate | undefined;
    // (the first start ended on separated data, with or without a minimum: the lowest of all the points reached is the fit)
    const withoutMinimum = estimate !== undefined && (endless || (further && separated(estimate)));
    const tryFrom = (run: () => Estimate | undefined): void => {
      try {
        const other = run();
        if (other === undefined) return;
        if (separated(other) && !withoutMinimum) {
          if (!(other.f >= (fallback?.f ?? Infinity))) fallback = other;
          return;
        }
        if (estimate === undefined || other.f < estimate.f - 1e-8 * Math.max(1, Math.abs(estimate.f))) estimate = other;
      } catch {
        // (the estimate so far stands)
      }
    };
    if (further && exponents.theta.some((v) => v !== 0)) {
      // θ' = 1, 1/2 and 2 (which minimum the first step leads to is not the same for every start near a solution);
      // d₁ is run only where d₀ ends elsewhere than before
      const seen = zero === undefined ? [] : [zero.theta];
      for (const c of [1, 1 / 2, 2]) {
        tryFrom(() => {
          const alternative = stageZero(s.theta.map((v) => v * c));
          if (seen.some((t) => alternative.theta.every((v, j) => Math.abs(v - t[j]!) <= 1e-4 * Math.max(1, Math.abs(v))))) return undefined;
          seen.push(alternative.theta);
          return stageOne(alternative.theta, alternative.f);
        });
      }
    }
    // θ = 1 on the orthogonal bases of the terms with a slope, which are the same for every origin and unit of its
    // covariate, and on the boundary 1/2 and 2 too: the lowest estimate must not depend on them (a Gamma model of 39
    // rows ended at log-likelihood -19.17 for x and at -17.81 for 12 x)
    const every = further ? slopeBases(s) : undefined;
    if (every !== undefined) {
      const boundary = estimate === undefined || estimate.thetaScaled.some((v, j) => v === 0 && s.lower[j] === 0);
      const seen = zero === undefined ? [] : [zero.theta];
      for (const c of boundary ? [1, 1 / 2, 2] : [1]) {
        tryFrom(() => {
          const alternative = stageZero(givenScaled(thetaOnBases(s, every, s.theta.map((v) => v * c), true)));
          if (seen.some((t) => alternative.theta.every((v, j) => Math.abs(v - t[j]!) <= 1e-4 * Math.max(1, Math.abs(v))))) return undefined;
          seen.push(alternative.theta);
          return stageOne(alternative.theta, alternative.f);
        });
      }
    }
    // On the boundary: d₀ (which approximates d₁) can end at 0 where d₁ has a lower minimum inside, behind a barrier,
    // so d₁ is also started inside, at θ' = 1 and 1/16 on the diagonals and with the terms exchanged
    if (further && (estimate === undefined || estimate.thetaScaled.some((v, j) => v === 0 && s.lower[j] === 0))) {
      const exchanged = estimate === undefined ? undefined : exchangedTerms(s, estimate.thetaScaled);
      for (const from of [s.theta, s.theta.map((v) => v / 16), ...(exchanged === undefined ? [] : [exchanged])]) {
        tryFrom(() => {
          if (nAGQ > 0) return stageOne(from, Infinity);
          const zeroth = stageZero(from);
          return stageOne(zeroth.theta, zeroth.f);
        });
      }
    }
    if (minimum !== undefined && held === undefined) for (const from of minimum.starts) tryFrom(() => stageOne(givenScaled(from), Infinity));
    if (minimum !== undefined) estimate ??= fallback;
    if (minimum !== undefined && held !== undefined) {
      // (the starts by the deviance at the joint mode, the cheap approximation of the one that is minimised)
      const ranked = minimum.search
        ? minimum.starts
            .map((from) => ({ from, f: safely(() => ({ deviance: jointAt(thetaOf(from)).r0.deviance, gradient: [] }))?.deviance ?? Infinity }))
            .filter((v) => v.f < Infinity)
            .sort((a, b) => a.f - b.f)
            .slice(0, VARIANCE_SEARCH)
        : minimum.starts.map((from) => ({ from }));
      for (const { from } of ranked) {
        try {
          const other = stageOne(from, Infinity);
          if (estimate === undefined || other.f < estimate.f - 1e-8 * Math.max(1, Math.abs(estimate.f))) estimate = other;
        } catch {
          // (the lowest so far stands)
        }
      }
      if (estimate !== undefined) minimum.found = { theta: estimate.thetaScaled, f: estimate.f, fixed: estimate.betaScaled === undefined ? [] : timesBeta(sc.x, estimate.betaScaled) };
      return undefined;
    }
    if (estimate === undefined) throw failure;
    if (minimum !== undefined) {
      const reached = fromScaled(estimate.thetaScaled);
      minimum.found = { theta: bases === undefined ? reached : thetaOnBases(s, bases, reached, true), f: estimate.f, fixed: estimate.betaScaled === undefined ? [] : timesBeta(sc.x, estimate.betaScaled) };
      return undefined;
    }
    const { thetaScaled, betaScaled, vcovHessian, uStart, separatedStart } = estimate;

    // the fit at the estimate (on the scaled structure; β, b and R_X'R_X back in the given units)
    const thetaBasis = fromScaled(thetaScaled).map((v) => (v === 0 ? 0 : v));
    const theta = bases === undefined ? thetaBasis : thetaOnBases(s, bases, thetaBasis, true);
    const r =
      nAGQ > 1
        ? glmerAgqDeviance(sc, thetaScaled, betaScaled!, nAGQ, { rx: true, ...(uStart === undefined ? {} : { uStart }) })
        : glmerDeviance(sc, thetaScaled, betaScaled, nAGQ === 0 ? 0 : 1, { rx: true, ...(uStart === undefined ? {} : { uStart }) });
    const betaBasis = r.beta.map((b, k) => ldexp(b, -xExponents[k]!));
    const fixef = xBasis === undefined ? betaBasis : solveUpper(xBasis.r, betaBasis);
    const bBasis = r.b.map((v, j) => ldexp(v, -exponents.z[j]!));
    const bFit = bases === undefined ? bBasis : effectsFromBases(s, bases, bBasis);
    const fam = s.family;
    const { y, weights: w } = s;
    // (the means and the linear predictor of the response as given: 2^ky μ, η + ky log 2)
    const mu = ky === 0 ? r.mu : ldexpAll(r.mu, ky);
    const eta = ky === 0 ? r.eta : r.eta.map((e) => e + ky * Math.LN2);

    const devResid = y.map((yi, i) => fam.devResid(yi, mu[i]!, w[i]!));
    const residuals = devResid.map((d, i) => {
      const v = Math.sqrt(Math.max(0, d));
      return v === 0 ? 0 : y[i]! > mu[i]! ? v : -v;
    });
    const pearsonResiduals = y.map((yi, i) => pearsonResidualOf(fam, w[i]!, yi, mu[i]!));
    const workingResiduals = y.map((yi, i) => workingResidualOf(fam, yi, eta[i]!, mu[i]!));
    const responseResiduals = y.map((yi, i) => yi - mu[i]!);
    const deviance = devResid.reduce((sum, d) => sum + Math.max(0, d), 0);
    const dispersionFamily = fam.family !== "binomial" && fam.family !== "poisson";
    const sigma = dispersionFamily ? Math.sqrt(dispersionOf(sy, r)) : 1;

    // (lme4's threshold of isSingular, 1e-4, on θ of the scaled columns: on θ in the units of the data, as lme4's, a
    // covariate of a large unit is singular at any variance; experiments/fix1492/J3/04-singular-units2.txt)
    const singular = thetaScaled.some((v, j) => s.lower[j] === 0 && v < 1e-4);
    const nParameters = nTheta + (nAGQ >= 1 ? p : 0);
    // (lme4 gives the singular message from its convergence checks, which it runs only for these sizes; the action
    // and tolerance of the control's check.conv.singular)
    const checked = n < maxN && nParameters < maxParameters;
    const messages = [...s.messages];
    const singularAt = thetaScaled.some((v, j) => s.lower[j] === 0 && v < control.singular.tol);
    if (singularAt && checked && control.singular.action === "stop") throw new Error(SINGULAR_MESSAGE);
    if (singularAt && checked && control.singular.action === "message") messages.push(SINGULAR_MESSAGE);

    const warnings = new Warnings();
    if (singularAt && checked && control.singular.action === "warning") warnings.add(SINGULAR_MESSAGE);
    for (const m of s.warnings) warnings.add(m);
    for (const m of r.warnings) warnings.add(m);
    // Separated data (a level of a factor with every response 0, say): the deviance decreases as a fixed effect goes to
    // ±Infinity, so there is no finite estimate: the minimisation ends where the deviance stops changing (before
    // 1.35.0, the probit link went on to fixed effects of −1e151 with NaN standard errors, and logit and cloglog
    // failed). A warning, as glm's (D0104; lme4 gives none and stops at a finite point with huge standard errors;
    // 1.34.1, BUG-emmixed-14)
    const boundaryMean = fam.family === "binomial" ? mu.some((m, i) => w[i]! > 0 && (m === 0 || m === 1)) : fam.family === "poisson" ? mu.some((m, i) => w[i]! > 0 && m === 0) : false;
    // (1.35.0: also where the penalised IRLS of d₀ stopped on separated data, at θ₀ or, for nAGQ = 0, at the estimate:
    // the means are then about 1e-13 from 0 or 1, not exactly)
    if (boundaryMean || fixef.some((b) => !Number.isFinite(b)) || separatedStart || r.separated) warnings.add(SEPARATION_WARNING);

    // vcov in the units of β' (then each entry times 2^(−f_a − f_b), the standard errors 2^(−f_k) times the root of the
    // diagonal: an entry may overflow where the standard error does not)
    let vcovScaled: number[][] | undefined;
    let vcovFrom: "hessian" | "RX" = "RX";
    const hessianSizes = calcDerivs === true || (calcDerivs !== false && n < maxN && nTheta + p < maxParameters);
    if (vcovHessian !== undefined && !singular && hessianSizes) {
      vcovScaled = vcovHessian();
      if (vcovScaled === undefined) warnings.add(VCOV_FALLBACK);
      else vcovFrom = "hessian";
    }
    if (vcovScaled === undefined) {
      const inverse = spdInverse(r.rxtrx!);
      vcovScaled = Array.from({ length: p }, (_, a) => Array.from({ length: p }, (_, b) => sigma * sigma * (inverse?.[a]![b]! ?? NaN)));
    }
    let vcov = vcovScaled.map((row, a) => row.map((v, b) => ldexp(v, -xExponents[a]! - xExponents[b]!)));
    const vcovBasis = vcov;
    if (xBasis !== undefined) vcov = covarianceFromBasis(xBasis.r, vcov);
    const stdError = xBasis !== undefined ? vcov.map((row, i) => Math.sqrt(row[i]!)) : vcovScaled.map((row, i) => ldexp(Math.sqrt(row[i]!), -xExponents[i]!));
    // (a standard error of 0 gives ±Infinity or NaN, as R's division does: not guarded on purpose)
    const zValue = fixef.map((b, i) => b / stdError[i]!);
    let rxtrx = r.rxtrx!.map((row, a) => row.map((v, b) => ldexp(v, xExponents[a]! + xExponents[b]!)));
    const rxtrxBasis = rxtrx;
    if (xBasis !== undefined) {
      const half = rxtrx.map((row) => row.map((_, j) => row.reduce((sum, v, k) => sum + v * xBasis.r[k]![j]!, 0)));
      rxtrx = half.map((_, i) => half[0]!.map((_v, j) => half.reduce((sum, row, k) => sum + xBasis.r[k]![i]! * row[j]!, 0)));
    }

    // the blocks T_k and the variance components (not scaled by sigma, as lme4's VarCorr for glmer), from the blocks of
    // θ' (cov = C⁻¹ T'T'ᵀ C⁻¹ with C the powers of 2 of the term's columns: no overflow of the squares of θ)
    const thetaFit = bases === undefined ? thetaScaled.map((v) => (v === 0 ? 0 : v)) : theta;
    const varCorr: LmerVarCorr[] = s.terms.map((term) => {
      const nc = term.columns.length;
      const t: number[][] = Array.from({ length: nc }, () => new Array<number>(nc).fill(0));
      let k = term.thetaOffset;
      for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) t[i]![j] = thetaFit[k++]!;
      const e = Array.from({ length: nc }, (_, i) => (bases === undefined ? exponents.z[term.zOffset + i]! : 0));
      const cov = t.map((ti) => t.map((tj) => ti.reduce((sum, v, m) => sum + v * tj[m]!, 0)));
      const sdScaled = cov.map((row, i) => Math.sqrt(row[i]!));
      const sd = sdScaled.map((v, i) => ldexp(v, -e[i]!));
      // (a column with variance 0 has the correlations 0/0 = NaN with the others, as lme4's VarCorr: not a bug)
      const corr = cov.map((row, i) => row.map((v, j) => (i === j ? 1 : v / (sdScaled[i]! * sdScaled[j]!))));
      return { group: s.groups[term.group]!.name, columns: [...term.columns], sd, corr };
    });
    const ranef: LmerRanef[] = s.groups.map((g, gi) => {
      const terms = s.terms.filter((t) => t.group === gi);
      return {
        group: g.name,
        levels: [...g.levels],
        columns: terms.flatMap((t) => t.columns),
        values: g.levels.map((_, l) =>
          terms.flatMap((t) => {
            const nc = t.columns.length;
            return t.columns.map((_, j) => bFit[t.zOffset + l * nc + j]!);
          }),
        ),
      };
    });

    // nAGQ > 1 (binomial and poisson only, G13): the AGQ deviance has no aic term, so R's logLik is relative to the
    // saturated model; here the saturated model's constant aic − Σ d_i (which does not depend on μ for these families)
    // is added back, so that logLik is the log-likelihood (G12; R's logLik differs by it)
    // (+ 0: a deviance of 0, binomial weights so small that the aic term is 0, gives logLik 0, as R prints, not −0)
    // (a response divided by 2^ky: the aic term of the response as given; the rest of the deviance does not change)
    const fitDeviance = ky === 0 ? r.deviance : r.ldL2 + r.ussq + familyAic(fam.glm, y, mu, w, s.size, r.devResid, new Warnings());
    const logLik = -(fitDeviance + (nAGQ > 1 ? r.aic - r.devResid : 0)) / 2 + 0;
    const df = p + nTheta + (dispersionFamily ? 1 : 0);
    const result: GlmerResult = {
      formula,
      family: fam.family,
      link: fam.link,
      nAGQ,
      nObs: n,
      rows: [...s.rows],
      theta,
      fixefNames: [...s.xColNames],
      fixef,
      coefTable: { estimate: [...fixef], stdError, zValue },
      vcov,
      vcovFrom,
      sigma,
      varCorr,
      ranef,
      fitted: mu,
      linearPredictor: eta,
      residuals,
      pearsonResiduals,
      workingResiduals,
      responseResiduals,
      deviance,
      logLik,
      df,
      AIC: -2 * logLik + 2 * df,
      // (the rows of weight 0 have no information: not counted, as in lmer)
      BIC: -2 * logLik + Math.log(positiveWeights(s)) * df,
      singular,
      messages,
      warnings: warnings.list,
    };
    const copyOf = <T>(v: T): T => (Array.isArray(v) || v instanceof Float64Array ? (v.slice() as T) : v);
    const given: GlmerOptions = { ...options };
    if (options.weights !== undefined) given.weights = copyOf(options.weights);
    if (options.offset !== undefined) given.offset = copyOf(options.offset);
    const snapshot = snapshotOf(data);
    attachState<GlmerInternals>(result, INTERNALS, { structure: s, data, snapshot, options: given, theta: [...theta],
      beta: [...fixef],
      rxtrx,
      ...(xBasis === undefined ? {} : { fixedBasis: { r: xBasis.r, beta: betaBasis, rxtrx: rxtrxBasis, vcov: vcovBasis } }),
      b: [...bFit],
      u: bases === undefined ? [...r.u] : sphericalEffects(s, theta, bFit),
      eta: [...eta],
      mu: [...mu],
      sigma,
    });
    return result;
  };
  let result: GlmerResult | undefined;
  try {
    result = fit();
  } catch (e) {
    // (a failure of the penalised IRLS or of the minimisation where the information is extreme: lme4's messages, or
    // "did not converge", would blame the algorithm)
    if (e instanceof Error && e.constructor === Error && !(information >= MIN_INFORMATION)) throw scaleError();
    throw e;
  }
  if (result === undefined) return undefined;
  // A term at θ = 0 where the criterion is flat to rounding in θ (θ'² Σ W z² below 1e-10 of the deviance at θ' = 1:
  // inverse.gaussian with the log link and responses of 1e200, whose optimum is near θ = 1e100) is not an estimate
  const criterion = -2 * result.logLik;
  if (result.theta.some((v, j) => v === 0 && s.lower[j] === 0) && Number.isFinite(criterion) && information < FLAT_INFORMATION * Math.abs(criterion)) {
    throw scaleError();
  }
  return result;
}

/**
 * The largest information of a column of Z about its random effect at the start, Σ_i W_i z_ij² over the rows of the
 * column (Z scaled as in the fit, so that θ' = 1 is the start of the minimisation; W the working weights at the
 * family's starting means). The Laplace criterion resolves θ' where θ'² times this is neither negligible against the
 * 1 of Λ'Z'WZΛ + I nor so large that the system loses its digits against the fixed effects (internal; exported for
 * the tests)
 */
export function startInformation(s: GlmerStructure): number {
  const fam = s.family;
  const ww = s.mustart.map((m, i) => (s.weights[i]! > 0 ? workingWeight(fam, s.weights[i]!, fam.muEta(fam.linkfun(m)), m) : 0));
  let top = 0;
  for (const col of s.z) {
    let sum = 0;
    col.rows.forEach((i, k) => (sum += ww[i]! * col.values[k]! * col.values[k]!));
    top = Math.max(top, sum);
  }
  return top;
}

/** The range of startInformation outside which a failure of the fit is reported as a matter of scale (G21) */
const MIN_INFORMATION = 2 ** -40;
const MAX_INFORMATION = 2 ** 40;
/** startInformation below this times |deviance| makes the criterion flat to rounding in θ near the start */
const FLAT_INFORMATION = 1e-10;

/** The warning of a fit whose means reached the boundary of the family's range (separated data) */
const SEPARATION_WARNING = "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)";

/** Below this smallest response (of positive weight), a Gamma fit with the log link is fitted scaled (responseExponent) */
const SMALL_GAMMA_RESPONSE = 2 ** -40;

/**
 * The power of 2 by which the response is divided for the fit: 0 except for the Gamma family with the log link and a
 * response (of positive weight) below 2^-40, where lme4's lower bound of the mean, μ ≥ 2^-52, comes into reach (a
 * response of 1e-20 makes lme4's penalised IRLS fail to converge, one of 1e-150 gives a fit with θ 0 and the slope
 * 0). That model is exactly invariant under a scaling of the response, which shifts η by its log (the working weights
 * w μ'² / V are w, the deviance residuals and the dispersion do not change): the response is brought to the middle
 * of its range on the scale of powers of 2, and the fit is the same as the response's as given, without the bound
 */
function responseExponent(s: GlmerStructure): number {
  if (s.family.family !== "Gamma" || s.family.link !== "log") return 0;
  let low = Infinity;
  let high = 0;
  s.y.forEach((v, i) => {
    if (!(s.weights[i]! > 0) || !(v > 0)) return;
    low = Math.min(low, v);
    high = Math.max(high, v);
  });
  if (!(low < SMALL_GAMMA_RESPONSE)) return 0;
  return Math.floor((Math.floor(Math.log2(low)) + Math.floor(Math.log2(high))) / 2);
}

/**
 * (Σ w (y − μ)² / V(μ) + ‖u‖²) / n at an evaluation: σ² of lme4's sigma for the families with a dispersion. n is the
 * number of rows of positive weight, as lmer's; lme4 counts those of weight 0 too, so that its sigma changes when such
 * rows are added (experiments/fix1492/J3/02-glmer-gamma.txt).
 */
function dispersionOf(s: GlmerStructure, r: GlmerDeviance): number {
  let sum = r.ussq;
  s.y.forEach((yi, i) => {
    const mu = r.mu[i]!;
    const v = s.family.variance(mu);
    const term = (s.weights[i]! * (yi - mu) ** 2) / v;
    // (the square of the Pearson residual where V or the square is out of range: a Gamma mean of 1e200)
    sum += Number.isFinite(term) && Math.abs(v) >= 2 ** -1022 && v < Infinity ? term : pearsonResidualOf(s.family, s.weights[i]!, yi, mu) ** 2;
  });
  return sum / positiveWeights(s);
}

/** The spherical random effects u of b = Λ_θ u (0 where a diagonal element of θ is 0; the start of the penalised IRLS) */
function sphericalEffects(s: GlmerStructure, theta: readonly number[], b: readonly number[]): number[] {
  const u = b.slice();
  for (const t of s.terms) {
    const nc = t.columns.length;
    for (let l = 0; l < t.nLevels; l++) {
      const at = t.zOffset + l * nc;
      let k = t.thetaOffset;
      for (let j = 0; j < nc; j++) {
        const d = theta[k++]!;
        u[at + j] = d === 0 ? 0 : u[at + j]! / d;
        for (let i = j + 1; i < nc; i++) u[at + i]! -= theta[k++]! * u[at + j]!;
      }
    }
  }
  return u;
}

/** Whether a start's theta is one for the structure (its errors are given after the initial PIRLS) */
const isThetaOf = (theta: unknown, s: GlmerStructure): theta is readonly number[] =>
  (Array.isArray(theta) || theta instanceof Float64Array) && theta.length === s.theta.length && Array.prototype.every.call(theta, (v: unknown, j: number) => typeof v === "number" && Number.isFinite(v) && !(s.lower[j] === 0 && v < 0));

/** The number of rows of positive prior weight */
const positiveWeights = (s: GlmerStructure): number => s.weights.reduce((c, w) => c + (w > 0 ? 1 : 0), 0);
