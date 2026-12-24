// nls and its follow-up functions, the self-starting models and getInitial of /regression on covering arrays of their
// options and the input axes (1.35.1 P3b, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-nls.R, the
// arrays briefs/check-1.35.1/arrays/fuzz1351-regression-nls.json). R's nls is given tol 1e-6 and maxiter 200 (1e-8: its step factor fell below minFactor at the solution on most of these small noisy samples) where
// the row leaves them at the default (R's tol 1e-5 stops before the least squares solution, D1037; rStats.js
// iterates to it).
import { describe, expect, it } from "vitest";
import {
  getInitial, nls, nlsAnova, nlsConfint, nlsPredict, nlsSummary, nlsVcov, SSasymp, SSasympOff, SSasympOrig, SSbiexp, SSfol,
  SSfpl, SSgompertz, SSlogis, SSmicmen, SSweibull, type NlsResult, type SelfStartValue,
} from "../src/entries/regression.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-nls";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

const dataOf = (i: In): Record<string, number[]> => {
  const d: Record<string, number[]> = { x: nums(i.x), y: nums(i.y) };
  if (i.w !== undefined) d.w = nums(i.w);
  return d;
};
const numbers = (o: unknown): Record<string, number> => Object.fromEntries(Object.entries(o as Record<string, unknown>).map(([k, v]) => [k, nums(v)[0]!]));
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const fitOf = (i: In): NlsResult => {
  const o: Opts = {};
  if (raw.algorithm !== undefined) o.algorithm = raw.algorithm;
  if (raw.start !== undefined) o.start = numbers(raw.start);
  for (const k of ["lower", "upper"]) if (raw[k] !== undefined) o[k] = nums(raw[k]).length === 1 ? nums(raw[k])[0] : nums(raw[k]);
  if (raw.control !== undefined) o.control = { ...(raw.control as object) };
  if (raw.weights !== undefined) o.weights = typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  return nls(i.formula as string, dataOf(i), o);
};
const START = (i: In): Record<string, number> => numbers(i.start);
const fit3 = (i: In): NlsResult => nls("y ~ a * exp(-b * x) + cc", dataOf(i), { start: START(i) });
const fitFields = (f: NlsResult): Fields => ({
  coefficients: f.parameterNames.map((p) => f.coefficients[p]!), names: f.parameterNames, fitted: f.fitted, deviance: f.deviance,
  sigma: f.sigma, converged: f.converged, warnings: f.warnings,
});
const ss = (v: SelfStartValue): Fields => ({ value: v.value, gradient: v.gradient.flat(), warnings: [] });
const SSF: Record<string, (x: number[], p: number[]) => SelfStartValue> = {
  SSlogis: (x, p) => SSlogis(x, p[0]!, p[1]!, p[2]!),
  SSfpl: (x, p) => SSfpl(x, p[0]!, p[1]!, p[2]!, p[3]!),
  SSmicmen: (x, p) => SSmicmen(x, p[0]!, p[1]!),
  SSasymp: (x, p) => SSasymp(x, p[0]!, p[1]!, p[2]!),
  SSasympOff: (x, p) => SSasympOff(x, p[0]!, p[1]!, p[2]!),
  SSasympOrig: (x, p) => SSasympOrig(x, p[0]!, p[1]!),
  SSbiexp: (x, p) => SSbiexp(x, p[0]!, p[1]!, p[2]!, p[3]!),
  SSfol: (x, p) => SSfol(4.02, x, p[0]!, p[1]!, p[2]!),
  SSgompertz: (x, p) => SSgompertz(x, p[0]!, p[1]!, p[2]!),
  SSweibull: (x, p) => SSweibull(x, p[0]!, p[1]!, p[2]!, p[3]!),
};
const CALLS: Record<string, FuzzCall> = {
  nls: { call: (i) => fitFields(fitOf(i)) },
  "summary.nls": {
    call: (i) => {
      const s = nlsSummary(fit3(i));
      return { values: s.coefficients.values.flat(), sigma: s.sigma, df: s.df, warnings: s.warnings };
    },
  },
  "vcov.nls": { call: (i) => ({ values: nlsVcov(fit3(i)).flat(), warnings: [] }) },
  "predict.nls": {
    call: (i) => {
      const f = fit3(i);
      return { pred: raw.newdata === undefined ? f.fitted : nlsPredict(f, { newdata: { x: nums((raw.newdata as In).x) } }), warnings: [] };
    },
  },
  "confint.nls": {
    call: (i) => {
      const o: Opts = {};
      if (raw.method !== undefined) o.method = raw.method;
      if (raw.level !== undefined) o.level = nums(raw.level)[0];
      if (raw.parm !== undefined) o.parm = [raw.parm].flat();
      const ci = nlsConfint(fit3(i), o);
      return { values: ci.values.flat(), rows: ci.rows, warnings: ci.warnings };
    },
  },
  "anova.nls": {
    call: (i) => {
      const s = START(i);
      const t = nlsAnova(nls("y ~ a * exp(-b * x)", dataOf(i), { start: { a: s.a!, b: s.b! } }), fit3(i)).table;
      const na = (v: (number | "NA")[]): number[] => v.map((x) => (x === "NA" ? Number.NaN : x));
      return { df: na(t.Df), rss: t["Res.Sum Sq"], f: na(t["F value"]), p: na(t["Pr(>F)"]), warnings: [] };
    },
  },
  getInitial: {
    call: (i) => {
      const g = getInitial("y ~ SSlogis(x, Asym, xmid, scal)", dataOf(i));
      return { values: Object.values(g), names: Object.keys(g), warnings: [] };
    },
  },
  ...Object.fromEntries(Object.entries(SSF).map(([fn, f]) => [fn, { call: (i: In) => ss(f(nums(i.x), nums(i.p))) } as FuzzCall])),
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;

const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
  } catch {
    return undefined;
  }
}
/** every number of R's value within tol of rStats.js's (relative above 1, absolute below) */
function within(c: FuzzCase, tol: number): boolean {
  const j = js(c), r = rv(c);
  if (j === undefined || c.r.error !== undefined) return false;
  return Object.entries(r).every(([k, v]) => {
    if (k === "names" || k === "rows") return true;
    const a = nums(j[k]), e = nums(v);
    return a.length === e.length && a.every((x, i) => (Number.isNaN(x) && Number.isNaN(e[i]!)) || Math.abs(x - e[i]!) <= tol * Math.max(1, Math.abs(e[i]!)));
  });
}
const ctl = (c: FuzzCase): Record<string, unknown> => (c.opts.control as Record<string, unknown> | undefined) ?? {};
// R's messages of a Gauss-Newton or PORT run that did not converge (an error, or a warning with warnOnly)
const NOT_CONVERGED = /^(step factor .* reduced below 'minFactor'|number of iterations exceeded maximum|Convergence failure: (iteration limit|false convergence|singular convergence|function evaluation limit))/;
const rNotConverged = (c: FuzzCase): boolean => NOT_CONVERGED.test(c.r.error ?? "") || c.r.warnings.some((w) => NOT_CONVERGED.test(w));
const FIT_FAILS = /^(singular gradient|element \(\d+, \d+\) is zero, so the inverse cannot be computed|Missing value or an infinity produced when evaluating the model|NA\/NaN\/Inf in foreign function call|singular matrix 'a' in solve|Convergence failure: (fn cannot be computed|initial par violates constraints))/;
/** the logistic model's residual sum of squares at rStats.js's (js) or R's (r) getInitial values, over the complete rows */
function initialRss(c: FuzzCase, who: "js" | "r"): number {
  const p = who === "r" ? nums(rv(c).values) : nums(js(c)?.values);
  if (p.length !== 3) return Number.NaN;
  const x = nums(c.input.x), y = nums(c.input.y);
  const keep = x.map((v, i) => Number.isFinite(v) && Number.isFinite(y[i]!));
  const f = SSlogis(x.filter((_, i) => keep[i]), p[0]!, p[1]!, p[2]!).value;
  return y.filter((_, i) => keep[i]).reduce((s, v, i) => s + (v - f[i]!) ** 2, 0);
}
const FITS = ["nls", "summary.nls", "vcov.nls", "predict.nls", "confint.nls", "anova.nls", "getInitial"] as const;

const KNOWN: KnownFuzz[] = [
  {
    fn: "getInitial",
    when: (c) => has(c, "offset") && has(c, "outlier") && c.r.error === undefined && /step factor reduced below minFactor/.test(thrownBy(c)),
    optional: true,
    reason: "Linux only (1.35.1's CI, Node 22 on x86_64; never on macOS arm64 with Node 22 or 24): SSlogis' start on x with an offset and an outlier (case 1035, the plinear fit of a nearly flat logistic: R's xmid -43621) stops in rStats.js's damped iteration (\"step factor reduced below minFactor\") where the last bits of the platform's Math take it to R's values elsewhere",
  },
  ...(["nls"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /number of observations must exceed the number of parameters|start must be supplied/.test(thrownBy(c)),
    reason: "D0532: too few complete observations (no more than the parameters) and a missing start without a self-starting model are errors before the iteration; R fits (NA standard errors) or sets the parameters to 1 with a warning",
  })),
  ...FITS.filter((f) => f !== "anova.nls").map((fn): KnownFuzz => ({
    fn,
    when: (c) => rNotConverged(c),
    reason: "D1282 (NEW-reg-6, design and r-fails, D0532's kind): R's Gauss-Newton or PORT run does not converge (its relative-offset criterion with a small tol such as 1e-10, a large minFactor, maxiter 3: \"step factor ... reduced below 'minFactor'\", \"number of iterations exceeded\", an error or with warnOnly a warning) and stops where its steps were; rStats.js's own damped iteration and stopping rule reach the solution or stop elsewhere",
  })),
  ...FITS.filter((f) => f !== "anova.nls" && f !== "getInitial").map((fn): KnownFuzz => ({
    fn,
    when: (c) => FIT_FAILS.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1282 (NEW-reg-7, r-fails, D0532's kind): R's Gauss-Newton stops on a singular gradient, a model evaluated out of range or (PORT) a start it finds outside the bounds where rStats.js's damped iteration reaches a least squares solution (ties, an outlier, a few rows)",
  })),
  {
    fn: "nls",
    when: (c) => {
      const j = js(c), r = rv(c);
      return j !== undefined && r.deviance !== undefined && Number(j.deviance) <= nums(r.deviance)[0]! * (1 + 1e-12) + 1e-300;
    },
    reason: "D1037: R stops at its relative-offset criterion (tol 1e-6 given here, or the row's 1e-4) before the least squares solution; rStats.js's deviance is the smaller",
  },
  ...(["predict.nls", "getInitial", "confint.nls"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => (c.fn !== "confint.nls" || c.opts.method === "wald") && within(c, 1e-4),
    reason: "D1037: the follow-up functions of a fit R stopped at its relative-offset criterion (tol 1e-6) before the least squares solution: the estimates, standard errors and predictions within 1e-4 (relative above 1)",
  })),
  {
    fn: "confint.nls",
    when: (c) => c.opts.method !== "wald" && c.r.error === undefined,
    reason: "D0532: the profile limits are exact roots of the profile; R interpolates a grid of the profile (and finds no limit where rStats.js does, or the reverse)",
  },
  {
    fn: "nls",
    when: (c) => /lower and upper bounds are supported only by algorithm 'port'/.test(thrownBy(c)) && c.r.warnings.includes("upper and lower bounds ignored unless algorithm = \"port\""),
    reason: "D0401 (NEW-reg-9, design, D0401's kind): bounds with an algorithm other than \"port\" are an error; R ignores them with a warning",
  },
  {
    fn: "nls",
    when: (c) => /minFactor must be in \(0, 1\]|scaleOffset must be non-negative|starting values must be within ordered lower and upper bounds/.test(thrownBy(c)),
    reason: "D0401: a minFactor at or below 0, a negative scaleOffset and (with \"port\") a start outside the bounds are errors; R fits (its step halving never stops; the offset enters its criterion; PORT moves the start into the bounds)",
  },
  {
    fn: "nls",
    when: (c) => c.opts.algorithm === "port" && (ctl(c).tol !== undefined || ctl(c).minFactor !== undefined || ctl(c).maxiter !== undefined),
    reason: "D0532: \"port\" is rStats.js's own bound-constrained Gauss-Newton, which takes nls.control's tol, minFactor and maxiter; R's PORT (nl2sol) has its own stopping rules and line search and reaches the solution where rStats.js stops earlier (a large tol), or the reverse",
  },
  {
    fn: "nls",
    when: (c) => ctl(c).maxiter !== undefined && /number of iterations exceeded|singular gradient/.test(thrownBy(c)),
    reason: "D1282 (NEW-reg-6, design, D0532's kind): with maxiter 3 R's full Gauss-Newton steps reached its criterion within 3 steps where rStats.js's damped steps (or their singular gradient) did not",
  },
  // BUG-reg-1 (fixed in 1.35.1 P4: the rounding floor of the step in src/models/nls.ts; test/check1351Fixes-p3b.test.ts):
  // the two cases it covered (rStats.js stopped, "number of iterations exceeded") now agree but for these two
  {
    fn: "vcov.nls",
    when: (c) => has(c, "offset") && thrownBy(c) === "",
    reason: "D1283 (NEW-reg-14, r-inaccurate): R's nls differentiates a formula without a gradient numerically (forward differences, ?nls.control nDcentral); on a response far from 0 (1e8 + y) the differences lose digits and R's covariance is off (one solution: var(b) 2.9e-4, 7.5e-3 with tol 1e-5, 4.75e-4 with central differences; rStats.js's analytic 4.73e-4, experiments/check1351-p3b-fixes3.json)",
  },
  {
    fn: "getInitial",
    when: (c) => has(c, "offset") && initialRss(c, "js") < initialRss(c, "r"),
    // (its one case, 1035, throws on Linux's x86_64 instead (1.35.1's CI; the optional entry above))
    optional: true,
    reason: "D1284 (NEW-reg-13, design): getInitial is the least squares fit of the rows; on a response near 1e8 R's self-starting logistic ends far from it (its residual sum of squares the larger, checked here)",
  },

  ...["SSmicmen", "SSbiexp", "SSweibull"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleHuge") && [...nums(rv(c).value), ...nums(rv(c).gradient)].some((v) => !Number.isFinite(v)),
    reason: "D1261 (NEW-reg-11, r-inaccurate, D0684's kind): the self-starting models at inputs near 1e308: R's products overflow (Vm input / (K + input) is Inf, 0 * Inf is NaN in a gradient); rStats.js gives the limits (Vm, 0)",
  })),
  {
    fn: "getInitial",
    when: (c) => {
      const x = nums(c.input.x).filter((_, i) => Number.isFinite(nums(c.input.y)[i]!));
      return new Set(x).size < x.length && (c.r.error === undefined ? within(c, 1e-1) : /too few distinct input values/.test(c.r.error));
    },
    reason: "D1284 (NEW-reg-13, design): getInitial is the least squares fit of every row; R's self-starting routine of SSlogis works on the means of y at each distinct x (its sorted x-y data), so its values move (here up to 1e-1) where x has ties, and it stops with fewer than four distinct x (\"too few distinct input values to fit a logistic model\") where rStats.js fits the rows",
  },
];

describe("nls, its follow-up functions, the self-starting models and getInitial on covering arrays against R (fuzz1351-regression-nls)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  }, 600_000);
});
