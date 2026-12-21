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
/** The record of an lmer fit (R's lmer_rec): per-row outputs padded as R's na.exclude, the first `head` with n = 10000 */
const lmerRec = (f: LmerResult, head?: number): Fields => {
  const cut = (v: number[]): number[] => (head === undefined ? v : v.slice(0, head));
  return {
    names: f.fixefNames, fixef: f.fixef, se: f.coefTable.stdError, theta: f.theta, sigma: f.sigma, crit: f.REML ? f.REMLcrit : f.deviance,
    logLik: f.logLik, nobs: f.nObs, fitted: cut(naResid(f, f.fitted) as number[]), residuals: cut(naResid(f, f.residuals) as number[]),
    messages: f.messages, warnings: f.warnings,
  };
};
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
/**
 * A formula as its terms: the response, then the terms sorted (a * b written out as a, b and a:b, the intercept 1 left
 * out): lmerStep's final formula and lmerTest's differ in the order of the terms (R's update() puts a dropped term's
 * partners elsewhere) and in "y ~ (1 | S)" for rStats.js's "y ~ 1 + (1 | S)"
 */
function termsKey(f: string): string {
  const [lhs, rhs] = f.split("~");
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of rhs ?? "") {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "+" && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  const expanded = out.flatMap((t) => (/^\w+ \* \w+$/.test(t) ? (([a, c]) => [a!, c!, `${a}:${c}`])(t.split(" * ")) : [t])).filter((t) => t !== "1" && t !== "");
  return [lhs!.trim(), ...expanded.sort()].join(" | ");
}
function contrastRows(L: number[], k: number): number[][] {
  return Array.from({ length: k }, (_, r) => L.slice((r * L.length) / k, ((r + 1) * L.length) / k));
}

export const CALLS: Record<string, FuzzCall> = onceEach({
  "lmer.w148": {
    call: (i, o: Any) => lmerRec(lmer(i.formula, frame(i.data), fitOptions(o, false)), i.head === undefined ? undefined : Number(i.head)),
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
      const out: Fields = { model: termsKey(s.formula), warnings: s.warnings };
      for (const [k, v] of Object.entries(random)) out[`random.${k}`] = v;
      for (const [k, v] of Object.entries(fixed)) out[`fixed.${k}`] = v;
      return withFit(f, out, testWarnings(f));
    },
    options: SKIP,
    keepStrings: true,
    // (R's final formula as its terms, as the call gives rStats.js's)
    prepareR: (c) => (c.r.value === undefined ? c.r : { ...c.r, value: { ...(c.r.value as Record<string, unknown>), model: termsKey(String((c.r.value as Record<string, unknown>).model)) } }),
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

/** R's value of a case as compared (prepareR applied: step's formula as its terms) */
const rValue = (c: FuzzCase): Record<string, unknown> => ((CALLS[c.fn]?.prepareR?.(c) ?? c.r).value ?? {}) as Record<string, unknown>;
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
const BOUNDARY = "D0542: the same criterion (to 1e-8), the optimum on the boundary: rStats.js's theta is exactly 0 where lme4's optimiser stops at 1e-9 to 1e-4 (or the other way), so the singular-fit message (its tolerance) and what depends on theta differ";
const SUBSET_NA = "D1571: a missing value in a logical subset: rStats.js drops the row, lme4's model frame makes it a row of NA, which na.exclude pads: the per-row outputs are one longer in R for each NA of the subset";
const OFFSET_COLUMN = "D0565: predict of an lmer fit whose offset is a column of the data, with newdata: rStats.js reads the offset of newdata's rows from that column, lme4 uses 0";
const RANK_RHS = "D1093 (r-bug): lmerTest's contest of a rank-deficient L (\"Contrast is rank deficient and test may be affected\") with a right-hand side not 0 compares the rotated estimates P'L beta with rhs itself, not with P'rhs; rStats.js gives the test of the hypothesis";
const RHS_ROWS = "D1094 (r-fails): lmerTest's contest with joint FALSE and one rhs per row stops (\"length(rhs) == 1L is not TRUE\"); rStats.js tests each row against its own value";
const TINY_SLOPE = "D1095 (rStats.js's limitation): a random slope on a constant column near 4e-306 (constant, scaleTiny): θ is not identified and its elements in the data's units overflow; a RangeError (\"the estimate of theta overflows in the units of the data\"), lme4 returns a point of the ridge";
const X_NOT_FOUND = "D1092 (r-fails): lme4's predict with newdata, random.only TRUE and re.form ~0 (no random terms left) stops (\"object 'X' not found\"); rStats.js gives the random part of no terms, 0";
const UNBOUNDED = "D0988: the criterion decreases without bound as theta grows (the response fitted exactly by the fixed and random effects): rStats.js's fit is an error; lme4 stops where its optimiser stopped (theta in the thousands with a convergence warning, or a local minimum at the boundary, theta near 0)";
const EXACT_FIXED = "D0548: a response fitted exactly by the fixed effects (as many fixed effects as rows) is an error in rStats.js; lme4 returns a sigma of rounding size with convergence warnings";
const REML_ONE_DF = "D1551: REML with one residual degree of freedom: the criterion does not depend on theta, so theta, sigma and the fixed effects are not determined; rStats.js stays at its start with a warning that says so, lme4 stops elsewhere on the same criterion (with \"Hessian is numerically singular\" or none)";
const STEP_ALPHA = "D1577 (deliberate): lmerStep refuses alphaRandom and alphaFixed outside [0, 1] (a level of significance); lmerTest's step takes any number (2 keeps every term, -1 eliminates every term)";
const TYPE2_SCALE = "D1576 (r-bug): lmerTest's Type II test of a covariate x that has an interaction with a factor (y ~ x * A) is not invariant to the scale of x: at x times 2^-20 its Sum Sq and F differ from those of x unscaled (14.34 for 45.74, 0.0065 for 1601.26; the other rows are the same: experiments/w148/b3b/03-nagq-weight0-typeII.txt), rStats.js gives the same test at every scale";
const NAGQ_HALF = "D1574 (r-fails): glmer with nAGQ between 0 and 1 (0.5) stops (\"theta size mismatch\"); 1.5 and 2.5 are taken as 1 and 2 (experiments/w148/b3b/03-nagq-weight0-typeII.txt), and rStats.js takes 0.5 as 0 the same way";
const GAUSS_W0 = "D1575 (r-fails): glmer of the gaussian family (a link other than the identity) with a prior weight of 0: lme4's criterion is Inf (the log density of the row of weight 0) at every theta, so its optimiser stays at the start (theta 1, or start) with no warning; rStats.js leaves the row out, as a fit without it (experiments/w148/b3b/03-nagq-weight0-typeII.txt)";
const AGQ_FAMILY = "D0558: glmer with nAGQ > 1 for the Gamma, inverse.gaussian and gaussian families is a RangeError (lme4 holds the dispersion at 1 in the quadrature deviance, so its estimates are not maximum likelihood)";
const GAUSS_IDENTITY = "D0559: glmer with the gaussian family and the identity link (the default family) is a RangeError that tells to use lmer; lme4 calls lmer with a deprecation warning. A negative nAGQ is a RangeError (lme4 uses 0)";
const PIRLS_NAN = "D1536: lme4's penalised IRLS ends with \"PIRLS loop resulted in NaN value\" (or \"Downdated VtV is not positive definite\", \"pwrssUpdate did not converge\") where a step takes a mean out of the family's range; rStats.js halves such a step and fits";
const GLMER_STOPS = "D0555: a glmer fit whose criterion is not lower in rStats.js, within 1e-5 relative: lme4's Laplace deviance takes its log determinant from the weights before PIRLS's last update and stops PIRLS at 1e-7, so its optimum moves by as much (theta within 1e-2; the other numbers by at most 10 times theta's difference, or 1e-3 where theta is the same)";
const GLMER_FAILS = "D1102: glmer on a few binary, binomial or count rows (smallN, or the separation axis) with no finite maximum (a level or a side of x with all failures or zero counts): rStats.js's minimiser of the deviance stops (\"did not converge\") or follows the flat direction further, lme4 returns where its optimiser stopped (coefficients near 20 and standard errors of 1e4 and more)";
const GLMER_EXTREME = "UNRESOLVED-B3b-1 (3 experiments: experiments/w148/b3b/log.md): glmer with a response 100 times its median (inverse.gaussian with the sqrt or log link) or a prior weight of 1e8 (gaussian with the sqrt or logit link, Gamma with cloglog): rStats.js's penalised IRLS or its minimiser does not converge where lme4 returns a fit (without the outlying row, or with the weight 5, rStats.js fits; some of lme4's are at its start or have a criterion of -1.7e9)";
const LRT_ZERO = "D0542: a random-effects term whose variance is at the boundary: its LRT is 0 in rStats.js and of rounding size (1e-11 to 1e-9) in lmerTest, from lme4's fits stopping short, so its p-value near 1 differs by 1e-6 to 1e-5";
const REFITS_SHORT = "D0542: the same fit (theta within 1e-6), lmerTest's refits without a term (ranova, step) stop short of their optimum as lme4's fits do: the log-likelihoods, LRTs and the tests of the reduced fits within 1e-3 (the p-values near 1 by more)";
const SEFIT_NEW = "UNRESOLVED-B3b-2 (3 experiments: experiments/w148/b3b/04-predict-sefit-aliased.txt): lme4's se.fit of a row of a new level (allow.new.levels) is below the standard error of its fixed part (0.4377 for 0.4657 on balanced data, where the rows of known levels agree with rStats.js to 1e-9), and on 6 rows with a dropped column and an outlier lme4 gives every row the same 35.612 (rStats.js: 35.867 for the new level, 39.543 for a group of one row, 35.612 for one of two); rStats.js's new level is the fixed part's";
const SEFIT_REFORM = "D1578 (r-fails): lme4's predict with se.fit and re.form a formula (~(1 | S)) stops (\"number of rows of matrices must match\"); rStats.js gives the standard errors";
const REFITS = "D0542, D0555, D1052: the replicates of the bootstrap that differ from R's are refits whose criterion (the statistic's -2 log L) is rStats.js's lower or the same (to 1e-8), lme4's refit having stopped short or on a flat criterion, or refits lme4 failed and rStats.js fits";
const REFIT_FAILS = "D1102: a replicate's glmer refit on a few binary or binomial rows that rStats.js's minimiser does not finish (the replicate fails) and lme4 returns";
const SEMI_GLMER = "D0618: the semiparametric bootstrap of a glmer fit is a RangeError in rStats.js; lme4 warns that it is \"questionable for GLMMs\" and its refits fail (NA)";

/** The replicates of a bootstrap that differ from R's are refits whose criterion (the statistic's last entry, -2 log L) is rStats.js's lower or the same (to 1e-8), or lme4's failed refits */
function replicates(c: FuzzCase): "none" | "ok" | "jsFails" | "worse" {
  const v = rValue(c);
  const rt = nums(v.t);
  const n = Number(nums(v.nsim)[0] ?? 0);
  const js = jsResult(c)?.t as number[] | undefined;
  if (n === 0 || rt.length === 0 || js === undefined || js.length !== rt.length || (fitGap(c)?.crit ?? 0) > 1e-8) return "worse";
  const k = rt.length / n;
  let out: "none" | "ok" | "jsFails" = "none";
  for (let r = 0; r < n; r++) {
    const a = js.slice(r * k, (r + 1) * k);
    const e = rt.slice(r * k, (r + 1) * k);
    if (a.every((x, j) => (Number.isNaN(x) && Number.isNaN(e[j]!)) || relGap(x, e[j]!) <= 1e-9)) continue;
    if (e.every(Number.isNaN) && a.every(Number.isFinite)) out = out === "none" ? "ok" : out;
    else if (a.every(Number.isNaN) && e.every(Number.isFinite)) out = "jsFails";
    else if (a[k - 1]! <= e[k - 1]! + 1e-8 * Math.max(1, Math.abs(e[k - 1]!))) out = out === "none" ? "ok" : out;
    else return "worse";
  }
  return out;
}
/** The thetas differ only where one is 0 and the other below 1e-4 */
const boundaryOnly = (c: FuzzCase): boolean => {
  const js = jsResult(c)?.theta as number[] | undefined;
  const rt = nums(rValue(c).theta);
  return js !== undefined && js.length === rt.length && js.some((v, j) => v !== rt[j]) && js.every((v, j) => relGap(v, rt[j]!) <= 1e-6 || ((v === 0 || rt[j] === 0) && Math.abs(v - rt[j]!) < 1e-4));
};
/** Only the LRT p-values of random terms differ, each near 1 (the LRT near 0: a term at the boundary) */
const nearOneP = (c: FuzzCase): boolean => {
  const g = fieldGaps(c);
  const js = jsResult(c);
  if (g.size === 0 || js === undefined) return false;
  return [...g.keys()].every((k) => /(^|\.)Pr\(>Chisq\)$/.test(k) && nums(rValue(c)[k]).every((v, j) => Number.isNaN(v) || relGap(Number((js[k] as number[])[j]), v) <= 1e-6 || (v > 0.999 && Number((js[k] as number[])[j]) > 0.999)));
};
const fixedGaps = (c: FuzzCase, except: readonly string[]): number => Math.max(0, ...[...fieldGaps(c)].filter(([k]) => !except.includes(k)).map(([, g]) => g));
const stepAlphaOut = (c: FuzzCase): boolean => ["alpha.random", "alpha.fixed"].some((k) => c.opts[k] !== undefined && !(Number(c.opts[k]) >= 0 && Number(c.opts[k]) <= 1));
const logicalSubsetNA = (c: FuzzCase): boolean => Array.isArray(c.opts.subset) && (c.opts.subset as unknown[]).some((x) => x === "NA" || x === null);
const nAGQ = (c: FuzzCase): number => Number(c.opts.nAGQ ?? 1);
const fam = (c: FuzzCase): string => String(c.opts.family ?? "gaussian");
const linkOf = (c: FuzzCase): string | undefined => (c.opts.link === undefined ? undefined : String(c.opts.link));
const ON: Record<string, string[]> = {};
const KNOWN_MIXED: KnownFuzz[] = [
  ...on("SCALE_FAIL").map((fn) => ({ fn, when: (c: FuzzCase) => ["scaleHuge", "scaleTiny", "offset", "pow2"].some((a) => has(c, a)) && rError(FIT_FAILS)(c), reason: SCALE_FAIL })),
  { fn: "lmer.w148", when: (c) => has(c, "weights0") && weighted(c), reason: WEIGHT0 },
  { fn: "lmer.w148", when: (c) => logicalSubsetNA(c) && c.opts["na.action"] === "exclude" && [...fieldGaps(c).keys()].every((k) => k === "fitted" || k === "residuals"), reason: SUBSET_NA },
  ...on("UNBOUNDED").map((fn) => ({ fn, when: (c: FuzzCase) => /criterion decreases without bound/.test(jsError(c)) && c.r.error === undefined, reason: UNBOUNDED })),
  ...on("EXACT_FIXED").map((fn) => ({ fn, when: (c: FuzzCase) => /fitted exactly by the fixed effects/.test(jsError(c)) && c.r.error === undefined, reason: EXACT_FIXED })),
  ...on("TINY_SLOPE").map((fn) => ({ fn, when: (c: FuzzCase) => /theta overflows in the units of the data/.test(jsError(c)) && has(c, "scaleTiny"), reason: TINY_SLOPE })),
  ...on("MIXED_BETTER").map((fn) => ({ fn, when: jsBetter, reason: MIXED_BETTER })),
  ...on("BOUNDARY").map((fn) => ({ fn, when: (c: FuzzCase) => sameFit(c, Infinity) && boundaryOnly(c) && fixedGaps(c, ["theta", "messages"]) <= 1e-3, reason: BOUNDARY })),
  ...on("FLAT").map((fn) => ({ fn, when: (c: FuzzCase) => !sameFit(c, 1e-7) && sameFit(c, Infinity) && fixedGaps(c, ["messages"]) <= 1e3 * thetaGap(c), reason: FLAT })),
  ...on("REML_ONE_DF").map((fn) => ({ fn, when: (c: FuzzCase) => ((jsResult(c)?.warnings as string[] | undefined) ?? []).some((w) => /^REML with one residual degree of freedom/.test(w)) && sameFit(c, Infinity), reason: REML_ONE_DF })),
  ...on("CONV_WARNINGS").map((fn) => ({ fn, when: (c: FuzzCase) => onlyWarnings(c) && rConvergence(c), reason: CONV_WARNINGS })),
  { fn: "contest.lmer.w148", when: (c) => c.r.warnings.some((w) => /Contrast is rank deficient/.test(w)) && c.opts.joint !== false && nums(c.opts.rhs ?? 0).some((v) => v !== 0), reason: RANK_RHS },
  { fn: "contest.lmer.w148", when: (c) => c.opts.joint === false && nums(c.opts.rhs ?? 0).length > 1 && rError(/length\(rhs\) == 1L is not TRUE/)(c), reason: RHS_ROWS },
  { fn: "predict.lmer.w148", when: (c) => rError(/object 'X' not found/)(c) && c.opts["random.only"] === true, reason: X_NOT_FOUND },
  { fn: "predict.lmer.w148", when: (c) => c.opts["allow.new.levels"] === true && c.opts["se.fit"] === true && ((c.input.newdata as Any)?.S as string[] | undefined)?.includes("s99") === true && [...fieldGaps(c).keys()].every((k) => k === "seFit"), reason: SEFIT_NEW },
  { fn: "predict.lmer.w148", when: (c) => rError(/number of rows of matrices must match/)(c) && c.opts["se.fit"] === true && typeof c.opts["re.form"] === "string" && /~\(/.test(String(c.opts["re.form"])), reason: SEFIT_REFORM },
  { fn: "predict.lmer.w148", when: (c) => c.input.offset === "column" && c.input.newdata !== undefined && [...fieldGaps(c).keys()].every((k) => k === "fit"), reason: OFFSET_COLUMN },
  { fn: "step.w148", when: (c) => stepAlphaOut(c) && /must be a number from 0 to 1/.test(jsError(c)), reason: STEP_ALPHA },
  { fn: "anova.lmer.w148", when: (c) => has(c, "pow2") && /II|2/.test(String(c.opts.type ?? "")) && sameFit(c, 1e-4) && [...fieldGaps(c).keys()].every((k) => ["Sum Sq", "Mean Sq", "F value", "Pr(>F)", "DenDF"].includes(k)), reason: TYPE2_SCALE },
  { fn: "glmer.w148", when: (c) => nAGQ(c) > 0 && nAGQ(c) < 1 && rError(/theta size mismatch/)(c), reason: NAGQ_HALF },
  { fn: "glmer.w148", when: (c) => (fam(c) === "gaussian") && linkOf(c) !== undefined && linkOf(c) !== "identity" && has(c, "weights0") && weighted(c) && nums(rValue(c).crit)[0] === Infinity, reason: GAUSS_W0 },
  { fn: "glmer.w148", when: (c) => nAGQ(c) >= 2 && ["Gamma", "inverse.gaussian", "gaussian"].includes(fam(c)) && /nAGQ > 1 is not available/.test(jsError(c)), reason: AGQ_FAMILY },
  { fn: "glmer.w148", when: (c) => (fam(c) === "gaussian" && (linkOf(c) ?? "identity") === "identity" && /gaussian with the identity link is a linear mixed model/.test(jsError(c))) || (nAGQ(c) < 0 && /nAGQ must be non-negative/.test(jsError(c))), reason: GAUSS_IDENTITY },
  { fn: "glmer.w148", when: (c) => rError(/PIRLS loop resulted in NaN|Downdated VtV|pwrssUpdate did not converge|PIRLS step-halvings failed/)(c) && jsResult(c) !== undefined, reason: PIRLS_NAN },
  ...["glmer.w148", "bootMer.glmer.w148"].map((fn) => ({ fn, when: (c: FuzzCase) => (has(c, "smallN") || has(c, "separation")) && /did not converge/.test(jsError(c)) && c.r.error === undefined, reason: GLMER_FAILS })),
  { fn: "glmer.w148", when: (c) => (has(c, "smallN") || has(c, "separation")) && sameFit(c, 1e-6, 1e-6) && Math.max(0, ...nums(rValue(c).se).filter(Number.isFinite)) > 1e3, reason: GLMER_FAILS },
  { fn: "glmer.w148", when: (c) => { const g = fitGap(c); return g !== undefined && Math.abs(g.crit) <= 1e-5 && g.theta <= 1e-2 && fixedGaps(c, ["messages"]) <= Math.max(1e-3, 10 * g.theta); }, reason: GLMER_STOPS },
  { fn: "glmer.w148", when: (c) => (has(c, "outlier") || has(c, "weightsExtreme")) && /did not converge|pwrssUpdate/.test(jsError(c)) && c.r.error === undefined, reason: GLMER_EXTREME },
  ...["ranova.w148", "step.w148"].map((fn) => ({ fn, when: (c: FuzzCase) => nearOneP(c), reason: LRT_ZERO })),
  ...["ranova.w148", "step.w148"].map((fn) => ({ fn, when: (c: FuzzCase) => sameFit(c, 1e-6) && [...fieldGaps(c)].every(([k, g]) => g <= 1e-3 || /(^|\.)Pr\(>Chisq\)$/.test(k)), reason: REFITS_SHORT })),
  ...["bootMer.lmer.w148", "bootMer.glmer.w148"].map((fn) => ({ fn, when: (c: FuzzCase) => replicates(c) === "ok", reason: REFITS })),
  { fn: "bootMer.glmer.w148", when: (c) => replicates(c) === "jsFails", reason: REFIT_FAILS },
  { fn: "bootMer.glmer.w148", when: (c) => c.opts.type === "semiparametric" && /semiparametric/.test(jsError(c)), reason: SEMI_GLMER },
];
function ALL_FNS(): string[] {
  return Object.keys(CALLS);
}
/** The functions a rule over several functions applies to (those where it occurs; all where not listed) */
function on(rule: string): string[] {
  return ON[rule] ?? ALL_FNS();
}
export const KNOWN: KnownFuzz[] = [...KNOWN_MIXED];
// lme4's convergence warnings (and those of its optimiser with the tighter stopping rules) are not rStats.js's (D0542,
// D0556): the warnings of those cases are not compared (as test/helpers/fuzzMixedNew.ts)
for (const f of Object.values(CALLS)) {
  const base = f.options;
  f.options = (c: FuzzCase) => ({ ...(typeof base === "function" ? base(c) : base), warnings: !rConvergence(c) });
}

/** The parts of the comparison: lmer, glmer, and what follows the fits without and with n = 10000 */
const isLarge = (c: FuzzCase): boolean => (c.axes as string[] | undefined)?.includes("largeN") === true;
const ALL = Object.keys(CALLS);
const DOWN = ALL.filter((fn) => fn !== "lmer.w148" && fn !== "glmer.w148");
export const PARTS: FuzzPart[] = [
  { name: "lmer", fns: ["lmer.w148"], select: () => true },
  { name: "glmer", fns: ["glmer.w148"], select: () => true },
  { name: "post", fns: DOWN, select: (c: FuzzCase) => !isLarge(c) },
  { name: "post-large", fns: DOWN, select: isLarge },
];
/** The part that checks a known difference for staleness: the first part of its function */
export const ownerOf = (k: KnownFuzz): string => PARTS.find((p) => p.fns.includes(k.fn))!.name;
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
