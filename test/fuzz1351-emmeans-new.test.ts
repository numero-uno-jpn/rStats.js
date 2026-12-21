// The emmeans options of 1.35.0 on covering arrays of their options, the fit and input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-emmeans-new.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-emmeans-new.json): bias.adjust and sigma of summary, confint and test and as the defaults of emmeans,
// emtrends and ref_grid; regrid's bias.adjust and sigma; two-sided formulas with adjust; mult.levs; counterfactuals;
// joint_tests's showconf; the comparison arrows of plot. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/entries/tests.js";
import { glmer, lmer } from "../src/entries/mixed.js";
import {
  emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid, regrid, type EmmGrid, type EmmSummary,
} from "../src/entries/emmeans.js";
import { emmPlotData } from "../src/entries/plot.js";
import { manova } from "../src/entries/multivariate.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-emmeans-new";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const FACTORS = new Set(["A", "B", "F", "S"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
interface Model { f: string; family?: string; link?: string; mixed?: boolean; mlm?: boolean }
/** The fits of the experiment by name (its MODELS) */
const MODELS: Record<string, Model> = {
  default: { f: "log(y) ~ A + B + x" },
  sqrt: { f: "sqrt(y) ~ A * B + x" },
  ident: { f: "y ~ A + x" },
  logit: { f: "yb ~ A + x", family: "binomial" },
  probit: { f: "cbind(sc, fc) ~ A + B + x", family: "binomial", link: "probit" },
  poisson: { f: "cnt ~ A + x", family: "poisson" },
  gamma: { f: "yg ~ A + x", family: "Gamma", link: "log" },
  lmer: { f: "log(y) ~ A + x + (1 | S)", mixed: true },
  glmer: { f: "yb ~ A + x + (1 | S)", family: "binomial", mixed: true },
  tdefault: { f: "log(y) ~ A * x" },
  tident: { f: "y ~ A * x" },
  tlogit: { f: "yb ~ A * x", family: "binomial" },
  tpoisson: { f: "cnt ~ A * x", family: "poisson" },
  // (R's lm with a matrix response is rStats.js's manova fit)
  two: { f: "cbind(y1, y2) ~ A + x", mlm: true },
  four: { f: "cbind(y1, y2, y3, y4) ~ A + x", mlm: true },
  jdefault: { f: "y ~ A * B + x" },
  jnox: { f: "y ~ A * B" },
  jpoisson: { f: "cnt ~ A * B + x", family: "poisson" },
  jlmer: { f: "y ~ A * B + x + (1 | S)", mixed: true },
  pfive: { f: "y ~ F" },
  pby: { f: "y ~ A * B" },
};
/** The fit of a case and its warnings */
function fitOf(i: Input): { fit: object; warnings: string[] } {
  const m = MODELS[i.model as string]!;
  const d = frame(i.data);
  const family = m.family === undefined ? undefined : { family: m.family, ...(m.link === undefined ? {} : { link: m.link }) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fit: any = m.mlm ? manova(m.f, d) : m.mixed
    ? (family === undefined ? lmer(m.f, d, { REML: true }) : glmer(m.f, d, family as never))
    : family === undefined ? lm(m.f, d) : glm(m.f, d, { family: family as never });
  return { fit, warnings: noSep(fit.warnings ?? []) };
}
/**
 * rStats.js's own warning when glm's linear predictor still moved in the last step (D0104: separated data), which R
 * does not give; left out of the comparison of the warnings (the cases whose fits differ are known below)
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
/** A summary as the experiment records it (sumtab), the names prefixed */
function table(s: EmmSummary, prefix = ""): Fields {
  const out: Fields = { [`${prefix}cols`]: s.columns, [`${prefix}mesg`]: s.messages };
  for (const [k, v] of Object.entries(s.data)) out[`${prefix}${k}`] = v;
  return out;
}
/** Warnings in R's order, each once */
const uniq = (...ws: readonly (readonly string[])[]): string[] => noSep([...new Set(ws.flat())]);
const sigmaOf = (o: Opts): Opts => (o.sigma === undefined ? {} : { sigma: Array.isArray(o.sigma) ? nums(o.sigma) : Number(o.sigma) });
/** The options of the summaries (R's names camel-cased by checkFuzz) */
function sumOpts(o: Opts, i?: Input): Opts {
  const out: Opts = { ...o, ...sigmaOf(o) };
  // (the counterfactual variables from the input: camelOptions reads the strings of a vector as numbers)
  if (i?.cf !== undefined) out.counterfactuals = [i.cf].flat();
  if (o.null !== undefined) out.null = Array.isArray(o.null) ? nums(o.null) : Number(o.null);
  return out;
}
/** An emm_list's two summaries (emm. and con.) or a grid's summary */
function listTable(res: EmmGrid | { emmeans?: EmmGrid; emtrends?: EmmGrid; contrasts: EmmGrid }): Fields & { warnings: string[] } {
  if ("contrasts" in res) {
    const first = (res as { emmeans?: EmmGrid }).emmeans ?? (res as { emtrends?: EmmGrid }).emtrends!;
    const a = emmSummary(first);
    const b = emmSummary(res.contrasts);
    return { ...table(a, "emm."), ...table(b, "con."), warnings: uniq(a.warnings, b.warnings) };
  }
  const s = emmSummary(res as EmmGrid);
  return { ...table(s), warnings: s.warnings };
}

const CALLS: Record<string, FuzzCall> = {
  "summary.emmGrid": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      let e = emmeans(fit, "A");
      if (i.grid === "pairs") e = pairs(e);
      const s = emmSummary(e, sumOpts(o));
      return { ...table(s), warnings: uniq(warnings, noSep(s.warnings)) };
    },
  },
  "confint.emmGrid": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const s = emmConfint(emmeans(fit, "A"), sumOpts(o));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
  },
  "test.emmGrid": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const s = emmTest(emmeans(fit, "A"), sumOpts(o));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
  },
  "emmeans.new": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const t = listTable(emmeans(fit, i.specs as string, sumOpts(o, i)));
      return { ...t, warnings: uniq(warnings, t.warnings) };
    },
  },
  "emtrends.new": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const t = listTable(emtrends(fit, i.specs as string, { var: "x", ...sumOpts(o) }));
      return { ...t, warnings: uniq(warnings, t.warnings) };
    },
  },
  "ref_grid.new": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const s = emmSummary(refGrid(fit, sumOpts(o, i)));
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
  },
  "joint_tests.new": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      const s = jointTests(fit, o);
      const out: Fields = { cols: s.columns };
      for (const [k, v] of Object.entries(s.data)) out[k] = v;
      return { ...out, warnings: uniq(warnings, s.warnings) };
    },
    // D0842: R's joint_tests rounds F to 3 decimals and df2 to 2 in its data frame (Chisq is the rounded F times df1)
    options: { fieldTol: { "F.ratio": 5.0001e-4, Chisq: 3.0001e-3, df2: 5.0001e-3 } },
  },
  "regrid.new": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      let g = regrid(emmeans(fit, "A"), sumOpts(o));
      if (i.after === "pairs") g = pairs(g);
      const s = emmSummary(g);
      return { ...table(s), warnings: uniq(warnings, s.warnings) };
    },
  },
  "plot.emmGrid": {
    call: (i, o: Opts) => {
      const { fit, warnings } = fitOf(i);
      // R's adjust is that of the comparisons (comparisonAdjust), its int.adjust that of the intervals (adjust)
      const { adjust, intAdjust, ...rest } = o;
      const p = emmPlotData(emmeans(fit, i.specs as string), {
        ...rest,
        ...(adjust === undefined ? {} : { comparisonAdjust: adjust }),
        ...(intAdjust === undefined ? {} : { adjust: intAdjust }),
      });
      const rows = p.layers.means;
      // NEW-emm-1 (design): emmPlotData names the interval's ends lower.CL and upper.CL also where the df are infinite
      // (R's plot data: asymp.LCL and asymp.UCL); compared under R's names
      const asymp = rows.length > 0 && rows.every((r) => r.df === Infinity);
      const rename = (c: string): string => (asymp && c === "lower.CL" ? "asymp.LCL" : asymp && c === "upper.CL" ? "asymp.UCL" : c);
      const cols = Object.keys(rows[0] ?? {}).map(rename);
      const names = Object.keys(rows[0] ?? {});
      const out: Fields = { cols };
      names.forEach((c, k) => (out[cols[k]!] = rows.map((r) => r[c] as number | string)));
      return { ...out, warnings: uniq(warnings, p.meta.warnings) };
    },
  },
};

// ---- the known differences ----
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
/** The call's result of a case (undefined where it throws) */
function jsResult(c: FuzzCase, input: Input = c.input): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
/**
 * The case's input with the covariate x moved back to ordinary units: the axes offset (x + 1e8), scaleHuge (x times
 * 1e300) and scaleTiny (x times 1e-300) undone, in the reverse order of the experiment's
 */
function unscaled(c: FuzzCase): { input: Input; factor: number } {
  let x = nums(c.input.data.x);
  let factor = 1;
  if (has(c, "offset")) x = x.map((v) => v - 1e8);
  if (has(c, "scaleTiny")) { x = x.map((v) => v / 1e-300); factor *= 1e-300; }
  if (has(c, "scaleHuge")) { x = x.map((v) => v / 1e300); factor *= 1e300; }
  return { input: { ...c.input, data: { ...c.input.data, x } }, factor };
}
/**
 * rStats.js's result does not depend on the units of x (as the means at the covariate's mean, the contrasts and tests
 * do not): the same within 1e-6 (relative, absolute below 1) with x moved back to ordinary units, the trends scaled by
 * the factor and the grid's x column left out; so a difference from R there is R's loss of accuracy in those units
 */
const invariant = (c: FuzzCase): boolean => {
  if (!has(c, "offset") && !has(c, "scaleHuge") && !has(c, "scaleTiny")) return false;
  const a = jsResult(c);
  const { input, factor } = unscaled(c);
  const b = jsResult(c, input);
  if (a === undefined || b === undefined) return false;
  return Object.keys(b).every((k) => {
    if (k === "warnings" || k === "x" || k.endsWith(".x")) return true;
    const va = [a[k]].flat() as unknown[];
    const vb = [b[k]].flat() as unknown[];
    if (va.length !== vb.length) return false;
    const trend = /x\.trend$/.test(k) || (c.fn === "emtrends.new" && /(^|\.)(SE|estimate|lower\.CL|upper\.CL|asymp\.LCL|asymp\.UCL)$/.test(k));
    return va.every((v, j) => {
      const w = vb[j];
      if (typeof v !== "number" || typeof w !== "number") return v === w;
      const s = trend ? w / factor : w;
      if (Number.isNaN(v) || Number.isNaN(s)) return Number.isNaN(v) && Number.isNaN(s);
      if (!Number.isFinite(s)) return v === s;
      return Math.abs(v - s) <= 1e-6 * Math.max(1, Math.abs(s));
    });
  });
};
/** rStats.js's glm fit of the case warns of separation (D0104) */
const glmSep = (c: FuzzCase): boolean => {
  const m = MODELS[c.input.model as string];
  if (m?.family === undefined || m.mixed) return false;
  try {
    const d = frame(c.input.data);
    return glm(m.f, d, { family: { family: m.family, ...(m.link === undefined ? {} : { link: m.link }) } as never }).warnings.includes(SEPARATION);
  } catch {
    return false;
  }
};
const LME4_CONV = /convergence code|max\|grad\||nearly unidentifiable|unable to evaluate scaled gradient|degenerate +Hessian|Model failed to converge|Hessian is numerically singular/;
// lme4's convergence warnings (and its optimiser's with the tighter stopping rules) are not rStats.js's (D0542, D0556):
// the warnings of those cases are not compared
// (the mixed fit's criterion and theta are recorded beside the value to tell its differences; not compared)
for (const f of Object.values(CALLS)) {
  const base = f.options;
  f.options = (c: FuzzCase) => {
    const o = typeof base === "function" ? base(c) : base;
    return { ...o, skip: [...(o?.skip ?? []), "fit.crit", "fit.theta"], warnings: !rWarns(LME4_CONV)(c) };
  };
}
/** rStats.js's mixed fit of a case: its criterion (-2 log L; the REML criterion for lmer) against R's and theta */
function mixedFit(c: FuzzCase): { r: number; js: number; rTheta: number[]; jsTheta: number[] } | undefined {
  const v = (c.r.value ?? {}) as Record<string, unknown>;
  if (v["fit.crit"] === undefined) return undefined;
  try {
    const { fit } = fitOf(c.input);
    const f = fit as { REMLcrit?: number; logLik: number; theta: number[] };
    return { r: nums(v["fit.crit"])[0]!, js: f.REMLcrit ?? -2 * f.logLik, rTheta: nums(v["fit.theta"]), jsTheta: f.theta };
  } catch {
    return undefined;
  }
}
/** rStats.js's mixed fit is lower than lme4's (D0542, D0555), or the same with theta apart (a flat criterion) */
const mixedFitDiffers = (c: FuzzCase): boolean => {
  const k = mixedFit(c);
  if (k === undefined) return false;
  const tol = 1e-8 * Math.max(1, Math.abs(k.r));
  if (k.js < k.r - tol) return true;
  if (k.js > k.r + tol) return false;
  return k.jsTheta.some((v, j) => Math.abs(v - k.rTheta[j]!) > 1e-7 * Math.max(1e-300, Math.abs(k.rTheta[j]!)) || (v === 0) !== (k.rTheta[j] === 0));
};
const UNITS = "D0121, D0122, D0839, NEW-emm-3 (r-inaccurate): a covariate at 1e8 + x, 1e300 x or 1e-300 x: rStats.js's result is the same with x in ordinary units (the means at the covariate's mean, their contrasts and tests do not depend on its units; the trends scale), R's is not: its lm and glm lose the covariate's digits or the covariate itself at those scales (the QR's squared norms underflow or overflow), its estimability check is in the units of the data, and its covariances of the grid overflow (NaN, Inf, \"Negative variance estimate obtained!\")";
const SEP = "D0104: separated data: glm's coefficients are where the iterations stopped (rStats.js warns), so the means and everything from them differ";
const LME4_FAIL = "D1099 (NEW-mixed-1, r-fails): lme4 fails to fit with a covariate at 1e300 or 1e-300 (\"objective in x0 returns NA\", \"Downdated VtV is not positive definite\", \"PIRLS loop resulted in NaN value\"); rStats.js fits (cf. D0560)";
const ALPHA = "D0401 (NEW-emm-4, D0401): emmPlotData's alpha outside (0, 1) is an error; R's plot gives the means with arrows of NA (alpha 0, 1 or above)";
const OFFSET = "D1110 (NEW-emm-5, rStats.js's limitation): a covariate at 1e8 + x: the grid's covariance is an explicit matrix whose entries are 1e16 times the variances of the means, so l'Vl cancels and rStats.js's standard errors, like R's, keep only a few digits (they differ from rStats.js's own with x in ordinary units), and rows whose covariate is nearly aliased with the intercept (a relative spread of 2e-8) are not estimable in rStats.js's check; R's lm and glm lose digits there too (D0121, D0122, D0839)";
const MIXED_FIT = "D0542, D0555: the mixed fit: rStats.js's criterion is lower than lme4's (with the tighter stopping rules), or the same with theta apart by more than 1e-7 (a flat criterion), so the means and everything from them differ";
const PTUKEY = "D0575: the studentized range with df below 2 (or a t quantile with df 0): NaN in both, R warns \"NaNs produced\"";
const MVT = "D1031: adjust = \"mvt\" (the default of consec) in a family with a non-estimable row: R warns \"'mvt' adjustment not available due to missing values\" (and gives NaN); rStats.js adjusts over the estimable rows";
const DUNNETTX = "D0836: dunnettx (the default of trt.vs.ctrl): rStats.js's p-values are Dunnett's exact ones, R's its own approximation";
const MLM_RANK = "D1111 (NEW-emm-6, unsupported): emmeans of a multivariate lm: rStats.js's fit is manova's, which needs residuals of full rank (here fewer residual df than responses); R's lm(cbind()) gives the grid";
const JOINT_CONF = "D1047: the (confounded) row of joint_tests: R's Chisq is not its F times df1 (R's own p-value is rStats.js's)";
const JOINT_FAIL = "D1043: R's joint_tests fails (\"numbers of columns of arguments do not match\") for y ~ A * B with an empty cell; rStats.js gives the table";
const JOINT_DUP = "D1112 (NEW-emm-7, r-fails): joint_tests(by = \"B\") of a fit with an empty cell and x at 1e300 stops (\"factor level [2] is duplicated\"); rStats.js gives the table";
const JOINT_NEST = "D1113 (NEW-emm-9, unsupported): jointTests with by where the empty cells make a factor nested in the by variable (\"'by' is not supported with nested factors\"); R gives the table";
const CF_NA = "D1114 (NEW-emm-8, r-fails): counterfactual means of a fit with non-estimable combinations: R gives NA for every mean and contrast of the grid (the regrid of a grid with an NA row, cf. D1040), with asymptotic columns; rStats.js gives the estimable ones";
const GLMER_FAIL = "D1102 (NEW-mixed-4): glmer of a binary response on 6 or 8 rows in groups of one or two rows (smallN) whose fixed part is separated (a level or a side of x with all successes or all failures: glm warns that the data may be separated; experiments/w147/w1num/c5-sep.mts): there is no finite maximum, rStats.js's minimiser of the deviance stops (\"did not converge\"), lme4 returns where its optimiser stopped (coefficients near 20, standard errors near 1e3)";
const KNOWN: KnownFuzz[] = [
  ...Object.keys(CALLS).map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "offset") && !invariant(c) && jsResult(c) !== undefined, reason: OFFSET })),
  // (each known difference listed for the functions where it shows, in the three seeds' arrays)
  ...["summary.emmGrid", "test.emmGrid", "emmeans.new", "joint_tests.new", "regrid.new"].map((fn) => ({ fn, when: mixedFitDiffers, reason: MIXED_FIT })),
  ...["summary.emmGrid", "confint.emmGrid", "regrid.new"].map((fn) => ({ fn, when: (c: FuzzCase) => rWarns(/^NaNs produced$/)(c) && nums(((c.r.value ?? {}) as Record<string, unknown>).df).some((v) => v < 2), reason: PTUKEY })),
  { fn: "emtrends.new", when: rWarns(/'mvt' adjustment not available/), reason: MVT },
  { fn: "emmeans.new", when: (c) => /^trt/.test(c.input.specs) && c.opts.adjust === undefined, reason: DUNNETTX },
  { fn: "ref_grid.new", when: (c) => /two|four/.test(c.input.model) && jsResult(c) === undefined, reason: MLM_RANK },
  { fn: "joint_tests.new", when: (c) => ([((c.r.value ?? {}) as Record<string, unknown>)["model term"]].flat() as string[]).includes("(confounded)") && jsResult(c) !== undefined, reason: JOINT_CONF },
  { fn: "joint_tests.new", when: rError(/numbers of columns of arguments do not match/), reason: JOINT_FAIL },
  { fn: "joint_tests.new", when: rError(/factor level \[\d+\] is duplicated/), reason: JOINT_DUP },
  { fn: "joint_tests.new", when: (c) => c.opts.by !== undefined && jsResult(c) === undefined, reason: JOINT_NEST },
  { fn: "emmeans.new", when: (c) => c.opts.counterfactuals !== undefined && nums(((c.r.value ?? {}) as Record<string, unknown>)["emm.response"] ?? ((c.r.value ?? {}) as Record<string, unknown>)["emm.emmean"]).every(Number.isNaN), reason: CF_NA },
  ...["summary.emmGrid", "emmeans.new"].map((fn) => ({ fn, when: (c: FuzzCase) => c.input.model === "glmer" && has(c, "smallN") && jsResult(c) === undefined, reason: GLMER_FAIL })),
  ...Object.keys(CALLS).map((fn) => ({ fn, when: invariant, reason: UNITS })),
  ...["summary.emmGrid", "test.emmGrid", "emtrends.new"].map((fn) => ({ fn, when: glmSep, reason: SEP })),
  ...["summary.emmGrid", "confint.emmGrid", "test.emmGrid", "emmeans.new", "joint_tests.new", "regrid.new"].map((fn) => ({ fn, when: (c: FuzzCase) => (has(c, "scaleHuge") || has(c, "scaleTiny")) && rError(/objective in x0 returns NA|Downdated VtV|PIRLS loop|pwrssUpdate did not converge/)(c), reason: LME4_FAIL })),
  { fn: "plot.emmGrid", when: (c) => c.opts.alpha !== undefined && !(c.opts.alpha > 0 && c.opts.alpha < 1), reason: ALPHA },
];

describe("the emmeans options of 1.35.0 on covering arrays (fuzz1351-emmeans-new)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
