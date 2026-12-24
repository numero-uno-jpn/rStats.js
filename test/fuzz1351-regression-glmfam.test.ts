// glm with the negative binomial family (MASS's negative.binomial(theta)) crossed with glm's own options and the input
// axes, on covering arrays (1.42.1, experiments/fuzz1351-regression-glmfam.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-glmfam.json). R's family is recorded as family = list(family =
// "negative.binomial", theta, link); R's glm.control as the case gives it (R's defaults otherwise).
import { describe, expect, it } from "vitest";
import { glm, glmSummary, type GlmResult } from "../src/entries/tests.js";
import { makeFamily } from "../src/models/glmFamily.js";
import { checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-glmfam";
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

/** rStats.js's family of a case: R's list(family, theta, link) with the link a name or { power } */
function familyOf(): Opts {
  const f = raw.family as In;
  const link = f.link === undefined ? undefined : typeof f.link === "string" ? f.link : { power: nums((f.link as In).power)[0]! };
  return { family: "negative.binomial", theta: nums(f.theta)[0]!, ...(link === undefined ? {} : { link }) };
}

function fit(i: In): { fit: GlmResult; names: string[] } {
  const d = frameOf(i);
  const o: Opts = { family: familyOf() };
  if (raw.epsilon !== undefined) o.epsilon = nums(raw.epsilon)[0];
  if (raw.maxit !== undefined) o.maxit = nums(raw.maxit)[0];
  if (raw.start !== undefined) o.start = nums(raw.start);
  const weights = raw.weights === undefined ? undefined : typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  const offset = raw.offset === undefined ? undefined : typeof raw.offset === "string" ? raw.offset : nums(raw.offset);
  if (weights !== undefined) o.weights = weights;
  if (offset !== undefined) o.offset = offset;
  if (i.form === "matrix") {
    const cols = strs(i.columns);
    const x = d.y.map((_, r) => cols.map((c) => d[c]![r] as number));
    if (raw.intercept !== undefined) o.intercept = raw.intercept === true || raw.intercept === "TRUE";
    const f = glm(x, d.y, o);
    return { fit: f, names: [...(o.intercept === false ? [] : ["(Intercept)"]), ...cols] };
  }
  if (raw.contrasts !== undefined) o.contrasts = { g: "contr.sum" };
  if (raw.levels !== undefined) o.levels = { g: strs((raw.levels as In).g) };
  const f = glm((i.formula as string).replace(OFFSET_TERM, ""), d, o);
  return { fit: f, names: f.coefNames };
}

const CALLS: Record<string, FuzzCall> = {
  glm: {
    call: (i) => {
      const { fit: f, names } = fit(i);
      return glmRec(f, names, nums((i.data as In).y).length < 5000);
    },
    options: { tol: 1e-6 },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };
// (the knowns call a case again: each computed once)
Object.assign(CALLS, onceEach(CALLS));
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

const near = (a: number, b: number, tol: number): boolean => a === b || Math.abs(a - b) <= tol * Math.abs(b);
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
/**
 * rStats.js's deviance (its family's contributions, accurate where a mean is near its response) at R's fitted values;
 * NaN where R's fitted values are not recorded
 */
function devAtRFitted(c: FuzzCase): number {
  const d = c.input.data as In;
  const y = nums(d.y);
  const o = c.opts;
  const given = o.weights === undefined ? y.map(() => 1) : typeof o.weights === "string" ? nums(d.w) : nums(o.weights);
  const rows = y.flatMap((v, i) => (Number.isFinite(v) ? [i] : []));
  const mu = nums(rv(c).fitted);
  if (mu.length !== rows.length) return NaN;
  const fam = makeFamily({ family: "negative.binomial", theta: nums((o.family as In).theta)[0]! });
  return rows.reduce((s, i, k) => s + (given[i]! > 0 ? fam.devContribution(y[i]!, mu[k]!, given[i]!) : 0), 0);
}
/**
 * rStats.js's fit at least as good as R's on the criterion of the fit, the deviance (theta known): not above R's, nor
 * above the deviance at R's fitted values (R's own deviance loses digits on rows of weight 1e8, D1419) (relative 1e-9)
 */
function fitBetter(c: FuzzCase): boolean {
  if (c.r.value === undefined || "error" in ours(c)) return false;
  const a = oursDev(c), b = Math.max(rDev(c), Number.isNaN(devAtRFitted(c)) ? -Infinity : devAtRFitted(c));
  return a <= b + 1e-9 * Math.abs(b);
}
const oursWarns = (c: FuzzCase, re: RegExp): boolean => ((ours(c).warnings ?? []) as string[]).some((w) => re.test(w));
const scaled = (c: FuzzCase): boolean => has(c, "scaleTiny") || has(c, "scaleHuge");

/**
 * The tables agree (relative 1e-5) except in the rows where R's standard error overflowed or underflowed (Inf or 0: t
 * 0 or Inf, p 1 or 0)
 */
function tableAgreesButOverflow(c: FuzzCase): boolean {
  const a = nums(ours(c).table), b = nums(rv(c).table);
  if (a.length === 0 || a.length !== b.length) return false;
  for (let j = 0; j < b.length; j += 4) {
    if (b[j + 1] === Infinity || b[j + 1] === 0) continue;
    for (let k = j; k < j + 4; k++) if (!(near(a[k]!, b[k]!, 1e-5) || Math.abs(a[k]! - b[k]!) <= 1e-9)) return false;
  }
  return true;
}
const HALVED = /step size truncated due to increasing deviance/;

/**
 * Whether the likelihood is at a stationary point at rStats.js's fitted values in the directions of the intercept and of
 * x (the identity link: the mean is linear in both; relative to the sum of the absolute terms)
 */
function atMaximum(c: FuzzCase): boolean {
  const d = c.input.data as In, y = nums(d.y), x = nums(d.x), mu = nums(ours(c).fitted), theta = nums((c.opts.family as In).theta)[0]!;
  const o = c.opts, w = o.weights === undefined ? y.map(() => 1) : typeof o.weights === "string" ? nums(d.w) : nums(o.weights);
  const rows = y.flatMap((v, i) => (Number.isFinite(v) ? [i] : []));
  if (mu.length !== rows.length || mu.some((m) => !(m > 0))) return false;
  const terms = rows.map((i, k) => (w[i]! * (y[i]! - mu[k]!)) / (mu[k]! + mu[k]! ** 2 / theta));
  return [terms, terms.map((t, k) => t * x[rows[k]!]!)].every((g) => Math.abs(g.reduce((t, v) => t + v, 0)) <= 1e-5 * g.reduce((t, v) => t + Math.abs(v), 0));
}

// ---- the known differences ----
const KNOWN: KnownFuzz[] = [
  {
    fn: "glm",
    when: (c) => scaled(c) && c.r.value !== undefined && coefficientsAgree(c) && (zInvariant(c) || tableAgreesButOverflow(c)),
    reason: "D1412 (r-fails): x in units of 1e-300 or 1e300 (its coefficient near 1e300 or 1e-300): R's standard error of x overflows or underflows in summary (Inf or 0, t 0 or Inf, p 1 or 0); checked: the coefficients agree, and rStats.js's t statistics and p-values are those of the same fit with x scaled to about 1 by a power of 2, or (a loose epsilon, a fit stopped by maxit, whose iterates move with the units) the rest of the table agrees with R's",
  },
  {
    fn: "glm",
    when: (c) => /^(object of type 'closure' is not subsettable|attempt to set an attribute on NULL|NA\/NaN\/Inf in 'x')/.test(c.r.error ?? "") && scaled(c) && !("error" in ours(c)),
    reason: "D1412 (r-fails): x near 1e300 or 1e-300: R's first step has non-finite coefficients and R stops with an internal error (\"object of type 'closure' is not subsettable\" with a start given on an aliased column, \"attempt to set an attribute on NULL\", \"NA/NaN/Inf in 'x'\"); rStats.js returns its fit (with R's warnings: non-finite coefficients, did not converge)",
  },
  {
    fn: "glm",
    when: (c) => c.r.value !== undefined && !("error" in ours(c)) && oursDev(c) < 1e-12 && Math.abs(rDev(c)) < 1e-4,
    reason: "D0975, D1419's kind: an exact fit (a constant response, one to three residual degrees of freedom): rStats.js's deviance is 0 or below 1e-12, R's rounding residue of its deviance formula (up to 9e-8, or below 0: -1.1e-5 with a weight of 1e8, -2.2e-8); the dispersion, standard errors and t statistics are ratios of rounding residue in both, and coefficients of an aliased direction differ",
  },
  {
    fn: "glm",
    when: (c) => fitBetter(c) && (!coefficientsAgree(c) || oursWarns(c, HALVED) || rv(c).converged === false),
    reason: "D0087's kind (r-inaccurate): R stops elsewhere (\"algorithm did not converge\" at maxit 2 or 25, its step accepted where the deviance increases or diverges, \"NaNs produced\" on a power link) or rStats.js halves a step R accepts; rStats.js's fit is at least as good on the deviance (not above R's, nor above the deviance at R's fitted values)",
  },
  {
    fn: "glm",
    when: (c) => /no valid set of coefficients has been found/.test(c.r.error ?? "") && !("error" in ours(c)) && (atMaximum(c) || oursWarns(c, /did not converge/)),
    reason: "1.49.2 (r-fails): the first step from the family's start has means that are not above 0 (identity link) and R asks for starting values; rStats.js starts again from other values, and returns the fit where it is at the maximum (checked: the score in the directions of the intercept and of x is 0), or with \"algorithm did not converge\" where maxit ran out",
  },
];

describe("glm with the negative binomial family and glm's options on covering arrays against R (fuzz1351-regression-glmfam)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
