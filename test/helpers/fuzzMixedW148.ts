// The options of the mixed models that 1.48.0 B3 added, on covering arrays of the options and the input axes (1.48.0
// B3b; experiments/fuzz1351-mixed-w148.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-mixed-w148.json;
// experiments/w148/b3b/log.md): lmer's weights, offset, subset, start and control; glmer's subset, mustart, etastart
// and control; lmerSummary, lmerAnova and lmerContest with ddf "Kenward-Roger"; lmerPredict's newoffset; bootMer's
// type; ranova, lsMeans and lmerStep. The comparison is split over several test files (test/fuzz1351-mixed-w148*.test.ts)
// to keep each under the test timeout. The fit's criterion and theta are recorded to tell a difference of the fit
// (D0542, D0555) from one of what follows it; they are not compared themselves. See test/helpers/fuzz.ts.
import {
  bootMerGlmer, bootMerLmer, glmer, lmer, lmerAnova, lmerContest, lmerPredict, lmerStep, lmerSummary, lsMeans, ranova,
  type GlmerResult, type LmerResult,
} from "../../src/entries/mixed.js";
import { setSeed } from "../../src/entries/distributions.js";
import { naResid } from "../../src/models/naAction.js";
import type { DataFrame } from "../../src/models/modelFrame.js";
import { camelOptions, checkFuzzPart, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./fuzz.js";
import type { Fields } from "./degenerate.js";

export const EXP = "fuzz1351-mixed-w148";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "B", "S", "I"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** A recorded vector option: a column name stays a string, numbers are R's strings */
const vec = (v: unknown): string | number[] => (typeof v === "string" ? v : nums(v));
/** R's subset as rStats.js's: logical (R's NA as null) or R's 1-based indices as 0-based */
function subsetOf(v: unknown): (boolean | null)[] | number[] {
  const a = [v].flat() as unknown[];
  if (a.some((x) => typeof x === "boolean")) return a.map((x) => (typeof x === "boolean" ? x : null));
  return nums(a).map((i) => i - 1);
}
/** The options of an lmer or glmer case (R's names, as camelOptions with keepStrings gives them) */
function fitOptions(o: Any, glmm: boolean): Any {
  const out: Any = {};
  for (const k of ["REML", "contrasts", "levels", "naAction", "control", "family", "link", "nAGQ"]) if (o[k] !== undefined) out[k] = o[k];
  for (const k of ["weights", "offset", "mustart", "etastart"]) if (o[k] !== undefined) out[k] = vec(o[k]);
  if (o.subset !== undefined) out.subset = subsetOf(o.subset);
  if (o.start !== undefined) out.start = glmm ? Object.fromEntries(Object.entries(o.start).map(([k, v]) => [k, nums(v)])) : { theta: nums(o.start.theta) };
  return out;
}
/** The record of an lmer fit (R's lmer_rec): per-row outputs padded as R's na.exclude */
const lmerRec = (f: LmerResult): Fields => ({
  names: f.fixefNames, fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, crit: f.REML ? f.REMLcrit : f.deviance,
  logLik: f.logLik, nobs: f.nObs, fitted: naResid(f, f.fitted) as number[], residuals: naResid(f, f.residuals) as number[],
  messages: f.messages, warnings: f.warnings,
});
const fitLmer = (i: Any, data: DataFrame = frame(i.data)): LmerResult => lmer(i.formula, data, { REML: i.REML ?? true });
const crit = (f: LmerResult | GlmerResult): number => (!("REML" in f) ? -2 * f.logLik : f.REML ? f.REMLcrit : f.deviance);
/** The fit as the experiment records it (criterion and theta; not compared) */
const fitInfo = (f: LmerResult | GlmerResult): Fields => ({ crit: crit(f), theta: f.theta });
/** The fit's own warnings before those of what follows it, each once (R's run() keeps them so) */
const withFit = (f: LmerResult | GlmerResult, r: Fields, own: readonly string[] = []): Fields => ({
  ...fitInfo(f), ...r, warnings: [...new Set([...f.warnings, ...own, ...((r.warnings as string[] | undefined) ?? [])])],
});
/** lmerTest's lmer gives the Hessian's warnings when it fits; rStats.js gives them with its tests (D0550) */
const testWarnings = (f: LmerResult): string[] => lmerSummary(f).warnings;
const SKIP = { skip: ["crit", "theta"] };
/** A table recorded by columns (R's tab()): rows, colNames and a field per column */
const table = (rows: string[], cols: Record<string, readonly (number | string)[] | undefined>): Fields => {
  const out: Fields = { rows };
  const names: string[] = [];
  for (const [k, v] of Object.entries(cols)) if (v !== undefined) { names.push(k); out[k] = [...v]; }
  out.colNames = names;
  return out;
};
/** The statistic of the bootstraps (as fuzz1351-mixed-new): fixed effects, the terms' sd and correlations, sigma (lmer), -2 log L */
function statOf(lmm: boolean) {
  return (f: LmerResult | GlmerResult): number[] => {
    const out: number[] = [...f.fixef];
    for (const vc of f.varCorr) {
      out.push(...vc.sd);
      for (let i = 0; i < vc.sd.length; i++) for (let j = i + 1; j < vc.sd.length; j++) out.push(vc.corr[j]![i]!);
    }
    if (lmm) out.push(f.sigma);
    out.push(-2 * f.logLik);
    return out;
  };
}
const preseed = (i: Any): void => {
  if (i.preseed !== undefined && i.preseed !== null) setSeed(Number(i.preseed));
};
/** R's re.form as rStats.js's reForm ("NULL": all terms) */
const reFormOf = (o: Any): Any => (o.reForm === undefined ? {} : { reForm: o.reForm === "NULL" ? null : o.reForm });
function bootFields(b: ReturnType<typeof bootMerLmer>): Fields {
  return { t0: b.t0, t: b.t.flat(), nsim: b.t.length, failures: b.failures, warnings: b.warnings.filter((w) => !/^\d+ warning\(s\): /.test(w)) };
}
function contrastRows(L: number[], k: number): number[][] {
  return Array.from({ length: k }, (_, r) => L.slice((r * L.length) / k, ((r + 1) * L.length) / k));
}

export const CALLS: Record<string, FuzzCall> = onceEach({
  "lmer.w148": {
    call: (i, o: Any) => lmerRec(lmer(i.formula, frame(i.data), fitOptions(o, false))),
    keepStrings: true,
  },
  "glmer.w148": {
    call: (i, o: Any) => {
      const f = glmer(i.formula, frame(i.data), fitOptions(o, true));
      return { names: f.fixefNames, fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, crit: -2 * f.logLik, nobs: f.nObs, messages: f.messages, warnings: f.warnings };
    },
    keepStrings: true,
  },
  "summary.lmer.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const s = lmerSummary(f, o.ddf === undefined ? {} : { ddf: o.ddf });
      return withFit(f, { names: s.names, colNames: ["Estimate", "Std. Error", "df", "t value", "Pr(>|t|)"], estimate: s.estimate, stdError: s.stdError, df: s.df, tValue: s.tValue, pValue: s.pValue, warnings: s.warnings });
    },
    options: SKIP,
  },
  "anova.lmer.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const a = lmerAnova(f, o);
      const cols = { "Sum Sq": a.sumSq, "Mean Sq": a.meanSq, NumDF: a.numDF, DenDF: a.denDF, "F value": a.F, "Pr(>F)": a.pValue };
      const t = table(a.terms, cols);
      return withFit(f, { terms: t.rows, colNames: t.colNames, ...Object.fromEntries(Object.keys(cols).map((k) => [k, t[k]])), warnings: a.warnings }, testWarnings(f));
    },
    options: SKIP,
    keepStrings: true,
  },
  "contest.lmer.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const k = Number(i.Lrows);
      const rows = contrastRows(nums(i.L), k);
      const opts: Any = { ...o };
      if (o.rhs !== undefined) opts.rhs = nums(o.rhs).length === 1 ? nums(o.rhs)[0] : nums(o.rhs);
      const t = lmerContest(f, k === 1 ? rows[0]! : rows, opts) as Any;
      const cols: Record<string, number[] | undefined> = t.joint
        ? { "Sum Sq": t.sumSq, "Mean Sq": t.meanSq, NumDF: t.numDF, DenDF: t.denDF, "F value": t.F, "Pr(>F)": t.pValue }
        : { Estimate: t.estimate, "Std. Error": t.stdError, df: t.df, "t value": t.tValue, lower: t.lower, upper: t.upper, "Pr(>|t|)": t.pValue };
      const out: Fields = { warnings: t.warnings };
      const names: string[] = [];
      for (const [n, v] of Object.entries(cols)) if (v !== undefined) { names.push(n); out[n] = v; }
      out.colNames = names;
      return withFit(f, out, testWarnings(f));
    },
    options: SKIP,
  },
  "predict.lmer.w148": {
    call: (i, o: Any) => {
      const d = frame(i.data);
      const f = lmer(i.formula, d, i.offset === "default" ? { offset: d.o as number[] } : i.offset === "column" ? { offset: "o" } : {});
      // (R's re.form NA is lmerPredict's false, NULL its null)
      const opts: Any = { ...o, ...(o.reForm === undefined ? {} : { reForm: o.reForm === "NULL" ? null : o.reForm === "NA" ? false : o.reForm }) };
      if (i.newdata !== undefined) opts.newdata = frame(i.newdata);
      if (o.newoffset !== undefined) opts.newoffset = nums(o.newoffset);
      const p = lmerPredict(f, opts);
      return withFit(f, { fit: p.fit, ...(p.seFit === undefined ? {} : { seFit: p.seFit }), warnings: p.warnings ?? [] });
    },
    options: SKIP,
    keepStrings: true,
  },
  "bootMer.lmer.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      preseed(i);
      return withFit(f, bootFields(bootMerLmer(f, statOf(true), { ...o, ...reFormOf(o) })));
    },
    options: SKIP,
  },
  "bootMer.glmer.w148": {
    call: (i, o: Any) => {
      const f = glmer(i.formula, frame(i.data), { family: i.family });
      preseed(i);
      return withFit(f, bootFields(bootMerGlmer(f, statOf(false), { ...o, ...reFormOf(o) })));
    },
    options: SKIP,
  },
  "ranova.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const t = ranova(f, o);
      return withFit(f, { ...table(t.terms, { npar: t.npar, logLik: t.logLik, AIC: t.AIC, LRT: t.LRT, Df: t.Df, "Pr(>Chisq)": t.pValue }), warnings: t.warnings }, testWarnings(f));
    },
    options: SKIP,
  },
  "ls_means.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const m = lsMeans(f, o.which === undefined ? o : { ...o, which: [o.which].flat() });
      const t = table(m.terms, { Estimate: m.estimate, "Std. Error": m.stdError, df: m.df, "t value": m.tValue, lower: m.lower, upper: m.upper, "Pr(>|t|)": m.pValue });
      // (R's table also has the columns term and levels, the parts of its row names: not compared)
      return withFit(f, { ...t, colNames: ["term", "levels", ...(t.colNames as string[])], warnings: m.warnings }, testWarnings(f));
    },
    options: { skip: ["crit", "theta", "term", "levels"] },
    keepStrings: true,
  },
  "step.w148": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const opts: Any = { ...o };
      if (o.keep !== undefined) opts.keep = [o.keep].flat();
      for (const k of ["alphaRandom", "alphaFixed"]) if (o[k] !== undefined) opts[k] = Number(o[k]);
      const s = lmerStep(f, opts);
      const r = s.random;
      const random = table(r.terms, { Eliminated: r.eliminated, npar: r.npar, logLik: r.logLik, AIC: r.AIC, LRT: r.LRT, Df: r.Df, "Pr(>Chisq)": r.pValue });
      const x = s.fixed as Any;
      const fixed = x.kind === "lmer"
        ? table(x.terms, { Eliminated: x.eliminated, "Sum Sq": x.sumSq, "Mean Sq": x.meanSq, NumDF: x.numDF, DenDF: x.denDF, "F value": x.F, "Pr(>F)": x.pValue })
        : table(x.terms, { Eliminated: x.eliminated, Df: x.numDF, "Sum of Sq": x.sumSq, RSS: x.RSS, AIC: x.AIC, "F value": x.F, "Pr(>F)": x.pValue });
      const out: Fields = { model: s.formula, warnings: s.warnings };
      for (const [k, v] of Object.entries(random)) out[`random.${k}`] = v;
      for (const [k, v] of Object.entries(fixed)) out[`fixed.${k}`] = v;
      return withFit(f, out, testWarnings(f));
    },
    options: SKIP,
    keepStrings: true,
  },
});

// ---- the known differences ----
/** rStats.js's result of a case (undefined where it throws; the calls compute each case once) */
export function jsResult(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
}
export const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return String(e);
  }
};

const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const has = (c: FuzzCase, axis: string): boolean => ((c.axes as string[] | undefined) ?? []).includes(axis);
const relGap = (a: number, b: number): number => (a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : Math.abs(a - b) / Math.max(1, Math.abs(b)));
/** rStats.js's criterion and theta against R's, relative (crit: signed, negative where rStats.js's is lower) */
function fitGap(c: FuzzCase): { crit: number; theta: number } | undefined {
  const js = jsResult(c);
  const r = rValue(c);
  if (js === undefined || r.crit === undefined || js.crit === undefined) return undefined;
  const rc = nums(r.crit)[0]!;
  const jc = Number(js.crit);
  const rt = nums(r.theta);
  const jt = js.theta as number[];
  const theta = rt.length !== jt.length ? Infinity : Math.max(0, ...jt.map((v, j) => ((v === 0) !== (rt[j] === 0) ? Math.abs(v - rt[j]!) / Math.max(1, Math.abs(rt[j]!)) + (Math.abs(v - rt[j]!) > 1e-4 ? 1 : 0) : relGap(v, rt[j]!))));
  return { crit: (jc - rc) / Math.max(1, Math.abs(rc)), theta };
}
/** rStats.js's criterion lower than R's by more than 1e-8 (relative): lme4 stops short (D0542, D0555) */
const jsBetter = (c: FuzzCase): boolean => (fitGap(c)?.crit ?? 0) < -1e-8;
/** The same criterion to `crit`, theta within `theta` */
const sameFit = (c: FuzzCase, theta: number, crit = 1e-8): boolean => {
  const g = fitGap(c);
  return g !== undefined && Math.abs(g.crit) <= crit && g.theta <= theta;
};
const thetaGap = (c: FuzzCase): number => fitGap(c)?.theta ?? Infinity;
/** The compared fields that differ, with the largest gap of each (relative above 1; Infinity: a length, a string, NaN in one) */
function fieldGaps(c: FuzzCase): Map<string, number> {
  const out = new Map<string, number>();
  const js = jsResult(c);
  if (js === undefined || c.r.value === undefined) return out;
  for (const [k, rv] of Object.entries(rValue(c))) {
    if (["crit", "theta", "term", "levels"].includes(k)) continue;
    const jv = js[k];
    if (typeof rv === "string" || (Array.isArray(rv) && rv.some((x) => typeof x === "string" && Number.isNaN(Number(x)) && x !== "NA" && x !== "NaN" && x !== "Inf" && x !== "-Inf"))) {
      if (JSON.stringify([rv].flat()) !== JSON.stringify([jv].flat())) out.set(k, Infinity);
      continue;
    }
    const a = [jv].flat() as number[];
    const b = nums(rv);
    if (a.length !== b.length) { out.set(k, Infinity); continue; }
    const g = Math.max(0, ...b.map((v, j) => (Number.isNaN(v) !== Number.isNaN(Number(a[j])) ? Infinity : relGap(Number(a[j]), v))));
    if (g > 1e-6) out.set(k, g);
  }
  return out;
}
const maxGap = (c: FuzzCase): number => Math.max(0, ...fieldGaps(c).values());
/** Only warnings differ (none of the compared numbers) */
const onlyWarnings = (c: FuzzCase): boolean => c.r.error === undefined && jsResult(c) !== undefined && fieldGaps(c).size === 0;
/** lme4's and lmerTest's warnings about their optimiser's convergence (rStats.js gives none: D0556) */
const CONVERGENCE = /convergence code|failed to converge|Model failed to converge|eigenvalue|numerically singular|unable to evaluate scaled gradient|nearly unidentifiable|degenerate +Hessian/;
const rConvergence = (c: FuzzCase): boolean => c.r.warnings.some((w) => CONVERGENCE.test(w));
const weighted = (c: FuzzCase): boolean => c.opts.weights !== undefined;

const FIT_FAILS = /objective in x0 returns NA|Downdated VtV|PIRLS loop|pwrssUpdate did not converge|infinite or missing values in 'x'|invalid argument to unary operator|missing values in object|error in evaluating the argument 'x'/;
const SCALE_FAIL = "D1099 (r-fails): lme4 fails to fit with a covariate at 1e300, 1e-300 or 1e8 + x (\"objective in x0 returns NA\", \"Downdated VtV is not positive definite\", \"PIRLS loop resulted in NaN value\", lmerTest's Hessian \"infinite or missing values in 'x'\" or \"invalid argument to unary operator\"); rStats.js fits (cf. D0560)";
const MIXED_BETTER = "D0542, D0555: rStats.js's fit has a lower criterion than lme4's (with the tighter stopping rules): lme4 stops short of the optimum, so the estimates and everything computed from them differ";
const FLAT = "D0542: the same criterion (to 1e-8), theta apart: the criterion is flat at the optimum (a ridge or a boundary), and the other numbers differ by at most 1e3 times theta's difference";
const CONV_WARNINGS = "D0556: lmer and the functions of lmerTest give none of lme4's warnings about its optimiser's convergence (convergence codes, gradients, eigenvalues of the Hessian): rStats.js computes the exact optimum";
const WEIGHT0 = "D1567: a row of prior weight 0 is left out of lmer's likelihood; lme4 counts it (its log-likelihood is -Inf and its estimates move): every number of the fit differs";
const KNOWN_MIXED: KnownFuzz[] = [
  ...ALL_FNS().map((fn) => ({ fn, when: (c: FuzzCase) => ["scaleHuge", "scaleTiny", "offset", "pow2"].some((a) => has(c, a)) && rError(FIT_FAILS)(c), reason: SCALE_FAIL })),
  { fn: "lmer.w148", when: (c) => has(c, "weights0") && weighted(c), reason: WEIGHT0 },
  ...ALL_FNS().map((fn) => ({ fn, when: jsBetter, reason: MIXED_BETTER })),
  ...ALL_FNS().map((fn) => ({ fn, when: (c: FuzzCase) => onlyWarnings(c) && rConvergence(c), reason: CONV_WARNINGS })),
  ...ALL_FNS().map((fn) => ({ fn, when: (c: FuzzCase) => !sameFit(c, 1e-7) && sameFit(c, Infinity) && maxGap(c) <= 1e3 * thetaGap(c), reason: FLAT })),
];
function ALL_FNS(): string[] {
  return Object.keys(CALLS);
}
export const KNOWN: KnownFuzz[] = [...KNOWN_MIXED];

/** The parts of the comparison: by function, glmer by array seed (its cases outside the arrays a part of their own) */
const isLarge = (c: FuzzCase): boolean => (c.axes as string[] | undefined)?.includes("largeN") === true;
const ALL = Object.keys(CALLS);
const DOWN = ALL.filter((fn) => fn !== "lmer.w148" && fn !== "glmer.w148");
export const PARTS: FuzzPart[] = [
  { name: "lmer", fns: ["lmer.w148"], select: () => true },
  ...[1481001, 1481002, 1481003].map((s) => ({ name: `glmer-${s}`, fns: ["glmer.w148"], select: (c: FuzzCase) => c.set === s })),
  { name: "glmer-rest", fns: ["glmer.w148"], select: (c: FuzzCase) => c.set === undefined },
  { name: "post", fns: DOWN, select: (c: FuzzCase) => !isLarge(c) },
  { name: "post-large", fns: DOWN, select: isLarge },
];
/** The part that checks a known difference for staleness: the first part of its function */
export const ownerOf = (k: KnownFuzz): string => PARTS.find((p) => p.fns.includes(k.fn))!.name;
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
