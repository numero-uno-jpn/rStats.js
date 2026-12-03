// emmeans on lm and glm fits and the mixed models (lme4, lmerTest, emmeans with pbkrtest's Kenward-Roger df) on random
// data with random formulas and options (1.35.0; experiments/fuzz135-emmixed.R, experiments/check135-emmixed-log.md):
// emmeans (specs, by, at, weights, regrid, the summaries' infer, level, adjust and type), contrast (the methods, adjust,
// ref, reverse), joint_tests and emtrends of lm and glm fits; lmer (REML and ML; random intercepts, slopes, uncorrelated
// terms, nested and crossed factors) with its fixed effects, standard errors, theta, VarCorr, likelihood, conditional
// modes and fitted values; lmerTest's summary (Satterthwaite) and anova (types I to III); the comparison of two nested
// fits; confint (Wald and profile); predict (newdata, re.form, allow.new.levels, se.fit); emmeans, contrasts and
// joint_tests of lmer fits with each df method; glmer (binomial, poisson; nAGQ 0, 1 and above) and its emmeans. R's
// fits use tighter stopping rules of lme4's optimiser (the experiment's header). Each case is one R call; see
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { glm, lm, type GlmFamilySpec } from "../src/entries/tests.js";
import {
  confintLmer, glmer, glmerSummary, lmer, lmerAnova, lmerPredict, lmerSummary, type LmerResult, type LmerVarCorr,
  type GlmerResult,
} from "../src/entries/mixed.js";
import { contrast, emmeans, emmSummary, emtrends, jointTests, pairs, regrid, type EmmGrid, type EmmSummary } from "../src/entries/emmeans.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, fuzzCases, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type CompareOptions, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-emmixed";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const FACTORS = new Set(["A", "B", "C", "S", "I", "N"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
const arr = <T>(v: T | T[] | undefined): T[] | undefined => (v === undefined ? undefined : ([v].flat() as T[]));

// ---- emmeans ----
/** A summary as the experiment records it: its columns, one field per column, R's annotations */
function table(s: EmmSummary): Fields {
  return { cols: s.columns, ...s.data, mesg: s.messages, warnings: noSep(s.warnings) };
}
/**
 * rStats.js's own warning when glm's linear predictor still moved in the last step (D0104: separated data), which R
 * does not give; left out of the comparison of the warnings (the cases whose fits differ are known below)
 */
const SEPARATION = "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)";
const noSep = (w: readonly string[]): string[] => w.filter((v) => v !== SEPARATION);
const fitLm = (i: Input) => {
  const d = frame(i.data);
  return lm(i.formula, d, "w" in d ? { weights: "w" } : {});
};
const fitGlm = (i: Input) => {
  const family: GlmFamilySpec = { family: i.family };
  if (i.link !== undefined && i.link !== null) family.link = i.link;
  return glm(i.formula, frame(i.data), { family });
};
/** The options of emmeans (by, at, weights, regrid, lmer.df) */
function emmOptions(o: Opts): Record<string, unknown> {
  const e: Record<string, unknown> = {};
  if (o.by !== undefined) e.by = o.by;
  if (o.weights !== undefined) e.weights = o.weights;
  if (o.regrid !== undefined) e.regrid = o.regrid;
  if (o.lmerDf !== undefined) e.lmerDf = o.lmerDf;
  if (o.at !== undefined) e.at = Object.fromEntries(Object.entries(o.at as Record<string, unknown>).map(([k, v]) => [k, arr(v)]));
  return e;
}
/** The options of the summary (infer, level, adjust, type) */
function sumOptions(s: Opts | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s ?? {})) out[k] = k === "infer" ? arr(v) : v;
  return out;
}
/** contrast(e, method, adjust, ref), or pairs(e, reverse = TRUE) (R's reverse is an argument of pairs only) */
function contrastOf(e: EmmGrid, o: Opts): EmmGrid {
  const co: Record<string, unknown> = {};
  if (o.adjust !== undefined) co.adjust = o.adjust;
  if (o.ref !== undefined) co.ref = o.ref;
  if (o.reverse === true) return pairs(e, { ...co, reverse: true });
  return contrast(e, o.method, co);
}
const emmOf = (fit: object, o: Opts): EmmGrid => emmeans(fit, o.specs, emmOptions(o));

// ---- mixed models ----
/** VarCorr as as.data.frame(VarCorr()) orders it: per term its standard deviations, then its correlations; sigma last */
function sdcor(vc: readonly LmerVarCorr[], sigma?: number): { sdcor: number[]; groups: string[] } {
  const out: number[] = [];
  const groups: string[] = [];
  // (lme4 names a second term of the same grouping factor "S.1", as make.unique; rStats.js's group is the factor's name)
  const seen: Record<string, number> = {};
  for (const t of vc) {
    const q = t.sd.length;
    out.push(...t.sd);
    for (let i = 0; i < q; i++) for (let j = i + 1; j < q; j++) out.push(t.corr[j]![i]!);
    const k0 = seen[t.group] ?? 0;
    seen[t.group] = k0 + 1;
    const name = k0 === 0 ? t.group : `${t.group}.${k0}`;
    for (let k = 0; k < q + (q * (q - 1)) / 2; k++) groups.push(name);
  }
  if (sigma !== undefined) { out.push(sigma); groups.push("Residual"); }
  return { sdcor: out, groups };
}
const ranefFlat = (f: LmerResult | GlmerResult): number[] =>
  f.ranef.flatMap((r) => r.columns.flatMap((_, j) => r.values.map((v) => v[j]!)));
const reml = (o: Opts): boolean => (o.REML === undefined ? true : (o.REML as boolean));
const fitLmer = (i: Input, o: Opts, small = false, data?: DataFrame): LmerResult =>
  lmer(small ? i.small : i.formula, data ?? frame(i.data), { REML: reml(o) });
/** The criterion of a fit (REML criterion or ML deviance) and theta, as the experiment records them for a follow-up */
const fitInfo = (f: LmerResult, sfx = ""): Fields => ({ [`crit${sfx}`]: f.REML ? f.REMLcrit : f.deviance, [`theta${sfx}`]: f.theta });
/** lmerTest::lmer gives the Hessian's warnings when it fits; rStats.js gives them with the tests (D0550) */
const fitWarnings = (f: LmerResult): string[] => [...f.warnings, ...lmerSummary(f).warnings];
function lmerFields(f: LmerResult): Fields {
  const v = sdcor(f.varCorr, f.sigma);
  return {
    fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, sdcor: v.sdcor, vcgroups: v.groups,
    logLik: f.logLik, REMLcrit: f.REML ? f.REMLcrit : NaN, deviance: f.deviance, AIC: f.AIC, BIC: f.BIC, singular: f.singular,
    regroups: f.ranef.map((x) => x.group), ranef: ranefFlat(f), fitted: f.fitted, messages: f.messages, warnings: fitWarnings(f),
  };
}
const fitGlmer = (i: Input, o: Opts): GlmerResult =>
  glmer(i.formula, frame(i.data), {
    family: o.family,
    ...(o.link === undefined ? {} : { link: o.link }),
    ...(o.nAGQ === undefined ? {} : { nAGQ: o.nAGQ }),
  });

/** Warnings in R's order, each once (R's run() keeps unique(w)) */
const uniq = (...ws: readonly (readonly string[])[]): string[] => [...new Set(ws.flat())];
/**
 * D0842: R's joint_tests rounds F to 3 decimals and df2 to 2 in its data frame (Chisq is the rounded F times df1, up
 * to 6 here); rStats.js does not
 */
const JOINT_TOL = { fieldTol: { "F.ratio": 5.0001e-4, Chisq: 3.0001e-3, df2: 5.0001e-3 } };

const CALLS: Record<string, FuzzCall> = {
  "emmeans.lm": { call: (i, o: Opts) => table(emmSummary(emmOf(fitLm(i), o), sumOptions(o.summary))) },
  "contrast.lm": { call: (i, o: Opts) => table(emmSummary(contrastOf(emmOf(fitLm(i), o), o), sumOptions(o.summary))) },
  "emmeans.glm": { call: (i, o: Opts) => table(emmSummary(emmOf(fitGlm(i), o), sumOptions(o.summary))) },
  "contrast.glm": { call: (i, o: Opts) => table(emmSummary(contrastOf(emmOf(fitGlm(i), o), o), sumOptions(o.summary))) },
  joint_tests: {
    call: (i, o: Opts) => {
      const fit = i.family ? fitGlm(i) : fitLm(i);
      const s = jointTests(fit, o.by === undefined ? {} : { by: o.by });
      return { cols: s.columns, ...s.data, warnings: noSep(s.warnings) };
    },
    options: JOINT_TOL,
  },
  regrid: {
    call: (i, o: Opts) => {
      let g = regrid(emmOf(fitGlm(i), o), o.transform === undefined ? {} : { transform: o.transform });
      if (o.pairs === true) g = pairs(g);
      return table(emmSummary(g, sumOptions(o.summary)));
    },
  },
  emtrends: {
    call: (i, o: Opts) => {
      const fit = i.family ? fitGlm(i) : fitLm(i);
      const t = emtrends(fit, o.specs, {
        var: o.var,
        ...(o.maxDegree === undefined ? {} : { maxDegree: o.maxDegree }),
        ...(o.deltaVar === undefined ? {} : { deltaVar: o.deltaVar }),
        ...(o.weights === undefined ? {} : { weights: o.weights }),
      });
      return table(emmSummary(t, sumOptions(o.summary)));
    },
  },
  lmer: { call: (i, o: Opts) => lmerFields(fitLmer(i, o)) },
  "summary.lmerModLmerTest": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, o);
      const s = lmerSummary(f, o.ddf === undefined ? {} : { ddf: o.ddf });
      const cols = s.df === undefined ? ["Estimate", "Std. Error", "t value"] : ["Estimate", "Std. Error", "df", "t value", "Pr(>|t|)"];
      return {
        cols, names: s.names, Estimate: s.estimate, "Std. Error": s.stdError, "t value": s.tValue,
        ...(s.df === undefined ? {} : { df: s.df, "Pr(>|t|)": s.pValue }), ...fitInfo(f), warnings: uniq(fitWarnings(f), s.warnings),
      };
    },
  },
  "anova.lmerModLmerTest": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, o);
      const a = lmerAnova(f, o.type === undefined ? {} : { type: o.type });
      return {
        cols: ["Sum Sq", "Mean Sq", "NumDF", "DenDF", "F value", "Pr(>F)"], terms: a.terms, "Sum Sq": a.sumSq,
        "Mean Sq": a.meanSq, NumDF: a.numDF, DenDF: a.denDF, "F value": a.F, "Pr(>F)": a.pValue, messages: a.messages,
        ...fitInfo(f), warnings: uniq(fitWarnings(f), a.warnings),
      };
    },
  },
  "anova.merMod": {
    call: (i, o: Opts) => {
      // (the fits of one data object, as lmerAnova requires: D0553)
      const d = frame(i.data);
      const f1 = fitLmer(i, o, false, d);
      const f0 = fitLmer(i, o, true, d);
      const a = lmerAnova([f0, f1], { names: ["f0", "f1"], ...(o.refit === undefined ? {} : { refit: o.refit }) });
      return {
        cols: ["npar", "AIC", "BIC", "logLik", "-2*log(L)", "Chisq", "Df", "Pr(>Chisq)"], names: a.names, npar: a.npar,
        AIC: a.AIC, BIC: a.BIC, logLik: a.logLik, "-2*log(L)": a.deviance, Chisq: a.Chisq, Df: a.Df, "Pr(>Chisq)": a.pValue,
        messages: a.messages, ...fitInfo(f0, "0"), ...fitInfo(f1, "1"), warnings: uniq(fitWarnings(f1), fitWarnings(f0), a.warnings),
      };
    },
  },
  "confint.merMod": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, o);
      const ci = confintLmer(f, { ...(o.method === undefined ? {} : { method: o.method }), ...(o.level === undefined ? {} : { level: o.level }) });
      return { names: ci.names, lower: ci.lower, upper: ci.upper, ...fitInfo(f), warnings: uniq(fitWarnings(f), ci.warnings) };
    },
  },
  "predict.merMod": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, { REML: true });
      const p = lmerPredict(f, {
        ...(i.newdata === undefined ? {} : { newdata: frame(i.newdata) }),
        ...(o.reForm === "NA" ? { reForm: false } : {}),
        ...(o.allowNewLevels === undefined ? {} : { allowNewLevels: o.allowNewLevels }),
        ...(o.seFit === undefined ? {} : { seFit: o.seFit }),
      });
      return { fit: p.fit, ...(p.seFit === undefined ? {} : { se: p.seFit }), ...fitInfo(f), warnings: uniq(fitWarnings(f), p.warnings ?? []) };
    },
  },
  "emmeans.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, {});
      const t = table(emmSummary(emmOf(f, o), sumOptions(o.summary)));
      return { ...t, ...fitInfo(f), warnings: uniq(fitWarnings(f), t.warnings as string[]) };
    },
  },
  "contrast.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, {});
      const t = table(emmSummary(contrastOf(emmOf(f, o), o), sumOptions(o.summary)));
      return { ...t, ...fitInfo(f), warnings: uniq(fitWarnings(f), t.warnings as string[]) };
    },
  },
  "joint_tests.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i, {});
      const s = jointTests(f, o.lmerDf === undefined ? {} : { lmerDf: o.lmerDf });
      return { cols: s.columns, ...s.data, ...fitInfo(f), warnings: uniq(fitWarnings(f), s.warnings) };
    },
    options: JOINT_TOL,
  },
  glmer: {
    call: (i, o: Opts) => {
      const f = fitGlmer(i, o);
      const s = glmerSummary(f);
      return {
        fixef: f.fixef, se: f.coefTable.stdError, z: f.coefTable.zValue, p: s.pValue, theta: f.theta,
        sdcor: sdcor(f.varCorr).sdcor, logLik: f.logLik, deviance: f.deviance, AIC: f.AIC, BIC: f.BIC, singular: f.singular,
        messages: f.messages, warnings: f.warnings,
      };
    },
  },
  "emmeans.glmer": {
    call: (i, o: Opts) => {
      const f = fitGlmer(i, { family: o.family, link: o.link });
      let e = emmeans(f, o.specs);
      if (o.method !== "none") e = contrast(e, o.method);
      return { ...table(emmSummary(e, sumOptions(o.summary))), theta: f.theta, deviance: f.deviance, logLik: f.logLik };
    },
  },
};

// ---- the known differences ----
// The conditions look at the case (R's value or error), at which fields differ, and at rStats.js's fit of it (its
// criterion against R's, theta on the boundary), as the triage of experiments/check135-emmixed-log.md sorted them.
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rNums = (c: FuzzCase, field: string): number[] => nums(rValue(c)[field]);
const rStrs = (c: FuzzCase, field: string): string[] => [rValue(c)[field] ?? []].flat() as string[];
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const diffCache = new Map<FuzzCase, Set<string>>();
/** The fields of a case that differ from R's ("throws", "errors" for the error cases) */
function differing(c: FuzzCase): Set<string> {
  if (!diffCache.has(c)) {
    const f = CALLS[c.fn]!;
    const options = typeof f.options === "function" ? f.options(c) : f.options;
    const bad = compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options);
    diffCache.set(c, new Set(bad.map((b) => (b.startsWith("throws") ? "throws" : b.startsWith("R errors") ? "errors" : b.split(/[[:]/)[0]!))));
  }
  return diffCache.get(c)!;
}
/** Whether the case differs only in these fields */
const onlyIn = (...fields: string[]) => (c: FuzzCase): boolean => [...differing(c)].every((f) => fields.includes(f));
/** rStats.js's lmer fit of a case (of its formula, or of the smaller model) */
const fitCache = new Map<FuzzCase, Map<boolean, LmerResult | undefined>>();
function jsFit(c: FuzzCase, small = false): LmerResult | undefined {
  const m = fitCache.get(c) ?? new Map<boolean, LmerResult | undefined>();
  fitCache.set(c, m);
  if (!m.has(small)) m.set(small, jsFitUncached(c, small));
  return m.get(small);
}
function jsFitUncached(c: FuzzCase, small: boolean): LmerResult | undefined {
  try {
    return fitLmer(c.input, c.fn.startsWith("emmeans") || c.fn.startsWith("contrast") || c.fn.startsWith("joint") || c.fn.startsWith("predict") ? {} : c.opts, small);
  } catch {
    return undefined;
  }
}
/** R's criterion of the case's fit and rStats.js's (NaN where rStats.js throws) */
function crits(c: FuzzCase, sfx = ""): { r: number; js: number; rTheta: number[]; jsTheta: number[] } {
  const small = sfx === "0";
  const f = jsFit(c, small);
  const v = rValue(c);
  const r = c.fn === "lmer" ? Number(reml(c.opts) ? v.REMLcrit : v.deviance) : rNums(c, `crit${sfx}`)[0] ?? NaN;
  const js = f === undefined ? NaN : f.REML ? f.REMLcrit : f.deviance;
  return { r, js, rTheta: rNums(c, `theta${sfx}`), jsTheta: f?.theta ?? [] };
}
/** rStats.js's criterion below R's by more than 1e-8 relative: R's optimiser stopped at a worse point */
const jsBetter = (c: FuzzCase): boolean => [""].concat(c.fn === "anova.merMod" ? ["0", "1"] : []).some((sfx) => {
  if (c.fn === "anova.merMod" && sfx === "") return false;
  const k = crits(c, sfx);
  return k.js < k.r - 1e-8 * Math.max(1, Math.abs(k.r));
});
/** rStats.js's criterion above R's by more than 1e-8 relative */
const jsWorse = (c: FuzzCase): boolean => [""].concat(c.fn === "anova.merMod" ? ["0", "1"] : []).some((sfx) => {
  if (c.fn === "anova.merMod" && sfx === "") return false;
  const k = crits(c, sfx);
  return k.js > k.r + 1e-8 * Math.max(1, Math.abs(k.r));
});
/** The same criterion, and theta exactly 0 in rStats.js where R's optimiser stopped short of the boundary */
const boundary = (c: FuzzCase): boolean => [""].concat(c.fn === "anova.merMod" ? ["0", "1"] : []).some((sfx) => {
  if (c.fn === "anova.merMod" && sfx === "") return false;
  const k = crits(c, sfx);
  return !jsBetter(c) && !jsWorse(c) && k.jsTheta.some((t, j) => t === 0 && k.rTheta[j] !== 0);
});
/** lme4's (and its optimiser's) convergence warnings, which rStats.js does not give (D0542, D0556) */
const LME4_CONV = /convergence code|max\|grad\||nearly unidentifiable|unable to evaluate scaled gradient|degenerate +Hessian|unexpected decrease in profile/;
// R's mvt adjustment is Monte Carlo (mvtnorm's default absolute error 1e-3; test/emmeans123.test.ts): the p-values and
// intervals of the cases R adjusted by mvt are compared within MVT_TOL
const MVT_TOL = 2e-3;
for (const fn of ["emmeans.lm", "contrast.lm", "emmeans.glm", "contrast.glm", "regrid", "emmeans.lmer", "contrast.lmer"]) {
  const base = CALLS[fn]!.options as CompareOptions | undefined;
  CALLS[fn]!.options = (c: FuzzCase) => (rMesg(c).some((m) => /mvt method/.test(m))
    ? { ...base, fieldTol: { "p.value": MVT_TOL, "lower.CL": MVT_TOL, "upper.CL": MVT_TOL, "asymp.LCL": MVT_TOL, "asymp.UCL": MVT_TOL } }
    : base ?? {});
}
// lme4's convergence warnings (and those of its optimiser, here mostly NLOPT_ROUNDOFF_LIMITED of the tighter stopping
// rules) are not rStats.js's (D0542, D0556): the warnings of those cases are not compared
for (const fn of ["lmer", "summary.lmerModLmerTest", "anova.lmerModLmerTest", "anova.merMod", "confint.merMod", "predict.merMod",
  "emmeans.lmer", "contrast.lmer", "joint_tests.lmer", "glmer", "emmeans.glmer"]) {
  const base = CALLS[fn]!.options;
  CALLS[fn]!.options = (c: FuzzCase) => ({ ...(typeof base === "function" ? base(c) : base), warnings: !rWarns(LME4_CONV)(c) });
}
/** R's annotations of a case */
const rMesg = (c: FuzzCase): string[] => rStrs(c, "mesg");
/** rStats.js's glm fit of a case warns of separation (D0104) */
const glmSep = (c: FuzzCase): boolean => {
  if (!c.input.family) return false;
  try { return fitGlm(c.input).warnings.includes(SEPARATION); } catch { return false; }
};
/** The adjustment of a summary: given to the summary or the contrast, or the method's default */
const adjustOf = (c: FuzzCase): string | undefined => (c.opts.summary as Opts | undefined)?.adjust ?? c.opts.adjust;
const MIXED_BETTER = "D0542, D0545, D0181: rStats.js's fit has a lower criterion than lme4's (with the tighter stopping rules): lme4 stops at another point (a column of (x | S) with its variance going to 0, x in other units, or short of the optimum), so the estimates and everything from them differ";
const MIXED_BOUNDARY = "D0542: the same criterion (to 1e-8), the optimum on the boundary: rStats.js's theta is exactly 0 where lme4's optimiser stops at 1e-9 to 1e-5, so the quantities that depend on theta differ at that size";
const NEW_MVT = "D1031: adjust = \"mvt\" (given, or the default of consec and mean_chg) in a family with a non-estimable row or a row of standard error 0: R gives NA (NaN) for the p-values and intervals of the whole family with the warning \"'mvt' adjustment not available due to missing values\" (or mvtnorm's \"diag(V) had non-positive or NA entries\"); rStats.js adjusts over the estimable rows";
const NEW_SCHEFFE = "D1032: the Scheffe adjustment of a family with non-estimable rows: R takes the rank of all the rows (\"rank (varies)\"; probe 1: 15 differences of 6 cell means, one not estimable, critical value sqrt(5 F(0.95; 5, 6)) = 4.684 where the estimable differences have rank 4, 4.259) or fails (\"NA/NaN/Inf in foreign function call\"); rStats.js uses the rank of the estimable rows";
const ONE_MEAN = "D0848 (extended): a contrast of a single mean (specs ~ 1): R gives a row \"(nothing)\" with NA (pairwise, trt.vs.ctrl, consec, mean_chg), or fails (poly: \"'degree' must be at least 1\"; eff of lmer fits: \"system is exactly singular\"), rStats.js gives no rows";
const DUNNETTX = "D0836: dunnettx (given, or the default of trt.vs.ctrl, trt.vs.ctrlk, dunnett): rStats.js's critical values and p-values are Dunnett's exact ones, R's its own approximation";
const NONEST = "D0839: estimability: R's check is in the units of the data, so with a covariate near 1e4 or 1e-4 it takes a mean or trend that depends on the aliased column as estimable (and gives a value); rStats.js checks with the columns scaled and gives NaN";
const GLM_ITER = "D0087, D0471: rStats.js's glm halves a step that increases the deviance (here without convergence: \"cannot correct step size\", \"algorithm did not converge\"), R's iterations go elsewhere, so the coefficients and the means differ";
/** rStats.js's glm fit warns that its iterations failed */
const glmIter = (c: FuzzCase): boolean => {
  if (!c.input.family) return false;
  try { return fitGlm(c.input).warnings.some((w) => /step size|did not converge/.test(w)); } catch { return false; }
};
/** The case's covariate x on a scale far from 1 */
const xScaled = (c: FuzzCase): boolean => { const x = nums(c.input.data.x).map(Math.abs).filter((v) => v > 0); return x.length > 0 && (Math.max(...x) > 1e3 || Math.max(...x) < 1e-2); };
/** rStats.js gives NaN for an estimate where R gives a number */
const jsNaN = (c: FuzzCase): boolean => {
  const est = ["emmean", "estimate", "x.trend", "prob", "rate", "response", "ratio", "odds.ratio"].find((f) => rValue(c)[f] !== undefined);
  if (est === undefined) return false;
  let js: number[] = [];
  try { js = nums(CALLS[c.fn]!.call(c.input, camelOptions(c.opts))[est]); } catch { return false; }
  return rNums(c, est).some((v, i) => Number.isFinite(v) && Number.isNaN(js[i]!));
};
const MIXED_THETA = "D0542: the same criterion (to 1e-8 relative), theta 1e-7 to 1e-5 (relative) apart: the criterion is flat at the optimum and lme4's optimiser stops short of it even with the tighter stopping rules, so what depends on theta (standard errors, df, intervals, the conditional modes) differs at that size";
const KR_UNITS = "NEW-emmixed-3 (explained, 1.35.0): the Kenward-Roger standard errors and df of emmeans for a model with a random slope of a covariate in small units (x near 1e-4, theta near 1e4): pbkrtest inverts the information of the variance parameters in the units of the data and takes a generalised inverse (dropping the slope's variance) where its smallest absolute eigenvalue is at most 1e-10, an absolute threshold; R's values with x in units of 1 are rStats.js's, and its values here are reproduced by that rule (test/mixfix135.test.ts)";
const PREDICT_SE = "D0565: the standard errors of predictions of a model with nested or crossed grouping factors: rStats.js's are from the conditional covariance of the random and fixed effects; lme4's (experimental) se.fit is wrong there";
const PROFILE = "D0672: the profile limits: rStats.js's are the roots of the signed root of the profiled deviance, R interpolates a spline through its grid of profile points (here up to 9e-4 relative)";
const GLMER_AGQ = "D0557, D0555: glmer with nAGQ > 1: logLik, AIC and BIC are those of the true log-likelihood in rStats.js (lme4's quadrature deviance leaves out a constant); the standard errors are lme4's finite-difference Hessian's";
const GLMER_OPT = "D0555: rStats.js's glmer reaches the same or a lower deviance (-2 logLik) than lme4 with the tighter stopping rules: lme4 stops short (in the fixed effects up to 1e-3 relative here) and its standard errors come from a finite-difference Hessian (here up to a factor 5 with x in other units)";
const GLMER_PIRLS = "D0560: lme4's penalised IRLS fails (\"Downdated VtV is not positive definite\", \"PIRLS loop resulted in NaN value\", \"pwrssUpdate did not converge\"); rStats.js fits";
/** The largest relative difference of theta (R's and rStats.js's) */
const thetaGap = (c: FuzzCase, sfx = ""): number => {
  const k = crits(c, sfx);
  return Math.max(0, ...k.jsTheta.map((t, j) => Math.abs(t - (k.rTheta[j] ?? NaN)) / Math.max(1e-300, Math.abs(k.rTheta[j] ?? NaN))).filter((v) => !Number.isNaN(v)));
};
/** rStats.js's glmer fit: -2 logLik (or NaN where it throws) */
const glmerM2ll = (c: FuzzCase): number => {
  try { return -2 * fitGlmer(c.input, c.opts).logLik; } catch { return NaN; }
};
const SATT = "D0550: lmerTest's Satterthwaite df from numerical derivatives at lme4's optimum (here theta within 1e-7): the df differ in the 6th significant digit (the p-values with them)";
const SLOPE1_HESSIAN = "D0550 (1.35.0, NEW-emmixed-4 explained): lmer(y ~ B + (1 + B | S)) where B's second level occurs in one group only, whose REML criterion does not depend on the slope's elements once the intercept's is 0: rStats.js's fit is lme4's (theta (0, 0, 1), the values and Satterthwaite's df; test/mixfix135.test.ts), the Hessian's warnings differ (lmerTest's finite differences give an eigenvalue -1.2e-4 where the criterion is flat, rStats.js's exact Hessian two near 0)";
const NEW_PROP = "NEW-emmixed-6 (unresolved): weights = \"proportional\" with a covariate given several values in `at` that is in an interaction with the factor of the means (y ~ A + B + A:x, at x = 2 values): R's means are those with each level's own frequencies (as \"cells\"), rStats.js's those with the marginal frequencies; with x at its mean, at one value, or without the interaction R's are the marginal ones too (probe 2)";
const JOINT_CONF = "D1047: jointTests of a model with an empty cell (y ~ A * B, A * B * C): R computes its row \"(confounded)\" (rStats.js's from 1.35.0) from F values rounded to 3 decimals, and for lmer fits with another df2; the other rows, the estimable part of each term (note \"e\"), are R's (1.34.1, BUG-emmixed-16; case 350, x near 1000, also D0839: R takes A's means as estimable)";
const NEW_JOINT_FAIL = "D1043: R's joint_tests fails (\"numbers of columns of arguments do not match\") for y ~ A * B with an empty cell; rStats.js gives an empty table (cf. BUG-emmixed-16)";
const NEW_NEG_INV = "D1040: a Gamma fit with the inverse link whose linear predictor is negative in cells without data: R back-transforms those cells to Inf (as if the predictor were 0) and its regrid (the option of emmeans) gives NaN for every row of the grid, so the means are NaN with finite standard errors (experiments/check135-fixemmixed-probe1.json, neg); rStats.js gives 1 / eta and the means";
const NEW_DEGREE_NOISE = "D1041: emtrends with max.degree above the degree of the model in the variable: rStats.js's trends of the higher degrees are exactly 0 with standard error 0 (t ratio NaN), R's are rounding noise (estimates of 1e-24 with standard errors of 1e-23) with t ratios and p-values of that noise (experiments/check135-fixemmixed-probe1.json, deg)";
const NEW_KR_FAIL = "D1033: pbkrtest's Kenward-Roger fails (\"system is computationally singular\", from forceSymmetric) for a fit lme4 did not finish (max|grad| 0.52, x in small units, theta near 0 for x), and for emmeans of fits with a random slope of x near 1000 (1.35.0: the information of the variance parameters in the units of the data, whose ratio of extreme eigenvalues is the reciprocal condition number R reports, 2e-18; test/mixfix135.test.ts); rStats.js gives the tests";
const KNOWN: KnownFuzz[] = [
  { fn: "joint_tests", when: rError(/numbers of columns of arguments do not match/), reason: NEW_JOINT_FAIL },
  ...["joint_tests", "joint_tests.lmer"].map((fn) => ({ fn, when: (c: FuzzCase) => rStrs(c, "model term").includes("(confounded)"), reason: JOINT_CONF })),
  ...["joint_tests.lmer", "emmeans.lmer"].map((fn) => ({ fn, when: rError(/computationally singular/), reason: NEW_KR_FAIL })),
  { fn: "emmeans.lm", when: (c) => c.opts.weights === "proportional" && Object.values((c.opts.at ?? {}) as Record<string, unknown>).some((v) => [v].flat().length > 1) && /A:x|A \* x/.test(c.input.formula), reason: NEW_PROP },
  ...["summary.lmerModLmerTest", "anova.lmerModLmerTest"].map((fn) => ({ fn, when: onlyIn("df", "Pr(>|t|)", "DenDF", "Pr(>F)"), reason: SATT })),
  { fn: "summary.lmerModLmerTest", when: (c) => c.input.formula === "y ~ B + (1 + B | S)" && onlyIn("warnings")(c), reason: SLOPE1_HESSIAN },
  { fn: "glmer", when: rError(/Downdated VtV|PIRLS|pwrssUpdate/), reason: GLMER_PIRLS },
  { fn: "emmeans.glmer", when: rError(/Downdated VtV|PIRLS|pwrssUpdate/), reason: GLMER_PIRLS },
  { fn: "glmer", when: (c) => (c.opts.nAGQ ?? 1) > 1, reason: GLMER_AGQ },
  { fn: "glmer", when: (c) => { const r = -2 * (rNums(c, "logLik")[0] ?? NaN); return glmerM2ll(c) <= r + 1e-8 * Math.abs(r); }, reason: GLMER_OPT },
  { fn: "emmeans.glmer", when: (c) => { const r = -2 * (rNums(c, "logLik")[0] ?? NaN); return glmerM2ll({ ...c, opts: { family: c.opts.family, link: c.opts.link } }) <= r + 1e-8 * Math.abs(r); }, reason: GLMER_OPT },
  { fn: "predict.merMod", when: (c) => onlyIn("se")(c) && /\/|\(1 \| I\)/.test(c.input.formula), reason: PREDICT_SE },
  { fn: "confint.merMod", when: (c) => c.opts.method === "profile" && onlyIn("lower", "upper", "theta")(c), reason: PROFILE },
  { fn: "emmeans.lmer", when: (c) => /\(0 \+ x \| S\)/.test(c.input.formula) && Math.max(...nums(c.input.data.x).map(Math.abs)) < 1e-2 && thetaGap(c) < 1e-5, reason: KR_UNITS },
  { fn: "emmeans.lm", when: rWarns(/'mvt' adjustment not available|diag\(V\) had non-positive/), reason: NEW_MVT },
  { fn: "emmeans.glm", when: glmIter, reason: GLM_ITER },
  ...["emmeans.lm", "emtrends"].map((fn) => ({ fn, when: (c: FuzzCase) => xScaled(c) && jsNaN(c), reason: NONEST })),
  ...["contrast.lm", "contrast.glm", "contrast.lmer"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.specs === "~ 1", reason: ONE_MEAN })),
  { fn: "regrid", when: (c: FuzzCase) => c.opts.specs === "~ 1" && c.opts.pairs === true, reason: ONE_MEAN },
  ...["contrast.lm", "contrast.glm"].map((fn) => ({ fn, when: rWarns(/'mvt' adjustment not available|diag\(V\) had non-positive/), reason: NEW_MVT })),
  { fn: "contrast.lm", when: (c: FuzzCase) => adjustOf(c) === "scheffe" && (c.r.error !== undefined || rMesg(c).some((m) => /rank \(varies\)/.test(m))), reason: NEW_SCHEFFE },
  ...["contrast.lm", "contrast.glm", "contrast.lmer"].map((fn) => ({ fn, when: (c: FuzzCase) => rMesg(c).some((m) => /dunnettx method/.test(m)) && onlyIn("p.value", "lower.CL", "upper.CL", "asymp.LCL", "asymp.UCL", "mesg")(c), reason: DUNNETTX })),
  // emmeans of lm and glm fits
  ...["contrast.glm"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.regrid !== undefined && c.input.family === "Gamma" && (c.input.link ?? "inverse") === "inverse" && jsNaN(c) === false && rNums(c, rValue(c).estimate === undefined ? "response" : "estimate").some(Number.isNaN), reason: NEW_NEG_INV })),
  { fn: "emtrends", when: (c) => (c.opts["max.degree"] ?? 1) > 1 && onlyIn("t.ratio", "z.ratio", "p.value")(c), reason: NEW_DEGREE_NOISE },
  ...["emmeans.glm"].map((fn) => ({ fn, when: glmSep, reason: "D0104: separated data: glm's coefficients are where the iterations stopped (rStats.js warns), so the means and contrasts differ" })),
  // mixed models
  ...["lmer", "summary.lmerModLmerTest", "anova.lmerModLmerTest", "anova.merMod", "confint.merMod", "predict.merMod", "joint_tests.lmer"].map((fn) => ({ fn, when: jsBetter, reason: MIXED_BETTER })),
  ...["lmer", "summary.lmerModLmerTest", "anova.lmerModLmerTest", "anova.merMod", "confint.merMod", "emmeans.lmer", "joint_tests.lmer"].map((fn) => ({ fn, when: boundary, reason: MIXED_BOUNDARY })),
  ...["lmer", "summary.lmerModLmerTest", "anova.lmerModLmerTest", "anova.merMod", "confint.merMod", "emmeans.lmer", "contrast.lmer", "joint_tests.lmer"].map((fn) => ({ fn, when: (c: FuzzCase) => !jsWorse(c) && (c.fn === "anova.merMod" ? Math.max(thetaGap(c, "0"), thetaGap(c, "1")) : thetaGap(c)) > 1e-7, reason: MIXED_THETA })),
];

describe("emmeans and the mixed models on random data, formulas and options (fuzz135-emmixed)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
    // FUZZ_DUMP: also the known difference each differing case falls under (for the triage's counts)
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c: FuzzCase, i) => {
        const f = CALLS[c.fn]!;
        const options = typeof f.options === "function" ? f.options(c) : f.options;
        if (compareCall(c.r, () => f.call(c.input, camelOptions(c.opts)), options).length === 0) return;
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c));
        (by[k === undefined ? `${c.fn}: (none)` : `${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  }, 600_000);
});
