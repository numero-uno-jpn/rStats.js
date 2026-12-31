// The calls and the known differences of the comparison of experiments/fuzz1351-mixed-new.R with R, shared by its
// test files (1.35.1 P3j: split over test/fuzz1351-mixed-new*.test.ts to keep each under the test timeout).
//
// The mixed-model options of 1.35.0 on covering arrays of their options, the fit and input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-mixed-new.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-mixed-new.json): bootMerLmer and bootMerGlmer, confintLmer and confintGlmer (method "boot", nsim,
// bootType, seed; profile intervals with nAGQ > 1), simulateLmer and simulateGlmer (newdata, newparams,
// allowNewLevels). The simulations draw from R's random stream, so the replicates and simulated responses are compared
// one by one. A case whose seed is left out sets the shared stream to R's (preseed) before the call. The fit's
// criterion and theta are recorded to tell a difference of the fit (D0542, D0555) from one of what follows it; they
// are not compared themselves. See test/helpers/fuzz.ts.
import {
  bootMerGlmer, bootMerLmer, confintGlmer, confintLmer, glmer, lmer, simulateGlmer, simulateLmer, type GlmerResult,
  type LmerResult,
} from "../../src/entries/mixed.js";
import { setSeed } from "../../src/entries/distributions.js";
import type { DataFrame } from "../../src/models/modelFrame.js";
import { camelOptions, checkFuzzPart, nums, onceEach, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./fuzz.js";
import type { Fields } from "./degenerate.js";
import { mixedModelStructure } from "../../src/models/mixedStructure.js";
import { profiledDeviance } from "../../src/models/mixedDeviance.js";

export const EXP = "fuzz1351-mixed-new";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const FACTORS = new Set(["A", "S", "I"]);
/** A recorded data frame (numbers as R's strings, the factors as strings) */
function frame(cols: Record<string, unknown>): DataFrame {
  const out: DataFrame = {};
  for (const [k, v] of Object.entries(cols)) out[k] = FACTORS.has(k) ? ([v].flat() as string[]) : nums(v);
  return out;
}
const fitLmer = (i: Input): LmerResult => lmer(i.formula, frame(i.data), { REML: i.REML ?? true });
const fitGlmer = (i: Input): GlmerResult => glmer(i.formula, frame(i.data), { family: i.family, ...(i.nAGQ === undefined ? {} : { nAGQ: i.nAGQ }) });
/** The fit as the experiment records it: its criterion (lmer: REML criterion or deviance; glmer: -2 log L) and theta */
const fitInfo = (f: LmerResult | GlmerResult): Fields => ({ crit: !("REML" in f) ? -2 * f.logLik : f.REML ? f.REMLcrit : f.deviance, theta: f.theta });
/** The statistic of the bootstraps: fixed effects, the terms' standard deviations and correlations, sigma (lmer), -2 log L */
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
/** The case's preseed: rStats.js's shared stream set where R's was before a call without a seed */
const preseed = (i: Input): void => {
  if (i.preseed !== undefined && i.preseed !== null) setSeed(Number(i.preseed));
};
/** R's re.form as rStats.js's reForm ("NULL": all terms) */
const reFormOf = (o: Opts): Opts => (o.reForm === undefined ? {} : { reForm: o.reForm === "NULL" ? null : o.reForm });
const bootOpts = (o: Opts): Opts => ({ ...o, ...reFormOf(o) });
/**
 * The bootstrap's fields. Its refits' warnings with their counts ("4 warning(s): ...") are left out of the warnings: R
 * prints them as a message after the bootstrap (the experiment records warnings only)
 */
function bootFields(b: ReturnType<typeof bootMerLmer>): Fields {
  return { t0: b.t0, t: b.t.flat(), nsim: b.t.length, failures: b.failures, warnings: b.warnings.filter((w) => !/^\d+ warning\(s\): /.test(w)) };
}
/** The simulations by column (a binomial cbind() response: its successes, then its failures) */
function simFields(s: ReturnType<typeof simulateLmer>): Fields {
  const sims = s.flatMap((col) => (col.length > 0 && Array.isArray(col[0]) ? [...(col as [number, number][]).map((p) => p[0]), ...(col as [number, number][]).map((p) => p[1])] : (col as number[])));
  return { sims, names: s.names, warnings: s.warnings };
}
function simOpts(i: Input, o: Opts): Opts {
  const out: Opts = { ...o, ...reFormOf(o) };
  if (i.newdata !== undefined) out.newdata = frame(i.newdata);
  if (o.newparams !== undefined) {
    const np = o.newparams as Opts;
    out.newparams = {
      ...(np.theta === undefined ? {} : { theta: nums(np.theta) }),
      ...(np.beta === undefined ? {} : { beta: nums(np.beta) }),
      ...(np.sigma === undefined ? {} : { sigma: Number(np.sigma) }),
    };
  }
  return out;
}
const ciFields = (ci: ReturnType<typeof confintLmer>): Fields => ({ names: ci.names, lower: ci.lower, upper: ci.upper, warnings: ci.warnings });
/** The fit's own warnings before those of what follows it (R's run() keeps them in that order, each once) */
const withFit = (f: LmerResult | GlmerResult, r: Fields): Fields => ({ ...fitInfo(f), ...r, warnings: [...new Set([...f.warnings, ...(r.warnings as string[])])] });
const SKIP = { skip: ["crit", "theta", "boot.t", "boot.nsim"] };

// (each case computed once: the known differences below take rStats.js's result of a differing case again, onceEach)
export const CALLS: Record<string, FuzzCall> = onceEach({
  "bootMer.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i);
      preseed(i);
      return withFit(f, bootFields(bootMerLmer(f, statOf(true), bootOpts(o))));
    },
    options: SKIP,
  },
  "bootMer.glmer": {
    call: (i, o: Opts) => {
      const f = fitGlmer(i);
      preseed(i);
      return withFit(f, bootFields(bootMerGlmer(f, statOf(false), bootOpts(o))));
    },
    options: SKIP,
  },
  "confint.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i);
      preseed(i);
      return withFit(f, ciFields(confintLmer(f, o)));
    },
    options: SKIP,
  },
  "confint.glmer": {
    call: (i, o: Opts) => {
      const f = fitGlmer(i);
      preseed(i);
      return withFit(f, ciFields(confintGlmer(f, o)));
    },
    options: SKIP,
  },
  "simulate.lmer": {
    call: (i, o: Opts) => {
      const f = fitLmer(i);
      preseed(i);
      return withFit(f, simFields(simulateLmer(f, simOpts(i, o))));
    },
    options: SKIP,
  },
  "simulate.glmer": {
    call: (i, o: Opts) => {
      const f = fitGlmer(i);
      preseed(i);
      return withFit(f, simFields(simulateGlmer(f, simOpts(i, o))));
    },
    options: SKIP,
  },
});

// ---- the known differences ----
const rValue = (c: FuzzCase): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
const rError = (re: RegExp) => (c: FuzzCase): boolean => re.test(c.r.error ?? "");
const rWarns = (re: RegExp) => (c: FuzzCase): boolean => c.r.warnings.some((w) => re.test(w));
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const extremeScale = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const isGlmer = (c: FuzzCase): boolean => c.input.family !== undefined;
/** rStats.js's fit of a case (undefined where it throws), cached */
const fitCache = new Map<FuzzCase, LmerResult | GlmerResult | undefined>();
function jsFit(c: FuzzCase): LmerResult | GlmerResult | undefined {
  if (!fitCache.has(c)) {
    try {
      fitCache.set(c, isGlmer(c) ? fitGlmer(c.input) : fitLmer(c.input));
    } catch {
      fitCache.set(c, undefined);
    }
  }
  return fitCache.get(c);
}
/** R's criterion of the fit (REML criterion or deviance, as fitinfo) and rStats.js's */
function crits(c: FuzzCase): { r: number; js: number; rTheta: number[]; jsTheta: number[] } {
  const f = jsFit(c);
  // (D0557: with nAGQ > 1 lme4's -2 log L leaves out the saturated model's constant and rStats.js's does not: the
  // criteria are not compared there, only theta)
  const agq = Number(c.input.nAGQ ?? 1) > 1;
  return {
    r: agq ? NaN : nums(rValue(c).crit)[0] ?? NaN,
    js: f === undefined || agq ? NaN : Number(fitInfo(f).crit),
    rTheta: nums(rValue(c).theta),
    jsTheta: f?.theta ?? [],
  };
}
const relGap = (a: number, b: number): number => Math.abs(a - b) / Math.max(1, Math.abs(b));
/** rStats.js's fit has a lower criterion than lme4's by more than 1e-8 (relative): lme4 stopped short (D0542, D0555) */
const jsBetter = (c: FuzzCase): boolean => { const k = crits(c); return k.js < k.r - 1e-8 * Math.max(1, Math.abs(k.r)); };
const jsWorse = (c: FuzzCase): boolean => { const k = crits(c); return k.js > k.r + 1e-8 * Math.max(1, Math.abs(k.r)); };
/** The same criterion (to 1e-8), theta apart by more than 1e-7 (relative; one of them on the boundary 0 included) */
const thetaGap = (c: FuzzCase): number => {
  const k = crits(c);
  if (c.r.error !== undefined || k.rTheta.length === 0 || k.rTheta.length !== k.jsTheta.length) return NaN;
  return Math.max(...k.jsTheta.map((v, j) => ((v === 0) !== (k.rTheta[j] === 0) ? Infinity : relGap(v, k.rTheta[j]!))));
};
const flatTheta = (c: FuzzCase): boolean => !jsBetter(c) && !jsWorse(c) && thetaGap(c) > 1e-7;
/** The call's result of a case (undefined where it throws), cached */
const resultCache = new Map<FuzzCase, Fields | undefined>();
function jsResult(c: FuzzCase): Fields | undefined {
  if (!resultCache.has(c)) {
    try {
      resultCache.set(c, CALLS[c.fn]!.call(c.input, camelOptions(c.opts)));
    } catch {
      resultCache.set(c, undefined);
    }
  }
  return resultCache.get(c);
}
/**
 * The largest relative difference (relGap) between rStats.js's numbers and R's over the compared fields; Infinity where
 * rStats.js throws, a length differs or a number is NaN in one only
 */
function diffSize(c: FuzzCase): number {
  const a = jsResult(c);
  if (a === undefined || c.r.error !== undefined) return Infinity;
  let out = 0;
  for (const [k, rv] of Object.entries(rValue(c))) {
    if (["crit", "theta", "boot.t", "boot.nsim", "names", "warnings"].includes(k) || !(k in a)) continue;
    const x = [a[k]].flat() as number[];
    const e = nums(rv);
    if (x.length !== e.length) return Infinity;
    x.forEach((v, j) => {
      const w = e[j]!;
      if (Number.isNaN(v) || Number.isNaN(w)) out = Number.isNaN(v) && Number.isNaN(w) ? out : Infinity;
      else if (Number.isFinite(v) && Number.isFinite(w)) out = Math.max(out, relGap(v, w));
      else if (v !== w) out = Infinity;
    });
  }
  return out;
}
/**
 * The replicates of a bootstrap that differ from R's (beyond 1e-6) are all refits whose criterion (the statistic's last
 * entry, -2 log L) is rStats.js's lower or the same (to 1e-8): lme4's refit stopped short or on a flat criterion
 */
function replicates(c: FuzzCase): "none" | "ok" | "jsFails" | "nearExact" | "worse" {
  const v = rValue(c);
  const boot = c.fn.startsWith("confint");
  const rt = nums(boot ? v["boot.t"] : v.t);
  const n = Number(nums(boot ? v["boot.nsim"] : v.nsim)[0] ?? 0);
  if (n === 0 || rt.length === 0 || jsWorse(c)) return "worse";
  let js: number[];
  try {
    if (!boot) js = jsResult(c)!.t as number[];
    else {
      // (confint's method boot: rStats.js's bootstrap with the same nsim and seed, as the experiment's record)
      const f = jsFit(c)!;
      preseed(c.input);
      const o = { nsim: c.opts.nsim, ...(c.opts.seed === undefined ? {} : { seed: c.opts.seed }) };
      js = (isGlmer(c) ? bootMerGlmer(f as GlmerResult, statOf(false), o) : bootMerLmer(f as LmerResult, statOf(true), o)).t.flat();
    }
  } catch {
    return "worse";
  }
  if (js.length !== rt.length) return "worse";
  const k = rt.length / n;
  // (nAGQ > 1: the refits' -2 log L differ by the saturated model's constant, D0557; the rest is compared)
  const agq = Number(c.input.nAGQ ?? 1) > 1;
  let out: "none" | "ok" | "jsFails" | "nearExact" = "none";
  for (let r = 0; r < n; r++) {
    const a = js.slice(r * k, (r + 1) * k);
    const e = rt.slice(r * k, (r + 1) * k);
    // (the same to 1e-9: a refit on a flat criterion moves the interval's limits by 1e-6)
    if (a.every((x, j) => (agq && j === k - 1) || (Number.isNaN(x) && Number.isNaN(e[j]!)) || relGap(x, e[j]!) <= 1e-9)) continue;
    // (D1052: lme4's refit failed, rStats.js's fits)
    if (e.every(Number.isNaN) && a.every(Number.isFinite)) out = out === "none" ? "ok" : out;
    else if (a.every(Number.isNaN) && e.every(Number.isFinite)) out = "jsFails";
    // (a refit of a glmer on separated data, without a finite maximum: an estimate beyond 10 in both, and the criterion the
    // same to 1e-6; nAGQ > 1, whose criteria are not compared: the other estimates the same to 1e-4)
    else if (isGlmer(c) && [a, e].every((v) => v.slice(0, k - 1).some((x) => Math.abs(x) > 10)) && (agq ? a.every((x, j) => j === k - 1 || relGap(x, e[j]!) <= 1e-4 || (Math.abs(x) > 10 && Math.abs(e[j]!) > 10 && x * e[j]! > 0)) : Math.abs(a[k - 1]! - e[k - 1]!) <= 1e-6)) out = "jsFails";
    else if (!agq && a[k - 1]! <= e[k - 1]! + 1e-8 * Math.max(1, Math.abs(e[k - 1]!))) out = out === "none" ? "ok" : out;
    // (nAGQ > 1, whose criteria are not compared: estimates within lme4's stopping, 1e-4 relative, D0542)
    else if (agq && a.every((x, j) => j === k - 1 || relGap(x, e[j]!) <= 1e-4)) out = out === "none" ? "ok" : out;
    // (lmer: a refit of a response fitted nearly exactly, sigma below 0.05, whose criterion R reports below
    // rStats.js's by less than 1e-6 relative: R's value lies below the minimum of the profiled criterion that rStats.js
    // reaches, NEAR_EXACT)
    else if (!isGlmer(c) && e[k - 2]! < 0.05 && a[k - 1]! - e[k - 1]! < 1e-6 * Math.max(1, Math.abs(e[k - 1]!))) out = "nearExact";
    else return "worse";
  }
  return out;
}
const refitsNotWorse = (c: FuzzCase): boolean => replicates(c) === "ok";
const LME4_CONV = /convergence code|max\|grad\||nearly unidentifiable|unable to evaluate scaled gradient|degenerate +Hessian|unexpected decrease in profile|Model failed to converge/;
// lme4's convergence warnings (and those of its optimiser with the tighter stopping rules) are not rStats.js's (D0542,
// D0556): the warnings of those cases are not compared; nor those of the refits of a bootstrap that report them
for (const f of Object.values(CALLS)) f.options = (c: FuzzCase) => ({ ...SKIP, warnings: !rWarns(LME4_CONV)(c) });

const MIXED_BETTER = "D0542, D0555: rStats.js's fit has a lower criterion than lme4's (with the tighter stopping rules): lme4 stops short of the optimum, so the estimates and everything simulated or refitted from them differ";
const MIXED_FLAT = "D0542: the same criterion (to 1e-8), theta apart by more than 1e-7 (or 0 in one only; with nAGQ > 1 theta alone, D0557): the criterion is flat at the optimum, and what depends on theta differs by at most 1e3 times theta's difference (a simulated count by a draw)";
const REFITS = "D0542, D0555, D1052: the replicates of the bootstrap (confint's method boot: recorded beside the interval) that differ from R's are refits whose criterion (the statistic's -2 log L) is rStats.js's lower or the same (to 1e-8), lme4's refit having stopped short or on a flat criterion, or refits lme4 failed and rStats.js fits";
const NEAR_EXACT = "D1106 (NEW-mixed-10, r-inaccurate): a bootstrap refit of lmer on 5 rows fitted nearly exactly (sigma 0.026): lme4 reports a -2 log L 1.9e-6 below rStats.js's, which is the minimum of the profiled criterion (rStats.js's criterion at R's theta of the second term, 1.7e-8, and at 1e-8 to 1e-2 is not lower than at its 0; experiments/check1351-p1-emmixed-log.md); the other replicates as REFITS";
const REFIT_FAILS = "D1102 (NEW-mixed-4): a replicate's glmer refit on a few binary or binomial rows that has no finite maximum: rStats.js gives the lowest point reached (before 1.52.2 the replicate failed), lme4 where its optimiser stopped (the fits of D1102 that were checked, 10 of 10, were on separated data with no finite maximum: experiments/w147/w1num/c5-sep.mts; the replicates' simulated responses were not checked); the other replicates as REFITS";
const SCALE_FAIL = "D1099 (NEW-mixed-1, r-fails): lme4 fails to fit with a covariate at 1e300 or 1e-300 (\"objective in x0 returns NA\", \"Downdated VtV is not positive definite\", \"PIRLS loop resulted in NaN value\", \"pwrssUpdate did not converge\"; at 1e300 after \"Some predictor variables are on very different scales\"), and the random slope of x at 1e8 + x (\"Downdated VtV is not positive definite\"); rStats.js fits (cf. D0560)";
const SEED_UNUSED = "D1100 (NEW-mixed-2, r-fails): confint.merMod with seed and a method other than boot: lme4 passes seed on to profile or the Wald intervals, which stop (\"unused argument (seed = ...)\"); rStats.js ignores seed there";
const ONE_PARM = "D1101 (NEW-mixed-3, r-fails): confint.merMod with parm one name (\"x\", \".sig01\") stops (\"attempt to set an attribute on NULL\") for every method, and with numbers for a glmer fit (\"subscript out of bounds\"); rStats.js gives the rows";
const CBIND_NA = "D1103 (NEW-mixed-5, r-fails): bootMer of a binomial cbind() glmer fit with a row missing: every refit stops (\"replacement has 32 rows, data has 33\", experiments/check1351-emmixed-mixedprobe1.txt P2), so bootMer gives NA (\"number of items to replace is not a multiple of replacement length\") and confint's method boot stops (\"*all* bootstrap runs failed!\"); rStats.js refits";
const PROFILE = "D0672, D1050: the profile limits: rStats.js's are the roots of the signed root of the profiled deviance, R interpolates a spline through its grid of profile points (here up to 6e-3 relative; with a finer grid, profile(delta.cutoff = 1/128), R's limits move to rStats.js's: experiments/check1351-emmixed-mixedprobe1.txt P3)";
const PROFILE_BAD = "D0672: R's profile of a glmer fit is not monotonic (\"non-monotonic profile\", \"bad spline fit ...: falling back to linear interpolation\"): its limits are straight-line interpolations in a table that does not cross the cutoff where rStats.js's root is";
const PROFILE_FAILS = "D1104 (NEW-mixed-6, r-fails): lme4's profile of a glmer fit stops (\"profiling detected new, lower deviance\": its fit had stopped short, D0542; \"Profiling over both the residual variance and fixed effects is not numerically consistent with profiling over the fixed effects only\"); rStats.js gives the limits";
const SEPARATION_WARNING = "D1042: glmer on separated data: rStats.js warns (\"fitted means numerically 0 or 1 occurred\"), lme4 does not";
const GLMER_FAILS = "D1102 (NEW-mixed-4): glmer of a binomial response on 6 or 8 rows in groups of two (smallN) whose fixed part is separated (a level or a side of x with all successes or all failures: glm warns that the data may be separated; experiments/w147/w1num/c5-sep.mts): there is no finite maximum, rStats.js gives the lowest point reached with a warning (an error before 1.52.2), lme4 returns where its optimiser stopped (coefficients near 20, standard errors near 1e3)";
const CROSSED_THETA = "D1105 (NEW-mixed-7, r-bug): simulate (and bootMer) of a fit with two terms, re.form keeping the first ((1 | S) of y ~ A + (1 | S) + (1 | I)): lme4 draws the second term's effects with the first term's theta (0.507 for I's 2.223: the draws are 0.228 times rStats.js's, experiments/check1351-emmixed-mixedprobe1.txt P5); rStats.js with the term's own";
/** The error of rStats.js's call of the case ("" where it returns) */
function simError(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/** The error of rStats.js's fit of the case ("" where it fits) */
function fitError(c: FuzzCase): string {
  try {
    if (isGlmer(c)) fitGlmer(c.input);
    else fitLmer(c.input);
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/**
 * The lmer criterion of the case decreases without bound as θ grows (D0988): rStats.js's error says so, or its
 * minimisation failed on a criterion clearly decreasing over θ (every diagonal element) 1, 1e2, 1e4 and 1e6 (the check
 * at 1e8 after a minimisation has lost the criterion to rounding there; the crossed fit of case 3)
 */
function unbounded(c: FuzzCase): boolean {
  if (isGlmer(c)) return false;
  const e = fitError(c);
  if (/decreases without bound/.test(e)) return true;
  if (!/did not converge/.test(e)) return false;
  const s = mixedModelStructure(c.input.formula, frame(c.input.data));
  const reml = c.input.REML ?? true;
  const n = s.y.length;
  const p = s.xColNames.length;
  const at = (v: number): number => {
    const d = profiledDeviance(s, s.lower.map((b) => (b === 0 ? v : 0)), reml);
    return reml ? d.logDetL + d.logDetRX + (n - p) * Math.log(d.prss) : d.logDetL + n * Math.log(d.prss);
  };
  const path = [1, 1e2, 1e4, 1e6].map(at);
  return path.every((v, k) => k === 0 || v < path[k - 1]! - 1e-6 * Math.max(1, Math.abs(path[k - 1]!)));
}
const UNBOUNDED = "D0988: a response fitted exactly by the fixed and random effects (more coefficients than rows: y ~ A + (1 | S) + (1 | I) on 6 rows, y ~ A + x + (1 | S) on 5): the criterion decreases without bound as theta grows; rStats.js's fit is an error (its message, or the minimisation's failure where the criterion has been followed to theta near 1e7), lme4 stops with a convergence warning or at theta 0";
const SIGMA_NEGATIVE = "D0401: newparams.sigma below 0 is an error; lme4 simulates with it (as with its absolute value, the residuals' signs flipped)";
const NEWDATA_TRIALS = "D1053: simulate of a binomial cbind() fit with newdata: lme4 takes the numbers of trials from the fit (recycling them over newdata's rows, with \"longer object length is not a multiple of shorter object length\"), rStats.js from newdata";
/** The case's method of confint is profile (the default) */
const profileMethod = (c: FuzzCase): boolean => c.fn.startsWith("confint") && (c.opts.method === undefined || c.opts.method === "profile");
/** rStats.js gives the rows R gives (the same names; the limits may differ) */
const onlyLimits = (c: FuzzCase): boolean => {
  const a = jsResult(c);
  return a !== undefined && c.r.error === undefined && JSON.stringify(a.names) === JSON.stringify([rValue(c).names].flat());
};
/**
 * The profile is that of a fit with a random-effect standard deviation at 0: lmer's ML fit (the profile of a REML fit
 * is on the ML criterion), glmer's fit itself
 */
const zeroSdProfile = (c: FuzzCase): boolean => {
  if (!profileMethod(c)) return false;
  try {
    const f = isGlmer(c) ? jsFit(c) : lmer(c.input.formula, frame(c.input.data), { REML: false });
    return f?.varCorr.some((vc) => vc.sd.some((v) => v === 0)) ?? false;
  } catch {
    return false;
  }
};
const PROFILE_GRID = "D0672 (1.35.1 P3j): the profile limits at level 0.5, where R's spline through its grid of profile points (delta.cutoff 1/8) is off by up to 4.5e-2 relative; with finer grids R's limits move to rStats.js's (.sig01's upper limit 2.0988, 2.1915, 2.19370 at delta.cutoff 1/8, 1/32, 1/128 for rStats.js's 2.19382, case 142; 0.75853, 0.74789, 0.74734 for 0.74732, case 240; 1.80902, 1.82709, 1.82801 for 1.82806, case 266: experiments/check1351-p3j-mixedprobe1.txt, -mixedprobe5.txt)";
const PROFILE_ZERO_SD = "D1107 (NEW-mixed-11, r-inaccurate): the profile of a fit whose random-effect standard deviation is 0 at the estimate (lmer: at the ML estimate): away from the estimate the minimum over that standard deviation is inside, where rStats.js finds it (since 1.35.1 P3j) and R's limits are not roots of the signed root: by the likelihood itself (lmer) or refits with the fixed effect as an offset (glmer), zeta 1.651 for 1.960 at R's .sigma limit (case 311), 1.905, 2.380, 1.542 and 1.584 at R's intercept limits for 1.960, 2.576, 1.645 and 1.645 (393, 410, 467, 563), rStats.js's within 5e-8 (experiments/check1351-p3j-mixedprobe3.txt; 592: lme4's offset refits fail)";
/**
 * The lmer criterion of the case's design decreases toward a limit as theta grows (each diagonal element 1 to 1e8, not
 * increasing): its minimum is not attained (D0988's kind)
 */
function noFiniteMinimum(c: FuzzCase): boolean {
  if (isGlmer(c)) return false;
  const s = mixedModelStructure(c.input.formula, frame(c.input.data));
  const reml = c.input.REML ?? true;
  const n = s.y.length;
  const p = s.xColNames.length;
  const at = (v: number): number => {
    const d = profiledDeviance(s, s.lower.map((b) => (b === 0 ? v : 0)), reml);
    return reml ? d.logDetL + d.logDetRX + (n - p) * Math.log(d.prss) : d.logDetL + n * Math.log(d.prss);
  };
  const path = [1, 1e2, 1e4, 1e6, 1e8].map(at);
  return path.every((v, k) => k === 0 || v <= path[k - 1]! + 1e-9 * Math.max(1, Math.abs(path[k - 1]!))) && path[4]! < path[0]! - 1e-6;
}
const WALD_HESSIAN = "D0555: the Wald intervals of a glmer fit (nAGQ 1) with the same fit (rStats.js's criterion not higher, theta within 1e-7): lme4's standard errors come from a finite-difference Hessian, rStats.js's from the exact one; the limits 2.4e-6 relative apart (case 434; lme4's limits from its other covariance, RX, are 3e-2 away: experiments/check1351-p3j-mixedprobe5.txt P2)";
const REFITS_NO_MINIMUM = "D1108 (NEW-mixed-12, D0988's kind): confint's bootstrap of lmer on 6 rows (y ~ A + x + (1 | S), 3 groups of 2) whose criterion decreases toward a limit as theta grows (-7.72958 from theta 1e3 on, case 174): a refit has no estimate, and rStats.js's refits fail (4 of 5) where lme4's stop at sd/sigma near 6500 (sigma 0.004 to 0.013)";

export const KNOWN: KnownFuzz[] = [
  // (confint.lmer too since 1.35.1 P3j: the arrays without confint's seed with the profile have rows of 5 rows with
  // y ~ A + x + (1 | S) and x constant, cases 172 and 329, whose criterion rStats.js follows to theta 1e8)
  ...["bootMer.lmer", "confint.lmer"].map((fn) => ({ fn, when: unbounded, reason: UNBOUNDED })),
  { fn: "simulate.lmer", when: (c) => Number((c.opts.newparams as Opts | undefined)?.sigma) < 0 && /newparams.sigma must be non-negative/.test(simError(c)), reason: SIGMA_NEGATIVE },
  { fn: "simulate.glmer", when: (c) => c.input.newdata !== undefined && /^cbind\(/.test(c.input.formula), reason: NEWDATA_TRIALS },
  ...Object.keys(CALLS).map((fn) => ({ fn, when: (c: FuzzCase) => (extremeScale(c) || has(c, "offset")) && rError(/objective in x0 returns NA|Downdated VtV|PIRLS loop|pwrssUpdate did not converge/)(c), reason: SCALE_FAIL })),
  ...["confint.lmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.method !== "boot" && c.opts.seed !== undefined && rError(/unused argument \(seed/)(c), reason: SEED_UNUSED })),
  ...["confint.lmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => c.opts.parm !== undefined && rError(/attempt to set an attribute on NULL|subscript out of bounds/)(c), reason: ONE_PARM })),
  ...["bootMer.glmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => /^cbind\(/.test(c.input.formula) && has(c, "na") && (rError(/all\* bootstrap runs failed/)(c) || rWarns(/number of items to replace/)(c)), reason: CBIND_NA })),
  // (NEW-mixed-8, lme4's singular finite-difference Hessian of a glmer fit with nAGQ > 1 and x near 1e-6, and NEW-mixed-9,
  // glmer with x at 1e8 + x and lme4's intercept of -1.9e-16: their rows are no longer in the arrays since 1.35.1 P3j
  // (confint's seed with the profile left out; experiments/check1351-emmixed-mixedprobe1.txt P4, -mixedprobe2.txt)
  { fn: "confint.glmer", when: (c) => profileMethod(c) && rError(/profiling detected new, lower deviance|Profiling over both the residual variance/)(c), reason: PROFILE_FAILS },
  { fn: "confint.glmer", when: (c) => profileMethod(c) && rWarns(/non-monotonic profile|bad spline fit/)(c) && onlyLimits(c), reason: PROFILE_BAD },
  ...["confint.lmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => profileMethod(c) && onlyLimits(c) && diffSize(c) <= 1e-2, reason: PROFILE })),
  { fn: "confint.lmer", when: (c) => profileMethod(c) && c.opts.level === 0.5 && onlyLimits(c) && diffSize(c) <= 5e-2, reason: PROFILE_GRID },
  ...["confint.lmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => onlyLimits(c) && zeroSdProfile(c), reason: PROFILE_ZERO_SD })),
  { fn: "confint.lmer", when: (c) => c.opts.method === "boot" && replicates(c) === "jsFails" && noFiniteMinimum(c), reason: REFITS_NO_MINIMUM },
  { fn: "confint.glmer", when: (c) => c.opts.method === "Wald" && Number(c.input.nAGQ ?? 1) === 1 && !jsWorse(c) && !(thetaGap(c) > 1e-7) && onlyLimits(c) && diffSize(c) <= 1e-4, reason: WALD_HESSIAN },
  { fn: "bootMer.lmer", when: (c) => /\(1 \| I\)/.test(c.input.formula) && c.opts["re.form"] === "~(1 | S)", reason: CROSSED_THETA },
  ...["bootMer.glmer", "confint.glmer", "simulate.lmer"].map((fn) => ({ fn, when: jsBetter, reason: MIXED_BETTER })),
  ...["bootMer.lmer", "bootMer.glmer", "confint.lmer", "confint.glmer"].map((fn) => ({ fn, when: refitsNotWorse, reason: REFITS })),
  ...["bootMer.glmer", "confint.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => replicates(c) === "jsFails", reason: REFIT_FAILS })),
  { fn: "bootMer.lmer", when: (c) => replicates(c) === "nearExact", reason: NEAR_EXACT },
  ...["confint.lmer", "confint.glmer", "simulate.lmer", "simulate.glmer"].map((fn) => ({ fn, when: (c: FuzzCase) => flatTheta(c) && (c.fn === "simulate.glmer" || diffSize(c) <= 1e3 * thetaGap(c)), reason: MIXED_FLAT })),
  // (only the warnings differ: the numbers within the comparison's tolerance)
  { fn: "confint.glmer", when: (c) => !rWarns(/./)(c) && (jsResult(c)?.warnings as string[] | undefined)?.some((w) => /fitted means numerically 0 or 1/.test(w)) === true && diffSize(c) <= 1e-6, reason: SEPARATION_WARNING },
  { fn: "confint.glmer", when: (c) => has(c, "smallN") && fitError(c) === "" && isGlmer(c) && (jsFit(c)?.warnings ?? []).some((w) => /fitted means numerically 0 or 1/.test(w)) && c.r.error === undefined, reason: GLMER_FAILS },
];

// ---- the parts: the comparison split over test files, each under the test timeout (1.35.1 P3j; FuzzPart) ----
/** A case outside the arrays (largeN, confint's default nsim, newparams sigma, confint's seed with the profile) */
const outsideArrays = (c: FuzzCase): boolean => c.set === undefined;
/**
 * A glmer profile (confint's default method or "profile") with nAGQ > 1 where R stops: rStats.js computes the whole
 * profile only to see that it gives limits (52 s for case 460 of the arrays: cbind() with nAGQ 5, where lme4's profile
 * stops on a lower deviance)
 */
const stoppedAgqProfile = (c: FuzzCase): boolean => c.fn === "confint.glmer" && profileMethod(c) && Number(c.input.nAGQ ?? 1) > 1 && c.r.error !== undefined;
const agqCbind = (c: FuzzCase): boolean => /^cbind/.test(String(c.input.formula));
const agqHugeX = (c: FuzzCase): boolean => ((c.input.data as Record<string, unknown[]>).x ?? []).some((v) => Math.abs(Number(v)) > 1e100);
const heavy = (c: FuzzCase): boolean => outsideArrays(c) || stoppedAgqProfile(c);
/**
 * confintGlmer's profiles (method "profile") on the array of seed 1351002: 19 s alone, two of them 7 and 10 s (with
 * nAGQ 1); the rest of confintGlmer on the arrays takes 20 s (1.35.1 P3q: together they took 60 s alone)
 */
const glmerProfile2 = (c: FuzzCase): boolean => c.set === 1351002 && c.opts.method === "profile";
export const PARTS: readonly FuzzPart[] = [
  { name: "main", fns: ["bootMer.lmer", "bootMer.glmer", "confint.lmer", "simulate.lmer", "simulate.glmer"], select: (c) => !heavy(c) },
  { name: "glmer", fns: ["confint.glmer"], select: (c) => !heavy(c) && !glmerProfile2(c) },
  { name: "glmer-profile-1351002", fns: ["confint.glmer"], select: (c) => !heavy(c) && glmerProfile2(c) },
  // (1.35.1 P3q: the cases outside the arrays, 8 s alone, and the glmer profiles with nAGQ > 1 where R stops, 18 s,
  // apart; together they took 66 s alone before the profile's evaluations were computed once per point)
  { name: "heavy", fns: Object.keys(CALLS), select: outsideArrays },
  // (1.49.2: two of those 13 cases, separated data of 14 and of 6 rows, take most of the time, so a file for each)
  { name: "heavy-agq", fns: ["confint.glmer"], select: (c) => !outsideArrays(c) && stoppedAgqProfile(c) && !agqCbind(c) && !agqHugeX(c) },
  { name: "heavy-agq-cbind", fns: ["confint.glmer"], select: (c) => !outsideArrays(c) && stoppedAgqProfile(c) && agqCbind(c) },
  { name: "heavy-agq-huge-x", fns: ["confint.glmer"], select: (c) => !outsideArrays(c) && stoppedAgqProfile(c) && !agqCbind(c) && agqHugeX(c) },
];
/** The known differences that occur only in the part heavy (by their reasons): confint's seed with the profile */
const HEAVY_OWNED = new Set<string>([SEED_UNUSED]);
/** The part that checks a known difference for staleness: the first part of its function, or heavy */
export const ownerOf = (k: KnownFuzz): string => (HEAVY_OWNED.has(k.reason) ? "heavy" : PARTS.find((p) => p.fns.includes(k.fn))!.name);
/** The comparison of one part (checkFuzz's counts) */
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
