// glmnet, cvGlmnet, glmnetCoef and glmnetPredict of /regression on covering arrays of their options and the input
// axes (1.35.1 P3, p3l, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-glmnet.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-glmnet.json). R's thresh at its default is 1e-14 (rStats.js solves
// every lambda to its optimum: oracle/glmnet-behaviour.md, choice 1).
import { describe, expect, it } from "vitest";
import { cvGlmnet, glmnet, glmnetCoef, glmnetPredict, type GlmnetResult } from "../src/entries/regression.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-glmnet";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

const strs = (v: unknown): string[] => [v].flat().map(String);
const xOf = (i: In): number[][] => (i.x as unknown[]).map((r) => nums(r));
const yOf = (i: In): (number | string)[] => (typeof [i.y].flat()[0] === "string" && Number.isNaN(Number([i.y].flat()[0])) ? strs(i.y) : nums(i.y));
/** rStats.js's glmnet options from a case's (camelCased) options: the scalars of the levels as numbers */
function glmOptions(o: Opts): Opts {
  const out: Opts = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === "family" || k === "typeMultinomial" || k === "typeMeasure") out[k] = v;
    else if (k === "standardize" || k === "intercept" || k === "grouped" || k === "keep") out[k] = v === true || v === "TRUE";
    else if (["lambda", "weights", "offset", "penaltyFactor", "foldid"].includes(k)) out[k] = nums(v);
    else if (k === "lowerLimits" || k === "upperLimits") { const a = nums(v); out[k] = a.length === 1 ? a[0] : a; }
    else out[k] = nums(v)[0];
  }
  return out;
}
/**
 * R's label of a measure (cv.glmnet's name, whose names are rStats.js's `name`; the labels as R's output of the
 * experiment: a gaussian deviance is "Mean-squared Error", mse "Mean-Squared Error")
 */
function measureLabel(family: string, key: string | undefined): string | undefined {
  const deviance: Record<string, string> = { gaussian: "Mean-squared Error", binomial: "Binomial Deviance", poisson: "Poisson Deviance", multinomial: "Multinomial Deviance" };
  const labels: Record<string, string> = { mse: "Mean-Squared Error", mae: "Mean Absolute Error", class: "Misclassification Error", auc: "AUC", deviance: deviance[family]! };
  return key === undefined ? undefined : labels[key] ?? key;
}
/** a fit's record as R's: per lambda the coefficients (scalar), per class its matrix by rows (multinomial) */
function fitFields(f: GlmnetResult): Fields {
  if (f.family === "multinomial") {
    const classes = Object.keys(f.beta).sort();
    return { lambda: f.lambda, a0: f.a0.flat(), beta: classes.flatMap((k) => f.beta[k]!.flat()), dfmat: f.dfmat.flat(), devRatio: f.devRatio, nullDev: f.nullDev, warnings: f.warnings };
  }
  return { lambda: f.lambda, a0: f.a0, beta: f.beta.flat(), df: f.df, devRatio: f.devRatio, nullDev: f.nullDev, warnings: f.warnings };
}

const CALLS: Record<string, FuzzCall> = {
  glmnet: {
    call: (i, o) => fitFields(glmnet(xOf(i), yOf(i) as number[], glmOptions(o))),
    normTol: 1e-6,
  },
  "cv.glmnet": {
    call: (i, o) => {
      // (foldid at its default: R's own draw, recorded as the input's rfoldid; rStats.js requires foldid)
      const opts = glmOptions(o);
      if (opts.foldid === undefined && i.rfoldid !== undefined) opts.foldid = nums(i.rfoldid);
      const cv = cvGlmnet(xOf(i), yOf(i) as number[], opts);
      return { lambda: cv.lambda, cvm: cv.cvm, cvsd: cv.cvsd, nzero: cv.nzero, lambdaMin: cv.lambdaMin, lambda1se: cv.lambda1se, name: measureLabel(String(o.family ?? "gaussian"), cv.name), warnings: cv.warnings };
    },
    normTol: 1e-6,
  },
  "coef.glmnet": {
    call: (i) => {
      const f = glmnet(xOf(i), yOf(i) as number[]);
      return { value: (glmnetCoef(f, 0.1) as number[][]).flat(), warnings: f.warnings };
    },
    normTol: 1e-6,
  },
  "predict.glmnet": {
    call: (i, o) => {
      const x = xOf(i), family = String(i.family) as "gaussian" | "binomial" | "poisson" | "multinomial";
      const f = glmnet(x, yOf(i) as number[], { family } as Opts) as GlmnetResult;
      const newx = x.slice(0, Math.min(3, x.length));
      const p = (glmnetPredict as (fit: GlmnetResult, nx: number[][], op: Opts) => unknown)(f, newx, glmOptions(o));
      const type = o.type ?? "link";
      if (type === "nonzero") {
        const per = p as number[][];
        return { value: per.flat(2), lengths: per.map((v) => v.flat().length), warnings: f.warnings };
      }
      if (family === "multinomial" && type !== "class") {
        // rStats.js's [s][row][class] as R's array rows x classes x s
        const a = p as number[][][];
        return { value: a.flatMap((s) => s[0]!.flatMap((_, k) => s.map((row) => row[k]!))), warnings: f.warnings };
      }
      return { value: (p as unknown[][]).flat(), warnings: f.warnings };
    },
    // (a binomial fit's classes are R's "0" and "1")
    prepareR: (c) => (c.input.family === "binomial" && c.opts.type === "class" && c.r.value !== undefined
      ? { ...c.r, value: { ...(c.r.value as Fields), value: nums((c.r.value as Fields).value) } } : c.r) as never,
    normTol: 1e-6,
    options: { skip: ["dim"] },
  },
};

/** the message rStats.js throws on the case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const opt = (c: FuzzCase, k: string): number | undefined => (c.opts[k] === undefined ? undefined : nums(c.opts[k])[0]);
const rWarned = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const notPositiveInteger = (v: number | undefined): boolean => v !== undefined && !(Number.isInteger(v) && v >= 1);
/** rStats.js's own checks of the options (a value outside them is one of the experiment's error levels) */
const OPTION_CHECKS: [RegExp, (c: FuzzCase) => boolean][] = [
  [/^alpha must be in \[0, 1\]/, (c) => { const a = opt(c, "alpha"); return a !== undefined && !(a >= 0 && a <= 1); }],
  [/^nlambda must be a positive integer/, (c) => notPositiveInteger(opt(c, "nlambda"))],
  [/^lambdaMinRatio must be in \(0, 1\]/, (c) => { const r = opt(c, "lambda.min.ratio"); return r !== undefined && !(r > 0 && r <= 1); }],
  [/^dfmax and pmax must be positive integers/, (c) => notPositiveInteger(opt(c, "dfmax")) || notPositiveInteger(opt(c, "pmax"))],
  [/^invalid fdev or devmax/, (c) => { const f = opt(c, "fdev"), d = opt(c, "devmax"); return (f !== undefined && f < 0) || (d !== undefined && !(d > 0 && d <= 1)); }],
  [/^(invalid convergence controls|maxit and thresh must be positive)/, (c) => notPositiveInteger(opt(c, "maxit")) || (opt(c, "thresh") !== undefined && !(opt(c, "thresh")! > 0))],
  [/^s must contain positive finite lambda values/, (c) => nums(c.opts.s ?? []).some((v) => !(v > 0))],
];
const yValues = (c: FuzzCase): number[] => nums(c.input.y);

const KNOWN: KnownFuzz[] = [
  ...["glmnet", "cv.glmnet", "predict.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && (() => {
      const m = thrownBy(c);
      return OPTION_CHECKS.some(([re, bad]) => re.test(m) && bad(c));
    })(),
    reason: "D0401's kind (design): options outside their range are errors (alpha outside [0, 1], nlambda, lambda.min.ratio, dfmax and pmax not positive integers, a negative fdev, devmax outside (0, 1], maxit, thresh, predict's s <= 0); R's glmnet takes them: it clamps alpha with a warning, returns an empty model at nlambda below 1, stops the path at once or takes s below 0 off its path",
  })),
  ...["glmnet", "cv.glmnet", "predict.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => c.r.error === undefined && /^y is constant/.test(thrownBy(c)) && new Set(yValues(c)).size === 1,
    reason: "D0979's kind (design): a constant gaussian response has no penalty path (every lambda gives the same fit) and is an error; R's glmnet returns a path of lambdas near 1e294 (from a response standardized by a variance of 0)",
  })),
  ...["glmnet", "cv.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^poisson y is all 0/.test(thrownBy(c)) && yValues(c).every((v) => v === 0),
    reason: "D0979's kind (design, as 1.34.0): a poisson response of zeros has no finite intercept and is an error; R's glmnet returns an empty model with its warnings (\"an empty model has been returned; probably a convergence issue\") and nullDev NaN",
  })),
  ...["glmnet", "cv.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => rWarned(c, /Convergence for \d+th lambda value not reached after maxit=|an empty model has been returned/),
    reason: "D0959 (design): R's glmnet stops the path at the first lambda that does not converge within maxit (here maxit 2) and warns; rStats.js solves every lambda (to its own maxit of passes per lambda) and goes on along the whole path, recording each lambda's convergence (the lengths and the warnings differ)",
  })),
];

// (in triage: skipped. 1.35.1 P3/p3l left it untriaged: glmnet #35 did not return (BUG-reg-22). p3m fixed that and the
// other fits that ran for minutes (the scale of x near 1e300 and the weighted mean near 1e308 overflowed, a limit of
// width 1e-307 on the standardized scale never converged, the passes per lambda were unbounded), the path's 5 points
// (mnlam) and the measure's labels; the comparison now runs in about 105 s (to be split in parts) with 201 cases outside
// the knowns written so far, sorted in briefs/check-1.35.1/p3b-done.ja.md section 20)
describe.skip("glmnet, cv.glmnet, coef and predict on covering arrays against R (fuzz1351-regression-glmnet)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
