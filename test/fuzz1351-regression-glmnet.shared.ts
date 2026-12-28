// glmnet, cvGlmnet, glmnetCoef and glmnetPredict of /regression on covering arrays of their options and the input
// axes (1.35.1 P3, p3l, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-glmnet.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-glmnet.json). R's thresh at its default is 1e-14 (rStats.js solves
// every lambda to its optimum: oracle/glmnet-behaviour.md, choice 1). The calls and the known differences of the test
// files of the experiment, split to stay under the test timeout (1.35.1 P3, p3o): fuzz1351-regression-glmnet.test.ts
// (glmnet, and the check of the split), -cv.test.ts (cv.glmnet) and -predict.test.ts (coef and predict).
import { readFileSync } from "node:fs";
import { cvGlmnet, glmnet, glmnetCoef, glmnetPredict, type GlmnetResult } from "../src/entries/regression.js";
import { camelOptions, checkFuzzPart, nums, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";

export const EXP = "fuzz1351-regression-glmnet";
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
    // (predict's type a string and its s every value: 1.35.1 P3/p3o, both were taken as one number, so that predict ran
    // at its default type "link" and the first s only)
    if (k === "family" || k === "typeMultinomial" || k === "typeMeasure" || k === "type") out[k] = v;
    else if (k === "standardize" || k === "intercept" || k === "grouped" || k === "keep") out[k] = v === true || v === "TRUE";
    else if (["lambda", "weights", "offset", "penaltyFactor", "foldid", "s"].includes(k)) out[k] = nums(v);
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

export const CALLS: Record<string, FuzzCall> = {
  glmnet: {
    // (thresh at its default as R's in the experiment, 1e-14: rStats.js's default 1e-7 is a KKT tolerance that left
    // cvm 1e-6 from R's; 1.35.1 P3, p3p)
    call: (i, o) => fitFields(glmnet(xOf(i), yOf(i) as number[], { thresh: 1e-14, ...glmOptions(o) })),
    normTol: 1e-6,
  },
  "cv.glmnet": {
    call: (i, o) => {
      // (foldid at its default: R's own draw, recorded as the input's rfoldid; rStats.js requires foldid)
      const opts = { thresh: 1e-14, ...glmOptions(o) };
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

/** rStats.js's fields of a case (undefined when it throws; each input and options once) */
const fieldsCache = new Map<string, Fields | undefined>();
function jsFields(c: FuzzCase): Fields | undefined {
  const key = JSON.stringify([c.fn, c.input, c.opts]);
  if (!fieldsCache.has(key)) {
    let out: Fields | undefined;
    try {
      out = CALLS[c.fn]!.call(c.input, camelOptions(c.opts, CALLS[c.fn]!.keepStrings)) as Fields;
    } catch {
      out = undefined;
    }
    fieldsCache.set(key, out);
  }
  const out = fieldsCache.get(key);
  // (a copy: the callers change fields)
  return out === undefined ? undefined : { ...out };
}
/**
 * rStats.js's fields agree with R's record `r` as the comparison takes them (numbers within 1e-6 of the field's
 * largest finite |R|, NaN for NaN, the same lengths, strings and warnings)
 */
function agreesNormwise(js: Fields, r: Fields, warnings: readonly string[], jsWarnings: readonly string[]): boolean {
  if (JSON.stringify([...warnings]) !== JSON.stringify([...jsWarnings])) return false;
  return Object.entries(r).every(([k, ev]) => {
    const e = [ev].flat(Infinity), a = [js[k]].flat(Infinity);
    if (e.length !== a.length) return false;
    if (e.some((v) => typeof v === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(v))) return JSON.stringify(e) === JSON.stringify(a);
    const en = nums(e), an = a.map(Number);
    const scale = Math.max(0, ...en.map(Math.abs).filter(Number.isFinite));
    // (dev.ratio near 0: a rounding of R's, as the known on it below)
    const near0 = (v: number, x: number): boolean => k === "devRatio" && Math.abs(v) < 1e-8 && Math.abs(v - x) < 1e-8;
    return en.every((v, i) => (Number.isNaN(v) ? Number.isNaN(an[i]!) : !Number.isFinite(v) ? v === an[i] : near0(v, an[i]!) || Math.abs(an[i]! - v) <= 1e-6 * Math.max(scale, 2 ** -1022)));
  });
}
/**
 * R's first lambda is its stand-in for infinity, 9.9e35 (times the response's scale for a gaussian fit), where an
 * automatic path has fewer than 3 points (R takes the first lambda from the next two, which it cannot then:
 * experiments/check1351-p3o-glmnetprobe1.txt, nlambda 1 and 2 against 3 and 5); rStats.js gives the largest lambda of
 * the path (where every penalized coefficient is 0). Checked: no lambda given, R's path of at most 2 points with a first
 * lambda above 1e30, and every field the same with R's first lambda (and the cross-validation's choices that are it)
 * taken as rStats.js's
 */
function rLambdaSentinel(c: FuzzCase): boolean {
  if (c.opts.lambda !== undefined || c.r.value === undefined) return false;
  const r = c.r.value as Fields, lambda = nums(r.lambda);
  if (!(lambda.length <= 2 && lambda[0]! > 1e30)) return false;
  const js = jsFields(c);
  if (js === undefined) return false;
  const first = nums(js.lambda)[0]!;
  const swap = (v: unknown): unknown => (nums(v).length === 1 && nums(v)[0] === lambda[0] ? first : v);
  const fixed: Fields = { ...r, lambda: [first, ...lambda.slice(1)] };
  if (c.fn === "cv.glmnet") {
    fixed.lambdaMin = swap(r.lambdaMin);
    fixed.lambda1se = swap(r.lambda1se);
  }
  const { warnings: _w, ...rest } = fixed;
  return agreesNormwise(js, rest, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
}

/**
 * The columns of x that R cannot fit (1.35.1 P3, p3p; experiments/check1351-p3p-glmnetprobe5.txt (2): x1 times s on
 * one data set): a column of values near 1e154 or larger, whose sums of squares overflow, R gives the coefficient 0 at
 * every lambda (standardized or not); a column of deviations below 1e-60 (a variance below 1e-120) R gives the
 * coefficient 0 or its stand-in for an infinite limit, 9.9e35 (standardized; at 1e-200 and below 0, where the squares
 * underflow), where rStats.js fits the column by its size (its standardized fit does not depend on the column's units)
 */
function extremeColumns(c: FuzzCase): number[] {
  const x = xOf(c.input), out: number[] = [];
  for (let j = 0; j < (x[0]?.length ?? 0); j++) {
    const col = x.map((r) => r[j]!), mean = col.reduce((a, v) => a + v / col.length, 0);
    const largest = Math.max(...col.map(Math.abs)), deviation = Math.max(...col.map((v) => Math.abs(v - mean)));
    if (largest >= 1e150 || (deviation > 0 && deviation < 1e-60)) out.push(j);
  }
  return out;
}
/**
 * The penalized objective of a scalar fit at an intercept and coefficients on the original scale, as ?glmnet defines
 * it (written here from the documentation, not from rStats.js): the weights normalized to sum to n, the penalty factors
 * to sum to the number of columns, the penalty on the standardized coefficients (standardize: the weighted standard
 * deviations about the weighted means, with or without an intercept), the gaussian ridge part divided by the
 * response's standard deviation (glmnet fits y / sd(y) at lambda / sd(y))
 */
export function objective(input: In, opts: Opts, lambda: number, a0: number, beta: readonly number[], bound?: { value: number }): number {
  const x = xOf(input), y = nums(input.y), n = y.length, p = x[0]!.length;
  const family = String(opts.family ?? "gaussian"), alpha = opts.alpha === undefined ? 1 : nums(opts.alpha)[0]!;
  const intercept = opts.intercept === undefined || opts.intercept === true || opts.intercept === "TRUE";
  const standardize = opts.standardize === undefined || opts.standardize === true || opts.standardize === "TRUE";
  const w0 = opts.weights === undefined ? y.map(() => 1) : nums(opts.weights), W = w0.reduce((a, v) => a + v, 0);
  const w = w0.map((v) => (v * n) / W);
  const off = opts.offset === undefined ? y.map(() => 0) : nums(opts.offset);
  const pf0 = opts["penalty.factor"] === undefined ? x[0]!.map(() => 1) : nums(opts["penalty.factor"]);
  const pf = pf0.map((v) => (v * p) / pf0.reduce((a, b) => a + b, 0));
  const wmean = (v: readonly number[]): number => v.reduce((a, e, i) => a + (w[i]! * e) / n, 0);
  const sd = (v: readonly number[], centred: boolean): number => {
    const m = centred ? wmean(v) : 0;
    return Math.sqrt(v.reduce((a, e, i) => a + w[i]! * (e - m) ** 2, 0) / n);
  };
  // (the columns' standard deviations about their means with or without an intercept: R's,
  // experiments/check1351-p3p-glmnetnoint1.txt; the response's about 0 without one)
  const scale = x[0]!.map((_, j) => (standardize ? sd(x.map((r) => r[j]!), true) : 1));
  const ridgeScale = family === "gaussian" ? sd(y.map((v, i) => v - off[i]!), intercept) : 1;
  let loss = 0, rounding = 0;
  for (let i = 0; i < n; i++) {
    const eta = a0 + off[i]! + x[i]!.reduce((a, v, j) => a + v * beta[j]!, 0);
    // (the rounding of eta times the loss's slope there: eta is a sum of terms that may cancel, e.g. an intercept of
    // 1e6 against x near 1e8 times its coefficient)
    const size = Math.abs(a0) + Math.abs(off[i]!) + x[i]!.reduce((a, v, j) => a + Math.abs(v * beta[j]!), 0);
    const slope = family === "gaussian" ? Math.abs(y[i]! - eta) : family === "binomial" ? 1 : Math.exp(eta) + Math.abs(y[i]!);
    rounding += (w[i]! * slope * 4 * Number.EPSILON * size) / n;
    loss += w[i]! * (family === "gaussian" ? (y[i]! - eta) ** 2 / 2 : family === "binomial" ? Math.max(eta, 0) + Math.log1p(Math.exp(-Math.abs(eta))) - y[i]! * eta : Math.exp(eta) - y[i]! * eta);
  }
  let penalty = 0;
  for (let j = 0; j < p; j++) {
    const b = beta[j]! * scale[j]!;
    if (b !== 0) penalty += pf[j]! * (alpha * Math.abs(b) + ((1 - alpha) * b * b) / 2 / ridgeScale);
  }
  if (bound !== undefined) bound.value = rounding + 4 * Number.EPSILON * Math.abs(loss / n + lambda * penalty);
  return loss / n + lambda * penalty;
}
/**
 * The multinomial objective likewise (?glmnet: the classes' coefficients of a column penalized by their sum of
 * absolute values, or their Euclidean norm with type.multinomial "grouped", the ridge part by their sum of squares);
 * `a0` by class, `beta` by class and column
 */
export function multinomialObjective(input: In, opts: Opts, lambda: number, a0: readonly number[], beta: readonly (readonly number[])[], bound?: { value: number }): number {
  const x = xOf(input), y = strs(input.y), n = y.length, p = x[0]!.length, classes = [...new Set(y)].sort();
  const alpha = opts.alpha === undefined ? 1 : nums(opts.alpha)[0]!, grouped = opts["type.multinomial"] === "grouped";
  const standardize = opts.standardize === undefined || opts.standardize === true || opts.standardize === "TRUE";
  const w0 = opts.weights === undefined ? y.map(() => 1) : nums(opts.weights), W = w0.reduce((a, v) => a + v, 0);
  const w = w0.map((v) => (v * n) / W);
  const pf0 = opts["penalty.factor"] === undefined ? x[0]!.map(() => 1) : nums(opts["penalty.factor"]);
  const pf = pf0.map((v) => (v * p) / pf0.reduce((a, b) => a + b, 0));
  const sd = (v: readonly number[]): number => {
    const m = v.reduce((a, e, i) => a + (w[i]! * e) / n, 0);
    return Math.sqrt(v.reduce((a, e, i) => a + w[i]! * (e - m) ** 2, 0) / n);
  };
  const scale = x[0]!.map((_, j) => (standardize ? sd(x.map((r) => r[j]!)) : 1));
  let loss = 0, rounding = 0;
  for (let i = 0; i < n; i++) {
    const eta = classes.map((_, k) => a0[k]! + x[i]!.reduce((a, v, j) => a + v * beta[k]![j]!, 0));
    const top = Math.max(...eta), lse = top + Math.log(eta.reduce((a, e) => a + Math.exp(e - top), 0));
    loss += w[i]! * (lse - eta[classes.indexOf(y[i]!)]!);
    const size = Math.max(...classes.map((_, k) => Math.abs(a0[k]!) + x[i]!.reduce((a, v, j) => a + Math.abs(v * beta[k]![j]!), 0)));
    rounding += (w[i]! * 2 * 4 * Number.EPSILON * size) / n;
  }
  let penalty = 0;
  for (let j = 0; j < p; j++) {
    const b = classes.map((_, k) => beta[k]![j]! * scale[j]!);
    const l1 = grouped ? Math.sqrt(b.reduce((a, v) => a + v * v, 0)) : b.reduce((a, v) => a + Math.abs(v), 0);
    const l2 = b.reduce((a, v) => a + v * v, 0);
    if (l2 > 0) penalty += pf[j]! * (alpha * l1 + ((1 - alpha) * l2) / 2);
  }
  if (bound !== undefined) bound.value = rounding + 4 * Number.EPSILON * Math.abs(loss / n + lambda * penalty);
  return loss / n + lambda * penalty;
}
/**
 * R stopped short of the optimum at the lambdas where the fits differ (thresh given as 1e-4 there, or R's criterion on
 * the change in the objective relative to the null deviance): the same lambdas and null deviance, and at each lambda
 * where the intercept, coefficients, df or deviance ratio differ, rStats.js's objective is not above R's (1e-12
 * relative, or the rounding of evaluating the two where it is larger: an intercept of 1e6 against a column near 1e8
 * is determined only to about 1e-6). Scalar families only
 */
function rShort(input: In, opts: Opts, js: Fields, r: Fields): boolean {
  const lambda = nums(r.lambda), p = xOf(input)[0]!.length;
  if (nums(js.lambda).length !== lambda.length) return false;
  if (r.dfmat !== undefined) {
    // multinomial: by class (K), the records' a0 by class then lambda, beta by class, column, lambda
    if (!agreesNormwise({ lambda: js.lambda, nullDev: js.nullDev }, { lambda: r.lambda, nullDev: r.nullDev }, [], [])) return false;
    const L = lambda.length, ra0 = nums(r.a0), K = ra0.length / L, rb = nums(r.beta), ja0 = nums(js.a0), jb = nums(js.beta);
    if (ja0.length !== ra0.length || jb.length !== rb.length) return false;
    const a0At = (v: number[], m: number): number[] => Array.from({ length: K }, (_, k) => v[k * L + m]!);
    const betaAt = (v: number[], m: number): number[][] => Array.from({ length: K }, (_, k) => Array.from({ length: p }, (_, j) => v[k * p * L + j * L + m]!));
    let shorter = false;
    for (let m = 0; m < L; m++) {
      if (agreesNormwise({ a0: a0At(ja0, m), beta: betaAt(jb, m).flat() }, { a0: a0At(ra0, m), beta: betaAt(rb, m).flat() }, [], [])) continue;
      const bj = { value: 0 }, br = { value: 0 };
      const oj = multinomialObjective(input, opts, lambda[m]!, a0At(ja0, m), betaAt(jb, m), bj);
      const or = multinomialObjective(input, opts, lambda[m]!, a0At(ra0, m), betaAt(rb, m), br);
      if (!(oj <= or + Math.max(1e-12 * Math.abs(or), bj.value + br.value))) return false;
      shorter = true;
    }
    return shorter;
  }
  if (!agreesNormwise({ lambda: js.lambda, nullDev: js.nullDev }, { lambda: r.lambda, nullDev: r.nullDev }, [], [])) return false;
  const ra0 = nums(r.a0), rb = nums(r.beta), ja0 = nums(js.a0), jb = nums(js.beta);
  let shorter = false;
  for (let m = 0; m < lambda.length; m++) {
    const rbm = rb.slice(m * p, m * p + p), jbm = jb.slice(m * p, m * p + p);
    const same = agreesNormwise({ a0: [ja0[m]!], beta: jbm }, { a0: [ra0[m]!], beta: rbm }, [], []);
    if (same) continue;
    const bj = { value: 0 }, br = { value: 0 };
    const oj = objective(input, opts, lambda[m]!, ja0[m]!, jbm, bj), or = objective(input, opts, lambda[m]!, ra0[m]!, rbm, br);
    if (!(oj <= or + Math.max(1e-12 * Math.abs(or), bj.value + br.value))) return false;
    shorter = true;
  }
  return shorter;
}
/** a limit of exactly 0 on some column */
const zeroLimit = (c: FuzzCase): boolean => [c.opts["lower.limits"], c.opts["upper.limits"]].flat().some((v) => v !== undefined && Number(v) === 0);
/** the causes found in a case, by name, with what each changes (rStats.js's input or options, or R's record) */
interface Causes { extreme: number[]; zeroLimit: boolean; sentinel: boolean; tinyRidge: boolean; rLambda: boolean; short: boolean; newoffset: boolean; ties: boolean }
/**
 * Whether rStats.js agrees with R once the causes named in `allowed` that are found in the case are taken out: the
 * columns R cannot fit set to 0 for rStats.js (R's coefficients of them, 0 or 9.9e35, taken as 0); fdev 0 for
 * rStats.js where a limit is 0 (R's path then does not end by fdev: experiments/check1351-p3p-glmnetlimits3.txt (2),
 * as if fdev were 0); R's first lambda 9.9e35 of a short automatic path taken as rStats.js's (NEW-reg-83); and, at the
 * lambdas of a path where R's coefficients are all below 1e-30 in size (a ridge path's first lambda: R's 1e-36 counted
 * in df, experiments/check1351-p3p-glmnetprobe5.txt (6)), those coefficients and df taken as rStats.js's. Returns the
 * causes it took out, or undefined when it does not agree
 */
const agreeCache = new WeakMap<FuzzCase, Map<string, Causes | undefined>>();
export function agreesWithout(c: FuzzCase, allowed: readonly (keyof Causes)[]): Causes | undefined {
  // (each case and set of causes once: the knowns ask the same questions, and cv.glmnet's refits are slow)
  const key = [...allowed].sort().join(" ");
  let cached = agreeCache.get(c);
  if (cached === undefined) agreeCache.set(c, (cached = new Map()));
  if (!cached.has(key)) cached.set(key, agreesWithoutUncached(c, allowed));
  return cached.get(key);
}
function agreesWithoutUncached(c: FuzzCase, allowed: readonly (keyof Causes)[]): Causes | undefined {
  if (c.r.value === undefined) return undefined;
  const used: Causes = { extreme: [], zeroLimit: false, sentinel: false, tinyRidge: false, rLambda: false, short: false, newoffset: false, ties: false };
  let input = c.input, opts = c.opts;
  if (allowed.includes("extreme")) {
    used.extreme = extremeColumns(c);
    if (used.extreme.length > 0) input = { ...input, x: xOf(input).map((r) => r.map((v, j) => (used.extreme.includes(j) ? 0 : v))) };
  }
  if (allowed.includes("newoffset") && c.fn === "predict.glmnet" && opts.offset !== undefined) {
    // (NEW-reg-84: the fit of the experiment's predict has no offset, where R ignores newoffset)
    used.newoffset = true;
    const { offset: _o, ...rest } = opts;
    opts = rest;
  }
  if (allowed.includes("zeroLimit") && zeroLimit(c) && c.fn !== "predict.glmnet" && c.fn !== "coef.glmnet") {
    used.zeroLimit = true;
    opts = { ...opts, fdev: 0 };
  }
  const rLambdas = c.r.value === undefined ? [] : nums((c.r.value as Fields).lambda);
  if (used.extreme.length > 0 && allowed.includes("rLambda") && c.opts.lambda === undefined && rLambdas.length > 0 && rLambdas.every((v, i) => Number.isFinite(v) && v > 0 && (i === 0 || v < rLambdas[i - 1]!))) {
    // (R's lambdas come from the column it does not fit: given to rStats.js as they are)
    const tried = agreesWithout(c, allowed.filter((a) => a !== "rLambda"));
    if (tried !== undefined) return tried;
    used.rLambda = true;
    opts = { ...opts, lambda: rLambdas.map(String) };
  }
  const js = jsFields({ ...c, input, opts });
  if (js === undefined) return undefined;
  const r: Fields = { ...(c.r.value as Fields) };
  const lambdaR = r.lambda === undefined ? [] : nums(r.lambda);
  if (allowed.includes("sentinel") && c.opts.lambda === undefined && lambdaR.length > 0 && lambdaR.length <= 2 && lambdaR[0]! > 1e30 && js.lambda !== undefined) {
    used.sentinel = true;
    const first = nums(js.lambda)[0]!;
    const swap = (v: unknown): unknown => (nums(v).length === 1 && nums(v)[0] === lambdaR[0] ? first : v);
    r.lambda = [first, ...lambdaR.slice(1)];
    if (c.fn === "cv.glmnet") { r.lambdaMin = swap(r.lambdaMin); r.lambda1se = swap(r.lambda1se); }
  }
  if (c.fn === "glmnet" && r.beta !== undefined && js.beta !== undefined) {
    const L = lambdaR.length, p = xOf(c.input)[0]!.length, rb = nums(r.beta), jb = nums(js.beta);
    const multinomial = r.dfmat !== undefined;
    // (the index of column j at the m-th lambda in a record of beta: by lambda then column; multinomial by class, column, lambda)
    const at = (k: number, j: number, m: number): number => (multinomial ? k * p * L + j * L + m : m * p + j);
    const classes = multinomial ? rb.length / (p * L) : 1;
    for (const j of used.extreme) for (let k = 0; k < classes; k++) for (let m = 0; m < L; m++) if (Math.abs(rb[at(k, j, m)]!) >= 9.9e35) rb[at(k, j, m)] = 0;
    if (allowed.includes("tinyRidge") && !multinomial && jb.length === rb.length) {
      for (let m = 0; m < L; m++) {
        const idx = Array.from({ length: p }, (_, j) => at(0, j, m));
        if (idx.some((i) => rb[i] !== 0) && idx.every((i) => Math.abs(rb[i]!) < 1e-30 && Math.abs(jb[i]!) < 1e-30)) {
          used.tinyRidge = true;
          for (const i of idx) { rb[i] = 0; jb[i] = 0; }
          const df = nums(r.df);
          df[m] = nums(js.df)[m]!;
          r.df = df;
        }
      }
    }
    r.beta = rb;
    js.beta = jb;
  }
  if (c.fn === "cv.glmnet" && used.extreme.length > 0 && r.nzero !== undefined && js.nzero !== undefined) {
    // (R's nzero counts its coefficient of a column it does not fit where that is its 9.9e35 stand-in)
    const rz = nums(r.nzero), jz = nums(js.nzero);
    if (rz.length === jz.length) r.nzero = rz.map((v, k) => (v > jz[k]! && v - jz[k]! <= used.extreme.length ? jz[k]! : v));
  }
  if (c.fn === "cv.glmnet" && allowed.includes("tinyRidge") && r.nzero !== undefined && js.nzero !== undefined) {
    // (NEW-reg-87 in cv.glmnet's nzero, the full fit's df: at the first lambda of an automatic ridge path R counts
    // more, its coefficients near 1e-36 among them)
    const alpha = opts.alpha === undefined ? 1 : nums(opts.alpha)[0]!;
    const rz = nums(r.nzero), jz = nums(js.nzero);
    if (alpha === 0 && opts.lambda === undefined && rz.length > 0 && rz[0]! > jz[0]!) {
      used.tinyRidge = true;
      rz[0] = jz[0]!;
      r.nzero = rz;
    }
  }
  if (c.fn === "cv.glmnet" && allowed.includes("ties") && r.lambdaMin !== undefined && js.cvm !== undefined) {
    // (lambda.min and lambda.1se among cvm values equal within 1e-10 of their size: R's choice of the largest lambda
    // among ties, its cvm and rStats.js's rounded differently; taken when rStats.js's cvm at R's choice is within that
    // of its minimum, or of its cutoff)
    const lam = nums(js.lambda), cvm = nums(js.cvm), cvsd = nums(js.cvsd);
    if (lam.length === nums(r.lambda).length && lam.length > 0) {
      let min = 0;
      for (let k = 1; k < cvm.length; k++) if (cvm[k]! < cvm[min]!) min = k;
      const tie = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-10 * Math.max(Math.abs(a), Math.abs(b), 1e-300) || (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12);
      const at = (v: unknown): number => lam.findIndex((l) => Math.abs(l - nums(v)[0]!) <= 1e-9 * Math.abs(l));
      const kMin = at(r.lambdaMin), k1se = at(r.lambda1se);
      if (kMin >= 0 && kMin !== lam.indexOf(nums(js.lambdaMin)[0]!) && tie(cvm[kMin]!, cvm[min]!)) { used.ties = true; js.lambdaMin = lam[kMin]; }
      if (k1se >= 0 && k1se !== lam.indexOf(nums(js.lambda1se)[0]!) && (tie(cvm[k1se]!, cvm[min]! + cvsd[min]!) || tie(cvm[k1se]!, cvm[min]!))) { used.ties = true; js.lambda1se = lam[k1se]; }
      // (a cvm that is 0 but for rounding, below 1e-12 in both: R's 1.8e-15 against rStats.js's 0)
      const rc = nums(r.cvm);
      if (rc.length === cvm.length && rc.every((v, k) => v === cvm[k] || (Math.abs(v) < 1e-12 && Math.abs(cvm[k]!) < 1e-12)) && rc.some((v, k) => v !== cvm[k])) {
        used.ties = true;
        r.cvm = cvm;
      }
    }
  }
  if (c.fn === "predict.glmnet") {
    const pr = CALLS[c.fn]!.prepareR?.(c) ?? c.r;
    const { dim: _d, ...value } = pr.value as Fields;
    Object.assign(r, value);
    delete r.dim;
  }
  const { warnings: _w, ...rest } = r;
  if (agreesNormwise(js, rest, c.r.warnings, (js.warnings as string[] | undefined) ?? [])) return used;
  if (allowed.includes("short") && c.fn === "glmnet" && JSON.stringify(c.r.warnings) === JSON.stringify(js.warnings ?? [])) {
    // (with thresh given at 1e-8 or above, or maxit given, rStats.js stops short too, by its own criterion: its fit
    // at thresh 1e-14 and its default maxit is the one compared, on the same lambdas)
    const loose = (opts.thresh !== undefined && nums(opts.thresh)[0]! >= 1e-8) || opts.maxit !== undefined;
    const { maxit: _m, ...unbounded } = opts;
    const ref = loose ? jsFields({ ...c, input, opts: { ...unbounded, thresh: 1e-14 } }) : js;
    if (ref !== undefined && nums(ref.lambda).length === nums(js.lambda).length && rShort(input, opts, ref, rest)) {
      used.short = true;
      return used;
    }
  }
  if (allowed.includes("short") && c.fn === "coef.glmnet" && JSON.stringify(c.r.warnings) === JSON.stringify(js.warnings ?? [])) {
    // (the experiment's coef fits at R's default thresh, 1e-7: R's coefficients at s 0.1 against rStats.js's by the
    // objective at 0.1, both interpolated between the same lambdas of their paths)
    const rv = nums(rest.value), jv = nums(js.value), bj = { value: 0 }, br = { value: 0 };
    if (rv.length === jv.length && rv.length > 1) {
      const oj = objective(input, {}, 0.1, jv[0]!, jv.slice(1), bj), or = objective(input, {}, 0.1, rv[0]!, rv.slice(1), br);
      if (oj <= or + Math.max(1e-12 * Math.abs(or), bj.value + br.value)) {
        used.short = true;
        return used;
      }
    }
  }
  return undefined;
}

/**
 * R's deviance ratios of the null model taken as rStats.js's 0: at the lambdas where every coefficient is 0 in both
 * (the fit is the intercept alone), R's ratio is below 1e-6 in size (the difference of two fits of the intercept, the
 * null deviance's and the path's: 2e-8 and 3e-10 in fuzz1351-regression-glmnet cases 106 and 67) and rStats.js's is 0.
 * Returns whether some ratio was taken so
 */
function nullRatios(js: Fields, r: Fields, p: number): boolean {
  if (r.devRatio === undefined || r.beta === undefined || r.dfmat !== undefined) return false;
  const rr = nums(r.devRatio), jr = nums(js.devRatio), rb = nums(r.beta), jb = nums(js.beta);
  if (rr.length !== jr.length || rb.length !== jb.length) return false;
  let taken = false;
  for (let m = 0; m < rr.length; m++) {
    const zero = rb.slice(m * p, m * p + p).every((v) => v === 0) && jb.slice(m * p, m * p + p).every((v) => v === 0);
    if (zero && rr[m] !== jr[m] && jr[m] === 0 && Math.abs(rr[m]!) < 1e-6) { rr[m] = 0; taken = true; }
  }
  r.devRatio = rr;
  return taken;
}

/**
 * R run again on chosen cv.glmnet cases with one cause taken out (experiments/check1351-p3p-glmnetcv2.{R,json}: "tight",
 * thresh 1e-14 and R's maxit; "nl3", nlambda 3 for 2), by the case's function, array seed and row seed
 */
let rerun: Map<string, FuzzCase["r"]> | undefined;
function rerunOf(c: FuzzCase, variant: string): FuzzCase["r"] | undefined {
  if (rerun === undefined) {
    rerun = new Map();
    const d = JSON.parse(readFileSync(new URL("../experiments/check1351-p3p-glmnetcv2.json", import.meta.url), "utf8")) as { cases: { input: { key: string; variant: string }; r: FuzzCase["r"] }[] };
    for (const e of d.cases) rerun.set(`${e.input.key} ${e.input.variant}`, e.r);
  }
  return rerun.get(`${c.fn}:${c.set}:${c.seed} ${variant}`);
}
/** rStats.js agrees with R's run again without the cause (the same change made to rStats.js's options) */
function agreesWithRerun(c: FuzzCase, variant: "tight" | "nl3", allowed: readonly (keyof Causes)[]): boolean {
  const r = rerunOf(c, variant);
  if (r === undefined || r.value === undefined) return false;
  const { maxit: _m, thresh: _t, ...unbounded } = c.opts;
  const opts = variant === "tight" ? unbounded : { ...c.opts, nlambda: 3 };
  return agreesWithout({ ...c, opts, r }, allowed) !== undefined;
}

/**
 * The runs of experiments/check1351-p3r-glmnetcv3.json (1.35.1 P3, p3r): chosen cv.glmnet cases run again in R with
 * several causes taken out at once, each run with the x and options it used (rStats.js is run on the same ones)
 */
let rerun3: Map<string, { variant: string; x: unknown; opts: FuzzCase["opts"]; r: FuzzCase["r"] }> | undefined;
function rerun3Of(c: FuzzCase): { variant: string; x: unknown; opts: FuzzCase["opts"]; r: FuzzCase["r"] } | undefined {
  if (rerun3 === undefined) {
    rerun3 = new Map();
    const d = JSON.parse(readFileSync(new URL("../experiments/check1351-p3r-glmnetcv3.json", import.meta.url), "utf8")) as { cases: { input: { key: string; variant: string; x: unknown; opts: FuzzCase["opts"] }; r: FuzzCase["r"] }[] };
    for (const e of d.cases) rerun3.set(e.input.key, { variant: e.input.variant, x: e.input.x, opts: e.input.opts, r: e.r });
  }
  return rerun3.get(`${c.fn}:${c.set}:${c.seed}`);
}
/**
 * A column whose weighted mean is a million times its weighted standard deviation or more (two passes), where the
 * standardization is on: R's scale of it loses digits (1.35.1 P3, p3r: fuzz1351-regression-glmnet case 453, x1 near 1e8
 * with deviations near 9, R's first lambda implies a variance of exactly 84 against 84.51)
 */
function cancelledScale(c: FuzzCase): boolean {
  const o = c.opts;
  if (o.standardize !== undefined && !(o.standardize === true || o.standardize === "TRUE")) return false;
  const x = xOf(c.input), w = o.weights === undefined ? x.map(() => 1) : nums(o.weights), W = w.reduce((a, v) => a + v, 0);
  return (x[0] ?? []).some((_, j) => {
    const m = x.reduce((a, r, i) => a + (w[i]! * r[j]!) / W, 0);
    const sd = Math.sqrt(x.reduce((a, r, i) => a + (w[i]! * (r[j]! - m) ** 2) / W, 0));
    return sd > 0 && Math.abs(m) >= 1e6 * sd;
  });
}
/**
 * The causes of a run of check1351-p3r-glmnetcv3 are all found in the case: "tight" (maxit or thresh given), "nl3"
 * (nlambda 2 with R's first lambda its stand-in above 1e30), "zero" (a column R cannot fit), "prescaled" (cancelledScale)
 */
function rerun3Causes(c: FuzzCase, variant: string): boolean {
  const lambdaR = c.r.value === undefined ? [] : nums((c.r.value as Fields).lambda);
  const found: Record<string, boolean> = {
    tight: c.opts.maxit !== undefined || c.opts.thresh !== undefined,
    nl3: opt(c, "nlambda") === 2 && (lambdaR[0] ?? 0) > 1e30,
    zero: extremeColumns(c).length > 0,
    prescaled: cancelledScale(c),
  };
  return variant.split("+").every((part) => found[part] === true);
}
/** rStats.js on the run's x and options agrees with R's run (the other causes taken out by agreesWithout where found) */
function agreesWithRerun3(c: FuzzCase, allowed: readonly (keyof Causes)[]): boolean {
  const run = rerun3Of(c);
  if (run === undefined || run.r.value === undefined || !rerun3Causes(c, run.variant)) return false;
  return agreesWithout({ ...c, input: { ...c.input, x: run.x }, opts: run.opts, r: run.r }, allowed) !== undefined;
}

export const KNOWN: KnownFuzz[] = [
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
  {
    fn: "glmnet",
    when: (c) => {
      // R's dev.ratio near 0 (|R| < 1e-8: the rounding of 1 - dev / nulldev where the fit is the null one) differs
      // from rStats.js's by less than 1e-8, and every other field agrees
      if (c.r.value === undefined) return false;
      const r = c.r.value as Fields, js = jsFields(c);
      if (js === undefined) return false;
      const a = nums(js.devRatio), e = nums(r.devRatio);
      if (a.length !== e.length || !e.some((v, i) => v !== a[i])) return false;
      if (!e.every((v, i) => v === a[i] || (Math.abs(v) < 1e-8 && Math.abs(v - a[i]!) < 1e-8))) return false;
      const { warnings: _w, devRatio: _d, ...rest } = r;
      return agreesNormwise(js, rest, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
    },
    reason: "Rounding (note): where the fit is the null one R's dev.ratio is a rounding error of 1 - dev / nulldev (+-3e-16 to 1e-11) and rStats.js's 0 or another rounding; the comparison is relative to the field's largest |R|, here near 1e-16. Checked: the two differ by less than 1e-8 where R's is below 1e-8, every other field agrees",
  },
  {
    fn: "predict.glmnet",
    when: (c) => c.r.error === undefined && ["gaussian", "poisson"].includes(String(c.input.family)) && /^type=class is available only for binomial and multinomial/.test(thrownBy(c)),
    reason: "D0401's kind (design): type \"class\" for a gaussian or poisson fit is an error (?predict.glmnet: \"Type \"class\" applies only to \"binomial\" or \"multinomial\" models\"); R's predict returns the linear predictors",
  },
  {
    fn: "predict.glmnet",
    when: (c) => {
      // R's prediction agrees with rStats.js's without the new offset
      if (c.opts.offset === undefined || c.r.value === undefined) return false;
      const { offset: _o, ...opts } = c.opts;
      let js: Fields;
      try {
        js = CALLS[c.fn]!.call(c.input, camelOptions(opts, CALLS[c.fn]!.keepStrings)) as Fields;
      } catch {
        return false;
      }
      const r = CALLS[c.fn]!.prepareR?.(c) ?? c.r;
      const { dim: _d, ...value } = r.value as Fields;
      return agreesNormwise(js, value, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
    },
    reason: "D1271 (NEW-reg-84, design): R's predict.glmnet ignores newoffset where the fit had no offset (?predict.glmnet: an offset used in the fit must be supplied; here none was used); rStats.js adds the offset given. Checked: rStats.js without it gives R's predictions",
  },
  ...["glmnet", "cv.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: rLambdaSentinel,
    reason: "D1272 (NEW-reg-83, design): on an automatic path of fewer than 3 points R's first lambda is 9.9e35, its stand-in for infinity (times the response's scale for a gaussian fit: experiments/check1351-p3o-glmnetprobe1.txt, nlambda 2), as it takes the first lambda from the next two; rStats.js gives the path's largest lambda. Checked: every other field the same",
  })),
  // (the causes below are each checked: the case agrees with R once that cause is taken out, and not without it; the
  // others named may be taken out with it where they are found. 1.35.1 P3, p3p)
  ...["glmnet", "cv.glmnet", "coef.glmnet", "predict.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => extremeColumns(c).length > 0 && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "short", "newoffset", "ties"]) !== undefined &&
      agreesWithout(c, ["zeroLimit", "sentinel", "tinyRidge", "short", "newoffset", "ties"]) === undefined,
    reason: "D1273 (NEW-reg-85, r-inaccurate): R's glmnet does not fit a column whose values are near 1e154 or larger (its sums of squares overflow) or whose deviations are below 1e-60: the coefficient is 0 (or 9.9e35, R's stand-in for an infinite limit) at every lambda, standardized or not (experiments/check1351-p3p-glmnetprobe5.txt (2)); rStats.js fits it by its size, the standardized fit not depending on the column's units. Checked: rStats.js with such columns set to 0 gives R's values, with R's lambdas where R's automatic path is not rStats.js's (R takes it from the column it does not fit); a limit of 0, R's short path and R stopping short as their knowns below, and NEW-reg-87: R's coefficients near 1e-36 at the first lambda of a ridge path (alpha 0), counted in its df (experiments/check1351-p3p-glmnetprobe5.txt (6): df 3 3 3; rStats.js's 0), taken as 0 where both are below 1e-30",
  })),
  // (until 1.52.0 also cv.glmnet: its cases with a limit of 0 have every coefficient 0, and rStats.js no longer ends those paths)
  ...["glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => zeroLimit(c) && agreesWithout(c, ["zeroLimit", "sentinel", "tinyRidge", "short", "ties"])?.zeroLimit === true &&
      agreesWithout(c, ["sentinel", "tinyRidge", "short", "ties"]) === undefined,
    reason: "D1274 (NEW-reg-86, r-bug): with a coefficient limit of exactly 0 on some column R's glmnet does not end its path by fdev, as if fdev were 0 (?glmnet.control: fdev ends both paths), and the call leaves its control settings in the session (experiments/check1351-p3p-glmnetlimits3.txt: 100 lambdas against 62 at fdev's default and 5 at fdev 0.5; a limit of -1e-10 ends it); rStats.js ends the path by fdev as without the limit. Checked: rStats.js with fdev 0 gives R's values",
  })),
  ...["glmnet", "cv.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => agreesWithout(c, ["sentinel", "tinyRidge", "short", "ties"])?.sentinel === true && agreesWithout(c, ["tinyRidge", "short", "ties"]) === undefined,
    reason: "D1272 (NEW-reg-83, design): on an automatic path of fewer than 3 points R's first lambda is 9.9e35, its stand-in for infinity, as above, here with R's coefficients near 1e-36 at a ridge path's first lambda counted in df (NEW-reg-87, as above). Checked: every other field the same",
  })),
  {
    fn: "glmnet",
    when: (c) => {
      if (c.r.value === undefined) return false;
      const js = jsFields(c);
      if (js === undefined) return false;
      const r: Fields = { ...(c.r.value as Fields) };
      if (!nullRatios(js, r, xOf(c.input)[0]!.length)) return false;
      const { warnings: _w, ...rest } = r;
      return agreesNormwise(js, rest, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
    },
    reason: "D1275 (NEW-reg-88, r-inaccurate): where every coefficient is 0 the fit is the null model and its deviance ratio 0, rStats.js's; R's is the difference between its fit of the intercept for the null deviance and on the path (2e-8, 3e-10). Checked: every coefficient 0 in both at those lambdas, R's ratio below 1e-6 in size, every other field the same",
  },
  {
    fn: "glmnet",
    when: (c) => {
      // every limit 0: nothing to fit; R's lambdas are NaN
      const limits = [c.opts["lower.limits"], c.opts["upper.limits"]];
      if (c.r.value === undefined || limits.some((v) => v === undefined || nums(v).some((e) => e !== 0))) return false;
      const r: Fields = { ...(c.r.value as Fields) };
      if (nums(r.lambda).some(Number.isFinite)) return false;
      const js = jsFields(c);
      if (js === undefined) return false;
      r.lambda = js.lambda;
      nullRatios(js, r, xOf(c.input)[0]!.length);
      const { warnings: _w, ...rest } = r;
      return agreesNormwise(js, rest, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
    },
    reason: "D1274 (NEW-reg-89, r-bug): with lower and upper limits 0 on every column (no coefficient can move) R's glmnet returns NaN for the first lambda of its automatic path and Inf for the others; rStats.js takes the path from the gradient at the null fit as without the limits. Checked: every other field the same (R's deviance ratios of the null model as NEW-reg-88)",
  },
  {
    fn: "cv.glmnet",
    when: (c) => agreesWithRerun(c, "nl3", ["extreme", "rLambda", "zeroLimit", "tinyRidge", "ties"]) && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) === undefined,
    reason: "D1272 (NEW-reg-83, design) in cv.glmnet: on an automatic path of 2 points R's master first lambda is 9.9e35, so each fold is lined up at its own null fit and its own second lambda, where rStats.js lines the folds up at the master path's lambdas (cvm, cvsd and the choices differ). Checked: R run again with nlambda 3 (experiments/check1351-p3p-glmnetcv2.json, \"nl3\") agrees with rStats.js's with nlambda 3 (the other causes above taken out where found)",
  },
  {
    fn: "cv.glmnet",
    when: (c) => agreesWithRerun(c, "tight", ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) === undefined,
    reason: "D0538 (known difference) in cv.glmnet: R's fits stop short at the controls given (thresh 1e-4 or maxit 2, or its criterion at 1e-10), and rStats.js's at thresh 1e-4 or maxit by its own. Checked: R run again at thresh 1e-14 and its default maxit (experiments/check1351-p3p-glmnetcv2.json, \"tight\") agrees with rStats.js's at thresh 1e-14 and its default maxit (the other causes above taken out where found)",
  },
  {
    fn: "cv.glmnet",
    when: (c) => agreesWithout(c, ["tinyRidge", "ties"])?.tinyRidge === true && agreesWithout(c, ["ties"]) === undefined,
    reason: "D1275 (NEW-reg-87, r-inaccurate): cv.glmnet's nzero is the full fit's df, which at the first lambda of a ridge path (alpha 0) counts R's coefficients near 1e-36 (experiments/check1351-p3p-glmnetprobe5.txt (6)); rStats.js's 0. Checked: alpha 0, an automatic path, R's count above rStats.js's at the first lambda only, every other field the same",
  },
  {
    fn: "cv.glmnet",
    when: (c) => agreesWithout(c, ["ties"])?.ties === true,
    reason: "Rounding (note): lambda.min and lambda.1se among cvm values equal within 1e-10 (every coefficient held at 0 by limits of 0, or a response fitted exactly): R takes the largest lambda of its tie, rStats.js's cvm rounded otherwise; a cvm of 1.8e-15 against 0. Checked: rStats.js's cvm at R's choice within 1e-10 of its minimum (or its cutoff), every other field the same",
  },
  {
    fn: "cv.glmnet",
    when: (c) => rerun3Of(c)?.variant.includes("prescaled") === true && agreesWithRerun3(c, ["extreme", "rLambda", "zeroLimit", "tinyRidge", "ties"]) && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) === undefined,
    reason: "D1273 (NEW-reg-91, r-inaccurate): R's standardization of a column whose mean is a million times its standard deviation or more (x1 near 1e8 with deviations near 1 to 10, no intercept) loses digits to cancellation: case 453's first lambda implies a variance of exactly 84 against the column's 84.51, case 478's (a weight of 1e8) a scale 1.7e7 times off, so the lambdas and all that follows differ. Checked: R run again on each column divided by its weighted standard deviation (two passes) with standardize FALSE (experiments/check1351-p3r-glmnetcv3.json, \"prescaled\", with the case's other causes: thresh or maxit given, the stand-in of a 2-point path) agrees with rStats.js's on the same input, whose standardized fit gives the same lambdas as R's prescaled one",
  },
  {
    fn: "cv.glmnet",
    when: (c) => rerun3Of(c)?.variant.includes("prescaled") === false && agreesWithRerun3(c, ["extreme", "rLambda", "zeroLimit", "tinyRidge", "ties"]) && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) === undefined,
    reason: "D0538, NEW-reg-83 and NEW-reg-85 together in cv.glmnet: R's fits stop short at the thresh or maxit given, a 2-point automatic path has R's stand-in first lambda, and a column R cannot fit (1e150 or more, or deviations below 1e-60) is fitted by rStats.js only. Checked: R run again with all of the causes found in the case taken out at once (thresh 1e-14 and R's maxit, nlambda 3, the column set to 0: experiments/check1351-p3r-glmnetcv3.json) agrees with rStats.js's on the same input",
  },
  {
    fn: "cv.glmnet",
    when: (c) => {
      // (1.35.1 P3, p3r: case 605, experiments/check1351-p3r-glmnetcv4.txt: R's full fit's dev.ratio alternates
      // -1.6e-16, -3.1e-16 and the path ends at the 6th lambda, the first fall after its 5 points)
      const run = rerun3Of(c);
      if (run?.r.value === undefined || !zeroLimit(c) || !rerun3Causes(c, run.variant)) return false;
      const r = run.r.value as Fields, L = nums(r.lambda).length;
      if (!nums(r.nzero).every((v) => v === 0)) return false;
      const js = jsFields({ ...c, input: { ...c.input, x: run.x }, opts: { ...run.opts, fdev: "0" } });
      if (js === undefined || !(nums(js.lambda).length > L) || !nums(js.nzero).every((v) => v === 0)) return false;
      const cut: Fields = { ...js };
      for (const k of ["lambda", "cvm", "cvsd", "nzero"]) cut[k] = nums(js[k]).slice(0, L);
      return agreesNormwise(cut, r, run.r.warnings, (js.warnings as string[] | undefined) ?? []) && agreesWithout(c, ["extreme", "rLambda", "zeroLimit", "sentinel", "tinyRidge", "ties"]) === undefined;
    },
    reason: "Rounding (note) with NEW-reg-86: with a limit of 0 R's fdev check is in force as if fdev were 0, and where every coefficient of the full fit is 0 R's dev.ratio is a rounding error alternating in sign (-1.6e-16, -3.1e-16: experiments/check1351-p3r-glmnetcv4.txt), so its path ends at the first fall after its 5 points; rStats.js's dev.ratio of the null fit is 0 and its path runs on. Checked: R run again with the column it cannot fit set to 0 and thresh 1e-14 (check1351-p3r-glmnetcv3.json) agrees with rStats.js's on the same input (fdev 0) over R's lambdas, and every coefficient of both full fits is 0",
  },
  {
    fn: "cv.glmnet",
    when: (c) => {
      const run = rerun3Of(c);
      if (run === undefined || run.r.error === undefined || !run.r.warnings.some((w) => /Convergence for 1th lambda value not reached after maxit=/.test(w))) return false;
      if (!rerun3Causes(c, run.variant)) return false;
      const w = c.opts.weights === undefined ? [] : nums(c.opts.weights).filter((v) => v > 0);
      if (!(w.length > 0 && Math.max(...w) >= 1e6 * Math.min(...w))) return false;
      const js = jsFields({ ...c, input: { ...c.input, x: run.x } });
      if (js === undefined || c.r.value === undefined) return false;
      const { cvsd: _r, ...r } = c.r.value as Fields;
      const { cvsd: _j, ...rest } = js;
      return agreesNormwise(rest, r, c.r.warnings, (js.warnings as string[] | undefined) ?? []);
    },
    reason: "D0538's kind, both short (note): with a weight 1e6 times the others or more, the folds' fits that hold the heavy row are ill-conditioned (the other rows move the penalized objective by about 1e-7); R's fits stop at other points of that flat valley than rStats.js's (R's fold coefficients at thresh 1e-12, experiments/check1351-p3r-glmnetcv4.txt: its objective above rStats.js's by 1e-8 to 3e-7 in 11 of 12, below by 1.5e-9 in one), so cvsd, the spread of the light folds, differs (6%) while the heavy fold's cvm agrees. Checked: the weight ratio, R's run at thresh 1e-14 failing to converge at its first lambda (check1351-p3r-glmnetcv3.json), and every other field the same with the column R cannot fit set to 0",
  },
  {
    fn: "cv.glmnet",
    when: (c) => {
      // R's own failures: a multinomial fold path cut short by maxit, or a fold path of fewer than two finite lambdas
      // (every limit 0: NaN lambdas, NEW-reg-89; a short automatic path); rStats.js returns finite values
      const e = c.r.error ?? "", o = c.opts;
      const allZero = [o["lower.limits"], o["upper.limits"]].every((v) => v !== undefined && nums(v).every((x) => x === 0));
      const cause = (/length of 'dimnames' \[2\] not equal to array extent/.test(e) && o.family === "multinomial" && o.maxit !== undefined) ||
        (/need at least two non-NA values to interpolate/.test(e) && (allZero || o.maxit !== undefined || (o.nlambda !== undefined && nums(o.nlambda)[0]! <= 2)));
      if (!cause) return false;
      const js = jsFields(c);
      return js !== undefined && nums(js.cvm).every(Number.isFinite);
    },
    reason: "D1274 (NEW-reg-90, r-bug): R's cv.glmnet fails where its folds' paths are short: a multinomial fold path cut by maxit (\"length of 'dimnames' [2] not equal to array extent\"), or a fold path without two finite lambdas (\"need at least two non-NA values to interpolate\": every limit 0, whose lambdas are NaN, NEW-reg-89, or maxit or nlambda 2). Checked: that error with that cause in the options, rStats.js's cvm finite",
  },
  ...["glmnet", "coef.glmnet"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => agreesWithout(c, ["short"])?.short === true,
    reason: "D0538 (known difference): R's coordinate descent stops short of the optimum (thresh given as 1e-4, or R's criterion on the change of the objective relative to the null deviance), rStats.js solves each lambda to its KKT optimum (to thresh as its KKT tolerance: with thresh 1e-4 or maxit given, its fit at thresh 1e-14 and its default maxit is the one checked). Checked: the same lambdas and null deviance, and at each lambda where the fits differ rStats.js's penalized objective (?glmnet's, computed in the test) is not above R's (coef: at s 0.1 between the same lambdas, the experiment's fit at R's default thresh 1e-7)",
  })),
];

export const PARTS: FuzzPart[] = [
  { name: "fit", fns: ["glmnet"], select: () => true },
  // (cv.glmnet in two parts by the array's seed, each under 40 s: 1.35.1 P3, p3r; part cv3 has the seeds after the first)
  { name: "cv", fns: ["cv.glmnet"], select: (c) => c.set === 1351001 },
  { name: "cv3", fns: ["cv.glmnet"], select: (c) => c.set !== 1351001 },
  { name: "predict", fns: ["coef.glmnet", "predict.glmnet"], select: () => true },
];
/** the known differences of cv.glmnet that only the cases of the array's seed 1351003 show (owned by part cv3; the ties since 1.52.0) */
const CV3_ONLY = new Set<KnownFuzz>(KNOWN.filter((k) => k.fn === "cv.glmnet" &&
  (k.when === rLambdaSentinel || /\(NEW-reg-91[,)]|^Rounding \(note\) with NEW-reg-86|here with R's coefficients near 1e-36|^Rounding \(note\): lambda\.min and/.test(k.reason))));
export const ownerOf = (k: KnownFuzz): string => (CV3_ONLY.has(k) ? "cv3" : PARTS.find((p) => p.fns.includes(k.fn))!.name);
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
