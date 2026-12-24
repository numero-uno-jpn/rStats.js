// glmNb, thetaMl, thetaMd, thetaMm, negativeBinomial (the family under glm) and glmNbAnova of /regression on covering
// arrays of their options and the input axes (1.42.0, experiments/fuzz1351-regression-glmnb.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-glmnb.json). R's fits use glm.control(epsilon = 1e-12) and theta.*
// limit = 100, eps = 1e-12; rStats.js goes to the maximum of the likelihood.
import { describe, expect, it } from "vitest";
import { glm, glmSummary, type GlmResult } from "../src/entries/tests.js";
import { glmNb, glmNbAnova, thetaMd, thetaMl, thetaMm, type GlmNbResult } from "../src/entries/regression.js";
import { makeFamily, negativeBinomialLogDensity } from "../src/models/glmFamily.js";
import { checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-glmnb";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;

// the raw options of the case being compared
let raw: FuzzCase["opts"] = {};
const strs = (v: unknown): string[] => [v].flat().map(String);
type Frame = { y: number[] } & Record<string, (number | string)[]>;
const frameOf = (i: In): Frame => {
  const d = i.data as In;
  return { y: nums(d.y), x: nums(d.x), x2: nums(d.x2), x3: nums(d.x3), g: strs(d.g), w: nums(d.w), lo: nums(d.lo) };
};
const OFFSET_TERM = / \+ offset\(lo\)/;

/** What is compared of a glm fit (R's glm_rec): the table of the coefficients that are not aliased */
function glmRec(f: GlmResult, names: string[], fitted: boolean): Record<string, unknown> {
  const s = glmSummary(f);
  const table = s.estimate.flatMap((_, k) => [s.estimate[k]!, s.stdError[k]!, s.statistic[k]!, s.pValue[k]!]);
  const r: Record<string, unknown> = {
    coefficients: f.coefficients, names, deviance: f.deviance, nullDeviance: f.nullDeviance, aic: f.aic, dfResidual: f.dfResidual,
    dispersion: s.dispersion, table, tableNames: names.filter((_, k) => !Number.isNaN(f.coefficients[k]!)), converged: f.converged,
    warnings: [...f.warnings, ...s.warnings],
  };
  if (fitted) r.fitted = f.fittedValues;
  return r;
}
const nbRec = (f: GlmNbResult, names: string[], fitted: boolean): Record<string, unknown> =>
  ({ ...glmRec(f, names, fitted), theta: f.theta, seTheta: f.seTheta, twoLogLik: f.twoLogLik });

/** The link of a case's options: a name, or { power } */
const linkOf = (): Opts => (raw.link === undefined ? {} : { link: typeof raw.link === "string" ? raw.link : { power: nums((raw.link as In).power)[0]! } });

function nbFit(i: In): { fit: GlmNbResult; names: string[] } {
  const d = frameOf(i);
  const o: Opts = { ...linkOf() };
  if (raw["init.theta"] !== undefined) o.initTheta = nums(raw["init.theta"])[0];
  if (raw.maxit !== undefined) o.maxit = nums(raw.maxit)[0];
  if (raw.start !== undefined) o.start = nums(raw.start);
  if (raw.intercept !== undefined) o.intercept = raw.intercept === true || raw.intercept === "TRUE";
  const weights = raw.weights === undefined ? undefined : typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  const offset = raw.offset === undefined ? undefined : typeof raw.offset === "string" ? raw.offset : nums(raw.offset);
  if (i.form === "matrix") {
    const cols = strs(i.columns);
    const x = d.y.map((_, r) => cols.map((c) => d[c]![r] as number));
    if (weights !== undefined) o.weights = weights;
    if (offset !== undefined) o.offset = offset;
    const fit = glmNb(x, d.y as number[], o);
    return { fit, names: [...(o.intercept === false ? [] : ["(Intercept)"]), ...cols] };
  }
  if (weights !== undefined) o.weights = weights;
  if (offset !== undefined) o.offset = offset;
  if (raw.contrasts !== undefined) o.contrasts = { g: "contr.sum" };
  if (raw.levels !== undefined) o.levels = { g: strs((raw.levels as In).g) };
  const fit = glmNb((i.formula as string).replace(OFFSET_TERM, ""), d, o);
  return { fit, names: fit.coefNames };
}

function thetaCall(fn: "thetaMl" | "thetaMd" | "thetaMm", i: In): Record<string, unknown> {
  const w = raw.weights === undefined ? undefined : nums(raw.weights);
  let t;
  if (i.form === "fit") {
    const f = glm("y ~ x", { y: nums(i.y), x: nums(i.x), w: nums(i.w) }, { family: "poisson", epsilon: 1e-12, maxit: 500, ...(w === undefined ? {} : { weights: "w" }) });
    t = fn === "thetaMl" ? thetaMl(f) : fn === "thetaMd" ? thetaMd(f) : thetaMm(f);
  } else {
    const o = w === undefined ? {} : { weights: w };
    t = fn === "thetaMl" ? thetaMl(nums(i.y), nums(i.mu), o) : fn === "thetaMd" ? thetaMd(nums(i.y), nums(i.mu), i.dfr as number, o) : thetaMm(nums(i.y), nums(i.mu), i.dfr as number, o);
  }
  return { theta: t.theta, ...("se" in t ? { se: t.se } : {}), warnings: t.warnings };
}

const CALLS: Record<string, FuzzCall> = {
  "glm.nb": {
    call: (i) => {
      const { fit, names } = nbFit(i);
      // (R leaves out the fitted values at largeN)
      return nbRec(fit, names, nums((i.data as In).y).length < 5000);
    },
    // (R's glm.nb estimates theta with theta.ml's default eps, an update below 1.2e-4 (session 72, the outside reader's
    // account checked in probe 3): theta to about 1e-7, and the fit with it; SE.theta is that of the previous theta)
    options: { tol: 1e-5, fieldTol: { seTheta: 1e-4 } },
  },
  "theta.ml": { call: (i) => thetaCall("thetaMl", i), options: { tol: 1e-6 } },
  "theta.md": { call: (i) => thetaCall("thetaMd", i), options: { tol: 1e-6 } },
  "theta.mm": { call: (i) => thetaCall("thetaMm", i), options: { tol: 1e-6 } },
  "negative.binomial": {
    call: (i) => {
      const d = frameOf(i);
      const theta = nums(raw.theta)[0]!;
      const link = raw.power !== undefined ? { power: nums(raw.power)[0]! } : raw.link;
      const o: Opts = { family: { family: "negative.binomial", theta, ...(link === undefined ? {} : { link }) }, epsilon: 1e-12, maxit: 200 };
      if (raw.weights !== undefined) o.weights = nums(raw.weights);
      const f = glm(i.formula as string, d, o);
      return glmRec(f, f.coefNames, d.y.length < 5000);
    },
    options: { tol: 1e-6 },
  },
  glm: {
    call: (i) => {
      const f = glm(i.formula as string, frameOf(i), { family: raw.family as Opts });
      return glmRec(f, f.coefNames, true);
    },
  },
  "anova.negbin": {
    call: (i) => {
      const d = frameOf(i);
      const fits = strs(i.formulas).map((fm) => glmNb(fm, d, i.weighted === true || i.weighted === "TRUE" ? { weights: "w" } : {}));
      const a = glmNbAnova(...fits);
      const col = (k: "theta" | "dfResidual" | "twoLogLik" | "df" | "lrStatistic" | "pValue"): number[] => a.rows.map((r) => r[k]);
      return { theta: col("theta"), dfResidual: col("dfResidual"), twoLogLik: col("twoLogLik"), df: col("df"), lrStatistic: col("lrStatistic"), pValue: col("pValue"), warnings: a.warnings };
    },
    // (glm.nb's fits: theta to about 1e-7, glm.nb's tolerance above)
    options: { tol: 1e-5 },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// (the knowns call a case again: each computed once)
const ONCE = onceEach(CALLS);
Object.assign(CALLS, ONCE);
/** rStats.js's value of a case, or its error */
function ours(c: FuzzCase): Record<string, unknown> {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, {}) as Record<string, unknown>;
  } catch (e) {
    return { error: (e as Error).message };
  }
}


const rv = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const has = (c: FuzzCase, a: string): boolean => c.axes?.includes(a) ?? false;
const THETAS = ["theta.ml", "theta.md", "theta.mm"];
const NO_OVERDISPERSION = /^no overdispersion/;
/** rStats.js's thetas of a case (one for a fit, the column of an anova) */
const oursThetas = (c: FuzzCase): number[] => [ours(c).theta ?? []].flat() as number[];
/** theta.* on a weighted fit computed as R does: the fit's responses and means, every weight 1 */
function unweightedOnFit(c: FuzzCase): number {
  const i = c.input;
  const f = glm("y ~ x", { y: nums(i.y), x: nums(i.x), w: nums(i.w) }, { family: "poisson", epsilon: 1e-12, maxit: 500, weights: "w" });
  const y = f.y, mu = f.fittedValues;
  if (c.fn !== "theta.ml" && !(f.dfResidual > 0)) return NaN;
  return c.fn === "theta.ml" ? thetaMl(y, mu).theta : c.fn === "theta.md" ? thetaMd(y, mu, f.dfResidual).theta : thetaMm(y, mu, f.dfResidual).theta;
}
/**
 * The problem R's theta.* solved: the data form as given; a fit's responses and means with every weight 1 (D1407).
 * `ours` is rStats.js's estimate of that problem.
 */
function thetaProblem(c: FuzzCase): { y: number[]; mu: number[]; w: number[]; dfr: number; ours: number } {
  const i = c.input;
  if (i.form === "fit") {
    const f = glm("y ~ x", { y: nums(i.y), x: nums(i.x), w: nums(i.w) }, { family: "poisson", epsilon: 1e-12, maxit: 500, ...(c.opts.weights === undefined ? {} : { weights: "w" }) });
    const ours = c.opts.weights === undefined ? oursThetas(c)[0]! : unweightedOnFit(c);
    return { y: f.y, mu: f.fittedValues, w: f.y.map(() => 1), dfr: f.dfResidual, ours };
  }
  const y = nums(i.y);
  return { y, mu: nums(i.mu), w: c.opts.weights === undefined ? y.map(() => 1) : nums(c.opts.weights), dfr: i.dfr as number, ours: oursThetas(c)[0]! };
}
/** The criterion theta.* minimizes at theta: minus the log-likelihood (ml), |deviance - dfr| (md), |Pearson - dfr| (mm) */
function thetaCriterion(fn: string, p: { y: number[]; mu: number[]; w: number[]; dfr: number }, theta: number): number {
  const { y, mu, w, dfr } = p;
  let s = 0;
  if (fn === "theta.ml") {
    for (let k = 0; k < y.length; k++) if (w[k]! > 0) s -= w[k]! * negativeBinomialLogDensity(y[k]!, theta, mu[k]!);
    return s;
  }
  if (!(theta > 0)) return Math.abs(dfr);
  if (fn === "theta.md") {
    const fam = makeFamily({ family: "negative.binomial", theta });
    for (let k = 0; k < y.length; k++) s += fam.devContribution(y[k]!, mu[k]!, w[k]!);
  } else {
    for (let k = 0; k < y.length; k++) s += w[k]! * ((y[k]! - mu[k]!) / mu[k]!) ** 2 * (mu[k]! / (1 + mu[k]! / theta));
  }
  return Math.abs(s - dfr);
}
/** rStats.js's theta at least as good as R's on R's own problem (and the two differ) */
function thetaBetter(c: FuzzCase): boolean {
  const rt = nums(rv(c).theta)[0];
  if (rt === undefined || Number.isNaN(rt)) return false;
  const p = thetaProblem(c);
  if (Number.isNaN(p.ours)) return false;
  const [a, b] = [thetaCriterion(c.fn, p, p.ours), thetaCriterion(c.fn, p, rt)];
  return a <= b + 1e-9 * Math.max(Math.abs(b), c.fn === "theta.ml" ? 0 : Math.abs(p.dfr));
}
/** rStats.js's value of a case with x (and x2 = 2 x) multiplied by s: the fit in other units */
function oursScaled(c: FuzzCase, s: number): Record<string, unknown> {
  const d = c.input.data as In;
  const input = { ...c.input, data: { ...d, x: nums(d.x).map((v) => v * s), x2: nums(d.x2).map((v) => v * s) } };
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(input, {}) as Record<string, unknown>;
  } catch (e) {
    return { error: (e as Error).message };
  }
}
/**
 * rStats.js's z statistics and p-values do not depend on the units of x: the same at x scaled to about 1 by a power
 * of 2 (an exact change of units)
 */
function zInvariant(c: FuzzCase): boolean {
  const x = nums((c.input.data as In).x).filter(Number.isFinite);
  const m = Math.max(...x.map(Math.abs));
  if (!(m > 0)) return false;
  const a = ours(c), b = oursScaled(c, 2 ** -Math.round(Math.log2(m)));
  const ta = nums(a.table), tb = nums(b.table);
  if (ta.length === 0 || ta.length !== tb.length) return false;
  return ta.every((v, k) => k % 4 < 2 || near(tb[k]!, v, 1e-6) || Math.abs(tb[k]! - v) <= 1e-9);
}
/** The coefficients of R and rStats.js agree (relative 1e-6, absolute below 1) */
const coefficientsAgree = (c: FuzzCase): boolean => {
  const a = nums(ours(c).coefficients), b = nums(rv(c).coefficients);
  return a.length === b.length && a.every((v, k) => (Number.isNaN(v) && Number.isNaN(b[k]!)) || Math.abs(v - b[k]!) <= 1e-6 * Math.max(1, Math.abs(b[k]!)));
};
const oursDev = (c: FuzzCase): number => ours(c).deviance as number;
const rDev = (c: FuzzCase): number => nums(rv(c).deviance)[0]!;
const oursWarns = (c: FuzzCase, re: RegExp): boolean => ((ours(c).warnings ?? []) as string[]).some((w) => re.test(w));
/** rStats.js's fit at least as good as R's on the criterion of the fit: the deviance (theta known), 2 log-likelihood (glm.nb) */
function fitBetter(c: FuzzCase): boolean {
  if (c.r.value === undefined || "error" in ours(c)) return false;
  if (c.fn === "glm.nb") {
    const a = ours(c).twoLogLik as number, b = nums(rv(c).twoLogLik)[0]!;
    return a >= b - 1e-9 * Math.abs(b);
  }
  return oursDev(c) <= rDev(c) + 1e-9 * Math.abs(rDev(c));
}
/**
 * rStats.js's deviance (its family's contributions, accurate where a mean is near its response) at R's fitted values of
 * a negative.binomial case; NaN where R's fitted values are not recorded
 */
function devAtRFitted(c: FuzzCase): number {
  const y = nums((c.input.data as In).y);
  const o = c.opts;
  const given = o.weights === undefined ? y.map(() => 1) : typeof o.weights === "string" ? nums((c.input.data as In).w) : nums(o.weights);
  const rows = y.flatMap((v, i) => (Number.isFinite(v) ? [i] : []));
  const mu = nums(rv(c).fitted);
  if (mu.length !== rows.length) return NaN;
  const fam = makeFamily({ family: "negative.binomial", theta: nums(o.theta)[0]! });
  return rows.reduce((s, i, k) => s + (given[i]! > 0 ? fam.devContribution(y[i]!, mu[k]!, given[i]!) : 0), 0);
}
/**
 * The rows R's glm.nb fitted (the response not missing), their responses and prior weights: twice the log-likelihood at
 * R's theta and fitted means computed with rStats.js's densities (accurate at a theta of 1e15, where R's lgamma
 * differences are not)
 */
function twoLogLikAtR(c: FuzzCase): number {
  const y = nums((c.input.data as In).y);
  const given = raw.weights === undefined ? y.map(() => 1) : typeof raw.weights === "string" ? nums((c.input.data as In).w) : nums(raw.weights);
  const rows = y.flatMap((v, i) => (Number.isFinite(v) ? [i] : []));
  const mu = nums(rv(c).fitted), theta = nums(rv(c).theta)[0]!;
  if (mu.length !== rows.length) return NaN;
  return 2 * rows.reduce((s, i, k) => s + (given[i]! > 0 ? given[i]! * negativeBinomialLogDensity(y[i]!, theta, mu[k]!) : 0), 0);
}
/** The relative spread of x: (max - min) / max |x| */
const xSpread = (c: FuzzCase): number => {
  const x = nums((c.input.data as In).x).filter(Number.isFinite);
  return (Math.max(...x) - Math.min(...x)) / Math.max(...x.map(Math.abs));
};
const near = (a: number, b: number, tol: number): boolean => a === b || Math.abs(a - b) <= tol * Math.abs(b);

const KNOWN: KnownFuzz[] = [
  ...["glm.nb", "theta.ml", "theta.md", "anova.negbin"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^missing value where TRUE\/FALSE needed/.test(c.r.error ?? "") && oursThetas(c).includes(Infinity),
    reason: "D1410 (r-fails): no overdispersion at the fit's means (the likelihood of theta rises to the Poisson limit: constant or nearly Poisson responses, 3 to 5 rows): R's theta.ml steps to a negative or NaN theta and stops with \"missing value where TRUE/FALSE needed\" (glm.nb and anova.negbin through it); rStats.js returns theta = Infinity, the Poisson fit, with the warning \"no overdispersion\" (Choice 7 of oracle/glmnb-behaviour.md)",
  })),
  ...THETAS.map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^missing value where TRUE\/FALSE needed/.test(c.r.error ?? "") && (has(c, "scaleHuge") || has(c, "scaleTiny")) && Number.isFinite(oursThetas(c)[0]!),
    reason: "D1412 (r-fails): responses and means near 1e300 or 1e-300: (y - mu)^2 overflows, or the score's terms underflow, in R's theta.* (Inf or 0, then NaN and \"missing value where TRUE/FALSE needed\"); rStats.js scales the sums (session 71, item 5)",
  })),
  {
    fn: "theta.md",
    when: (c) => c.input.form === "fit" && /^thetaMd: dfr must be positive/.test(String(ours(c).error)) && c.r.value !== undefined,
    reason: "D1415 (design): a fit with no residual degrees of freedom (3 rows, one NA, two coefficients): no moment estimate (the deviance equals dfr = 0 only at theta = 0); rStats.js's error \"dfr must be positive\"; R's theta.md returns a value of its Newton path (0 with \"estimate truncated at zero\", or 92.3; probe 5: 1.4e114 at dfr 0)",
  },
  ...THETAS.map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.input.form === "fit" && c.opts.weights !== undefined && c.r.value !== undefined && near(unweightedOnFit(c), nums(rv(c).theta)[0]!, 1e-6),
    reason: "D1407 (r-bug, Choice 16 of oracle/glmnb-behaviour.md): theta.ml, theta.md and theta.mm of a weighted glm fit: R uses the fit's responses and means with every weight 1 (checked: R's value is rStats.js's estimate without weights on the same fit); rStats.js uses the fit's prior weights, so that thetaMl(fit) is glmNb's theta at its fit and the data form with weights",
  })),
  ...THETAS.map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.value !== undefined && thetaBetter(c),
    reason: "D1406, D1408 (r-bug): R's theta.* stops away from its estimate (\"iteration limit reached\", Newton steps to the far end of the line: 1e-20 or 1e8 to 1e255 where the likelihood has its maximum near 0.001 to 1; theta.md's 0 \"estimate truncated at zero\" where the deviance stays below dfr up to the Poisson limit; overflow near 1e300); checked on R's own problem (a fit's weights 1, D1407): rStats.js's theta is at least as good on the criterion itself (the log-likelihood, |deviance - dfr|, |Pearson statistic - dfr|)",
  })),
  ...["glm.nb", "negative.binomial"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (has(c, "scaleTiny") || has(c, "scaleHuge")) && c.r.value !== undefined && coefficientsAgree(c) && zInvariant(c),
    reason: "D1412 (r-fails): x in units of 1e-300 or 1e300 (its coefficient near 1e300 or 1e-300): R's standard error of x overflows or underflows in summary (Inf or 0, z 0 or Inf, p 1 or 0); checked: the coefficients agree, and rStats.js's z statistics and p-values are those of the same fit with x scaled to about 1 by a power of 2",
  })),
  ...["glm.nb", "negative.binomial"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.value !== undefined && !("error" in ours(c)) && Math.abs(rDev(c)) < 1e-6 && Math.abs(oursDev(c)) < 1e-6,
    reason: "D0975's kind (design): the means reach the responses (deviance 0 up to rounding: a constant response, or separation on 3 to 5 rows): the coefficients that do not change the fit, the standard errors (dispersion 0, or 0/0) and the statistics are rounding residue in both",
  })),
  {
    fn: "negative.binomial",
    when: (c) => oursWarns(c, /the data may be separated/) && fitBetter(c),
    reason: "D0104 (separation): the linear predictor still moves at convergence (a mean going to 0: separated data); R's coefficients are only where its iterations stopped; rStats.js's fit is at least as good (deviance, or 2 log-likelihood)",
  },
  ...["glm.nb", "negative.binomial"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => !coefficientsAgree(c) && fitBetter(c),
    reason: "D0087's kind (r-inaccurate): R stops elsewhere (\"algorithm did not converge\", a step accepted where the deviance increases, a flat direction of an ill-conditioned fit: weights of 1e8, x in extreme units); rStats.js's fit is at least as good on the criterion itself (the deviance with theta known, 2 log-likelihood for glm.nb)",
  })),
  {
    fn: "negative.binomial",
    when: (c) => coefficientsAgree(c) && (oursWarns(c, /step size truncated due to increasing deviance/) || nums(rv(c).converged)[0] === 0),
    reason: "D0087: rStats.js halves a step that increases the deviance (glm2's rule, with its warning \"step size truncated due to increasing deviance\") where R accepts it, or R's iterations do not settle within maxit 200 (\"algorithm did not converge\"); the coefficients agree",
  },
  {
    fn: "negative.binomial",
    when: (c) => has(c, "weightsExtreme") && oursDev(c) > rDev(c) && oursDev(c) <= devAtRFitted(c),
    reason: "D1419 (r-inaccurate): R's deviance of a row of weight 1e8 whose mean is within 1e-8 of its response loses its digits (its contribution -2.8e-8, below 0; the textbook formula in doubles at R's fitted values gives R's deviance to the last digit, 8.4667e-5); at R's own fitted values the deviance is 8.46955e-5, above rStats.js's 8.46954e-5 (1.42.1, experiments/glm1421-log.md): rStats.js's fit is the better one, the coefficients within 2e-4",
  },
  {
    fn: "negative.binomial",
    when: (c) => /^0s in V\(mu\)/.test(String(ours(c).error)) && nums(rv(c).converged)[0] === 0,
    reason: "D0087's kind: the identity link with a small theta on 3 to 5 rows: rStats.js's halved steps reach a mean of 0 and stop with R's own error \"0s in V(mu)\"; R's path stops at the boundary, unconverged, with \"NaNs produced\"",
  },
  {
    fn: "glm.nb",
    when: (c) => /^no valid set of coefficients has been found/.test(c.r.error ?? "") && !("error" in ours(c)),
    reason: "D1413, D1013's kind (r-fails): a refit inside glm.nb (the identity, sqrt or power links, a start given, x in extreme units) has no valid first step from where the previous fit stopped (\"no valid set of coefficients has been found: please supply starting values\"); rStats.js halves an invalid step back and returns its fit (with glm's warnings, or \"alternation limit reached\", where it does not converge)",
  },
  ...["glm.nb", "negative.binomial"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^(object of type 'closure' is not subsettable|NA\/NaN\/Inf in 'x')/.test(c.r.error ?? "") && (has(c, "scaleHuge") || has(c, "scaleTiny")) && !("error" in ours(c)),
    reason: "D1412 (r-fails): x near 1e300 or 1e-300 with a log or power link: R's first step has non-finite coefficients, and R then stops with an internal error (\"object of type 'closure' is not subsettable\", \"NA/NaN/Inf in 'x'\"); rStats.js returns its fit (scaled columns; where the first step also fails, the unconverged fit with R's warnings)",
  })),
  {
    fn: "negative.binomial",
    when: (c) => nums(c.opts.theta)[0] === Infinity && /^no valid set of coefficients/.test(c.r.error ?? ""),
    reason: "D1417 (design): the family with theta = Inf: R's negative.binomial(Inf) has no valid first step (\"no valid set of coefficients has been found\"); rStats.js's family at theta = Infinity is the Poisson family (its variance mu, the deviance and the weights in the Poisson form)",
  },
  {
    fn: "glm.nb",
    when: (c) => (ours(c).theta as number) === Infinity && nums(rv(c).theta)[0]! > 1e6 && (raw = c.opts, twoLogLikAtR(c) <= (ours(c).twoLogLik as number) + 1e-9 * Math.abs(ours(c).twoLogLik as number)),
    reason: "D1411 (r-inaccurate): no overdispersion: the likelihood rises to the Poisson limit; R's glm.nb stops at a theta of 1e7 to 1e15 (\"NaNs produced\"), where its deviance, null deviance and twologlik lose digits (lgamma(theta + y) - lgamma(theta) and log((y + theta)/(mu + theta)) at theta 1e12: 0.3 in 2 log-likelihood, 0 at 1e15); checked: the likelihood at R's theta and fitted means, from accurate densities, is not above rStats.js's Poisson limit",
  },
  {
    fn: "glm.nb",
    when: (c) => coefficientsAgree(c) && near(ours(c).theta as number, nums(rv(c).theta)[0]!, 1e-5) && nums((c.input.data as In).y).some((v) => v > 0 && v < 1),
    reason: "D1409 (r-bug; the owner's decision of session 72): responses between 0 and 1 (the counts plus 0.5): R's deviance takes y log(max(1, y)/mu), not a deviance there (0.693 at y = 0.5 for a perfect fit); rStats.js's deviance and null deviance use y log(y/mu); the fit, theta and the likelihood agree",
  },
  {
    fn: "glm.nb",
    when: (c) => {
      const names = (ours(c).names ?? []) as string[], k = names.indexOf("x");
      return k >= 0 && Number.isNaN((ours(c).coefficients as number[])[k]!) && Number.isFinite(nums(rv(c).coefficients)[k]!) && xSpread(c) < 1e-6;
    },
    reason: "D1414 (design): the rank tolerance: x = 1e8 + x in units of 1e-300 (relative spread 1e-8) with a weight of 1e8: its weighted residual on the intercept is about 1e-12 of its norm; rStats.js's glmNb keeps glm's default QR tolerance 1e-11 (it has no epsilon) and aliases x, R's glm.nb with the experiment's control epsilon 1e-12 uses min(1e-7, epsilon/1000) = 1e-15 and keeps it (probe 5: the tolerance follows epsilon; probe 6, D: with the default control R's glm.nb fails on such a case, \"missing value where TRUE/FALSE needed\", and keeps x from epsilon 1e-10)",
  },
  {
    fn: "anova.negbin",
    when: (c) => {
      const o = ours(c);
      if (c.r.value === undefined || "error" in o) return false;
      const [ot, ol, rt, rl] = [nums(o.theta), nums(o.twoLogLik), nums(rv(c).theta), nums(rv(c).twoLogLik)];
      return ot.length === rt.length && ot.every((t, k) => (near(t, rt[k]!, 1e-5) && near(ol[k]!, rl[k]!, 1e-7)) || ol[k]! >= rl[k]! - 1e-9 * Math.abs(rl[k]!) || rt[k]! > 1e6);
    },
    reason: "The kinds of glm.nb above in anova's fits: R's theta far out (1e7 to 1e17, where its twologlik loses its digits: -512, 0, 24, 3648; D1411's kind), R stopping elsewhere (D0087's kind), or R's inner glm.fit warning \"algorithm did not converge\" at the experiment's epsilon 1e-12 (x in extreme units, an offset near 1e8) with the same fits; checked row by row: rStats.js's theta and 2 log-likelihood agree with R's, or its likelihood is at least R's, or R's theta is beyond 1e6",
  },
  {
    fn: "anova.negbin",
    when: (c) => /^(names\(\) applied to a non-vector|missing value where TRUE\/FALSE needed)/.test(c.r.error ?? "") && (has(c, "scaleHuge") || has(c, "scaleTiny")) && !("error" in ours(c)),
    reason: "D1412 (r-fails): x near 1e300 or 1e-300: a fit of R's glm.nb has non-finite coefficients (\"names() applied to a non-vector\") or its theta.ml overflows (\"missing value where TRUE/FALSE needed\"); rStats.js returns the table",
  },
  ...["glm.nb", "anova.negbin"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^R did not return within/.test(c.r.error ?? "") && !("error" in ours(c)),
    reason: "D1413 (r-fails): R's glm.nb does not return within 30 s on extreme data (x near 1e8 with ties, an exactly aliased column, a non-log link); the experiment stops waiting",
  })),
  ...["negative.binomial"].map((fn): KnownFuzz => ({ fn, when: (c) => /no valid set of coefficients|^NA\/NaN\/Inf in 'x'/.test(c.r.error ?? ""), reason: "D1013: R's glm stops (\"no valid set of coefficients has been found\", or \"NA/NaN/Inf in 'x'\" after an infinite working response) where the first step from the family's start leaves the range of the link; rStats.js starts again from the constant linear predictor and returns the fit (1.49.2)" })),
];


describe("glmNb, theta.*, the negative binomial family and glmNbAnova on covering arrays against R (fuzz1351-regression-glmnb)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
