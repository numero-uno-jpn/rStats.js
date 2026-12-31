// lme4's summary, anova and predict of glmer fits and lmerTest's contest of lmer fits on covering arrays of their
// options and the input axes (1.35.1 P3, the mixed area's functions not yet compared; briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-mixed-post.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-mixed-post.json;
// experiments/check1351-mpost-log.md). The fit's criterion and theta are recorded to tell a difference of the fit
// (D0542, D0555) from one of what follows it; they are not compared themselves. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { glmer, glmerAnova, glmerPredict, glmerSummary, lmer, lmerContest, type GlmerResult, type LmerContestF, type LmerContestT, type LmerResult } from "../src/entries/mixed.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { camelOptions, checkFuzz, nums, onceEach, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-mixed-post";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FACTORS = new Set(["A", "S", "I"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
/** The glmer fit of a case (the family Gamma with the log link; the offset "argument" as an array) */
function fitGlmer(i: Any, formula: string = i.formula, data: DataFrame = frame(i.data)): GlmerResult {
  const o: Any = { family: i.family };
  if (i.family === "Gamma") o.link = "log";
  if (i.nAGQ !== undefined) o.nAGQ = Number(i.nAGQ);
  if (i.offset === "argument") o.offset = data.o;
  return glmer(formula, data, o);
}
const fitLmer = (i: Any): LmerResult => lmer(i.formula, frame(i.data), { REML: i.REML ?? true });
const crit = (f: LmerResult | GlmerResult): number => (!("REML" in f) ? -2 * f.logLik : f.REML ? f.REMLcrit : f.deviance);
/** The fit as the experiment records it (criterion and theta; not compared) */
const fitInfo = (f: LmerResult | GlmerResult, sfx = ""): Fields => ({ [`crit${sfx}`]: crit(f), [`theta${sfx}`]: f.theta });
/** The warnings of the fits and of what follows them, each once (R's run() keeps them so) */
const allWarnings = (...ws: (readonly string[] | undefined)[]): string[] => [...new Set(ws.flatMap((w) => w ?? []))];
const SKIP = ["crit", "theta", "crit0", "theta0", "crit1", "theta1"];

const CALLS: Record<string, FuzzCall> = onceEach({
  "summary.glmerMod": {
    call: (i) => {
      const f = fitGlmer(i);
      const s = glmerSummary(f);
      return {
        ...fitInfo(f),
        names: s.names, estimate: s.estimate, stdError: s.stdError, statistic: s.statistic, statisticName: s.statisticName,
        pValue: s.pValue, correlation: s.correlation.flat(),
        sdcor: s.varCorr.flatMap((vc) => [...vc.sd, ...vc.sd.flatMap((_, a) => vc.sd.slice(a + 1).map((__, b) => vc.corr[a + 1 + b]![a]!))]),
        nGroups: s.nGroups.map((g) => g.levels), nObs: s.nObs, logLik: s.logLik, AIC: s.AIC, BIC: s.BIC, df: s.df, dfResidual: s.dfResidual,
        residualQuantiles: s.residualQuantiles, sigma: s.sigma, warnings: allWarnings(f.warnings, s.warnings),
      };
    },
    options: { skip: SKIP },
  },
  "anova.glmerMod": {
    call: (i, o: Any) => {
      // (both fits of a comparison on one data object, as R's: glmerAnova checks it)
      const data = frame(i.data);
      const f = fitGlmer(i, i.formula, data);
      if (i.small === undefined) {
        const a = glmerAnova(f);
        return { ...fitInfo(f), terms: a.terms, npar: a.npar, sumSq: a.sumSq, meanSq: a.meanSq, F: a.F, warnings: allWarnings(f.warnings, a.warnings) };
      }
      const f0 = fitGlmer(i, i.small, data);
      // (without model.names, R's names are the expressions of its arguments, f0 and fit: given here, as
      // test/helpers/fuzzEmmixed.ts does)
      const opts: Any = { names: ["f0", "fit"] };
      if (o.refit !== undefined) opts.refit = o.refit;
      if (o.modelNames !== undefined) opts.names = [o.modelNames].flat();
      const a = glmerAnova([f0, f], opts);
      return {
        ...fitInfo(f0, "0"), ...fitInfo(f, "1"), names: a.names, npar: a.npar, AIC: a.AIC, BIC: a.BIC, logLik: a.logLik, "-2*log(L)": a.deviance,
        Chisq: a.Chisq, Df: a.Df, "Pr(>Chisq)": a.pValue, warnings: allWarnings(f0.warnings, f.warnings, a.warnings),
      };
    },
    options: { skip: SKIP },
    keepStrings: true,
  },
  "predict.glmerMod": {
    call: (i, o: Any) => {
      const f = fitGlmer(i);
      const opts: Any = { ...o };
      // (R's re.form NA is rStats.js's false, NULL its null)
      if (o.reForm !== undefined) opts.reForm = o.reForm === "NULL" ? null : o.reForm === "NA" ? false : o.reForm;
      if (i.newdata !== undefined) opts.newdata = frame(i.newdata);
      const p = glmerPredict(f, opts);
      return { ...fitInfo(f), fit: p.fit, ...(p.seFit === undefined ? {} : { seFit: p.seFit }), warnings: allWarnings(f.warnings, p.warnings) };
    },
    options: { skip: SKIP },
    keepStrings: true,
  },
  "contest.lmerModLmerTest": {
    call: (i, o: Any) => {
      const f = fitLmer(i);
      const L = nums(i.L);
      const k = Number(i.Lrows);
      const rows = Array.from({ length: k }, (_, r) => L.slice((r * L.length) / k, ((r + 1) * L.length) / k));
      const opts: Any = { ...o };
      if (o.rhs !== undefined) opts.rhs = nums(o.rhs).length === 1 ? nums(o.rhs)[0] : nums(o.rhs);
      const t: LmerContestF | LmerContestT = lmerContest(f, k === 1 ? rows[0]! : rows, opts as { joint?: boolean });
      const cols: Record<string, number[] | undefined> = t.joint
        ? { "Sum Sq": t.sumSq, "Mean Sq": t.meanSq, NumDF: t.numDF, DenDF: t.denDF, "F value": t.F, "Pr(>F)": t.pValue }
        : { Estimate: t.estimate, "Std. Error": t.stdError, df: t.df, "t value": t.tValue, lower: t.lower, upper: t.upper, "Pr(>|t|)": t.pValue };
      const out: Fields = { ...fitInfo(f), warnings: allWarnings(f.warnings, t.warnings) };
      const names: string[] = [];
      for (const [n, v] of Object.entries(cols)) if (v !== undefined) { names.push(n); out[n] = v; }
      out.colNames = names;
      return out;
    },
    options: { skip: SKIP },
  },
});

// ---- the known differences ----
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const agq = (c: FuzzCase): boolean => Number(c.input.nAGQ ?? 1) > 1;
/** rStats.js's result of a case (undefined where it throws; the calls compute each case once) */
function jsResult(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
  } catch {
    return undefined;
  }
}
const jsError = (c: FuzzCase): string => {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return String(e);
  }
};
const relGap = (a: number, b: number): number => (a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : Math.abs(a - b) / Math.max(1, Math.abs(b)));
/** The fits of a case as recorded (crit and theta; a comparison: crit0/theta0 and crit1/theta1) and rStats.js's */
function fitGaps(c: FuzzCase): { crit: number; theta: number }[] {
  const js = jsResult(c);
  if (js === undefined || c.r.value === undefined) return [];
  const r = rValue(c);
  return ["", "0", "1"].filter((sfx) => r[`crit${sfx}`] !== undefined && js[`crit${sfx}`] !== undefined).map((sfx) => {
    const rc = nums(r[`crit${sfx}`])[0]!;
    const jc = Number(js[`crit${sfx}`]);
    const rt = nums(r[`theta${sfx}`]);
    const jt = js[`theta${sfx}`] as number[];
    const theta = rt.length !== jt.length ? Infinity : Math.max(0, ...jt.map((v, j) => ((v === 0) !== (rt[j] === 0) ? Infinity : relGap(v, rt[j]!))));
    return { crit: (jc - rc) / Math.max(1, Math.abs(rc)), theta };
  });
}
/** rStats.js's criterion is lower than lme4's by more than 1e-8 (relative) for a fit of the case (D0542, D0555) */
const jsBetter = (c: FuzzCase): boolean => !agq(c) && fitGaps(c).some((g) => g.crit < -1e-8);
/** The same fits: the criteria within 1e-8 (with nAGQ > 1, D0557: theta alone) and theta within `theta` */
const sameFits = (c: FuzzCase, theta: number): boolean => {
  const g = fitGaps(c);
  return g.length > 0 && g.every((x) => (agq(c) || Math.abs(x.crit) <= 1e-8) && x.theta <= theta);
};
const thetaGap = (c: FuzzCase): number => Math.max(0, ...fitGaps(c).map((g) => g.theta));
/** The compared fields that differ, with the largest gap of each (relative above 1, absolute below; Infinity: a length, a string, NaN in one) */
function fieldGaps(c: FuzzCase): Map<string, number> {
  const out = new Map<string, number>();
  const js = jsResult(c);
  if (js === undefined || c.r.value === undefined) return out;
  for (const [k, rv] of Object.entries(rValue(c))) {
    if (SKIP.includes(k)) continue;
    const jv = js[k];
    if (typeof rv === "string" || (Array.isArray(rv) && rv.some((x) => typeof x === "string" && Number.isNaN(Number(x)) && x !== "NA" && x !== "NaN"))) {
      if (JSON.stringify([rv].flat()) !== JSON.stringify([jv].flat())) out.set(k, Infinity);
      continue;
    }
    const a = [jv].flat() as number[];
    const b = nums(rv);
    if (a.length !== b.length) { out.set(k, Infinity); continue; }
    const g = Math.max(0, ...b.map((v, j) => (Number.isNaN(v) !== Number.isNaN(a[j]!) ? Infinity : relGap(a[j]!, v))));
    if (g > 1e-6) out.set(k, g);
  }
  return out;
}
/** The largest gap of the fields other than `except` */
const maxGapExcept = (c: FuzzCase, except: readonly string[]): number => Math.max(0, ...[...fieldGaps(c)].filter(([k]) => !except.includes(k)).map(([, g]) => g));
/** Only the fields `fields` differ, each by at most `tol` (a field listed with its own tolerance: [name, tol]) */
const onlyFields = (c: FuzzCase, fields: readonly (string | [string, number])[], tol: number): boolean => {
  const allowed = new Map(fields.map((f) => (typeof f === "string" ? [f, tol] : f)));
  return [...fieldGaps(c)].every(([k, g]) => allowed.has(k) && g <= allowed.get(k)!);
};
const FNS = Object.keys(CALLS);
const FIT_FAILS = /objective in x0 returns NA|Downdated VtV|PIRLS loop|pwrssUpdate did not converge|infinite or missing values in 'x'/;
const SCALE_FAIL = "D1099 (NEW-mixed-1, r-fails): lme4 fails to fit with a covariate at 1e300, 1e-300 or 1e8 + x (\"objective in x0 returns NA\", \"Downdated VtV is not positive definite\", \"PIRLS loop resulted in NaN value\", \"pwrssUpdate did not converge\"; lmerTest's Hessian \"infinite or missing values in 'x'\"); rStats.js fits (cf. D0560)";
const MIXED_BETTER = "D0542, D0555: rStats.js's fit has a lower criterion than lme4's (with the tighter stopping rules): lme4 stops short of the optimum, so the estimates and everything computed from them differ";
const AGQ_LOGLIK = "D0557: with nAGQ > 1 lme4's log-likelihood leaves out the saturated model's constant (logLik, AIC, BIC); the fit's theta within 1e-5 and the other numbers within 1e-4 (lme4's quadrature fit and finite-difference Hessian, D0555)";
const HESSIAN = "D0555: the same fit (the criteria within 1e-8, theta within 1e-6): lme4's standard errors (and what follows from them: z, p, the correlations) come from a finite-difference Hessian, rStats.js's from the exact one; within 1e-3";
const FLAT = "D0542: the same criterion (to 1e-8), theta apart by more than 1e-7: the criterion is flat at the optimum, and the other numbers differ by at most 1e3 times theta's difference";
const GLMER_FAILS = "D1102 (NEW-mixed-4): glmer on a few rows in groups of two (smallN) whose fixed part is separated (a level or a side of x with all successes or all failures: glm warns that the data may be separated; experiments/w147/w1num/c5-sep.mts): there is no finite maximum, rStats.js gives the lowest point reached with a warning (an error before 1.52.2), lme4 returns where its optimiser stopped (coefficients near 20, standard errors near 1e3)";
const AGQ_DISPERSION = "D0558: glmer with nAGQ > 1 for the Gamma family is a RangeError (lme4 holds the dispersion at 1 in the quadrature deviance, so its estimates are not maximum likelihood)";
const GAMMA_STOPS = "D0555 (1.35.1 P3, experiments/check1351-mpost-probe3.txt): a Gamma glmer fit (log link) whose -2 log L is not lower in rStats.js: that likelihood holds the estimated dispersion, while lme4 minimises its Laplace deviance without it (D0561); lme4's own criterion, each point evaluated once by a refit started there (maxeval 1), is lower at rStats.js's estimates in the five cases (by 1e-6 to 3.5e-5): lme4 stops short; theta apart by up to 2e-3, the other numbers by at most 10 times that";
const X_NOT_FOUND = "D1092 (NEW-mpost-1, r-fails): lme4's predict with newdata, random.only TRUE and re.form ~0 (no random terms left) stops (\"object 'X' not found\"); rStats.js gives the random part of no terms, 0";
const RANK_RHS = "D1093 (NEW-mpost-2, r-bug, experiments/check1351-mpost-probe2.txt): lmerTest's contest of a rank-deficient L (\"Contrast is rank deficient and test may be affected\") with a right-hand side not 0 compares the rotated estimates P'L beta with rhs itself, not with P'rhs: a consistent hypothesis written twice (L = rbind(l, l), rhs = c(2, 2)) gives F 254.6 = (sqrt(2) b1 - 2)^2 / (2 V11) for the one row's 179.4 = (b1 - 2)^2 / V11 (probe 2); rStats.js gives the one row's. Here the rows of L are rank-deficient where x is constant (its column dropped: L's rows e1, e1 and e1, e1, 2 e1)";
const RHS_ROWS = "D1094 (NEW-mpost-3, r-fails, experiments/check1351-mpost-probe2.txt): lmerTest's contest with joint FALSE and one rhs per row stops (\"length(rhs) == 1L is not TRUE\": each row's test is given the whole vector); rStats.js tests each row against its own value";
const TINY_SLOPE = "D1095 (NEW-mpost-4, rStats.js's limitation): lmer of y ~ x + (x | S) with x one constant near 4e-306 (constant, scaleTiny and pow2; the fixed x dropped as aliased): the random slope on a constant column repeats the random intercept, so θ is not identified (a ridge); θ minimised on Z rescaled is a point of the ridge whose elements in the data's units are near 2^1015, and their squares overflow where the fit and the functions that take it (lmerTest, confint, predict) work in those units: a RangeError (\"the estimate of theta overflows in the units of the data\"; 1.35.1 P4, test/check1351Fixes-mpost.test.ts). lme4 returns another point of the ridge with \"Hessian is numerically singular: parameters are not uniquely determined\" (experiments/w147/w1num/05-const-slope.txt). A random slope on a column of that size that varies is fitted (its solution at θ̂ on Z rescaled since 1.47.0: test/lmerEdgeScale.test.ts)";
const UNBOUNDED = "D0988: a response fitted exactly by the fixed and random effects (y ~ A + x + (1 | S) on 6 rows in 3 groups): the criterion decreases without bound as theta grows; rStats.js's fit is an error (that error since 1.48.0; before, the minimisation over theta did not converge), lme4 stops at theta in the thousands with a convergence warning";
const KNOWN: KnownFuzz[] = [
  { fn: "contest.lmerModLmerTest", when: (c) => has(c, "smallN") && /criterion decreases without bound as theta grows/.test(jsError(c)) && Math.max(...nums(rValue(c).theta)) > 100, reason: UNBOUNDED },
  { fn: "contest.lmerModLmerTest", when: (c) => /\(x \| S\)/.test(c.input.formula) && has(c, "constant") && has(c, "scaleTiny") && /estimate of theta overflows in the units of the data/.test(jsError(c)), reason: TINY_SLOPE },
  ...["summary.glmerMod", "anova.glmerMod", "predict.glmerMod"].map((fn) => ({ fn, when: (c: FuzzCase) => c.input.family === "Gamma" && !agq(c) && fitGaps(c).every((g) => Math.abs(g.crit) <= 1e-5) && thetaGap(c) <= 1e-2 && Math.max(0, ...fieldGaps(c).values()) <= 10 * thetaGap(c), reason: GAMMA_STOPS })),
  { fn: "predict.glmerMod", when: (c) => rError(/object 'X' not found/)(c) && c.opts["random.only"] === true && c.opts["re.form"] === "~0" && c.input.newdata !== undefined, reason: X_NOT_FOUND },
  { fn: "contest.lmerModLmerTest", when: (c) => c.r.warnings.some((w) => /Contrast is rank deficient/.test(w)) && c.opts.joint !== false && nums(c.opts.rhs ?? 0).some((v) => v !== 0), reason: RANK_RHS },
  { fn: "contest.lmerModLmerTest", when: (c) => c.opts.joint === false && nums(c.opts.rhs ?? 0).length > 1 && rError(/length\(rhs\) == 1L is not TRUE/)(c), reason: RHS_ROWS },
  ...FNS.map((fn) => ({ fn, when: (c: FuzzCase) => (has(c, "scaleHuge") || has(c, "scaleTiny") || has(c, "offset")) && rError(FIT_FAILS)(c), reason: SCALE_FAIL })),
  ...FNS.map((fn) => ({ fn, when: jsBetter, reason: MIXED_BETTER })),
  // (nAGQ varies in summary's arrays only)
  { fn: "summary.glmerMod", when: (c: FuzzCase) => agq(c) && sameFits(c, 1e-5) && maxGapExcept(c, ["logLik", "AIC", "BIC"]) <= 1e-4, reason: AGQ_LOGLIK },
  ...FNS.map((fn) => ({ fn, when: (c: FuzzCase) => sameFits(c, 1e-6) && onlyFields(c, ["stdError", "statistic", "pValue", "correlation", "seFit", "Std. Error", "t value", "Pr(>|t|)", "lower", "upper", "F value", "Pr(>F)", "Sum Sq", "Mean Sq", "DenDF", "df"], 1e-3), reason: HESSIAN })),
  ...FNS.map((fn) => ({ fn, when: (c: FuzzCase) => !sameFits(c, 1e-7) && sameFits(c, Infinity) && Math.max(0, ...fieldGaps(c).values()) <= 1e3 * thetaGap(c), reason: FLAT })),
  ...["summary.glmerMod"].map((fn) => ({ fn, when: (c: FuzzCase) => has(c, "smallN") && ((jsResult(c)?.warnings ?? jsResult(c)?.messages ?? []) as string[]).some((w) => /fitted means numerically 0 or 1/.test(w)) && c.r.error === undefined, reason: GLMER_FAILS })),
  { fn: "summary.glmerMod", when: (c: FuzzCase) => c.input.family === "Gamma" && agq(c) && /nAGQ > 1 is not available for the Gamma family/.test(jsError(c)), reason: AGQ_DISPERSION },
];

describe("fuzz1351-mixed-post: summary, anova and predict of glmer fits, contest of lmer fits, on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
