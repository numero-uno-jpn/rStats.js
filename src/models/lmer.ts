// Linear mixed models fitted by REML or maximum likelihood (lme4's lmer): the estimate of θ that minimises the
// profiled REML criterion or ML deviance, and the fit's results at it (fixed effects and their covariance, σ, the
// variance components, the conditional modes of the random effects, fitted values, log-likelihood and information
// criteria).
//
// Written for rStats.js (no ported code) from oracle/lmer-behaviour.md (stage 1c, "The fit and its results") and
// D. Bates, M. Mächler, B. Bolker, S. Walker (2015), "Fitting Linear Mixed-Effects Models Using lme4", Journal of
// Statistical Software 67(1). The structure comes from src/models/mixedStructure.ts and the criterion with its
// analytic gradient from src/models/mixedDeviance.ts. The minimiser described below is in src/models/mixedMinimiser.ts
// (shared with glmer).
//
// The criterion does not change when a column of a block T_k changes sign (Λ_θ → Λ_θ D with D = diag(±1) per level,
// matched by u → D u), so the bounds θ_jj ≥ 0 on the diagonal elements only choose one of equivalent parameter
// vectors. They are therefore not enforced during the minimisation: θ is minimised without bounds and, at the end,
// each column whose diagonal element is negative changes sign. This removes the difficulties of the bounds: the
// last diagonal element of a block is alone in its column, so the criterion is even in it, and 0 is a stationary
// point that may be a minimum (the optimum on the boundary) or a maximum along it (the optimum just inside, with a
// concave region between); a method that enforces the bound stops at 0 in both cases (its projected gradient is
// exactly 0, and L-BFGS-B's first step from θ = 1 lands exactly there in a one-element problem). And a leading
// diagonal element at 0 with a positive derivative satisfies the bound's optimality conditions without being a
// minimum of the model: with the elements below it changed in sign (the same model), the derivative is negative.
//
// The minimisation is a trust-region Newton method (θ has few elements): at each iteration the Hessian on the free
// elements from central differences of the analytic gradient (step 1e-4 |θ_j|, at least 1e-6 max(1, max |θ|)), its
// eigen-decomposition (Jacobi rotations), and the step that minimises the quadratic model within the region: the
// Newton step when the Hessian is positive definite and the step fits, otherwise a step on the boundary of the region
// that follows negative curvature where there is some, so that concave regions and stationary points that are not
// minima are left. The region starts at 0.25 max(1, max |θ|), so that the search stays local (as lme4's does) when
// the criterion has several minima. A step is accepted when the actual reduction is at least 0.1 of the predicted one;
// where the values of the criterion are equal to rounding (it can be that flat near 0), the actual reduction is taken
// from the gradients by the trapezoid rule. Eigenvalues below 1e-6 of the largest count as 0 (flat to the accuracy of
// the Hessian, as along a set of equivalent minimisers). Convergence: a Newton step below 1e-13 max(1, max |θ|), or
// steps at rounding level that stop decreasing (with a fresh Hessian), with the gradient below 1e-9 max(1, |criterion|).
// The Hessian is used again in the next iteration after a Newton step that was accepted with an actual reduction
// within 0.75 to 1/0.75 of the predicted one and at most half the previous Newton step: the model is still good there,
// and its 2m evaluations of the gradient are saved while the convergence stays fast.
//
// A criterion flat in every free element, to the accuracy of the gradient and of the Hessian (the gradient below
// 64 eps max(1, |criterion|), the Hessian's eigenvalues below that over its smallest difference step), is converged
// there: the elements on which it does not depend stay where they are (1.35.0; a Hessian of rounding noise otherwise
// had steps along its noise until the limit of iterations).
//
// At convergence, diagonal elements below 1e-4 max(1, max |θ|) are set to exactly 0 and held there while the others
// converge again; an element held at 0 is released if the derivative there is not 0 (to rounding), or if the Hessian
// of all the elements has a direction of negative curvature that moves it (then θ is moved a little along it).
// lme4's own optimiser (and its convergence warnings) are not reproduced: the result is the exact minimiser, which
// lme4 approaches to its tolerances.
//
// The criterion can have several local minima (crossed terms without a fixed intercept, for example, where one term
// can take the place of the missing intercept). So the local minimum θ* reached from the initial θ is compared with
// the boundary points of whole terms (oracle/report-0.14.0-behaviour.md, section 1): for each term whose block is not
// entirely 0 in θ*, the local minimum started at θ* with that term removed (its whole block set to 0) and held at 0.
// If the lowest of these is lower than θ*'s criterion by more than 1e-8 max(1, |criterion|), the minimisation starts
// again from it with every element free, and the comparison is repeated; otherwise θ* is the estimate (at most 50
// restarts). Only whole terms are removed, one at a time.
//
// The penalised least-squares problem is linear in y: y − X β₀ for any β₀ gives the same criterion, residuals,
// random effects and derivatives, and β̂ − β₀. So the fit works with y − X β₀, β₀ the least-squares coefficients of y
// on X, and adds β₀ back to the fixed effects: with a response of large mean, the rounding error of the fixed effects
// from the normal equations would otherwise be large next to the residuals, and the criterion noisy. If y − X β₀ is
// 0 (to 1e-12 max |y|), the criterion is −∞ for every θ and there is no estimate: an error.

// generated: na-normalize.mjs (import)
import { naOptions } from "../internal/missing.js";
import { ldexp, ldexpAll } from "../internal/summary.js";
import { qr, qrCoef, qrQy } from "../linalg/qr.js";
import { profiledDeviance } from "./mixedDeviance.js";
import type { DataFrame } from "./modelFrame.js";
import type { ContrastName } from "./modelMatrix.js";
import { mixedModelStructure, type MixedModelStructure } from "./mixedStructure.js";
import { LMER_SETTINGS, minimiseWithRestarts, type MinimiserProblem } from "./mixedMinimiser.js";
import { reported } from "../internal/warnings.js";
import { attachState, stateOf } from "../internal/fitState.js";
import { type NaActionOptions, type NaActionResult, withNaAction } from "./naAction.js";
import { withoutNaAction } from "./naAction.js";
import type { LevelsOption } from "../internal/levels.js";
import { formulaMissing } from "./naFail.js";
import { parseFormula } from "./formula.js";
import { withSubset, type MixedSubset } from "./mixedSubset.js";
import { controlSettings, type MixedControl } from "./mixedControl.js";
import { rowValues } from "./glmerStructure.js";
import { lowerScalarTheta, lowerSubmodelStarts } from "./mixedGlobal.js";
import { columnBasis, effectsFromBases, farOriginBases, onBases, slopeBases, solveUpper, thetaOnBases } from "./mixedBasis.js";
import { withGroups } from "../internal/dataUsage.js";
// Generated by `node scripts/option-keys.mjs --write` from the option types; do not edit (begin)
import { checkOptions, nestedOptions, notOptions } from "../internal/checkOptions.js";
const LMER_KEYS = /* @__PURE__ */ new Set([
  "REML", "contrasts", "levels", "weights", "offset", "subset", "control", "start", "naAction",
]);
const LMER_CONTROL_KEYS = /* @__PURE__ */ new Set([
  "optimizer", "restart_edge", "boundary.tol", "calc.derivs", "use.last.params", "sparseX", "standardize.X",
  "autoscale", "check.nobs.vs.rankZ", "check.nobs.vs.nlev", "check.nlev.gtreq.5", "check.nlev.gtr.1",
  "check.nobs.vs.nRE", "check.rankX", "check.scaleX", "check.formula.LHS", "check.conv.nobsmax", "check.conv.nparmax",
  "check.conv.grad", "check.conv.hess", "check.conv.singular", "optCtrl", "mod.type", "tolPwrss", "compDev",
  "nAGQ0initStep", "check.response.not.const",
]);
const LMER_CONTROL_CHECK_CONV_SINGULAR_KEYS = ["action", "tol"] as const;
const LMER_START_KEYS = ["theta"] as const;
// Generated by `node scripts/option-keys.mjs --write` (end)

/**
 * A contrast of a factor of lmer's fixed effects: R's `contr.treatment`, `contr.sum`, `contr.helmert` or `contr.poly`
 * (orthogonal polynomials in the level scores 1, 2, ..., columns `.L`, `.Q`, `.C`, `^4`, ...).
 *
 * @category Mixed models
 */
export type LmerContrastName = ContrastName | "contr.poly";

/**
 * Options of {@link lmer}. Only the keys below are accepted: R's `na.action` (see `naAction`), `verbose` and
 * `devFunOnly` give the Error `lmer: argument '<key>' is not supported`, any other key a RangeError (a key whose value
 * is `undefined` included).
 *
 * @category Mixed models
 */
export interface LmerOptions extends NaActionOptions {
  /**
   * Whether to minimise the REML criterion (default `true`) or the ML deviance (`false`). As in R's conditions, a
   * number is `false` for 0 and `true` otherwise; `null` and other values (the strings `"TRUE"`, `"FALSE"` included)
   * are TypeErrors. The result's `REML` is the boolean.
   */
  REML?: boolean;
  /**
   * A contrast per factor of the fixed-effects part: `"contr.treatment"` (default), `"contr.sum"`, `"contr.helmert"` or
   * `"contr.poly"` (see {@link LmerContrastName}); the random-effects terms always use treatment contrasts. A name that
   * is not a variable of the fixed-effects part (a grouping variable alone included) gives the warning
   * `variable 'B' is absent, its contrast will be ignored`.
   */
  contrasts?: Record<string, LmerContrastName>;
  /** The order of the levels of a factor (`{ A: ["c", "a", "b"] }`), as `factor(x, levels = ...)` in R. */
  levels?: LevelsOption;
  /**
   * Prior weights, as lme4's `weights`: the residual variance of row i is σ² / w_i. One number per row of `data`
   * (`null` or NaN is missing: the row is dropped), or the name of a numeric column. Weights must be finite and at
   * least 0; a row of weight 0 carries no information and is left out of the likelihood (its fitted value and
   * residual are still given; lme4 counts it, so that its log-likelihood is -Infinity: D1567).
   */
  weights?: readonly (number | null)[] | Float64Array | string;
  /**
   * An offset added to the linear predictor, as lme4's `offset`: one number per row of `data` (`null` or NaN is
   * missing), or the name of a numeric column. `offset()` terms of the formula add to it.
   */
  offset?: readonly (number | null)[] | Float64Array | string;
  /**
   * The rows of `data` to use, as lme4's `subset`: one boolean per row, or 0-based row indices (see {@link MixedSubset}).
   * The fit is that of the data restricted to those rows; its `rows`, `naAction` and per-row outputs are relative to
   * the restricted data.
   */
  subset?: MixedSubset;
  /**
   * lme4's lmerControl() as an object, with R's names (see {@link MixedControl}): its checking options and the
   * singular-fit check change what the fit stops on, warns or tells about; the options of lme4's optimiser are
   * accepted and change nothing (the estimate is the exact optimum).
   */
  control?: MixedControl;
  /**
   * The starting θ, as lme4's `start` (`{ theta: [...] }` or the vector itself): one value per element of θ (the
   * result's `theta` has the layout). The minimisation starts there; the estimate is the same unless the criterion has
   * several local minima.
   */
  start?: readonly number[] | { theta?: readonly number[] };
}

/**
 * The variance and correlation parameters of a random-effects term in a {@link LmerResult}: one entry of R's
 * `VarCorr()`.
 *
 * @category Mixed models
 */
export interface LmerVarCorr {
  /** The grouping factor's name, such as `"Subject"` or `"cask:batch"`. */
  group: string;
  /** The names of the term's columns, such as `["(Intercept)", "Days"]`. */
  columns: string[];
  /** The standard deviations of the random effects, one per column. */
  sd: number[];
  /** Their correlation matrix (array of rows; 1 on the diagonal). */
  corr: number[][];
}

/**
 * The conditional modes of the random effects of a grouping factor in a {@link LmerResult}: one entry of R's
 * `ranef()`.
 *
 * @category Mixed models
 */
export interface LmerRanef {
  /** The grouping factor's name. */
  group: string;
  /** Its levels (the rows of `values`). */
  levels: string[];
  /** The columns of all the terms of this grouping factor, in term order. */
  columns: string[];
  /** One array per level, one value per column. */
  values: number[][];
}

/**
 * Result of {@link lmer}: the fit of a linear mixed model and the quantities of R's methods for it.
 *
 * @category Mixed models
 */
export interface LmerResult extends NaActionResult {
  /** The formula. */
  formula: string;
  /** Whether the REML criterion was minimised (otherwise the ML deviance). */
  REML: boolean;
  /** Number of rows used (rows of prior weight 0 not counted). */
  nObs: number;
  /**
   * 0-based indices of the rows of `data` used (rows with a missing value in a variable of the formula dropped; rows of
   * weight 0 kept). With `subset`, of the rows of the restricted data.
   */
  rows: number[];
  /** The estimate of the covariance parameters θ (R's `getME(fit, "theta")`): the lower triangles of the relative covariance factors, by term, column-major. */
  theta: number[];
  /** Names of the columns of the fixed-effects model matrix (aliased columns dropped). */
  fixefNames: string[];
  /** The fixed effects β̂ (R's `fixef()`). */
  fixef: number[];
  /** The coefficient table of the fixed effects (R's `coef(summary(fit))`). */
  coefTable: {
    /** Estimates (R's `Estimate`). */
    estimate: number[];
    /** Standard errors (R's `Std. Error`). */
    stdError: number[];
    /** t statistics (R's `t value`). */
    tValue: number[];
  };
  /** The covariance matrix of the fixed effects (R's `vcov()`), array of rows. */
  vcov: number[][];
  /** The residual standard deviation (R's `sigma()`). */
  sigma: number;
  /** The variance components, one entry per random-effects term (R's `VarCorr()`). */
  varCorr: LmerVarCorr[];
  /** The conditional modes of the random effects, one entry per grouping factor (R's `ranef()`). */
  ranef: LmerRanef[];
  /** Fitted values Xβ̂ + Zb̂ (plus the offset), one per row used (R's `fitted()`). */
  fitted: number[];
  /** Residuals y − fitted (R's `residuals()`, the response residuals also for a weighted fit). */
  residuals: number[];
  /** The log-likelihood, or the REML log-likelihood for a REML fit (R's `logLik()`). */
  logLik: number;
  /** Degrees of freedom of the log-likelihood: the numbers of fixed effects and of θ, plus 1 (for σ). */
  df: number;
  /** Akaike's information criterion (R's `AIC()`). */
  AIC: number;
  /** Schwarz's Bayesian information criterion (R's `BIC()`). */
  BIC: number;
  /** The ML deviance at the estimates, for either kind of fit (R's `deviance(fit, REML = FALSE)`). */
  deviance: number;
  /** The REML criterion at the estimates, for either kind of fit (R's `REMLcrit()`). */
  REMLcrit: number;
  /**
   * Whether the fit is singular: a diagonal element of a relative covariance factor below 1e-4 (R's `isSingular()`; on the
   * random-effects columns divided by powers of 2 near their size, so that it does not depend on their units). */
  singular: boolean;
  /** R's messages (a rank-deficient fixed-effects matrix, a singular fit). */
  messages: string[];
  /** R's warnings (predictors on very different scales). */
  warnings: string[];
}

/**
 * The response is fitted exactly by the fixed effects when its least-squares residuals are below this × max |y|: a
 * few times the rounding error of the residuals, so that a response with a large mean and a small spread (around
 * 1e12 with residuals of 0.1, say) is not taken for an exact fit. (64 eps rejected 1e16 plus values 0 to 180, whose
 * residuals of about 90 are 40 ulps; issue #12)
 */
const EXACT_FIT = 16 * Number.EPSILON;
/** Below this × max |y − Xβ₀|, a residual standard deviation is the rounding of the residuals of an exact fit */
const EXACT_RESIDUALS = 1e-10;
const EXACT_FIT_ERROR =
  "lmer: the response is fitted exactly by the fixed effects (a constant response, for example), so the residual variance is 0";

/** A column of X whose part outside the columns before it is below this times its norm: the fit is on an orthogonal basis */
const FAR_FIXED = 1e-4;

const OPTIMISATION_FAILED = "lmer: the minimisation of the criterion over theta did not converge";
const UNBOUNDED_ERROR =
  "lmer: the criterion decreases without bound as theta grows (the response is fitted exactly by the fixed and random effects, so the residual variance tends to 0)";
const Z_SCALE_ERROR =
  "lmer: the estimate of theta overflows in the units of the data (a column of a random-effects term is beyond 2^±500 in size, and theta is minimised on it rescaled): rescale that predictor";

/**
 * The columns of the blocks T_k as lists of θ indices, the diagonal element first: changing the sign of a column
 * leaves the criterion unchanged (Λ_θ → Λ_θ D with D = diag(±1) per level, matched by u → D u)
 */
export function columnsOfTheta(s: MixedModelStructure): number[][] {
  const out: number[][] = [];
  for (const t of s.terms) {
    const nc = t.columns.length;
    let k = t.thetaOffset;
    for (let c = 0; c < nc; c++) {
      const column: number[] = [];
      for (let i = c; i < nc; i++) column.push(k++);
      out.push(column);
    }
  }
  return out;
}

/**
 * The criterion (REML criterion or ML deviance) and its gradient with respect to θ at `theta`. Internal: the fit uses
 * the sparse {@link profiledDeviance}; the regression test injects the dense reference implementation.
 */
export type MixedCriterion = (s: MixedModelStructure, theta: readonly number[], reml: boolean) => { f: number; g: number[] };

/** The criterion and its gradient from the sparse {@link profiledDeviance} */
const sparseCriterion: MixedCriterion = (s, theta, reml) => {
  const r = profiledDeviance(s, theta, reml, { gradient: true });
  return { f: r.deviance, g: r.gradient! };
};

/** The same with the gradient from û where θ is large ({@link ProfiledDevianceOptions.exactAtLargeTheta}) */
const exactCriterion: MixedCriterion = (s, theta, reml) => {
  const r = profiledDeviance(s, theta, reml, { gradient: true, exactAtLargeTheta: true });
  return { f: r.deviance, g: r.gradient! };
};

/** The minimisation problem of lmer's criterion over θ (src/models/mixedMinimiser.ts) */
function lmerProblem(s: MixedModelStructure, reml: boolean, criterion: MixedCriterion): MinimiserProblem {
  // (at the large θ of exactCriterion the steps stop at the rounding of the sums of its other terms)
  return {
    evaluate: (theta) => criterion(s, theta, reml),
    diagonal: s.lower.map((b) => b === 0),
    columns: columnsOfTheta(s),
    settings: criterion === exactCriterion ? { ...LMER_SETTINGS, stepTolerance: 1e-11 } : LMER_SETTINGS,
    rejectNonFinite: false,
    failure: OPTIMISATION_FAILED,
  };
}

/**
 * The estimate of θ: the local minimum reached from the initial θ, then compared with the local minima reached from
 * its boundary points with one whole term removed (see the header); a clearly better one is the start of a new local
 * minimisation, until none is.
 */
/**
 * The exponent e_k of 2 of each element of θ (internal; issue #11): that of the largest |value| of the column of Z of
 * its row in the term (over the levels). With the columns of Z divided by c_i = 2^e_i, Λ' = C Λ: θ'_k = c_i θ_k, the
 * blocks stay lower triangular with the same signs, and the model (and its criterion) is the same
 */
export function thetaColumnExponents(s: MixedModelStructure): { theta: number[]; z: number[] } {
  const theta = new Array<number>(s.theta.length).fill(0);
  const z = new Array<number>(s.z.length).fill(0);
  for (const t of s.terms) {
    const nc = t.columns.length;
    const levels = s.groups[t.group]!.levels.length;
    const e = Array.from({ length: nc }, (_, i) => {
      let top = 0;
      for (let l = 0; l < levels; l++) for (const v of s.z[t.zOffset + l * nc + i]!.values) top = Math.max(top, Math.abs(v));
      return top > 0 && Number.isFinite(top) ? Math.floor(Math.log2(top)) : 0;
    });
    for (let l = 0; l < levels; l++) for (let i = 0; i < nc; i++) z[t.zOffset + l * nc + i] = e[i]!;
    let k = t.thetaOffset;
    for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) theta[k++] = e[i]!;
  }
  return { theta, z };
}

/** The structure with the columns of Z divided by 2^e (thetaColumnExponents): both Z and the terms' left-hand side
 * matrices, from which the criterion forms its products */
function zColumnsScaled(s: MixedModelStructure, e: { z: number[] }): MixedModelStructure {
  return {
    ...s,
    z: s.z.map((col, j) => ({ rows: col.rows, values: col.values.map((v) => ldexp(v, -e.z[j]!)) })),
    terms: s.terms.map((t) => ({ ...t, matrix: t.matrix.map((row) => row.map((v, i) => ldexp(v, -e.z[t.zOffset + i]!))) })),
  };
}

/**
 * Further starts where a minimiser lies on the boundary, as multiples of the initial θ (1 on the diagonals) of Z with
 * scaled columns: a minimum far from 0 may sit behind the boundary's local one (5 rows with a group sd 26 times the
 * residual sd ended at θ = 0)
 */
const BOUNDARY_START = 32;

/**
 * A further start is not taken where an element of θ (on the scaled columns) ends beyond this: there the residual
 * variance goes to 0 on a plateau of the criterion (a nearly saturated fit: deviance 7.52 at any θ of some hundreds or
 * more, sigma 0.0002, below the minimum 8.02 that lme4 reports), where no point is a useful estimate
 */
const FURTHER_LIMIT = 100;
/**
 * ... unless the criterion rises by more than this from there to θ times 8, a residual standard deviation 8 times
 * smaller: a minimum with a residual variance, whose θ is large by the data (y ~ x + (x | g) with x up to 1000 and
 * slopes that vary by 0.3 has θ 366 on the scaled column). On the plateau the criterion changes by 1e-4 or less, at
 * such a minimum by 5 or more (9000 random small fits, experiments/fix1492/J3/log.md)
 */
const PLATEAU_RISE = 1;

/** The further start where a column of Z is rescaled: within a factor of 2 of lme4's θ = 1 for a column up to 16 */
const RESCALED_START = 8;

/** Whether a diagonal element of θ is 0 */
function onBoundary(s: MixedModelStructure, theta: readonly number[]): boolean {
  return theta.some((v, j) => v === 0 && s.lower[j] === 0);
}

/**
 * The start with the terms exchanged: those removed at `theta` (block all 0) at their initial values, the others at 0.
 * Undefined unless some terms are removed and some are not. The restarts only remove a term from a minimum, so they
 * never leave one where another term is 0.
 */
export function exchangedTerms(s: MixedModelStructure, theta: readonly number[]): number[] | undefined {
  const out = s.theta.slice();
  let removed = 0;
  for (const t of s.terms) {
    const nc = t.columns.length;
    const block = Array.from({ length: (nc * (nc + 1)) / 2 }, (_, i) => t.thetaOffset + i);
    if (block.every((j) => theta[j] === 0)) removed++;
    else for (const j of block) out[j] = 0;
  }
  return removed > 0 && removed < s.terms.length ? out : undefined;
}

/**
 * Further starts for a model with nearly as many parameters as rows, whose criterion has several minima: one term large
 * (its columns correlated by 1 or -1, or alone), the others as in the usual start. For the orthogonal bases of the terms,
 * where they are the same for every origin and unit of a covariate
 */
function startsOfTerms(s: MixedModelStructure): number[][] {
  return s.terms.flatMap((_, large) =>
    [[100, 1], [100, -1], [30, 0]].map(([size, r]) => {
      const out = s.theta.slice();
      s.terms.forEach((t, k) => {
        const nc = t.columns.length, a = k === large ? size! : 1;
        let i = t.thetaOffset;
        for (let j = 0; j < nc; j++) for (let row = j; row < nc; row++) out[i++] = row > j ? a * r! : j === 0 || r === 0 ? a : a / 10;
      });
      return out;
    }));
}

/**
 * The minimiser over θ, computed on Z with its columns divided by powers of 2 (thetaColumnExponents) and returned in
 * the units of the given Z (`theta`; `scaled` on the scaled columns): a column of x times 1e6 (or 1e-5) made θ of the slope 1e-6 (1e5) and the minimisation, whose
 * steps and tolerances do not tell the elements apart, failed (issue #11; lme4 stops elsewhere with a warning).
 *
 * The criterion may have more than one local minimum, so further starts are tried and their result is kept only where
 * it is clearly lower: with rescaled columns, θ = 1 in the units of the data (lme4's start) and {@link RESCALED_START};
 * on the boundary, {@link BOUNDARY_START} and the terms exchanged. A `start` of the user is taken as it is, with θ = 1
 * in the scaled units replaced by it. `moreStarts`: further ones, in the units of the scaled columns.
 * `submodels`: whether the models with one column as the only random effect are searched for a lower criterion.
 */
function minimiseCriterionScaled(s: MixedModelStructure, reml: boolean, criterion: MixedCriterion, extraStart?: readonly number[], userStart = false, moreStarts: readonly (readonly number[])[] = [], submodels = !userStart): { theta: number[]; scaled: number[] } {
  const e = thetaColumnExponents(s);
  const rescaled = e.z.some((v) => v !== 0);
  const scaled = rescaled ? zColumnsScaled(s, e) : s;
  // (a start given in the units of the data: the same point on Z rescaled, θ' = 2^e θ)
  const toScaled = (theta: readonly number[]): number[] => theta.map((v, k) => ldexp(v, e.theta[k]!));
  const from = (start?: readonly number[]) => (): { theta: number[]; f: number } => minimiseCriterion(scaled, reml, criterion, start);
  const own = userStart ? toScaled(s.theta) : undefined;
  // (one scalar random effect: whether the minimum found is the global one is proved, src/models/mixedGlobal.ts)
  const scalar = !userStart && s.theta.length === 1;
  let best: { theta: number[]; f: number };
  /** The first minimisation, by the gradient for large θ where the usual one fails */
  const first = (): { theta: number[]; f: number } => {
    try {
      return from(own)();
    } catch (err) {
      // (a group standard deviation some hundred times the residual one: again with the gradient that keeps its digits
      // there, see exactAtLargeTheta. The fits that converge without it are unchanged)
      if (criterion !== sparseCriterion || (err as Error).message !== OPTIMISATION_FAILED) throw err;
      const found = minimiseCriterion(scaled, reml, exactCriterion, own);
      // (not where that gradient only leads further along a criterion that falls without bound or to a limit)
      if (!(criterion(scaled, found.theta.map((v) => 8 * v), reml).f > found.f + PLATEAU_RISE)) throw err;
      // (nor down to where the residuals are the rounding of an exact fit)
      const size = scaled.y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      if (!(Math.sqrt(profiledDeviance(scaled, found.theta, reml).prss / scaled.y.length) > EXACT_RESIDUALS * size)) throw err;
      return found;
    }
  };
  try {
    best = first();
  } catch (err) {
    // (another start may reach a minimum: not one far along a criterion that falls to a limit)
    const lowest = scalar ? lowerScalarTheta(scaled, reml) : undefined;
    const others = [...moreStarts, ...(lowest === undefined ? [] : [[lowest]])].flatMap((start) => {
      try {
        const other = from(start)();
        return other.theta.every((v) => Math.abs(v) <= FURTHER_LIMIT) || criterion(scaled, other.theta.map((v) => 8 * v), reml).f - other.f > PLATEAU_RISE ? [other] : [];
      } catch {
        return [];
      }
    });
    if (others.length === 0) throw err;
    best = others.reduce((a, b) => (b.f < a.f ? b : a));
  }
  /** A further start: its result kept where clearly lower and not on the plateau of a large θ (FURTHER_LIMIT, PLATEAU_RISE) */
  const further = (start: readonly number[]): void => {
    best = fromExtraStart(best, () => {
      const other = from(start)();
      if (other.f >= best.f || other.theta.every((v) => Math.abs(v) <= FURTHER_LIMIT)) return other;
      const beyond = criterion(scaled, other.theta.map((v) => 8 * v), reml).f;
      return beyond - other.f > PLATEAU_RISE ? other : best;
    });
  };
  if (rescaled) {
    further(toScaled(s.theta));
    if (!userStart) further(s.theta.map((v) => v * RESCALED_START));
  }
  if (!userStart && onBoundary(s, best.theta)) {
    further(s.theta.map((v) => v * BOUNDARY_START));
    const exchanged = exchangedTerms(s, best.theta);
    if (exchanged !== undefined) further(exchanged);
  }
  for (const start of moreStarts) further(start);
  if (extraStart !== undefined) best = fromExtraStart(best, from(toScaled(extraStart)));
  if (scalar) {
    const lower = lowerScalarTheta(scaled, reml, { theta: best.theta[0]! });
    if (lower !== undefined) further([lower]);
  } else if (submodels) {
    for (const start of lowerSubmodelStarts(scaled, reml, best.f)) further(start);
  }
  return { theta: best.theta.map((v, k) => ldexp(v, -e.theta[k]!)), scaled: best.theta };
}

/** The starting θ of lmer's `start` (lme4's: a vector, or a list with theta only), checked; undefined without one */
function startTheta(start: unknown, k: number): number[] | undefined {
  if (start === undefined) return undefined;
  let theta: unknown = start;
  if (typeof start === "object" && start !== null && !Array.isArray(start) && !(start instanceof Float64Array)) {
    const bad = Object.keys(start).find((key) => key !== "theta");
    // (R: "'start' has invalid names "fixef"": lmer's fixed effects are profiled out, not started)
    if (bad !== undefined) throw new RangeError(`'start' has invalid names "${bad}"`);
    theta = (start as { theta?: unknown }).theta;
    if (theta === undefined) return undefined;
  }
  if (!Array.isArray(theta) && !(theta instanceof Float64Array)) throw new TypeError("start must be an array of numbers or { theta: [...] }");
  const values = Array.from(theta as ArrayLike<unknown>, (v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new TypeError("start.theta must be an array of finite numbers");
    return v;
  });
  if (values.length !== k) throw new RangeError(`start.theta must have ${k} value${k === 1 ? "" : "s"} (one per element of theta), not ${values.length}`);
  return values;
}

/**
 * The minimisation from a further start (internal: confintLmer's ML refit of a REML fit starts there from the REML
 * estimate too, 1.35.1 P3j): kept where its criterion is clearly lower than the first one's, as the restarts above; a
 * failure there leaves the first
 */
function fromExtraStart(first: { theta: number[]; f: number }, other: () => { theta: number[]; f: number }): { theta: number[]; f: number } {
  try {
    const o = other();
    return o.f < first.f - 1e-8 * Math.max(1, Math.abs(first.f)) ? o : first;
  } catch {
    return first;
  }
}

function minimiseCriterion(s: MixedModelStructure, reml: boolean, criterion: MixedCriterion, start?: readonly number[]): { theta: number[]; f: number } {
  /** The θ indices of each term's block (its whole lower triangle) */
  const blocks = s.terms.map((t) => {
    const nc = t.columns.length;
    return Array.from({ length: (nc * (nc + 1)) / 2 }, (_, i) => t.thetaOffset + i);
  });
  return minimiseWithRestarts(lmerProblem(s, reml, criterion), start ?? s.theta, blocks);
}

/**
 * The first option check of lmer and of lmerTest's functions (internal; oracle/report-0.14.0-behaviour.md, section
 * 3): `options` must be an object when given (not null, not an array), and none of its own keys, in order, among those
 * of R that are not supported (the first gives an Error naming it). A key whose value is `undefined` counts as given.
 * The unknown keys are checked after it (a RangeError of checkOptions, generated by scripts/option-keys.mjs, which
 * keeps a first statement calling this function before its checks).
 */
export function checkLmerOptions(fn: string, options: unknown, unsupported: readonly string[]): void {
  if (options === undefined) return;
  if (typeof options !== "object" || options === null || Array.isArray(options)) throw new TypeError("options must be an object");
  const notSupported = Object.keys(options).find((k) => unsupported.includes(k));
  if (notSupported !== undefined) throw new Error(`${fn}: argument '${notSupported}' is not supported`);
}

/**
 * A logical option as R's conditions take it (internal): `undefined` gives the default, a boolean itself, a number
 * other than NaN `false` for 0 and `true` otherwise; `null` and anything else are TypeErrors.
 */
export function logicalOption(value: unknown, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && !Number.isNaN(value)) return value !== 0;
  if (value === null) throw new TypeError("argument is of length zero");
  throw new TypeError("argument is not interpretable as logical");
}

const LMER_UNSUPPORTED = ["na.action", "verbose", "devFunOnly"];

/**
 * Fit a linear mixed model by REML (default) or maximum likelihood. Equivalent to `lme4::lmer()` in R. With the
 * quantities of its methods: `fixef()`, `coef(summary())` (without p-values), `vcov()`, `sigma()`, `VarCorr()`,
 * `ranef()`, `fitted()`, `residuals()`, `logLik()`, `AIC()`, `BIC()`, `deviance()`, `REMLcrit()` and `isSingular()`.
 *
 * The formula has random-effects terms `(lhs | group)` (correlated effects of the columns of `lhs` within each level
 * of `group`) or `(lhs || group)` (uncorrelated); `group` may be `a:b` (the combinations), `a/b` (nested: `b:a` and
 * `a`) and so on, as in lme4. The fixed-effects part is coded as in {@link lm}; aliased columns are dropped (with a
 * message). Rows with a missing value in a variable of the formula (or in `weights` or `offset`) are dropped (`rows`
 * lists those used; see `naAction`), and `subset` restricts the data first. Prior `weights` make the residual variance
 * of row i σ² / w_i, an `offset` (or `offset()` terms of the formula) is added to the linear predictor, as in lme4; a
 * row of weight 0 is left out of the likelihood (D1567). `control` takes lme4's lmerControl() as an object (its
 * checks change what stops the fit or is warned about; the options of lme4's optimiser change nothing), and `start`
 * the starting θ.
 *
 * The covariance parameters θ are the lower triangles of the relative covariance factors of the terms. The criterion
 * can have several local minima: further starts are tried (other than with a `start` of the user), and the lowest
 * point found is kept, so that the estimate does not depend on the units of the columns as lme4's single start does.
 * The estimate
 * is the minimiser of the profiled criterion (lme4's optimiser stops close to it, so lme4's values typically
 * differ in the 5th to 9th significant digit). Elements on the boundary are exactly 0, and the fit is then singular.
 * Elements on which the criterion does not depend at the estimate (a random slope of a level that occurs in one group
 * only, once the intercept's element is 0) stay at the start, 1 on the diagonal and 0 off it, as in lme4.
 * Where the fixed and random effects fit the response exactly (the criterion decreases without bound as θ grows and
 * the residual variance tends to 0) there is no estimate: an Error (lme4 stops with a convergence warning that
 * depends on the case, or at a local minimum on the boundary). A criterion that does not depend on θ (REML with one
 * residual degree of freedom, or random-effects columns within those of the fixed part) is fitted, θ at its start. A column of a random-effects term beyond 2^±500 in size whose estimate cannot be evaluated in
 * the units of the data (θ overflows there) is a RangeError: rescale that predictor. The computation is sparse (a sparse Cholesky factorisation, as in lme4), so many groups are handled quickly.
 *
 * The functions that take the fit ({@link lmerSummary}, {@link lmerAnova}, {@link lmerContest} and the others) need
 * the object `lmer` returned itself: a copy of it (`structuredClone`, `{ ...fit }`, JSON or `postMessage`) lacks the
 * internal values they use and is a TypeError. The fields of a copy keep their values.
 *
 * @param formula A formula such as `"Reaction ~ Days + (Days | Subject)"`.
 * @param data The data frame: an object of columns.
 * @param options `REML`, `weights`, `offset`, `subset`, `control`, `start`, `naAction`, and `contrasts` and `levels`
 *   as in {@link lm} (see {@link LmerOptions} for the keys accepted).
 *
 * @example
 * ```ts
 * // R: lme4::lmer(y ~ 1 + (1 | g), data)
 * const fit = lmer("y ~ 1 + (1 | g)", {
 *   y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4],
 *   g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"],
 * });
 * fit.fixef;           // [10.177778]
 * fit.sigma;           // 0.39299
 * fit.varCorr[0].sd;   // [2.1726]
 * fit.ranef[0].levels; // ["a", "b", "c"]
 * fit.ranef[0].values; // [[-0.076939], [2.1982], [-2.1213]]
 * fit.REMLcrit;        // 19.015
 * ```
 *
 * @category Mixed models
 */
export function lmer(formula: string, data: DataFrame, options?: LmerOptions): LmerResult {
  checkLmerOptions("lmer", options, LMER_UNSUPPORTED);
  if (options === null || (typeof options !== "object" && options !== undefined)) options = notOptions(options, arguments[3], "lmer", ["REML: ...","weights","REML"]); // generated: option-keys.mjs
  checkOptions(options, LMER_KEYS, "lmer"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "control"), LMER_CONTROL_KEYS, "lmer", "control"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "control.check.conv.singular"), LMER_CONTROL_CHECK_CONV_SINGULAR_KEYS, "lmer", "control.check.conv.singular"); // generated: option-keys.mjs
  checkOptions(nestedOptions(options, "start"), LMER_START_KEYS, "lmer", "start"); // generated: option-keys.mjs
  options = naOptions(options, ["start"]); // generated: na-normalize.mjs
  ({ data, options } = withSubset(data, options, "lmer"));
  // (dataUsage, 1.46.0: one part per grouping factor, its levels left out with all their rows, as R's ngrps)
  const fit = withNaAction(() => lmerFit(formula, data, withoutNaAction(options)), options, data, "lmer", undefined, (u) => formulaMissing(formula, data, u, (options as { weights?: unknown } | undefined)?.weights));
  return withGroups(fit, data, fit.ranef.map((r) => r.group));
}

function lmerFit(formula: string, data: DataFrame, options?: LmerOptions): LmerResult {
  return reported("lmer", lmerWithCriterion(formula, data, options, sparseCriterion));
}

/**
 * What a fit by {@link lmer} was made from and with (internal: not exported from the package), for the functions that
 * work on a fit beyond its result fields (lmerTest's tests in src/models/lmerTest.ts, the ANOVA tables, the comparison
 * of fits): they need the model's structure, the data object (model comparison requires the same object), the options
 * (to refit, for example by maximum likelihood) and the criterion (so that a refit uses the same one).
 */
export interface LmerInternals {
  /**
   * The structure of the model (X, Z, the terms, the layout of θ, the model frame's rows), with the response replaced
   * by y − X β₀ (see `beta0`): the criterion and every derivative are those of the model, the fixed effects β̂ − β₀.
   * With prior weights or an offset, the whitened structure (src/models/lmer.ts, weightedStructure): y − o and the
   * rows of X, Z and the terms' matrices times √w
   */
  structure: MixedModelStructure;
  /** β₀, the least-squares coefficients of y on X, to be added to the fixed effects computed from `structure` */
  beta0: number[];
  /** The data frame given to lmer (the same object, not a copy: fits are compared on the same data object) */
  data: DataFrame;
  /**
   * A copy of the columns of `data` at the time of the fit, from which the analyses rebuild the model (changes to
   * `data` after the fit changed lmerAnova's type I hypotheses silently)
   */
  snapshot: DataFrame;
  /** The options given to lmer (a copy) */
  options: LmerOptions;
  /** Whether the REML criterion was minimised */
  reml: boolean;
  /** The criterion with its gradient that was minimised (the sparse one, or the injected one of the regression test) */
  criterion: MixedCriterion;
  /** The estimate θ̂ (a copy, unaffected by changes to the result's `theta`) */
  theta: number[];
  /** The fixed effects β̂ (a copy; prediction) */
  fixef: number[];
  /** The random effects b̂ = Λ_θ̂ û, in the order of the columns of Z (a copy; prediction) */
  b: number[];
  /** The residual standard deviation σ̂ (prediction) */
  sigma: number;
  /** The prior weights of the rows used, when weights were given (the structure is then whitened by them) */
  weights?: number[];
  /** The offset of the rows used (the argument and the formula's offset() terms), when there is one */
  offset?: number[];
  /**
   * The structure in the units of the data (X, Z and the terms' matrices unweighted, the response y itself), when the
   * fit has prior weights or an offset (simulateLmer forms its responses from it)
   */
  unweighted?: MixedModelStructure;
}

/**
 * The internals of every result returned by {@link lmer} (and {@link lmerWithCriterion}), kept with the result object
 * itself (attachState: not enumerable, not in a copy `{ ...fit }` or JSON). Not a field: they hold the criterion (a
 * function), the data object given (compared by identity) and the model's structure, large and not plain data.
 */
const INTERNALS = "lmerInternals";

/**
 * The internals of a fit (see {@link LmerInternals}). Internal. Throws a TypeError for an object that is not a result
 * returned by {@link lmer}.
 */
export function lmerInternals(fit: LmerResult): LmerInternals {
  const internals = typeof fit === "object" && fit !== null ? stateOf<LmerInternals>(fit, INTERNALS) : undefined;
  if (internals === undefined) throw new TypeError("fit must be a result returned by lmer (not a copy of one)");
  return internals;
}

/**
 * The exponent of 2 of each column of X whose largest |value| is beyond 2^±500, where the cross-products of X overflow
 * or underflow; 0 for the other columns (internal: lmer's standard errors and lmerTest's quantities)
 */
export function extremeColumnExponents(x: readonly (readonly number[])[], p: number): number[] {
  return Array.from({ length: p }, (_, k) => {
    let top = 0;
    for (const row of x) top = Math.max(top, Math.abs(row[k]!));
    return top > 2 ** 500 || (top > 0 && top < 2 ** -500) ? Math.floor(Math.log2(top)) : 0;
  });
}

/**
 * An orthonormal basis (n × p, by rows) of the column space of X (rank p; Householder QR, Q's first p columns) when its
 * columns are nearly collinear: some |R_kk| below 1e-2 of the norm of its column (whatever the columns' units: an
 * intercept with 1000 + N(0, 1) is 1e-3, R_X'R_X loses six digits). Otherwise X itself (the fits of other data are
 * unchanged, bit for bit)
 */
function minimisationColumns(x: readonly (readonly number[])[], p: number): number[][] {
  const x0 = x as number[][];
  if (p < 2) return x0;
  const q = qr(x0);
  const collinear = q.pivot.slice(0, p).some((col, k) => {
    const norm = Math.hypot(...x.map((row) => row[col]!));
    return Math.abs(q.qr[k]![k]!) < 1e-2 * norm;
  });
  return collinear ? qrQy(q, x.map((_, i) => Array.from({ length: p }, (_, j) => (i === j ? 1 : 0)))) : x0;
}

/**
 * The prior weights and the offset given to lmer, over all rows of the data (internal). A row where either is missing
 * is dropped by the model frame, after the calls of the formula are evaluated on every row, as R's
 */
interface PriorValues {
  /** The weights over all rows of `data` (NaN missing), if given */
  weightsAll?: number[];
  /** The offset over all rows of `data` (NaN missing), if given */
  offsetAll?: number[];
}

/** The weights and offset options as values over the rows of the data (glmer's rules, src/models/glmerStructure.ts) */
function priorValues(formula: string, data: DataFrame, options: LmerOptions): PriorValues {
  if (options.weights === undefined && options.offset === undefined) return {};
  if (typeof data !== "object" || data === null) throw new TypeError("data must be an object of columns");
  const parsed = parseFormula(formula, false, true, false);
  const firstColumn = parsed.response !== undefined && Object.hasOwn(data, parsed.response) ? data[parsed.response] : Object.values(data)[0];
  const nAll = firstColumn?.length ?? 0;
  const weightsAll = options.weights === undefined ? undefined : rowValues(options.weights, data, nAll, "weights");
  const offsetAll = options.offset === undefined ? undefined : rowValues(options.offset, data, nAll, "offset");
  // (R's message, before the model frame's own for negative weights)
  if (weightsAll?.some((w) => w < 0)) throw new RangeError("all(weights >= 0) is not TRUE");
  return { ...(weightsAll === undefined ? {} : { weightsAll }), ...(offsetAll === undefined ? {} : { offsetAll }) };
}

/**
 * The whitened structure of a weighted lmer, with its offset subtracted (internal): with w_i the prior weight and o_i
 * the offset of row i, y'_i = √w_i (y_i − o_i) and the rows of X, Z and the terms' left-hand sides times √w_i. The
 * model y = o + Xβ + Zb + ε, Var(ε_i) = σ² / w_i, is then y' = X'β + Z'b + ε' with Var(ε') = σ² I: the same β̂, b̂, θ̂
 * and σ̂, and every derivative of the criterion (lmerTest's, Kenward-Roger's) is that of the weighted model. The
 * log-likelihood of y is that of y' plus ½ Σ log w_i (the Jacobian; lme4 includes it: its log-likelihood does not
 * change when every weight is doubled, experiments/w148/b3/01-lmer-weights.txt). Without weights and offset (or with
 * weights all 1 and no offset) the structure is returned as it is, and the fit is unchanged bit for bit.
 */
function weightedStructure(
  s: MixedModelStructure,
  prior: PriorValues,
): { structure: MixedModelStructure; weights: number[] | undefined; offset: number[] | undefined } {
  const rows = s.rows;
  let offset: number[] | undefined = prior.offsetAll === undefined ? undefined : rows.map((i) => prior.offsetAll![i]!);
  // offset() terms of the formula add to the offset argument (as R's)
  if (s.formulaOffset !== undefined) offset = s.formulaOffset.map((o, i) => o + (offset?.[i] ?? 0));
  // (an infinite offset or weight: errors, as glmer's)
  if (offset?.some((v) => !Number.isFinite(v))) throw new RangeError("the offset must be finite");
  const weights = prior.weightsAll === undefined ? undefined : rows.map((i) => prior.weightsAll![i]!);
  if (weights?.some((v) => v < 0)) throw new RangeError("all(weights >= 0) is not TRUE");
  if (weights?.some((v) => !Number.isFinite(v))) throw new RangeError("non-finite weights not allowed");
  const unit = weights === undefined || weights.every((w) => w === 1);
  if (unit && offset === undefined) return { structure: s, weights, offset };
  const y = offset === undefined ? s.y : s.y.map((v, i) => v - offset![i]!);
  if (unit) return { structure: { ...s, y }, weights, offset };
  const root = weights.map(Math.sqrt);
  const zeros = weights.reduce((c, w) => c + (w === 0 ? 1 : 0), 0);
  const structure: MixedModelStructure = {
    ...s,
    y: y.map((v, i) => v * root[i]!),
    x: s.x.map((row, i) => row.map((v) => v * root[i]!)),
    z: s.z.map((col) => ({ rows: col.rows, values: col.values.map((v, k) => v * root[col.rows[k]!]!) })),
    terms: s.terms.map((t) => ({ ...t, matrix: t.matrix.map((row, i) => row.map((v) => v * root[i]!)) })),
    ...(zeros > 0 ? { nObs: rows.length - zeros } : {}),
  };
  return { structure, weights, offset };
}

/**
 * The structure without its rows of prior weight 0 (internal: Kenward-Roger's V, where a row of zeros would be an
 * observation of the residual variance; the groups and their levels are kept). The structure itself when it has none.
 */
export function withoutZeroWeightRows(s: MixedModelStructure, weights: readonly number[] | undefined): MixedModelStructure {
  if (weights === undefined || !weights.some((w) => w === 0)) return s;
  const keep = weights.flatMap((w, i) => (w === 0 ? [] : [i]));
  const index = new Map(keep.map((i, k) => [i, k]));
  const { nObs: _, ...rest } = s;
  return {
    ...rest,
    rows: keep.map((i) => s.rows[i]!),
    y: keep.map((i) => s.y[i]!),
    x: keep.map((i) => s.x[i]!),
    z: s.z.map((col) => {
      const rows: number[] = [];
      const values: number[] = [];
      col.rows.forEach((r, k) => {
        const at = index.get(r);
        if (at !== undefined) {
          rows.push(at);
          values.push(col.values[k]!);
        }
      });
      return { rows, values };
    }),
    terms: s.terms.map((t) => ({ ...t, matrix: keep.map((i) => t.matrix[i]!) })),
    groups: s.groups.map((g) => ({ ...g, codes: keep.map((i) => g.codes[i]!) })),
  };
}

/**
 * {@link lmer} with the criterion and its gradient given (internal: not exported from the package). The regression
 * test of the sparse computation fits with the dense reference implementation through it. `extraStart`: θ from which
 * the criterion is minimised too, the lower minimum kept (confintLmer's ML refit of a REML fit, from the REML θ̂).
 */
export function lmerWithCriterion(formula: string, data: DataFrame, options: LmerOptions | undefined, criterion: MixedCriterion, extraStart?: readonly number[]): LmerResult {
  const given = options ?? {};
  const reml = logicalOption(given.REML, true);
  options = { ...given, REML: reml };
  const modelOptions: { contrasts?: Record<string, LmerContrastName>; levels?: LevelsOption } = {};
  if (options.contrasts !== undefined) modelOptions.contrasts = options.contrasts;
  if (options.levels !== undefined) modelOptions.levels = options.levels;
  const control = controlSettings(options.control, "lmer");
  const prior = priorValues(formula, data, options);
  const unweighted = mixedModelStructure(formula, data, { ...modelOptions, checks: control.checks, ...(prior.weightsAll === undefined ? {} : { dropMask: prior.weightsAll }), ...(prior.offsetAll === undefined ? {} : { missingIn: { "(offset)": prior.offsetAll } }) });
  // as R (#297: an infinite response passed the exact-fit check below as Infinity <= Infinity, or failed inside the QR)
  if (unweighted.y.some((v) => !Number.isFinite(v))) throw new RangeError("NA/NaN/Inf in 'y'");
  const { structure: original, weights, offset } = weightedStructure(unweighted, prior);
  // (a row of weight 0 has no information: it is left out of n here, and of Σ log w below; the rows of the system
  // keep it, as rows of zeros)
  const nAll = original.y.length;
  const n = weights === undefined ? nAll : weights.reduce((c, w) => c + (w > 0 ? 1 : 0), 0);
  const p = original.xColNames.length;
  // β₀, the least-squares coefficients of y on X, and the residuals y − X β₀ (see the header)
  const beta0 = p === 0 ? [] : qrCoef(qr(original.x), original.y);
  const yc = original.y.map((y, i) => y - original.x[i]!.reduce((sum, v, k) => sum + v * beta0[k]!, 0));
  // a response in the column space of X: the criterion is −∞ for every θ (no estimate)
  const maxAbs = (v: readonly number[]): number => v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const ycMax = maxAbs(yc);
  if (ycMax <= EXACT_FIT * maxAbs(original.y)) throw new Error(EXACT_FIT_ERROR);
  const s: MixedModelStructure = { ...original, y: yc };
  // A response whose squares overflow or underflow (|y − X β₀| beyond 2^±500; 1e200 made the penalised sum of squares
  // Infinity and the minimisation fail, R's sigma Inf) is fitted divided by 2^ky (exact): θ does not depend on it, and
  // β, b, σ and the residuals scale back by 2^ky, the variances by 4^ky, the criteria shift by 2 n ky log 2. Otherwise
  // ky = 0 and nothing changes (issue #9)
  const ky = ycMax > 2 ** 500 || ycMax < 2 ** -500 ? Math.floor(Math.log2(ycMax)) : 0;
  const sResponse: MixedModelStructure = ky === 0 ? s : { ...s, y: ldexpAll(yc, -ky) };
  // Columns of X beyond 2^±500 (predictors times 1e160 or 1e-160: X'X overflowed to NaN in the minimiser, or was
  // subnormal and lost its digits, and (R_X'R_X)⁻¹ overflowed) are divided by their powers of 2 (exact; as Z's columns
  // in issue #11): θ does not depend on it, β_k scales back by 2^-f_k, vcov by 2^(-f_a - f_b), and the REML criterion
  // shifts by 2 Σ f log 2 (log det R_X'R_X). Otherwise f = 0 and nothing changes
  const xScale = extremeColumnExponents(s.x, p);
  const xScaled = xScale.some((e) => e !== 0);
  const sScaled: MixedModelStructure = xScaled ? { ...sResponse, x: sResponse.x.map((row) => row.map((v, k) => ldexp(v, -xScale[k]!))) } : sResponse;
  // With nearly collinear columns of X (an intercept and a covariate of 1000 + N(0, 1), whose R_X loses six digits to
  // cancellation) the criterion's gradient was noisy above the convergence tolerance and the minimisation failed (1.34.1,
  // BUG-emmixed-6: lme4 fits). θ is then minimised with X replaced by an orthonormal basis Q of its columns (X = Q R): the
  // profiled ML deviance depends on X through its column space only and the REML criterion shifts by the constant
  // log det(R'R), so the minimiser is the same. The results below are computed at θ̂ with X itself
  const start = startTheta(options.start, s.theta.length);
  const sStart = start === undefined ? sScaled : { ...sScaled, theta: start };
  // A response fitted exactly by the fixed and the random effects (each group's points on lines of a common slope, say):
  // the criterion tends to -Infinity as theta grows and sigma to 0, so there is no estimate. lme4 moves towards it
  // and stops with a convergence warning (which depends on the case); the minimiser here could stop at theta 0 without
  // one. An error, as for a response fitted exactly by the fixed effects (design rule 1; 1.34.0,
  // experiments/check134-X3b-log.md): the criterion at the diagonal elements of theta 1e8 below the one found
  //
  // A random slope on a covariate far from 0 next to an intercept: θ is minimised, and the solution at θ̂ computed, on
  // orthogonal bases of the columns of those terms and of X, and taken back to the units of the data
  // (src/models/mixedBasis.ts)
  const ze = thetaColumnExponents(sScaled);
  const zExtreme = ze.z.some((v) => Math.abs(v) > 500);
  // The minimum found must not depend on the origin or the unit of such a covariate, which are no part of the model: on
  // small data the criterion has more than one minimum, and between a mean of 10 and of 500 standard deviations the
  // minimisation in the columns as given stopped at the higher one (REMLcrit 41.35 for 39.62), or missed that the
  // criterion falls without bound. The criterion is therefore minimised on the orthogonal bases of all terms with a slope too,
  // which are the same for every origin and unit, and the lower minimum kept (in the columns as given where they agree).
  // With nearly as many parameters as rows the higher of two minima was found there too, and the lower one in some units
  // only: more starts (startsOfTerms)
  const far = zExtreme || xScaled ? undefined : farOriginBases(sScaled);
  const every = far !== undefined || zExtreme || xScaled || start !== undefined ? undefined : slopeBases(sScaled);
  const minimiseOn = (on: ReturnType<typeof farOriginBases>, structure: MixedModelStructure): { theta: number[]; scaled: number[] } => {
    if (on === undefined) return minimiseCriterionScaled({ ...sStart, x: minimisationColumns(sScaled.x, p) }, reml, criterion, extraStart, start !== undefined, [], start === undefined && every === undefined);
    const to = (t: readonly number[]): number[] => thetaOnBases(structure, on, t, false);
    return minimiseCriterionScaled(start === undefined ? structure : { ...structure, theta: to(start) }, reml, criterion, extraStart === undefined ? undefined : to(extraStart), start !== undefined, start === undefined && n < 2 * (p + s.theta.length) ? startsOfTerms(structure) : []);
  };
  const structureOn = (on: ReturnType<typeof farOriginBases>): MixedModelStructure => {
    if (on === undefined) return sScaled;
    const x = p === 0 ? undefined : columnBasis(sScaled.x);
    return { ...onBases(sScaled, on), ...(x === undefined ? {} : { x: x.q }) };
  };
  let bases = far;
  /** The minimisation, done before the bases are chosen */
  let minimised: (() => { theta: number[]; scaled: number[] }) | undefined;
  if (every !== undefined) {
    const attempt = (run: () => { theta: number[]; scaled: number[] }): (() => { theta: number[]; scaled: number[] }) => {
      try {
        const value = run();
        return () => value;
      } catch (error) {
        return () => { throw error; };
      }
    };
    const structure = structureOn(every);
    const given = attempt(() => minimiseOn(undefined, sScaled)),
      other = attempt(() => minimiseOn(every, structure));
    const at = (own: typeof given, back: (theta: number[]) => number[]): number => {
      try {
        const e = profiledDeviance(sScaled, back(own().theta), reml);
        return reml ? e.logDetL + e.logDetRX + (n - p) * Math.log(e.prss) : e.logDetL + n * Math.log(e.prss);
      } catch {
        return Infinity;
      }
    };
    const f = at(given, (theta) => theta);
    const own = at(other, (theta) => thetaOnBases(sScaled, every, theta, true));
    // (a minimum on the boundary that the columns as given only came near, a variance 1e-10 of the others: the one on
    // the boundary, since the degrees of freedom next to it are those of no estimate)
    const boundaryOf = (run: typeof given): boolean => onBoundary(s, run().theta);
    const lower = own < (f === Infinity ? f : f - Math.max(1e-8, 1e-11 * Math.abs(f))) || (own < Infinity && own <= f + 1e-9 * Math.max(1, Math.abs(f)) && boundaryOf(other) && !boundaryOf(given));
    if (lower) bases = every;
    minimised = lower ? other : given;
  }
  // Fixed effects with a covariate far from 0 (a mean of 1e4 standard deviations and more) without a random slope on it:
  // R_X'R_X squares the condition of X, and the standard errors were wrong by 0.3 % at 1e6. X alone in its orthogonal basis
  if (bases === undefined && !zExtreme && !xScaled && p > 1 && (columnBasis(sScaled.x)?.smallest ?? 1) < FAR_FIXED) bases = s.terms.map(() => undefined);
  const xBasis = bases === undefined || p === 0 ? undefined : columnBasis(sScaled.x);
  const sFit: MixedModelStructure = bases === undefined ? sScaled : { ...onBases(sScaled, bases), ...(xBasis === undefined ? {} : { x: xBasis.q }) };
  const criterionAt = (t: readonly number[]): number => {
    const e = profiledDeviance(sFit, t, reml);
    return reml ? e.logDetL + e.logDetRX + (n - p) * Math.log(e.prss) : e.logDetL + n * Math.log(e.prss);
  };
  const thetaLarge = s.theta.map((_, j) => (s.lower[j] === 0 ? 1e8 : 0));
  let large = Infinity;
  let mid = Infinity;
  const below = (v: number): boolean => large < v - 1e-6 * Math.max(1, Math.abs(v)) && mid < v - 1e-6 * Math.max(1, Math.abs(v));
  try {
    // (at θ 1e6 where the factorisation at 1e8 fails in double: ML on 5 rows of y ~ A + x + (1 | S), whose deviance falls
    // from 8.2 at 1e4 to -10.2 at 1e6; 1.48.0 B3b)
    try {
      large = criterionAt(thetaLarge);
    } catch {
      large = criterionAt(s.theta.map((_, j) => (s.lower[j] === 0 ? 1e6 : 0)));
    }
    // (and at θ 1e4 below it too: a criterion that does not depend on θ (REML with n − p = 1, D1551; the columns of Z
    // within those of X) carries the rounding of θ 1e8, which came out 0.25 below the one found on 6 rows of
    // y ~ A + B + x + (1 | S) and 2e-4 below on 5 rows of y ~ A * B + (1 | S), while at θ 1e4 it is the one found to
    // 1e-9: the fits were this error where lme4 fits; 1.48.0 B3b, experiments/w148/b3b/log.md)
    mid = criterionAt(s.theta.map((_, j) => (s.lower[j] === 0 ? 1e4 : 0)));
  } catch {
    // (the penalised least-squares matrix not positive definite in double at that theta: no evidence)
  }
  let theta: number[];
  /** θ̂ of the bases, and that of the scaled columns of the minimisation */
  let thetaFit: number[];
  let thetaScaled: number[];
  try {
    ({ theta: thetaFit, scaled: thetaScaled } = minimised?.() ?? minimiseOn(bases, sFit));
    theta = bases === undefined ? thetaFit : thetaOnBases(sFit, bases, thetaFit, true);
  } catch (err) {
    // (the minimiser followed the criterion towards θ = ∞ and stopped there without converging: the same case as
    // below, said as such. y ~ x1 + x2 + (1 | g) on 4 rows of 2 groups under ML: y is fitted exactly by the fixed
    // effects and g; lme4 ends at θ 94953 with σ 6e-6 and convergence warnings, experiments/w148/b3/13-ml-four-rows.txt)
    if ((err as Error).message === OPTIMISATION_FAILED) {
      let atStart = Infinity;
      try {
        atStart = criterionAt(start === undefined || bases === undefined ? sStart.theta : thetaOnBases(sFit, bases, start, false));
      } catch {
        // (no evidence)
      }
      // (a finite minimum at a large θ is below the start too, but there the criterion rises again beyond θ 1e4)
      if (below(atStart) && large < mid) throw new Error(UNBOUNDED_ERROR);
    }
    throw err;
  }
  // A column of Z beyond 2^±500 (a random slope on x near 4e-306, constant there, 1.35.1 NEW-mpost-4): θ is minimised
  // on Z rescaled (minimiseCriterionScaled), but in the units of the data an element of θ near 2^±1000 overflows in
  // Λ'Z'ZΛ (θ² Infinity times x² 0) and the factorisation failed with an internal message. The fit and the functions
  // that take it (lmerTest, confint, predict) work in the data's units, so an error that says so (lme4 returns its
  // start with convergence warnings there)
  let found: number;
  try {
    found = criterionAt(thetaFit);
  } catch (err) {
    if (thetaColumnExponents(sScaled).z.some((e) => Math.abs(e) > 500)) throw new RangeError(Z_SCALE_ERROR);
    throw err;
  }
  if (below(found)) throw new Error(UNBOUNDED_ERROR);
  // (theta 1e8 of a slope and an intercept far from the data's middle is another direction than that of the centred
  // covariate, in which the criterion falls: looked at on the orthogonal bases too, with X as it is)
  if (every !== undefined && bases === undefined) {
    const structure = onBases(sScaled, every);
    const at = (v: number): number => {
      try {
        const e = profiledDeviance(structure, s.theta.map((_, j) => (s.lower[j] === 0 ? v : 0)), reml);
        return reml ? e.logDetL + e.logDetRX + (n - p) * Math.log(e.prss) : e.logDetL + n * Math.log(e.prss);
      } catch {
        return Infinity;
      }
    };
    mid = at(1e4);
    if (mid < found) large = Math.min(at(1e8), at(1e6));
    if (below(found)) throw new Error(UNBOUNDED_ERROR);
  }

  // With a column of Z beyond 2^±500 (whose θ was minimised on Z rescaled) the solution at θ̂ on Z rescaled too, the
  // random effects scaled back (b = b' / 2^e; the criterion, β and (R_X'R_X)⁻¹ are the same): in the units of the data
  // Z'Z of a column of 1e-301 is subnormal or 0 next to θ² of 1e600, and the deviance came out wrong (y ~ 1 + (x | S)
  // with x a constant of 2^-1000: 19.56 for the REML criterion of 19.909, 71.13 for the ML deviance of 19.80;
  // experiments/w147/w1num/c5-tiny2.mts). Otherwise, as before, in the units of the data
  const r0 = zExtreme
    ? profiledDeviance(zColumnsScaled(sScaled, ze), theta.map((v, k) => ldexp(v, ze.theta[k]!)), reml, { rxInverse: true })
    : profiledDeviance(sFit, thetaFit, reml, { rxInverse: true });
  if (bases !== undefined) {
    r0.b = effectsFromBases(sFit, bases, r0.b);
    if (xBasis !== undefined) {
      // β = R⁻¹ β', (R_X'R_X)⁻¹ = R⁻¹ S R⁻ᵀ and log det R_X'R_X = log det S⁻¹ + 2 Σ log R_kk
      r0.beta = solveUpper(xBasis.r, r0.beta);
      const half = r0.rxInverse!.map((row) => solveUpper(xBasis.r, row));
      const whole = r0.rxInverse!.map((_, j) => solveUpper(xBasis.r, half.map((row) => row[j]!)));
      r0.rxInverse = whole.map((column, j) => column.map((v, i) => (v + whole[i]![j]!) / 2));
      r0.logDetRX += 2 * xBasis.r.reduce((sum, row, k) => sum + Math.log(row[k]!), 0);
    }
  }
  const r = zExtreme ? { ...r0, b: r0.b.map((v, j) => ldexp(v, -ze.z[j]!)) } : r0;
  const up = (v: number): number => ldexp(v, ky);
  const fixef = r.beta.map((b, k) => (xScaled ? ldexp(up(b), -xScale[k]!) : up(b)) + beta0[k]!);
  const twoPi = 2 * Math.PI;
  const logScale = 2 * ky * Math.LN2;
  const logDetRX = xScaled ? r.logDetRX + 2 * xScale.reduce((a, b) => a + b, 0) * Math.LN2 : r.logDetRX;
  // (prior weights: −2 log L of y is that of the whitened response less Σ log w_i, over the rows of positive weight)
  const logWeights = weights === undefined ? 0 : weights.reduce((a, w) => (w > 0 ? a + Math.log(w) : a), 0);
  const deviance = r.logDetL + n * (1 + Math.log((twoPi * r.prss) / n) + logScale) - logWeights;
  const REMLcrit = r.logDetL + logDetRX + (n - p) * (1 + Math.log((twoPi * r.prss) / (n - p)) + logScale) - logWeights;
  // (σ² of the scaled response; the variances below are 4^ky times what is formed from it)
  const sigma2 = r.prss / (reml ? n - p : n);
  const sigma = up(Math.sqrt(sigma2));

  // (an entry of vcov may overflow where the standard error does not)
  const vcov = r.rxInverse!.map((row, a) => row.map((v, b) => ldexp(sigma2 * v, 2 * ky - (xScaled ? xScale[a]! + xScale[b]! : 0))));
  const stdError = r.rxInverse!.map((row, i) => (xScaled ? ldexp(up(Math.sqrt(sigma2 * row[i]!)), -xScale[i]!) : up(Math.sqrt(sigma2 * row[i]!))));
  // (a standard error of 0 gives ±Infinity or NaN, as R's division does: not guarded on purpose)
  const tValue = fixef.map((b, i) => b / stdError[i]!);

  // the blocks T_k and the variance components
  const varCorr: LmerVarCorr[] = s.terms.map((term) => {
    const nc = term.columns.length;
    const t: number[][] = Array.from({ length: nc }, () => new Array<number>(nc).fill(0));
    let k = term.thetaOffset;
    for (let j = 0; j < nc; j++) for (let i = j; i < nc; i++) t[i]![j] = theta[k++]!;
    if (zExtreme) {
      // (a column of Z beyond 2^±500: its row of T near 2^±1000, whose squares overflow or underflow; the standard
      // deviations from the rows' norms and the correlations from the rows divided by them, the bits of the form
      // below aside; it gave the slope's SD Infinity and its correlation 0 for -1, experiments/w147/w1num/c5-tiny3.mts)
      const norms = t.map((ti) => {
        const m = ti.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
        return m === 0 ? 0 : m * Math.sqrt(ti.reduce((a, v) => a + (v / m) ** 2, 0));
      });
      const units = t.map((ti, i) => ti.map((v) => v / norms[i]!));
      const sd = norms.map((v) => up(Math.sqrt(sigma2) * v));
      const corr = units.map((ui, i) => units.map((uj, j) => (i === j ? 1 : ui.reduce((a, v, m) => a + v * uj[m]!, 0))));
      return { group: s.groups[term.group]!.name, columns: [...term.columns], sd, corr };
    }
    const covScaled = t.map((ti) => t.map((tj) => sigma2 * ti.reduce((sum, v, m) => sum + v * tj[m]!, 0)));
    const sdScaled = covScaled.map((row, i) => Math.sqrt(row[i]!));
    const sd = sdScaled.map(up);
    // (a column with variance 0 has the correlations 0/0 = NaN with the others, as lme4's VarCorr: not a bug)
    const corr = covScaled.map((row, i) => row.map((v, j) => (i === j ? 1 : v / (sdScaled[i]! * sdScaled[j]!))));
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
          return t.columns.map((_, j) => up(r.b[t.zOffset + l * nc + j]!));
        }),
      ),
    };
  });

  // the residuals from y − X β₀ (the more accurate), the fitted values with the whole fixed effects
  const fitted = s.x.map((xi) => xi.reduce((sum, v, k) => sum + v * fixef[k]!, 0));
  // (the residuals on the scaled response, scaled back)
  const residuals = sScaled.x.map((xi, i) => sScaled.y[i]! - xi.reduce((sum, v, k) => sum + v * r.beta[k]!, 0));
  s.z.forEach((col, j) => {
    const bj = r.b[j]!;
    if (bj !== 0) {
      col.rows.forEach((i, k) => {
        fitted[i]! += col.values[k]! * up(bj);
        residuals[i]! -= col.values[k]! * bj;
      });
    }
  });
  if (ky !== 0) residuals.forEach((v, i) => (residuals[i] = up(v)));
  if (original !== unweighted) {
    // a weighted fit or one with an offset: the fitted values in the units of y, o + Xβ̂ + Zb̂, and the response
    // residuals y − fitted (R's residuals(), type "response"), from the unweighted structure
    unweighted.x.forEach((xi, i) => (fitted[i] = (offset?.[i] ?? 0) + xi.reduce((sum, v, k) => sum + v * fixef[k]!, 0)));
    unweighted.z.forEach((col, j) => {
      const bj = up(r.b[j]!);
      if (bj !== 0) col.rows.forEach((i, k) => (fitted[i]! += col.values[k]! * bj));
    });
    unweighted.y.forEach((y, i) => (residuals[i] = y - fitted[i]!));
  }

  const logLik = -(reml ? REMLcrit : deviance) / 2;
  const df = p + theta.length + 1;
  // (the threshold of lme4's isSingular, 1e-4 by default, on θ of the columns scaled to a size near 1: lme4 takes θ in
  // the units of the data, where a slope on x in days is singular and the same slope on x in years is not,
  // experiments/fix1492/J3/04-singular-units2.txt)
  const singular = thetaScaled.some((v, j) => s.lower[j] === 0 && v < 1e-4);
  const messages = [...s.messages];
  // (the singular-fit check of lme4's control: its action and tolerance, default a message at 1e-4; `singular` stays
  // isSingular()'s with its default tolerance)
  const singularText = "boundary (singular) fit: see help('isSingular')";
  if (thetaScaled.some((v, j) => s.lower[j] === 0 && v < control.singular.tol)) {
    if (control.singular.action === "stop") throw new Error(singularText);
    if (control.singular.action === "message") messages.push(singularText);
  }
  // (with n − p = 1 the REML criterion profiled over σ is the same for every θ: one residual contrast has one
  // variance, which σ and θ share, so θ stays at its start and σ and β follow from it. lme4 stops elsewhere on the
  // same flat criterion with "Hessian is numerically singular"; rStats.js says why: D1551,
  // experiments/w147/w3/40-lmer-269-ridge.R)
  const warnings = [...s.warnings];
  if (control.singular.action === "warning" && thetaScaled.some((v, j) => s.lower[j] === 0 && v < control.singular.tol)) warnings.push(singularText);
  if (reml && n - p === 1 && theta.length > 0) {
    warnings.push("REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined");
  }

  const result: LmerResult = {
    formula,
    REML: reml,
    nObs: n,
    rows: [...s.rows],
    theta,
    fixefNames: [...s.xColNames],
    fixef,
    coefTable: { estimate: [...fixef], stdError, tValue },
    vcov,
    sigma,
    varCorr,
    ranef,
    fitted,
    residuals,
    logLik,
    df,
    AIC: -2 * logLik + 2 * df,
    BIC: -2 * logLik + Math.log(n) * df,
    deviance,
    REMLcrit,
    singular,
    messages,
    warnings,
  };
  const snapshot: DataFrame = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.slice()]));
  attachState<LmerInternals>(result, INTERNALS, {
    structure: s,
    beta0,
    data,
    snapshot,
    options,
    reml,
    criterion,
    theta: [...theta],
    fixef: [...fixef],
    b: r.b.map(up),
    sigma,
    ...(weights === undefined ? {} : { weights }),
    ...(offset === undefined ? {} : { offset }),
    ...(original === unweighted ? {} : { unweighted }),
  });
  return result;
}
