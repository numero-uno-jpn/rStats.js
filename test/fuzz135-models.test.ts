// R's lm and glm and their follow-up functions on random data with random formulas and options (1.35.0;
// experiments/fuzz135-models.R, experiments/check135-models-log.md): lm (summary), confint, predict (newdata, intervals),
// anova (sequential and of two nested fits), the influence measures; glm of every family and link (binary, proportions
// with weights and cbind() responses; weights, offset, epsilon, maxit) with summary (and a given dispersion), the four
// kinds of residuals, the influence measures, predict (link and response, with and without newdata), the profile
// confint (LRT and Rao) and anova (one fit and two nested fits, every test). Each case is one R call; see
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  anova,
  confint,
  glm,
  glmAnova,
  glmConfint,
  glmCooksDistance,
  glmCovratio,
  glmDffits,
  glmHatvalues,
  glmPredict,
  glmResiduals,
  glmRstandard,
  glmRstudent,
  glmSummary,
  lm,
  lmCooksDistance,
  lmCovratio,
  lmDfbetas,
  lmDffits,
  lmHatvalues,
  lmRstandard,
  lmRstudent,
  predict,
  type GlmFamilySpec,
  type GlmResult,
  type LmFormulaResult,
} from "../src/entries/tests.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { writeFileSync } from "node:fs";
import { qnorm, setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, fuzzCases, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-models";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const FACTORS = new Set(["g", "h"]);
/** A recorded data frame (numbers as R's strings, the factors g and h as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** The data of a glm case: proportions s / nt with the numbers of trials as weights, or the response as recorded */
function glmData(input: Input): DataFrame {
  const d = frame(input.data);
  if (input.resp === "prop") {
    const s = d.s as number[];
    const nt = d.nt as number[];
    d.y = s.map((v, i) => v / nt[i]!);
    d.w = nt;
  }
  return d;
}
/**
 * rStats.js's own warning when the linear predictor still moved by more than 0.1 in the last step (D0104: on separated
 * data; also where R's rule on the deviance stops a fit whose deviance is near 0, a response near 1e-8), which R does not
 * give; left out of the comparison of the warnings
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
/** The warnings a follow-up function adds to its fit's */
const own = (w: readonly string[], fit: readonly string[]): string[] => w.filter((v) => !fit.includes(v));
const colMajor = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));
/** An anova table as the experiment records it: the row names and one field per column */
function table(a: { colNames: string[]; rowNames: string[]; table: number[][] }): Fields {
  const r: Fields = { rows: a.rowNames };
  a.colNames.forEach((c, j) => { r[c] = a.table.map((row) => row[j]!); });
  return r;
}

const fitLm = (input: Input, o: Opts, small = false): LmFormulaResult => {
  const d = frame(input.data);
  return lm(small ? input.small : input.formula, d, {
    ...("w" in d ? { weights: "w" } : {}),
    ...(o.contrasts === undefined ? {} : { contrasts: o.contrasts }),
  });
};
function lmSum(fit: LmFormulaResult): Fields {
  const r: Fields = {
    coef: fit.coefficients, est: fit.coefTable.estimate, se: fit.coefTable.stdError, t: fit.coefTable.tValue,
    p: fit.coefTable.pValue, sigma: fit.sigma, r2: fit.rSquared, adjr2: fit.adjRSquared, df: fit.dfResidual, rank: fit.rank,
    warnings: fit.warnings,
  };
  if (fit.fStatistic !== undefined) {
    r.f = [fit.fStatistic.value, fit.fStatistic.numdf, fit.fStatistic.dendf];
    r.fp = fit.fPValue;
  }
  return r;
}

const fitGlm = (input: Input, o: Opts, small = false): GlmResult => {
  const family: GlmFamilySpec = { family: o.family };
  if (o.link !== undefined) family.link = o.link;
  if (o.variance !== undefined) family.variance = o.variance;
  if (o.family === "quasi" && o.link === undefined) family.link = "identity";
  return glm(small ? input.small : input.formula, glmData(input), {
    family,
    ...(input.weights ? { weights: "w" } : {}),
    ...(input.offset ? { offset: "o" } : {}),
    ...(o.epsilon === undefined ? {} : { epsilon: o.epsilon }),
    ...(o.maxit === undefined ? {} : { maxit: o.maxit }),
  });
};
function glmSum(f: GlmResult, dispersion?: number): Fields {
  const s = glmSummary(f, dispersion === undefined ? {} : { dispersion });
  return {
    coef: f.coefficients, se: s.stdError, stat: s.statistic, p: s.pValue, dispersion: s.dispersion, deviance: f.deviance,
    null: f.nullDeviance, aic: f.aic, df: f.dfResidual, dfnull: f.dfNull, iter: f.iter, converged: f.converged,
    boundary: f.boundary, warnings: noSep([...new Set([...f.warnings, ...s.warnings])]),
  };
}

const CALLS: Record<string, FuzzCall> = {
  lm: { call: (i, o: Opts) => lmSum(fitLm(i, o)) },
  "confint.lm": { call: (i, o: Opts) => ({ ...confint(fitLm(i, o), o.level === undefined ? {} : { level: o.level as number }), warnings: [] }) },
  "predict.lm": {
    call: (i, o: Opts) => {
      const p = predict(fitLm(i, o), frame(i.newdata), {
        ...(o.interval === undefined ? {} : { interval: o.interval as never }),
        ...(o.level === undefined ? {} : { level: o.level as number }),
      });
      return { fit: p.fit, se: p.seFit, ...(p.lwr === undefined ? {} : { lwr: p.lwr, upr: p.upr }), warnings: p.warnings ?? [] };
    },
  },
  "anova.lm": {
    call: (i, o: Opts) => {
      const f = fitLm(i, o);
      const a = anova(f);
      return { ...table(a), warnings: own(a.warnings, f.warnings) };
    },
  },
  "anova.lm2": {
    call: (i, o: Opts) => {
      const f1 = fitLm(i, o);
      const f0 = fitLm(i, o, true);
      const a = anova(f0, f1);
      return { ...table(a), warnings: own(a.warnings, [...f0.warnings, ...f1.warnings]) };
    },
  },
  "influence.lm": {
    call: (i, o: Opts) => {
      const f = fitLm(i, o);
      return {
        hat: lmHatvalues(f), rstandard: lmRstandard(f, o.type === undefined ? {} : { type: o.type }), rstudent: lmRstudent(f),
        cooks: lmCooksDistance(f), dffits: lmDffits(f), covratio: lmCovratio(f), dfbetas: colMajor(lmDfbetas(f)),
        res: f.residuals, fitted: f.fittedValues, warnings: [],
      };
    },
  },
  glm: { call: (i, o: Opts) => glmSum(fitGlm(i, o), o.dispersion as number | undefined) },
  "residuals.glm": {
    call: (i, o: Opts) => {
      const f = fitGlm(i, o);
      return { res: glmResiduals(f, o.type), fitted: f.fittedValues, eta: f.linearPredictors, warnings: [] };
    },
  },
  "influence.glm": {
    call: (i, o: Opts) => {
      const f = fitGlm(i, o);
      return {
        hat: glmHatvalues(f), rstandard: glmRstandard(f, o.type === undefined ? {} : { type: o.type }), rstudent: glmRstudent(f),
        cooks: glmCooksDistance(f), dffits: glmDffits(f), covratio: glmCovratio(f), warnings: [],
      };
    },
  },
  "predict.glm": {
    call: (i, o: Opts) => {
      const p = glmPredict(fitGlm(i, o), {
        ...(i.newdata === undefined ? {} : { newdata: frame(i.newdata) }),
        ...(o.type === undefined ? {} : { type: o.type }),
      });
      return { fit: p.fit, se: p.seFit, warnings: p.warnings ?? [] };
    },
  },
  "confint.glm": {
    call: (i, o: Opts) => {
      const f = fitGlm(i, o);
      const ci = glmConfint(f, { ...(o.level === undefined ? {} : { level: o.level }), ...(o.test === undefined ? {} : { test: o.test }) });
      const s = glmSummary(f);
      const se: number[] = [];
      let k = 0;
      for (const b of f.coefficients) se.push(Number.isNaN(b) ? NaN : s.stdError[k++]!);
      const z = (lim: number[]) => lim.map((v, j) => (v - f.coefficients[j]!) / se[j]!);
      return { lower: ci.lower, upper: ci.upper, zl: z(ci.lower), zu: z(ci.upper), warnings: [] };
    },
    // R interpolates a spline through its profile on a grid (up to about 5e-4 standard errors from the exact limits,
    // D0514): the limits compared in standard errors from the estimate (zl, zu) within 1e-3, not on their own scale;
    // glmConfint has no warnings (R's are those of the profile's refits)
    options: { skip: ["lower", "upper"], fieldTol: { zl: 1e-3, zu: 1e-3 }, warnings: false },
  },
  "anova.glm": {
    call: (i, o: Opts) => {
      const a = glmAnova(fitGlm(i, o), o.test === undefined ? {} : { test: o.test });
      return { ...table(a), warnings: noSep(a.warnings) };
    },
  },
  "anova.glm2": {
    call: (i, o: Opts) => {
      const a = glmAnova([fitGlm(i, o, true), fitGlm(i, o)], o.test === undefined ? {} : { test: o.test });
      return { ...table(a), warnings: noSep(a.warnings) };
    },
  },
};

// ---- the known differences ----
// The conditions look at the case (R's value or error) and at rStats.js's fit of it (its warnings, convergence,
// residual degrees of freedom), as the triage of experiments/check135-models-log.md sorted them.
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rNums = (c: FuzzCase, field: string): number[] => nums(rValue(c)[field]);
interface GlmInfo { sep: boolean; trunc: boolean; converged: boolean; dev: number; df: number; maxEta: number; hat1: boolean; zeroWeight: boolean; tinyUnits: boolean }
/** The power of the response in the units of a family's deviance (2 - the power of its variance; binomial 0) */
const DEVIANCE_POWER: Record<string, number> = { gaussian: 2, poisson: 1, quasipoisson: 1, Gamma: 0, "inverse.gaussian": -1 };
const QUASI_POWER: Record<string, number> = { constant: 2, mu: 1, "mu^2": 0, "mu^3": -1 };
/** Whether the deviance's units (response and prior weights by their powers of 2) are below 2^-20 */
function tinyDevianceUnits(f: GlmResult, c: FuzzCase): boolean {
  const used = f.priorWeights.map((w) => w > 0);
  const ymax = Math.max(0, ...f.y.filter((_, i) => used[i]).map(Math.abs));
  const wmax = Math.max(0, ...f.priorWeights);
  const ex = (v: number): number => (v > 0 && v < Infinity ? Math.floor(Math.log2(v)) : 0);
  const power = f.family === "quasi" ? (QUASI_POWER[String(c.opts.variance ?? "constant")] ?? 0) : (DEVIANCE_POWER[f.family] ?? 0);
  return power * ex(ymax) + ex(wmax) < -20;
}
const glmInfos = new Map<FuzzCase, GlmInfo | undefined>();
/** rStats.js's fit of a glm case (undefined when it throws) */
function glmInfo(c: FuzzCase): GlmInfo | undefined {
  if (!glmInfos.has(c)) {
    let info: GlmInfo | undefined;
    try {
      const f = fitGlm(c.input, c.opts);
      info = {
        sep: f.warnings.includes(SEPARATION),
        trunc: f.warnings.some((w) => w.startsWith("step size truncated")),
        converged: f.converged,
        dev: f.deviance,
        df: f.dfResidual,
        maxEta: Math.max(...f.linearPredictors.map(Math.abs)),
        hat1: glmHatvalues(f).some((h) => h > 1 - 1e-8),
        zeroWeight: f.weights.some((w, i) => w === 0 && f.priorWeights[i]! > 0),
        tinyUnits: tinyDevianceUnits(f, c),
      };
    } catch {
      info = undefined;
    }
    glmInfos.set(c, info);
  }
  return glmInfos.get(c);
}
const glmIs = (p: (g: GlmInfo) => boolean) => (c: FuzzCase): boolean => { const g = glmInfo(c); return g !== undefined && p(g); };
/**
 * R's deviance of the follow-up functions' cases accepted under D0087, whose values do not record it: R's glm refitted
 * as experiments/fuzz135-models.R fits it (experiments/glm1421-probe1.R and .txt), by the case's function, formula and
 * options
 */
const R_DEVIANCE: Record<string, number> = {
  'residuals.glm y ~ poly(x1, 2) + x2 {"family":"binomial","link":"cloglog","maxit":25,"type":"response"}': 1.4582809146031674e-8,
  'residuals.glm y ~ x1 + x2 {"family":"binomial","link":"cauchit","epsilon":1e-8,"maxit":3,"type":"pearson"}': 4.4296645934798944,
  'influence.glm y ~ x1 + x2 {"family":"binomial","link":"cauchit","maxit":25}': 1.2852526746983693e-7,
  'influence.glm y ~ x1 + x3 {"family":"quasibinomial","link":"cloglog","epsilon":1e-10,"type":"deviance"}': 46.719637082999348,
  'predict.glm y ~ x1 + x3 {"family":"inverse.gaussian","link":"log","epsilon":0.000001,"maxit":50,"type":"response"}': 5.8508666983653962e32,
  'predict.glm y ~ x1 + offset(o) {"family":"Gamma","link":"log","epsilon":1e-8,"maxit":50,"type":"link"}': 30.235454723385324,
  'predict.glm cbind(s, f) ~ x2 + g:x1 {"family":"binomial","type":"response"}': 5.2572590718309782e-10,
  'predict.glm y ~ x1 {"family":"binomial","link":"cloglog","type":"link"}': 6.2340888001814038e-10,
};
/** R's deviance of a glm case: recorded by glm and anova.glm (the last residual deviance), else from R_DEVIANCE */
function rDeviance(c: FuzzCase): number {
  if (c.fn === "glm") return rNums(c, "deviance")[0] ?? NaN;
  if (c.fn === "anova.glm") return rNums(c, "Resid. Dev").at(-1) ?? NaN;
  return R_DEVIANCE[`${c.fn} ${c.input.formula} ${JSON.stringify(c.opts)}`] ?? NaN;
}
/**
 * Whether rStats.js's fit is at least as good as R's: its deviance not above R's (relative 1e-9), so that a difference of
 * the iterations (D0087's halving) is accepted only where rStats.js does not stop short of R (D1419)
 */
const fitNotWorse = (c: FuzzCase): boolean => {
  const g = glmInfo(c), r = rDeviance(c);
  return g !== undefined && g.dev <= r + 1e-9 * Math.abs(r);
};
const truncNotWorse = (c: FuzzCase): boolean => glmIs((g) => g.trunc)(c) && fitNotWorse(c);
const lmDf = (c: FuzzCase): number => { try { return fitLm(c.input, c.opts).dfResidual; } catch { return NaN; } };

/** x1 near 1e8 (1e8 + noise) */
const bigX1 = (c: FuzzCase): boolean => nums(c.input.data.x1).some((v) => Math.abs(v - 1e8) < 1e3);
/** Whether rStats.js's glmConfint of the case throws */
const confintThrows = (c: FuzzCase): boolean => {
  try {
    const f = fitGlm(c.input, c.opts);
    glmConfint(f, { ...(c.opts.level === undefined ? {} : { level: c.opts.level }), ...(c.opts.test === undefined ? {} : { test: c.opts.test }) });
    return false;
  } catch {
    return true;
  }
};
/** The limits of a confint case: R's z (in standard errors) and rStats.js's, NaN where missing */
const confintZ = (c: FuzzCase): { r: number[]; js: number[] } => {
  const v = CALLS["confint.glm"]!.call(c.input, c.opts) as { zl: number[]; zu: number[] };
  return { r: [...rNums(c, "zl"), ...rNums(c, "zu")], js: [...v.zl, ...v.zu] };
};
const SEP_REASON = "D0104: separated data (or a fit whose linear predictor still moves at R's convergence): R's coefficients are only where its iterations stopped, so everything computed from them differs";
const STEP_REASON = "D0087: rStats.js halves a step that increases the deviance (glm2's rule) where R accepts it, so the iterations (and a fit stopped by maxit) differ";
const CLAMP_REASON = "D0088, D0090, D0103: an unconverged fit going to |eta| beyond 30: R clamps the inverse links (logit, probit, cauchit, cloglog; the log link's mean at eps below eta = -36) and their derivatives there, so its iterations and residuals differ (probe 2, case 1516: the same coefficients, a mean of exp(-65) taken as 2.2e-16 by R)";
const TINY_UNITS = "D1012: a fit whose deviance is in tiny units (a response near 1e-8 with gaussian, quasi, poisson; near 1e6 and more with inverse.gaussian): R's rule |dev - dev_old| / (|dev| + 0.1) < epsilon stops it after one iteration (iter 1, `converged`) far from the maximum with the log or inverse links (probe 2: slopes 0.435 and -0.063 where the maximum is at 0.282 and 0.184), at it with the identity link; rStats.js applies the rule with 0.1 in the deviance's units (since 1.35.0, BUG-models-6) and gives the maximum likelihood fit (more iterations; maxit 3 then ends unconverged)";
const KNOWN: KnownFuzz[] = [
  // lm
  { fn: "lm", when: rWarns(/essentially perfect fit/), reason: "D0975: an exact fit's t statistics, R² and F are ratios of rounding residue" },
  { fn: "confint.lm", when: rWarns(/NaNs produced/), reason: "D0976: no residual degrees of freedom: NaN limits without R's warning from qt" },
  { fn: "influence.lm", when: (c) => lmDf(c) === 1, reason: "D0892: one residual degree of freedom: sigma(i) 0 / 0, NaN in rStats.js; R NaN, 0 or Inf as rounding falls" },
  { fn: "influence.lm", when: (c) => lmDf(c) > 1 && rNums(c, "hat").some((h) => h > 1 - 1e-8), reason: "D0975: leaving a row out gives an exact fit (the other rows of its cells fitted exactly): sigma(i) exactly 0 in rStats.js (rstudent, dffits, dfbetas ±Inf, covratio 0), rounding residue in R (NaN or 1e8)" },
  // glm
  { fn: "glm", when: glmIs((g) => g.sep), reason: SEP_REASON },
  { fn: "glm", when: rError(/NA\/NaN\/Inf in 'x'/), reason: "D0471: the inverse Gaussian family with a step to a negative mean: halved in rStats.js, R goes on to NaN working weights and fails" },
  { fn: "glm", when: truncNotWorse, reason: STEP_REASON },
  { fn: "glm", when: glmIs((g) => !g.converged && g.maxEta > 30), reason: CLAMP_REASON },
  { fn: "glm", when: glmIs((g) => g.tinyUnits), reason: TINY_UNITS },
  { fn: "residuals.glm", when: glmIs((g) => g.tinyUnits), reason: TINY_UNITS },
  { fn: "predict.glm", when: glmIs((g) => g.tinyUnits), reason: TINY_UNITS },
  // (one row in group a: its slope cannot be estimated. R warns too when x1 is 1e9 times larger; the fits agree)
  { fn: "predict.glm", when: (c) => c.input.formula === "y ~ x1 * g" && c.opts.family === "gaussian" && c.r.warnings.length === 0 && nums(c.input.data.x1).every((v) => Math.abs(v) < 1e-7) && (c.input.data.g as string[]).filter((l) => l === "a").length === 1, reason: "1.49.2: a prediction that is not estimable is told also when the covariate is about 1e-9: R's check of it is absolute" },
  { fn: "anova.glm", when: glmIs((g) => g.tinyUnits), reason: TINY_UNITS },
  // (influence.glm #1540, gaussian inverse link on y near 1e-8: was taken by SEP_REASON until 1.35.1 P3/p3l, when glm's
  // separation test took the inverse link's eta, near 1e8 here, as unitless (BUG-reg-14; R's glm gives no such warning:
  // experiments/check1351-p3l-fixes1.json, glm))
  { fn: "influence.glm", when: glmIs((g) => g.tinyUnits), reason: TINY_UNITS },
  { fn: "glm", when: (c) => rNums(c, "aic")[0] === Infinity, reason: "D0101: the gaussian AIC with rows of weight 0: R Inf" },
  { fn: "glm", when: (c) => rValue(c).df === 0, reason: "D0975: no residual degrees of freedom: the deviance is rounding residue, and the AIC of Gamma and inverse.gaussian takes its logarithm" },
  { fn: "glm", when: glmIs((g) => g.zeroWeight), reason: "D0090: a working weight below the range of the doubles is 0 in rStats.js (\"observations with zero weight not used for calculating dispersion\"); R clamps mu.eta at eps" },
  { fn: "residuals.glm", when: glmIs((g) => g.sep), reason: SEP_REASON },
  { fn: "residuals.glm", when: rError(/inner loop 1/), reason: "D0471: the inverse Gaussian family with a step to an invalid mean: halved in rStats.js; R cannot correct the step" },
  { fn: "residuals.glm", when: truncNotWorse, reason: STEP_REASON },
  { fn: "residuals.glm", when: glmIs((g) => !g.converged && g.maxEta > 30), reason: CLAMP_REASON },
  { fn: "residuals.glm", when: (c) => c.opts.link === "cauchit" && glmIs((g) => g.maxEta < 30 && g.converged)(c), reason: "D0104, D0090: a cauchit fit of nearly separated data (probe 2, case 1458: the maximum likelihood fit has deviance 1e-7, R and rStats.js stop at 8.28 after 14 and 12 iterations; R clamps the cauchit mean at eps): both coefficients are where the iterations stopped" },
  { fn: "influence.glm", when: glmIs((g) => g.sep), reason: SEP_REASON },
  { fn: "influence.glm", when: glmIs((g) => g.df === 1), reason: "D0892: one residual degree of freedom: sigma(i) 0 / 0, NaN in rStats.js; R NaN, 0 or Inf as rounding falls" },
  { fn: "influence.glm", when: glmIs((g) => g.hat1), reason: "D0893: a row with leverage 1: rstudent NaN in rStats.js, R ±Inf from a residual of rounding residue" },
  { fn: "influence.glm", when: rWarns(/observations with zero weight/), reason: "D0515: the influence measures return no warnings (R's of the dispersion with rows of weight 0)" },
  { fn: "influence.glm", when: rError(/NA\/NaN\/Inf in 'x'/), reason: "D0471: the inverse Gaussian family with a step to a negative mean" },
  { fn: "influence.glm", when: truncNotWorse, reason: STEP_REASON },
  { fn: "influence.glm", when: glmIs((g) => !g.converged && g.maxEta > 30), reason: CLAMP_REASON },
  { fn: "influence.glm", when: (c) => bigX1(c) && c.input.formula.includes("x3"), reason: "D0121: x1 near 1e8 with the nearly collinear x3 (and an intercept): the unconverged Gamma iterates of R and rStats.js differ by 3e-8 relative (probe 2, case 1594: rStats.js's deviance is the smaller), Cook's distances by 2e-6" },
  { fn: "predict.glm", when: rError(/singular matrix 'a' in solve/), reason: "D1005: predict(glm, se.fit = TRUE) with a column near 1e8 (1e8 + noise) and an intercept: R fails (\"singular matrix 'a' in solve\"), also without newdata; without se.fit it predicts, and on the column shifted by -1e8 its standard errors agree with rStats.js's to about 1e-8 (probe 2)" },
  { fn: "predict.glm", when: truncNotWorse, reason: STEP_REASON },
  { fn: "predict.glm", when: rWarns(/observations with zero weight/), reason: "D0515: glmPredict returns no warnings (R's of the dispersion with rows of weight 0)" },
  { fn: "predict.glm", when: glmIs((g) => !g.converged && g.maxEta > 30), reason: CLAMP_REASON },
  { fn: "anova.glm", when: rError(/no valid set of coefficients|^NA\/NaN\/Inf in 'x'/), reason: "D1013: R's anova.glm fails (\"no valid set of coefficients has been found\") when the refit of a smaller model has no valid first step from the family's start (poisson identity, inverse.gaussian; cases 2004, 2051); rStats.js starts that refit again from the intercept-only fit (since 1.35.0, BUG-models-7) and gives the table" },
  { fn: "anova.glm", when: (c) => rNums(c, "Resid. Df").at(-1) === 0 && rWarns(/NaNs produced/)(c), reason: "D0975: no residual degrees of freedom, an exact fit whose residual deviances are rounding residue (R -3.4e-17 and -2.6e-16, case 2064): R warns \"NaNs produced\" without a test column, rStats.js has no warning (the table agrees; the case was hidden by BUG-models-1 before 1.35.0)" },
  { fn: "anova.glm", when: (c) => c.opts.family === "Gamma" && c.input.formula === "y ~ x1 + x3" && c.input.weights === true, reason: "Allowed (case 2007, unresolved): F and its p-value 7e-6 relative from R's with the same deviances: the Pearson dispersion of a Gamma fit (x3 aliased, weights) stopped by the rule on the deviance's relative change (1e-8), which the Pearson statistic does not share" },
  { fn: "anova.glm", when: glmIs((g) => !g.converged), reason: "D0513: glmAnova warns that a model has not converged" },
  // (R's fit has rank 6 of 5, coefficients of 1e15 and converged = FALSE; with epsilon = 1e-8 it is rStats.js's)
  { fn: "anova.glm", when: (c) => c.input.formula === "y ~ x1 * g" && c.opts.family === "poisson" && c.opts.epsilon === 1e-10 && rNums(c, "Resid. Dev").at(-1) === 14.995886492656277, reason: "1.52.1: one row in group a, so that a column of x1:g is a combination of the others (1 degree of freedom), and group c all 0: as its weights vanish R takes the rounding of that column for a direction, and ends at 14.996, below the least deviance (15.19967, that of group b alone); case 1925" },
  { fn: "anova.glm", when: truncNotWorse, reason: STEP_REASON },
  { fn: "anova.glm2", when: glmIs((g) => !g.converged), reason: "D0513: glmAnova warns that a model has not converged" },
  // (optional: case 2101, separated data, stops where R does on Linux x86_64 since 1.42.1 and elsewhere on macOS arm64,
  // the last bits of the drifting iterates)
  { fn: "anova.glm2", when: glmIs((g) => g.sep), reason: SEP_REASON, optional: true },
  { fn: "confint.glm", when: glmIs((g) => g.sep), reason: SEP_REASON },
  { fn: "confint.glm", when: glmIs((g) => !g.converged), reason: "D0514: glmConfint iterates the fit to convergence before profiling; R profiles about its unconverged fit (or finds the better solution and stops)" },
  { fn: "confint.glm", when: rError(/missing value where TRUE\/FALSE needed|no valid set of coefficients/), reason: "D1006: R's confint for a glm fails (\"missing value where TRUE/FALSE needed\" with no or one residual degree of freedom of an estimated dispersion; \"no valid set of coefficients has been found\" from a refit of its profile with the Gamma or inverse.gaussian default link); rStats.js returns the limits (NaN where the profile is not defined)" },
  { fn: "confint.glm", when: (c) => /x4|x3|I\(x1\^2\)/.test(c.input.formula) && (bigX1(c) || c.input.formula.includes("x4")) && confintZ(c).r.some((z) => Number.isNaN(z) || z === 0), reason: "D0121: nearly collinear columns (x4 = x1 + x2 rounded, or x1 near 1e8 with x3 or x1^2): the profile of a coefficient is not identified to rounding (probe 1: the likelihood ratio statistic at both programs' limits is 0); R's limits and rStats.js's (NaN) both unreliable" },
  { fn: "confint.glm", when: rError(/NA\/NaN\/Inf in 'x'/), reason: "D0471: the inverse Gaussian family with a step to a negative mean in a refit of R's profile (case 1884): R fails, rStats.js halves the step (it threw before 1.35.0's BUG-models-4)" },
  // (1.47.0: every limit is checked to be a root of the profile: an infinite limit where the profile is flat up to where
  // its fits leave the double range, NaN where the computed profile jumps over the cutoff; experiments/w147/w1num2/log.md, item 7)
  { fn: "confint.glm", when: (c) => confintZ(c).js.some((v) => v === Infinity || v === -Infinity), reason: "D1500: a flat profile (separated or saturated binomial data, a quasi-separated logit fit): rStats.js's limit is infinite (the likelihood ratio statistic stays 0 up to where the fits leave the double range); R's is where its grid or its refits end" },
  { fn: "confint.glm", when: (c) => { const z = confintZ(c); return z.js.some((v, k) => Number.isNaN(v) && !Number.isNaN(z.r[k]!)); }, reason: "D0470 (unresolved): NaN limits where the restricted fits of the profile still fail after the 1.35.0 fixes of BUG-models-4 and 5 (no valid start even halfway back, or no convergence by either rule: cases 1800 and 1840 with test = \"Rao\", 1852 x1 + x3 nearly collinear, 1907 cloglog), and from 1.47.0 where the computed profile jumps over the cutoff (restricted fits that reach other maxima from other starts: cauchit, inverse Gaussian with the log link; D1500); experiments/check135-fix-probe3.R could not check R's limits there (its own refits fail at them), and where it could (1907) R's other limits are off the cutoff (z -0.42 against 1.96)" },
  {
    fn: "confint.glm",
    // checked: every limit R leaves NA lies beyond the reach of R's default profile, maxsteps (10) steps of del = zmax / 5
    // standard errors with zmax = qnorm(1 - (1 - level) / 8) (confint's alpha (1 - level) / 4; ?profile.glm)
    when: (c) => {
      const z = confintZ(c), level = (c.opts.level as number | undefined) ?? 0.95, reach = 2 * qnorm(1 - (1 - level) / 8);
      const na = z.r.map((v, k) => Number.isNaN(v) && !Number.isNaN(z.js[k]!));
      return na.some(Boolean) && na.every((x, k) => !x || Math.abs(z.js[k]!) > reach);
    },
    reason: "D1534 (r-fails; UNRESOLVED-models-1 until 1.47.0): a limit far out (a cauchit fit of five binomial counts: 16.7 to 18.3 standard errors, case 1868; a logit fit of x1 near 1e-8 and its square: 6.6, case 1893): R's default profile ends before the cutoff (maxsteps 10 of zmax / 5 standard errors) and its limit is NA; with maxsteps = 200 R gives rStats.js's limits (experiments/w147/w3/33-confint-glm.R)",
  },
  { fn: "confint.glm", when: (c) => { const z = confintZ(c); return z.js.every((v, k) => Number.isNaN(v) === Number.isNaN(z.r[k]!)); }, reason: "D0514: R's spline through its profile is off by more than the 4.5e-4 standard errors seen before: up to 0.26 standard errors (probe 1, case 1854; also 1838, 1840, 1862, 1869, 1898); rStats.js's limits give the likelihood ratio statistic of the cutoff exactly" },
  ...["glm", "predict.glm", "residuals.glm", "influence.glm", "anova.glm2"].map((fn): KnownFuzz => ({ fn, when: (c) => /no valid set of coefficients|^NA\/NaN\/Inf in 'x'/.test(c.r.error ?? ""), reason: "D1013: R's glm stops (\"no valid set of coefficients has been found\", or \"NA/NaN/Inf in 'x'\" after an infinite working response) where the first step from the family's start leaves the range of the link; rStats.js starts again from the constant linear predictor and returns the fit (1.49.2)" })),
];

describe("R's lm and glm on random data, formulas and options (fuzz135-models)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
    // FUZZ_DUMP: also the known difference each differing case falls under (for the triage's counts)
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c, i) => {
        const f = CALLS[c.fn]!;
        const options = typeof f.options === "function" ? f.options(c) : f.options;
        if (compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options).length === 0) return;
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c))!;
        (by[`${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  });
});

