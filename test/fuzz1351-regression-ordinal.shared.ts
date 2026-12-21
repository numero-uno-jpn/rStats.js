// polr, clm and multinom of /regression with their follow-up functions on covering arrays of their options and the
// input axes (1.35.1 P3b continued, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-ordinal.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json). R's optimisers of polr and multinom are given maxit
// 10000 and reltol 1e-16 (multinom also abstol 1e-300) where the row leaves maxit at the default (their defaults stop
// before the maximum: D0985, oracle/multinom-behaviour.md); rStats.js runs at its defaults.
// The calls and the known differences of the test files of the experiment, split to stay under 40 s each (1.35.1 P3,
// p3r): fuzz1351-regression-ordinal.test.ts (polr, its summary, vcov and anova, and the check of the split),
// -polr2.test.ts (predict.polr and confint.polr), -clm.test.ts (clm and its follow-up functions) and -multinom.test.ts
// (multinom and its).
import {
  clm, clmAnova, clmConfint, clmNominalTest, clmPredict, clmScaleTest, clmSummary, clmVcov, multinom, multinomAnova,
  multinomConfint, multinomPredict, multinomSummary, multinomVcov, polr, polrAnova, polrConfint, polrPredict, polrSummary,
  polrVcov, type ClmResult, type MultinomResult, type PolrResult,
} from "../src/entries/regression.js";
import { glm } from "../src/models/glm.js";
import { qnorm } from "../src/index.js";
import { checkFuzzPart, nums, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./helpers/fuzz.js";

export const EXP = "fuzz1351-regression-ordinal";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
type Frame = Record<string, (number | string | null)[]>;

const strs = (v: unknown): (string | null)[] => [v].flat().map((x) => (x === "NA" || x === null ? null : String(x)));
const dataOf = (i: In): Frame => {
  const d: Frame = { y: strs(i.y), x1: nums(i.x1), x2: nums(i.x2), g: strs(i.g) };
  for (const k of ["x3", "w", "o"]) if (i[k] !== undefined) d[k] = nums(i[k]);
  return d;
};
const newdataOf = (v: unknown): Frame => {
  const n = v as In;
  return { x1: nums(n.x1), x2: nums(n.x2), g: strs(n.g) };
};
const rhs = (i: In): string => (i.x3 === undefined ? "x1 + g" : "x1 + g + x3");
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const levelsOf = (): Opts => (raw.levels === undefined ? undefined : { g: strs((raw.levels as In).g) as string[] });
const common = (o: Opts): void => {
  if (raw.weights !== undefined) o.weights = typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  if (raw.start !== undefined) o.start = nums(raw.start);
  if (raw.contrasts !== undefined) o.contrasts = { ...(raw.contrasts as object) };
  if (raw.levels !== undefined) o.levels = levelsOf();
};

const polrOf = (i: In): PolrResult => {
  const o: Opts = {};
  for (const k of ["method", "maxit", "reltol"]) if (raw[k] !== undefined) o[k] = typeof raw[k] === "string" ? raw[k] : nums(raw[k])[0];
  if (raw.offset !== undefined) o.offset = nums(raw.offset);
  common(o);
  return polr(`y ~ ${rhs(i)}`, dataOf(i), o);
};
const clmOf = (i: In): ClmResult => {
  const o: Opts = {};
  for (const k of ["link", "threshold", "scale", "nominal"]) if (raw[k] !== undefined) o[k] = raw[k];
  if (raw.maxIter !== undefined) o.maxIter = nums(raw.maxIter)[0];
  common(o);
  return clm(`y ~ ${rhs(i)}`, dataOf(i), o);
};
const multinomOf = (i: In): MultinomResult => {
  const o: Opts = {};
  for (const k of ["decay", "maxit"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  common(o);
  return multinom(`y ~ ${rhs(i)}`, dataOf(i), o);
};
/** the warnings of the fits and of the follow-up function, as R records them (the fits' first; repeats once) */
const both = (...lists: (readonly string[])[]): string[] => [...new Set(lists.flat())];
const naNum = (v: readonly (number | string | null)[]): number[] => v.map((x) => (typeof x === "number" ? x : Number.NaN));
const lrTable = (t: { "Resid. df": number[]; "Resid. Dev": number[]; "   Df": (number | "NA")[]; "LR stat.": (number | "NA")[]; "Pr(Chi)": (number | "NA")[] }): Fields => ({
  residDf: t["Resid. df"], residDev: t["Resid. Dev"], df: naNum(t["   Df"]), lr: naNum(t["LR stat."]), p: naNum(t["Pr(Chi)"]),
});
const parm = (): Opts => (raw.parm === undefined ? undefined : typeof raw.parm === "string" ? raw.parm : Array.isArray(raw.parm) && typeof raw.parm[0] === "string" && Number.isNaN(Number(raw.parm[0])) ? raw.parm : nums(raw.parm).length === 1 ? nums(raw.parm)[0] : nums(raw.parm));
const level = (): Opts => (raw.level === undefined ? {} : { level: nums(raw.level)[0] });

export const CALLS: Record<string, FuzzCall> = {
  polr: {
    call: (i) => {
      const f = polrOf(i);
      return { coefficients: Object.values(f.coefficients), names: Object.keys(f.coefficients), zeta: Object.values(f.zeta), deviance: f.deviance, fitted: f.fittedValues.flat(), warnings: f.warnings };
    },
  },
  "summary.polr": { call: (i) => { const f = polr(`y ~ ${rhs(i)}`, dataOf(i)); const s = polrSummary(f); return { values: s.values.flat(), rows: s.rows, dev: f.deviance, warnings: s.warnings }; } },
  "vcov.polr": { call: (i) => { const f = polr(`y ~ ${rhs(i)}`, dataOf(i)); const v = polrVcov(f); return { values: v.values.flat(), dev: f.deviance, warnings: both(f.warnings, v.warnings) }; } },
  "anova.polr": {
    call: (i) => {
      const a = polrAnova(polr("y ~ x1", dataOf(i)), polr("y ~ x1 + g", dataOf(i)));
      return { ...lrTable(a.table), warnings: a.warnings };
    },
  },
  "predict.polr": {
    call: (i) => {
      const f = polr(`y ~ ${rhs(i)}`, dataOf(i));
      const o: Opts = {};
      if (raw.type !== undefined) o.type = raw.type;
      if (raw.newdata !== undefined) o.newdata = newdataOf(raw.newdata);
      // (the experiment gives the six row names to the new data only: without newdata R has no use for them)
      if (raw.rowNames !== undefined && raw.newdata !== undefined) o.rowNames = strs(raw.rowNames);
      const p = polrPredict(f, o);
      return Array.isArray(p) ? { class: p, dev: f.deviance, warnings: f.warnings } : { probs: naNum(p.values.flat()), names: p.rows, dev: f.deviance, warnings: p.warnings };
    },
  },
  "confint.polr": {
    // (one row of R's limits is a vector, its row name "ci" made by the experiment's rbind: not compared)
    options: (c) => (strs(rv(c).rows)[0] === "ci" ? { skip: ["rows"] } : {}),
    call: (i) => {
      const o: Opts = { ...level() };
      if (raw.method !== undefined) o.method = raw.method;
      if (raw.parm !== undefined) o.parm = parm();
      const f = polr(`y ~ ${rhs(i)}`, dataOf(i));
      const ci = polrConfint(f, o);
      return { values: ci.values.flat(), rows: ci.rows, dev: f.deviance, warnings: both(f.warnings, ci.warnings) };
    },
  },
  clm: {
    call: (i) => {
      const f = clmOf(i);
      return { coefficients: f.coefficients, names: f.coefNames, logLik: f.logLik, code: f.convergence.code, fitted: f.fittedValues, warnings: f.warnings };
    },
  },
  "summary.clm": { call: (i) => { const f = clm(`y ~ ${rhs(i)}`, dataOf(i)); const s = clmSummary(f); return { values: s.values.flat(), rows: s.rows, dev: -2 * f.logLik, warnings: s.warnings }; } },
  "vcov.clm": { call: (i) => { const f = clm(`y ~ ${rhs(i)}`, dataOf(i)); const v = clmVcov(f); return { values: v.values.flat(), dev: -2 * f.logLik, warnings: both(f.warnings, v.warnings) }; } },
  "anova.clm": {
    // (the rows of the two fits' table are R's deparsed arguments, m$fit("x1"): not compared)
    options: (c) => (c.opts.type === undefined ? { skip: ["rows"] } : {}),
    call: (i) => {
      const fits = raw.type === undefined ? [clm("y ~ x1", dataOf(i)), clm("y ~ x1 + g", dataOf(i))] : [clm(`y ~ ${rhs(i)}`, dataOf(i))];
      const a = raw.type === undefined ? clmAnova(fits[0]!, fits[1]!) : clmAnova(fits[0]!, { type: raw.type as "I" | "II" | "III" });
      return { values: a.values.flat(), rows: a.rows, columns: a.columns, dev: fits.map((f) => -2 * f.logLik), warnings: both(...fits.map((f) => f.warnings), a.warnings) };
    },
  },
  "predict.clm": {
    call: (i) => {
      const o: Opts = { ...level() };
      if (raw.type !== undefined) o.type = raw.type;
      if (raw["se.fit"] !== undefined) o.seFit = raw["se.fit"];
      if (raw.interval !== undefined) o.interval = raw.interval;
      if (raw.newdata !== undefined) o.newdata = newdataOf(raw.newdata);
      const f = clm(`y ~ ${rhs(i)}`, dataOf(i));
      const p = clmPredict(f, o) as unknown as Record<string, unknown>;
      return { ...Object.fromEntries(Object.entries(p).filter(([k]) => k !== "warnings" && k !== "dataUsage").map(([k, v]) => [k, (v as unknown[]).flat()])), dev: -2 * f.logLik, warnings: both(f.warnings, (p.warnings as string[] | undefined) ?? []) };
    },
  },
  "confint.clm": {
    call: (i) => {
      const o: Opts = { ...level() };
      if (raw.method !== undefined) o.method = raw.method;
      if (raw.parm !== undefined) o.parm = parm();
      const f = clm(`y ~ ${rhs(i)}`, dataOf(i));
      const ci = clmConfint(f, o);
      return { values: ci.values.flat(), rows: ci.rows, dev: -2 * f.logLik, warnings: both(f.warnings, ci.warnings) };
    },
  },
  nominal_test: {
    call: (i) => {
      const f = clm(`y ~ ${rhs(i)}`, dataOf(i));
      const t = clmNominalTest(f, raw.scope === undefined ? {} : { scope: strs(raw.scope) as string[] });
      return { values: t.values.flat(), rows: t.rows, dev: -2 * f.logLik, warnings: both(f.warnings, t.warnings) };
    },
  },
  scale_test: {
    call: (i) => {
      const f = clm(`y ~ ${rhs(i)}`, dataOf(i));
      const t = clmScaleTest(f, raw.scope === undefined ? {} : { scope: strs(raw.scope) as string[] });
      return { values: t.values.flat(), rows: t.rows, dev: -2 * f.logLik, warnings: both(f.warnings, t.warnings) };
    },
  },
  multinom: {
    call: (i) => {
      const f = multinomOf(i);
      return { coefficients: f.coefficients.flat(), deviance: f.deviance, fitted: f.fittedValues.flat(), warnings: f.warnings };
    },
  },
  "summary.multinom": { call: (i) => { const f = multinom(`y ~ ${rhs(i)}`, dataOf(i)); const s = multinomSummary(f); return { coefficients: s.coefficients.flat(), se: s.se.flat(), dev: f.deviance, warnings: s.warnings }; } },
  "vcov.multinom": { call: (i) => { const f = multinom(`y ~ ${rhs(i)}`, dataOf(i)); const v = multinomVcov(f); return { values: v.vcov.flat(), dev: f.deviance, warnings: v.warnings }; } },
  "confint.multinom": {
    call: (i) => {
      const f = multinom(`y ~ ${rhs(i)}`, dataOf(i));
      const ci = multinomConfint(f, level());
      return { lower: ci.lower.flat(), upper: ci.upper.flat(), dev: f.deviance, warnings: ci.warnings };
    },
  },
  "predict.multinom": {
    call: (i) => {
      const o: Opts = {};
      if (raw.type !== undefined) o.type = raw.type;
      if (raw.newdata !== undefined) o.newdata = newdataOf(raw.newdata);
      const f = multinom(`y ~ ${rhs(i)}`, dataOf(i));
      const p = multinomPredict(f, o);
      return typeof p[0] === "string" || p[0] === null ? { class: p, dev: f.deviance, warnings: f.warnings } : { probs: (p as number[][]).flat(), dev: f.deviance, warnings: f.warnings };
    },
  },
  "anova.multinom": {
    call: (i) => {
      const a = multinomAnova(multinom("y ~ x1", dataOf(i)), multinom("y ~ x1 + g", dataOf(i)));
      return { residDf: a.residDf, residDev: a.residDev, df: a.df, lr: a.lrStat, p: a.pValue, warnings: a.warnings };
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, {});
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
/** a value of y in the input none of whose rows is used (a missing value in the row's columns, or a weight of 0) */
function emptyResponseLevel(c: FuzzCase): boolean {
  const i = c.input, wt = c.opts.weights;
  const y = strs(i.y), x1 = nums(i.x1), x2 = nums(i.x2), g = strs(i.g), x3 = i.x3 === undefined ? undefined : nums(i.x3);
  const w = Array.isArray(wt) ? nums(wt) : wt === "w" ? nums(i.w) : y.map(() => 1);
  const used = new Set(y.filter((v, j) => v !== null && Number.isFinite(x1[j]!) && Number.isFinite(x2[j]!) && g[j] !== null && (x3 === undefined || Number.isFinite(x3[j]!)) && w[j]! > 0));
  return y.some((v) => v !== null && !used.has(v));
}

/**
 * The ordinal data are separated (the likelihood of a cumulative link model has no finite maximum): checked as the
 * separation of the binary data stacked over the cuts (row i at cut j: y_i above level j, on a factor of the cut, x1, g
 * and x3, the case's positive weights). A direction along which the ordinal likelihood does not fall is one along
 * which the stacked one does not (each row in category k at the cut values d_(k-1) <= x b <= d_k), so rStats.js's
 * binomial glm of the stack warns of fitted probabilities 0 or 1 (or of a linear predictor still moving). (1.35.1 P3,
 * p3o: the cause of D0104's kind checked instead of the input's axes)
 */
const SEPARATED = new WeakMap<FuzzCase, boolean>();
function stackedSeparated(c: FuzzCase): boolean {
  const kept = SEPARATED.get(c);
  if (kept !== undefined) return kept;
  const i = c.input, wt = c.opts.weights;
  const y = strs(i.y), x1 = nums(i.x1), x2 = nums(i.x2), g = strs(i.g), x3 = i.x3 === undefined ? undefined : nums(i.x3);
  const w = Array.isArray(wt) ? nums(wt) : wt === "w" ? nums(i.w) : y.map(() => 1);
  const rows = y.map((_, j) => j).filter((j) => y[j] !== null && Number.isFinite(x1[j]!) && Number.isFinite(x2[j]!) && g[j] !== null && (x3 === undefined || Number.isFinite(x3[j]!)) && w[j]! > 0);
  const levels = [...new Set(rows.map((j) => y[j]!))].sort();
  const d: Record<string, (number | string)[]> = { z: [], cut: [], x1: [], g: [], w: [], ...(x3 === undefined ? {} : { x3: [] }) };
  for (let k = 0; k + 1 < levels.length; k++) for (const j of rows) {
    d.z!.push(levels.indexOf(y[j]!) > k ? 1 : 0);
    d.cut!.push(`c${k}`);
    d.x1!.push(x1[j]!);
    d.g!.push(g[j]!);
    d.w!.push(w[j]!);
    if (x3 !== undefined) d.x3!.push(x3[j]!);
  }
  let out = false;
  try {
    const terms = [levels.length > 2 ? "cut" : "", "x1", "g", x3 === undefined ? "" : "x3"].filter((t) => t !== "");
    const f = glm(`z ~ ${terms.join(" + ")}`, d, { family: "binomial", weights: d.w as number[] });
    out = f.warnings.some((m) => /fitted probabilities numerically 0 or 1|may be separated/.test(m));
  } catch {
    out = false;
  }
  SEPARATED.set(c, out);
  return out;
}
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
/** rStats.js's fit of a case's own options (undefined when it throws) */
function ownFit<T>(c: FuzzCase, of: (i: In) => T): T | undefined {
  raw = c.opts;
  try {
    return of(c.input);
  } catch {
    return undefined;
  }
}
/** -2 logLik of rStats.js's clm of the case's own options (undefined when it throws) */
const ownFitClm = (c: FuzzCase): number | undefined => { const f = ownFit(c, clmOf); return f === undefined ? undefined : -2 * f.logLik; };
/** R's deviance (or -2 logLik) is above rStats.js's by more than its rounding: R stopped short of the maximum */
const rShort = (rDev: number, jsDev: number | undefined): boolean =>
  jsDev !== undefined && Number.isFinite(rDev) && rDev - jsDev > 1e-8 * Math.max(1, Math.abs(rDev));
const STARTFAIL = /^(attempt to find suitable starting values failed|initial value in 'vmmin' is not finite)/;
const rWarned = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const optNum = (c: FuzzCase, k: string): number | undefined => (c.opts[k] === undefined ? undefined : nums(c.opts[k])[0]);
/** clm's maxIter of the case is negative or fractional (rStats.js refuses it) */
const badMaxIter = (c: FuzzCase): boolean => { const m = optNum(c, "maxIter"); return m !== undefined && !(Number.isInteger(m) && m >= 0); };

/**
 * R's fit stops on a non-finite number (the kind of R's error: an overflow of x1 near 1e300, or log-probabilities below
 * the doubles: a weight of 1e8 with an outlier) where rStats.js's fit converges (the cause checked, not the input:
 * clm's code 0; polr and multinom throw or warn where they do not converge)
 */
const R_NONFINITE = /^(infinite or missing values in 'x'|NA\/NaN\/Inf in 'x'|non-finite)/;
const jsConverged = (c: FuzzCase): boolean => {
  if (thrownBy(c) !== "") return false;
  const fit = CLM_FNS.includes(c.fn) ? (c.fn === "clm" ? ownFit(c, clmOf) : clmDefault(c)) : undefined;
  return fit === undefined ? !((jsFields(c)?.warnings as string[] | undefined) ?? []).some((w) => /converge|separated/.test(w)) : fit.convergence.code === 0;
};
const SCALEHUGE = (fn: string): KnownFuzz => ({
  fn,
  when: (c) => R_NONFINITE.test(c.r.error ?? "") && jsConverged(c),
  reason: "D1279 (NEW-reg-20, r-inaccurate, D0684's kind; NEW-reg-39's kind) for the ordinal models: R's fit stops on a non-finite number (checked: the kind of R's error, \"infinite or missing values in 'x'\", \"NA/NaN/Inf in 'x'\", \"non-finite ...\": x1 near 1e300 overflows, or a weight of 1e8 with an outlier puts a log-probability below the doubles); rStats.js divides the columns by powers of 2, takes the log-probabilities on the log scale, and its fit converges (checked)",
});

/** R's penalized objective (nnet's value; its deviance is twice it, the decay term included) is not below rStats.js's
 * minimum (its multinom of the case's options): R stopped short of the minimum */
function multinomRShort(c: FuzzCase): boolean {
  const f = ownFit(c, multinomOf);
  const valueR = nums(rv(c).deviance)[0]! / 2;
  return f !== undefined && Number.isFinite(valueR) && valueR - f.value > -1e-9 * Math.max(1, Math.abs(f.value));
}
const RANKDEF = /^design appears to be rank-deficient, so dropping some coefs/;

/** rStats.js's fields of a case (undefined when it throws) */
function jsFields(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, {}) as Fields;
  } catch {
    return undefined;
  }
}
/** R's fits of a follow-up case stopped short: a deviance (-2 logLik for clm) of R's above rStats.js's (the dev field) */
const followShort = (c: FuzzCase): boolean => {
  // (the tables of anova.polr and anova.multinom have the deviances of both fits)
  const key = rv(c).dev === undefined ? "residDev" : "dev";
  const r = nums(rv(c)[key]), j = nums(jsFields(c)?.[key]);
  return r.length > 0 && r.length === j.length && r.some((v, k) => rShort(v, j[k]));
};
const POLR_FOLLOW = ["summary.polr", "vcov.polr", "anova.polr", "predict.polr", "confint.polr"];
const CLM_FOLLOW = ["summary.clm", "vcov.clm", "anova.clm", "predict.clm", "confint.clm", "nominal_test", "scale_test"];
const MULTINOM_FOLLOW = ["summary.multinom", "vcov.multinom", "confint.multinom", "predict.multinom", "anova.multinom"];
/** clm's default fit of a follow-up case (the full model) */
const clmDefault = (c: FuzzCase): ClmResult | undefined => { try { return clm(`y ~ ${rhs(c.input)}`, dataOf(c.input)); } catch { return undefined; } };
/**
 * rStats.js's rows of a table are rows of R's of the same names with the same values (within 1e-6); with `restNaN`,
 * R's other rows are NaN in every column
 */
function rowsOfR(c: FuzzCase, restNaN = false): boolean {
  const j = jsFields(c);
  if (j === undefined) return false;
  const jr = j.rows as string[], jv = nums(j.values), rr = strs(rv(c).rows), rvals = nums(rv(c).values);
  const w = rvals.length / Math.max(1, rr.length);
  if (jr.length > 0 && jv.length / jr.length !== w) return false;
  const same = jr.every((name, k) => {
    const i = rr.indexOf(name);
    if (i < 0) return false;
    return Array.from({ length: w }, (_, e) => e).every((e) => {
      const a = jv[w * k + e]!, b = rvals[w * i + e]!;
      return (Number.isNaN(a) && Number.isNaN(b)) || a === b || Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
    });
  });
  return same && (!restNaN || rr.every((name, i) => jr.includes(name ?? "") || rvals.slice(w * i, w * i + w).every(Number.isNaN)));
}
/**
 * predict.clm's linear predictors agree with R's but where rStats.js's threshold is infinite (the first and last
 * categories' outer thresholds: ±Infinity, R's ±1e5 less x beta), where every field of that position is left out
 */
function lpAgreesButOuter(c: FuzzCase): boolean {
  const j = jsFields(c);
  if (j === undefined || c.r.value === undefined) return false;
  const inf = (k: string): boolean[] => nums(j[`eta${k}`]).map((v) => !Number.isFinite(v));
  const outer = { "1": inf("1"), "2": inf("2") };
  return Object.entries(rv(c)).every(([key, rvals]) => {
    if (key === "dev" || !/^(eta|lwr|upr|seEta)[12]$/.test(key)) return true;
    const o = outer[key.slice(-1) as "1" | "2"];
    const a = nums(j[key]), b = nums(rvals);
    return a.length === b.length && b.every((v, k) => o[k] || (Number.isNaN(v) && Number.isNaN(a[k]!)) || Math.abs(a[k]! - v) <= 1e-6 * Math.max(1, Math.abs(v)));
  });
}
/** rStats.js's numbers of the fields of a case are R's within `tol` relative to each field's largest |R| */
function closeTo(c: FuzzCase, keys: readonly string[], tol: number): boolean {
  const j = jsFields(c);
  if (j === undefined || c.r.value === undefined) return false;
  return keys.every((k) => {
    const a = nums(j[k]), b = nums(rv(c)[k]);
    const scale = Math.max(0, ...b.map(Math.abs).filter(Number.isFinite));
    return a.length === b.length && b.every((v, i) => (Number.isNaN(v) && Number.isNaN(a[i]!)) || Math.abs(a[i]! - v) <= tol * scale);
  });
}
/** profile limits by row name within `tol` of the interval's width */
function profileClose(c: FuzzCase, tol: number): boolean {
  const j = jsFields(c);
  if (j === undefined || c.r.value === undefined) return false;
  const jr = j.rows as string[], jv = nums(j.values), rr = strs(rv(c).rows), rvals = nums(rv(c).values);
  return jr.length > 0 && jr.every((name, k) => {
    const i = rr.length === 1 && rr[0] === "ci" ? 0 : rr.indexOf(name);
    if (i < 0) return false;
    const lo = rvals[2 * i]!, hi = rvals[2 * i + 1]!, w = Math.abs(hi - lo);
    return [Math.abs(jv[2 * k]! - lo), Math.abs(jv[2 * k + 1]! - hi)].every((d) => d <= tol * w);
  });
}
/**
 * R's profile limit is NA at a level of 0.99 or more (R profiles polr to the 99% cut-off only, ?profile.polr's alpha
 * 0.01, so a limit at or beyond it is outside the profiled range), and every limit R gives is within tol of
 * rStats.js's interval width (1.35.1 P3b/p3h, seed 1351006)
 */
function profileEdge(c: FuzzCase, tol: number): boolean {
  const level = c.opts.level === undefined ? 0.95 : nums(c.opts.level)[0]!;
  const j = jsFields(c);
  if (!(level >= 0.99) || j === undefined || c.r.value === undefined) return false;
  const jr = j.rows as string[], jv = nums(j.values), rr = strs(rv(c).rows), rvals = nums(rv(c).values);
  return rvals.some(Number.isNaN) && jr.length > 0 && jr.every((name, k) => {
    const i = rr.indexOf(name);
    if (i < 0) return false;
    const w = Math.abs(jv[2 * k + 1]! - jv[2 * k]!);
    return [0, 1].every((e) => Number.isNaN(rvals[2 * i + e]!) || Math.abs(jv[2 * k + e]! - rvals[2 * i + e]!) <= tol * w);
  });
}
/** rStats.js's polr of a follow-up case has a coefficient with a variance above 1e6: a flat direction (separation) */
const polrFlat = (c: FuzzCase): boolean => {
  try {
    const v = polrVcov(polr(`y ~ ${rhs(c.input)}`, dataOf(c.input))).values;
    return v.some((r, i) => r[i]! > 1e6);
  } catch {
    return false;
  }
};
/** the warnings of rStats.js's multinom of a follow-up case (its default fit) */
const multinomWarnings = (c: FuzzCase): string[] => { try { return multinom(`y ~ ${rhs(c.input)}`, dataOf(c.input)).warnings; } catch { return []; } };
/**
 * R's clm reports a failure to converge (code -1, or -2: a degenerate Hessian, seed 1351010) and its -2 logLik is not
 * below rStats.js's, whose fit converged
 */
const clmRFailed = (c: FuzzCase, jsFit: ClmResult | undefined, rDev: number): boolean =>
  rWarned(c, /^\((-1|-2)\) Model failed to converge/) && jsFit?.convergence.code === 0 && rDev - -2 * jsFit.logLik > -1e-9 * Math.max(1, Math.abs(rDev));
const CLM_FNS = ["clm", ...CLM_FOLLOW];
/** rStats.js's clm (of the case or the follow-up's default) converged (code 0) to R's log-likelihood within 1e-8: the same maximum */
const sameClmMaximum = (c: FuzzCase, fit: ClmResult | undefined, rLogLik: number): boolean =>
  fit?.convergence.code === 0 && Number.isFinite(rLogLik) && Math.abs(fit.logLik - rLogLik) <= 1e-8 * Math.max(1, Math.abs(rLogLik));
/** the largest weight of the case over its smallest positive one (1 without weights) */
function weightRatio(c: FuzzCase): number {
  const wt = c.opts.weights;
  const w = (Array.isArray(wt) ? nums(wt) : wt === "w" ? nums(c.input.w) : []).filter((v) => v > 0);
  return w.length === 0 ? 1 : Math.max(...w) / Math.min(...w);
}
const FOLLOW: KnownFuzz[] = [
  ...CLM_FOLLOW.map((fn): KnownFuzz => ({
    fn,
    when: (c) => clmRFailed(c, clmDefault(c), nums(rv(c).dev).at(-1)!),
    reason: "D1285 (NEW-reg-34, r-inaccurate) for clm: R's fit stops with code -1 (\"Model failed to converge ... step factor reduced below minimum\": x1 near 1e8 with an outlier, kept by R's QR) or -2 (\"degenerate Hessian with k negative eigenvalues\": an outlier, ties or a few rows; seed 1351010) a little short of the maximum or at it (its -2 logLik not below rStats.js's, checked), and its follow-up values NA; rStats.js's converges (code 0)",
  })),
  {
    fn: "scale_test",
    when: (c) => (() => {
      const f = jsFields(c);
      const j = nums(f?.values), r = nums(rv(c).values);
      // R's NA entries are the only differences, and rStats.js's refits converged (no warning of a term's refit)
      return f !== undefined && r.length === j.length && r.some(Number.isNaN) && r.every((v, i) => !Number.isNaN(v) ? Math.abs(v - j[i]!) <= 1e-6 * Math.max(1, Math.abs(v)) : true)
        && !(f.warnings as string[]).some((w) => /^[^:]+: /.test(w));
    })(),
    reason: "D1286 (NEW-reg-48, r-fails) the other way: R's refit of a term fails silently (its row NA; on a few rows) where rStats.js's converges (checked: R's NA entries are the only differences, rStats.js's refits did not warn)",
  },
  ...[...POLR_FOLLOW, ...CLM_FOLLOW, ...MULTINOM_FOLLOW].map((fn): KnownFuzz => ({
    fn,
    when: followShort,
    reason: "D1285 (NEW-reg-34, r-inaccurate, D0985's kind; D0739 and D0742 for multinom): R's fit stops short of the maximum (its deviance, or -2 logLik, above rStats.js's: checked on the dev field), so its follow-up values are those of another point",
  })),
  ...POLR_FOLLOW.map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^(attempt to find suitable starting values failed|initial value in 'vmmin' is not finite|infinite or missing values in 'x')/.test(c.r.error ?? "") && jsFields(c) !== undefined,
    reason: "D1287 (NEW-reg-35, r-fails): R's polr fails at its start (the binomial glm of a split of the response: separation, few rows, or x1 near 1e8 with an outlier, \"infinite or missing values in 'x'\"); rStats.js starts from the cumulative proportions and fits",
  })),
  ...MULTINOM_FOLLOW.map((fn): KnownFuzz => ({
    fn,
    when: (c) => multinomWarnings(c).some((w) => RANKDEF.test(w)),
    reason: "D0741 for the follow-up functions: constant and aliased columns are left out (NaN coefficients, standard errors, covariances); R keeps every coefficient (an arbitrary split of the aliased ones, its intercepts with them), so the other entries differ too",
  })),
  ...MULTINOM_FOLLOW.map((fn): KnownFuzz => ({
    fn,
    when: (c) => multinomWarnings(c).some((w) => /separated data|did not converge/.test(w)),
    reason: "D0743 for the follow-up functions: separated data (no maximum): R stops where its optimiser stops; rStats.js warns (\"fitted probabilities numerically 0 or 1 occurred: ...\") and its estimates, standard errors and predictions are where its iterations stop",
  })),
  ...["summary.polr", "vcov.polr", "confint.polr"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (fn !== "confint.polr" || c.opts.method === "wald") && closeTo(c, ["values"], 1e-3),
    reason: "D1285 (NEW-reg-43, r-inaccurate): R's polr takes its covariance from optim's numerically differentiated Hessian (?optim, hessian); rStats.js's is the analytic observed information. They agree to about 1e-5 relative, here within 1e-3 (checked)",
  })),
  ...["summary.polr", "confint.polr"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (fn !== "confint.polr" || c.opts.method === "wald") && Math.abs(nums(rv(c).dev)[0]! - (jsFields(c)?.dev as number)) <= 1e-9 * nums(rv(c).dev)[0]! && closeTo(c, ["values"], 1e-2),
    reason: "D1285 (NEW-reg-43, r-inaccurate) where the third derivatives of the likelihood are large (an outlier): R's finite-difference Hessian is further off (the cause checked: the same maximum, the deviances equal within 1e-9, so only the curvature differs): a standard error 0.2% apart (seed 1351010, summary.polr #468: x1's 0.018297 against 0.018337), within 1e-2 of the largest value; confint.polr's Wald limits with it (seed 1351012, #1174: 12 rows, level 0.99, x1's lower limit -0.12122 against -0.12079)",
  })),
  ...POLR_FOLLOW.map((fn): KnownFuzz => ({
    fn,
    when: (c) => polrFlat(c) || (/score did not converge/.test(thrownBy(c)) && stackedSeparated(c)),
    reason: "D0104's kind: separated data (a level of g, or x1 on a few rows, splits the categories): the likelihood has no maximum and a coefficient runs away; R's polr returns where its BFGS stops with a finite-difference Hessian that is meaningless in that flat direction (variances near 0 or 1e-14), rStats.js gives the analytic one (a variance above 1e6, checked) or throws \"did not converge\" (the separation checked: the binomial glm of the data stacked over the cuts warns of fitted probabilities 0 or 1)",
  })),
  {
    fn: "confint.polr",
    when: (c) => /^(need at least two non-NA values to interpolate|missing value where TRUE\/FALSE needed|non-finite value supplied by optim|'names' attribute)/.test(c.r.error ?? "") && jsFields(c) !== undefined,
    reason: "D1288 (NEW-reg-45, r-fails) for polr: R's profile fails on columns of small spread (x1 times 2^-20), outliers or a dropped column (\"need at least two non-NA values to interpolate\", \"missing value where TRUE/FALSE needed\"); rStats.js solves the profile limits",
  },
  {
    fn: "confint.polr",
    when: (c) => c.opts.method === "wald" && /^unknown slope parameter/.test(thrownBy(c)),
    reason: "D0401's kind (design): parm naming a dropped (aliased) coefficient is an error; R's Wald limits give it NA",
  },
  ...["confint.polr", "confint.clm"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => (c.opts.method ?? "profile") === "profile" && profileClose(c, 1e-3),
    reason: "D1289 (NEW-reg-49, r-inaccurate, as glmConfint's D entry): R's profile limits interpolate a spline through the profile on a grid of steps; rStats.js solves for the exact limits; they agree within 1e-3 of the interval's width (checked; 1e-5 to 1e-4 here)",
  })),
  {
    fn: "confint.polr",
    when: (c) => (c.opts.method ?? "profile") === "profile" && profileEdge(c, 1e-3),
    reason: "D1289 (NEW-reg-49, r-inaccurate) at the edge of R's profile: R profiles polr up to the 99% cut-off only (?profile.polr, alpha 0.01), so a 99% limit can fall outside its spline (NA); rStats.js solves for it; R's other limits agree within 1e-3 of the width (checked; seed 1351006, an outlier at level 0.99)",
  },
  {
    fn: "predict.polr",
    when: (c) => {
      // the rows whose classes differ have their two largest probabilities within 1e-5 relative (R's max.col)
      const j = jsFields(c);
      if (j === undefined || rv(c).class === undefined) return false;
      raw = { ...c.opts, type: "probs" };
      const f = polr(`y ~ ${rhs(c.input)}`, dataOf(c.input));
      const o: Opts = { type: "probs" };
      if (raw.newdata !== undefined) o.newdata = newdataOf(raw.newdata);
      const p = polrPredict(f, o) as { values: (number | null)[][] };
      const rc = strs(rv(c).class), jc = j.class as (string | null)[];
      return rc.every((v, i) => v === jc[i] || (() => { const t = [...(p.values[i] as number[])].sort((a, b) => b - a); return t[0]! - t[1]! <= 1e-5 * t[0]!; })());
    },
    reason: "D0745's kind for polr: classes of near ties (the two largest probabilities within 1e-5 relative, checked): R's predict.polr takes the class by max.col, which breaks such ties at random; rStats.js takes the largest",
  },
  {
    fn: "predict.polr",
    when: (c) => c.r.error === "non-conformable arguments" && jsFields(c) !== undefined,
    reason: "D1288 (NEW-reg-50, r-fails): R's predict.polr with newdata fails (\"non-conformable arguments\") on a fit with a dropped (aliased) column; rStats.js predicts from the estimable columns",
  },
  ...["nominal_test", "scale_test"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => ((jsFields(c)?.warnings as string[] | undefined) ?? []).some((w) => /^[^:]+: /.test(w)) && c.r.warnings.length === 0,
    // (scale_test's one case does not differ on Linux's Node 22 (1.35.1's CI): the refit converges there)
    ...(fn === "scale_test" ? { optional: true } : {}),
    reason: "D1286 (NEW-reg-48, design): where the refit of a term fails or does not converge both give NA (NaN) for its row; rStats.js also warns (\"x1: Model failed to converge ...\", \"g: Not all thresholds are increasing ...\"), R does not",
  })),
  {
    fn: "predict.clm",
    when: (c) => c.opts.type === "linear.predictor" && lpAgreesButOuter(c),
    reason: "D1290 (NEW-reg-44, design): the linear predictors of the first and last categories' outer thresholds are ±Infinity (R's ±1e5 less x beta, its stand-in for the infinite thresholds; as test/ordinal125.test.ts); the other entries agree (checked here)",
  },
  {
    fn: "confint.clm",
    when: (c) => c.opts.method === "profile" && rWarned(c, /^profile may be unreliable for .* because only \d+\s+steps were taken/) && (() => {
      const j = jsFields(c);
      return j !== undefined && (j.rows as string[]).every((n) => strs(rv(c).rows).includes(n));
    })(),
    reason: "D1289 (NEW-reg-49, r-inaccurate) where R itself warns: R's profile of clm took too few steps (\"profile may be unreliable for x1 because only 5 steps were taken down\": a few rows with an outlier), so its limits are those of a spline through those steps; rStats.js solves for the exact limits (and its parm selects rows, NEW-reg-46). Seed 1351009",
  },
  {
    fn: "scale_test",
    when: (c) => (() => {
      // every row that differs is a refit where rStats.js's log-likelihood is the higher (R's refit stopped short)
      const j = nums(jsFields(c)?.values), r = nums(rv(c).values);
      if (j.length !== r.length || r.length % 5 !== 0) return false;
      let differs = false;
      for (let k = 0; k < r.length; k += 5) {
        const same = Array.from({ length: 5 }, (_, e) => e).every((e) => (Number.isNaN(r[k + e]!) && Number.isNaN(j[k + e]!)) || Math.abs(r[k + e]! - j[k + e]!) <= 1e-6 * Math.max(1, Math.abs(r[k + e]!)));
        if (same) continue;
        differs = true;
        if (!(j[k + 1]! > r[k + 1]! + 1e-6 * Math.abs(r[k + 1]!))) return false;
      }
      return differs;
    })(),
    reason: "D1285 (NEW-reg-34, r-inaccurate) for scale_test's refits: R's refit of a term stops short of its maximum (its log-likelihood the lower, checked: -57.95 against rStats.js's -54.59 for scale ~ x1 with an outlier and ties), so its LR statistic differs. Seed 1351009",
  },
  {
    fn: "confint.clm",
    when: (c) => c.opts.parm !== undefined && (rowsOfR(c) || /^'parm' .* is not a coefficient/.test(thrownBy(c))),
    reason: "D1290 (NEW-reg-46, design): R's confint.clm ignores parm (its help: \"Ignored for confint.clm where all parameters are considered\") and gives every row; rStats.js's parm selects rows (the rows it gives are R's rows of the same names, checked here), and a position below 1, a fraction or an aliased name is an error (D0401's kind)",
  },
  {
    fn: "confint.clm",
    when: (c) => c.opts.method === "wald" && rowsOfR(c, true),
    reason: "D1290 (NEW-reg-47, design) for the Wald limits: an aliased coefficient has no row (R's row is NA; the other rows agree, checked)",
  },
  {
    fn: "anova.clm",
    when: (c) => c.opts.type !== undefined && rowsOfR(c, true),
    reason: "D1290 (NEW-reg-47, design): the Type I-III tables leave out a term whose coefficients are all aliased (x1 constant or near 1e8); R lists it with NA (the other rows agree, checked here)",
  },
  {
    fn: "anova.clm",
    when: (c) => /^anova table not available with non-finite values in vcov\(object\)/.test(c.r.error ?? "") && jsFields(c) !== undefined,
    reason: "D1288 (NEW-reg-45, r-fails): R's Wald tables refuse a fit whose covariance has NA (code 1 judged in R's own scale, or an aliased coefficient); rStats.js gives the tests of the estimable coefficients",
  },
  {
    fn: "confint.clm",
    when: (c) => /^(Cannot profile model where standard errors are NA|Cannot get profile when vcov\(fitted\) contains NAs)/.test(c.r.error ?? "") && jsFields(c) !== undefined,
    reason: "D1288 (NEW-reg-45, r-fails): R's profile refuses a fit with an aliased coefficient (\"Cannot profile model where standard errors are NA\") or whose covariance has NA (code 1, judged in R's own scale: \"Cannot get profile when vcov(fitted) contains NAs\"); rStats.js profiles the estimable coefficients",
  },
  // (scale_test: R stops there, NEW-reg-80)
  ...CLM_FOLLOW.filter((fn) => fn !== "scale_test").map((fn): KnownFuzz => ({
    fn,
    when: (c) => rWarned(c, /^\((1|2|3)\) /) && sameClmMaximum(c, clmDefault(c), nums(rv(c).dev).at(-1)! / -2),
    reason: "D1291 (NEW-reg-38, design): R judges its Hessian singular (code 1: standard errors NA, no profile) or nearly unidentifiable (codes 2, 3) in its own parameters, which depend on the columns' scale (x1 times 2^-20, or near 1e8); rStats.js judges on columns scaled by powers of 2 (code 0, standard errors given). Checked: rStats.js converged (code 0) to R's log-likelihood (within 1e-8)",
  })),
  // (summary.clm, vcov.clm, nominal_test, anova.clm and scale_test: not seen, or taken by R's code -1 above)
  ...["predict.clm"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => rWarned(c, /^\((-1|-2|-3)\) /) && (clmDefault(c)?.convergence.code ?? 0) !== 0,
    reason: "D1291 (NEW-reg-40, design): neither fit converges (R's code -1, -2 or -3 and rStats.js's not 0): separated data whose estimates grow without bound; the points where they stop, and what follows from them, differ",
  })),
  // (seed 1351014, vcov.clm #2425: a level of g with one row, in the lowest category; R's code -1, rStats.js's 1 at the
  // same -2 logLik 30.6025523, its covariance NaN)
  // (summary.clm, anova.clm and nominal_test: not seen)
  ...["vcov.clm", "confint.clm", "scale_test"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => rWarned(c, /^\((-1|-2|-3)\) /) && (clmDefault(c)?.convergence.code ?? 0) !== 0 && stackedSeparated(c),
    reason: "D1291's kind (NEW-reg-40) (design): separated data (checked: the binomial glm of the data stacked over the cuts warns of fitted probabilities 0 or 1): the likelihood has no maximum and neither fit converges (R's code -1, -2 or -3, rStats.js's not 0: its Hessian singular, the covariance NaN); the points where they stop, and what follows from them, differ",
  })),
  // (confint.clm: R refuses to profile there, NEW-reg-45)
  ...CLM_FOLLOW.filter((fn) => fn !== "confint.clm").map((fn): KnownFuzz => ({
    fn,
    when: (c) => rWarned(c, /^\((1|-3)\) /) && Math.abs(-nums(rv(c).dev).at(-1)! / 2 - (clmDefault(c)?.logLik ?? NaN)) <= 1e-8 * Math.max(1, nums(rv(c).dev).at(-1)!),
    reason: "D1291 (NEW-reg-41, design): R's code 1 or -3 (the maximum is not a point: separated or nearly aliased data); the log-likelihoods agree (checked) and the follow-up values are those of other points of the same maximum (R: standard errors NA)",
  })),
];

export const KNOWN: KnownFuzz[] = [
  // (polr and its follow-ups (R's start fails: NEW-reg-35) and the multinom fits, predictions and tables: R fits or
  // rStats.js agrees there)
  ...Object.keys(CALLS).filter((fn) => ![...POLR_FOLLOW, "polr", "multinom", "predict.multinom", "anova.multinom"].includes(fn)).map(SCALEHUGE),
  ...FOLLOW,
  {
    fn: "polr",
    when: (c) => rShort(nums(rv(c).deviance)[0]!, ownFit(c, polrOf)?.deviance),
    reason: "D1285 (NEW-reg-34, r-inaccurate, D0985's kind): R's polr stops short of the maximum (its deviance the larger, checked here): with maxit below 1 its BFGS takes no step and returns the start (from its glm), with reltol 1e-4 it stops early, and on x1 near 1e8 (aliased with the thresholds but for 1e-8) or a weight 1e8 times the others it stops on its relative criterion; rStats.js polishes with Newton steps to the score's tolerance whatever maxit and reltol",
  },
  {
    fn: "polr",
    when: (c) => (() => {
      const r = nums(rv(c).deviance)[0]!, j = ownFit(c, polrOf)?.deviance;
      return j !== undefined && Math.abs(r - j) <= 1e-7 * Math.max(1, Math.abs(r)) && nums(rv(c).fitted).some((p) => p < 1e-12);
    })(),
    reason: "D1291's kind (NEW-reg-41) for polr (design): near separation (checked: R's fitted probabilities down to 1e-12 or below; a few rows): the maximum is almost flat along a direction; the deviances agree (checked within 1e-7) and the coefficients are other points of it (seed 1351008: probit, a constant x1 dropped, g under contr.sum, 5% apart)",
  },
  {
    fn: "polr",
    when: (c) => c.opts.reltol !== undefined && (() => { const r = nums(rv(c).deviance)[0]!, j = ownFit(c, polrOf)?.deviance; return j !== undefined && r - j > -64 * Number.EPSILON * Math.abs(r); })(),
    reason: "D1285 (NEW-reg-34, r-inaccurate, D0985's kind): with reltol given (1e-10 or 1e-4) R's BFGS stops where the deviance changes by less than reltol relative, short of the maximum (R's deviance not below rStats.js's, checked here; a coefficient 1e-5 off for a change of 4e-9 in the deviance); rStats.js polishes with Newton steps to the score's tolerance",
  },
  {
    fn: "polr",
    when: (c) => stackedSeparated(c) && (() => {
      const r = nums(rv(c).deviance)[0]!, j = ownFit(c, polrOf)?.deviance;
      return j !== undefined && Math.abs(r - j) <= 1e-7 * Math.max(1, Math.abs(r));
    })(),
    reason: "D0104's kind where both fits stop: separated data (checked: the binomial glm of the data stacked over the cuts warns of fitted probabilities 0 or 1; seed 1351015, #568: x1 nonzero (2^-20) on one row only, of the top category, with fractional weights and an offset) has no maximum; the deviances agree (checked within 1e-7) and the coefficient of the separating column is where each optimiser stopped on the flat ridge (1.97e7 against R's 1.79e7)",
  },
  {
    fn: "polr",
    when: (c) => /did not converge/.test(thrownBy(c)) && stackedSeparated(c),
    reason: "D0104's kind: separated data (checked: the binomial glm of the data stacked over the cuts warns of fitted probabilities 0 or 1; R's start, a binomial glm, may warn too, or not: seed 1351011, #429): the likelihood has no maximum; R returns the point where its BFGS stops, rStats.js's Newton steps do not bring the score below its tolerance and it throws \"did not converge\"",
  },
  {
    fn: "polr",
    when: (c) => STARTFAIL.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1287 (NEW-reg-35, r-fails): R's polr finds its start from a binomial glm of a split of the response; where that glm fails (separation, few rows, weights of 0 or 1e8: \"attempt to find suitable starting values failed\", or a start of infinite deviance: \"initial value in 'vmmin' is not finite\") R stops; rStats.js starts from the cumulative proportions (slopes 0) and fits",
  },
  {
    fn: "polr",
    when: (c) => (optNum(c, "maxit") ?? 1) < 1 || !Number.isInteger(optNum(c, "maxit") ?? 1) ? /'maxit' must be a positive integer/.test(thrownBy(c)) : false,
    reason: "D0401's kind (design): maxit below 1 or fractional is an error (as multinom's); R's optim then takes no step and polr returns its start (from its glm) as the fit",
  },
  {
    fn: "multinom",
    when: (c) => ((optNum(c, "maxit") ?? 1) < 1 || !Number.isInteger(optNum(c, "maxit") ?? 1) || (optNum(c, "decay") ?? 0) < 0) && /^'(maxit|decay)' must be/.test(thrownBy(c)),
    reason: "D0401's kind (design): maxit below 1 or fractional, and a negative decay, are errors; nnet's multinom takes them (no step: its start; a negative decay rewards large weights)",
  },
  {
    fn: "multinom",
    when: (c) => (ownFit(c, multinomOf)?.warnings ?? []).some((w) => RANKDEF.test(w)) && ((optNum(c, "decay") ?? 0) > 0 || Math.abs(nums(rv(c).deviance)[0]! - ownFit(c, multinomOf)!.deviance) <= 1e-6 * Math.max(1, nums(rv(c).deviance)[0]!) || multinomRShort(c)),
    reason: "D0741: constant and aliased columns are left out with a warning and NaN coefficients; R keeps every coefficient (here the minimum-norm split of the aliased ones, from its start at 0: the deviance agrees, checked here, or R stopped short). With decay > 0 R's ridge penalty identifies the aliased columns, so its penalized fit is of the larger model",
  },
  {
    fn: "multinom",
    when: (c) => (ownFit(c, multinomOf)?.warnings ?? []).some((w) => /separated data/.test(w)),
    reason: "D0743: separated data (the maximum does not exist): R stops where its optimiser stops; rStats.js reports converged false with the warning \"fitted probabilities numerically 0 or 1 occurred: ...\" (or \"the Newton iterations did not converge\"); the coefficients differ",
  },
  {
    fn: "multinom",
    when: multinomRShort,
    reason: "D0739, D0742: nnet's BFGS stops short of the minimum (its penalized objective, half its deviance, not below rStats.js's: checked here), by about 1e-5 relative at reltol 1e-16, and breaks down for x1 near 1e8, weights of 1e8 or columns times 2^-20; rStats.js iterates Newton steps on centred columns scaled by powers of 2",
  },
  {
    fn: "clm",
    when: (c) => badMaxIter(c) && /'maxIter' must be a non-negative integer/.test(thrownBy(c)),
    reason: "D0401's kind (design): a negative or fractional maxIter is an error (as multinom's maxit); R's clm.control takes it and stops at once (\"iteration limit reached\", or the start)",
  },
  {
    fn: "clm",
    when: (c) => optNum(c, "maxIter") === 0,
    reason: "D1292 (NEW-reg-36, design): maxIter 0 evaluates the model at the start without a step (ClmOptions.maxIter, used to evaluate a fit at given estimates); R's clm takes one Newton step and warns \"iteration limit reached\"",
  },
  {
    fn: "clm",
    when: (c) => (optNum(c, "maxIter") ?? 0) >= 1 && (rWarned(c, /^\((-1|-2|1)\) /) || (ownFit(c, clmOf)?.warnings ?? []).some((w) => /iteration limit reached/.test(w))),
    reason: "D1292 (NEW-reg-37, design): stopped by maxIter before the maximum (R's or rStats.js's fit), the point reached depends on the path of the Newton steps; rStats.js counts R's steps (test/clmIterationLimit134.test.ts agrees with R on a simple model), but with step halving, the start of a scale model or structured thresholds the paths differ (R's step control is not in its documentation)",
  },
  {
    fn: "clm",
    when: (c) => clmRFailed(c, ownFit(c, clmOf), -2 * nums(rv(c).logLik)[0]!),
    reason: "D1285 (NEW-reg-34, r-inaccurate) for clm: R's fit stops with code -1 (\"step factor reduced below minimum\") a little short of the maximum (its -2 logLik not below rStats.js's, checked); rStats.js's converges (code 0)",
  },
  {
    fn: "clm",
    when: (c) => rShort(-2 * nums(rv(c).logLik)[0]!, ownFitClm(c)),
    reason: "D1285 (NEW-reg-34, r-inaccurate, D0985's kind) for clm: R's clm stops short of the maximum (its -2 logLik the larger, checked here): \"step factor reduced below minimum\", \"maximum number of consecutive Newton modifications reached\", or its absolute criterion on separated data whose estimates grow without bound; rStats.js iterates to steps of 1e-10 relative",
  },
  {
    fn: "clm",
    when: (c) => rWarned(c, /^\((1|2|3)\) /) && sameClmMaximum(c, ownFit(c, clmOf), nums(rv(c).logLik)[0]!),
    reason: "D1291 (NEW-reg-38, design): R judges the Hessian singular (code 1) or the model nearly unidentifiable (code 2, \"very large eigenvalue\", or 3, \"large eigenvalue ratio - Rescale variables?\") on the Hessian in its own parameters, which depends on the scale of the columns (x1 times 2^-20: a condition number of 1e8-1e13; x1 near 1e8: seed 1351011, #1729); rStats.js fits and judges on the columns centred and divided by powers of 2, where the Hessian is well conditioned. Checked: rStats.js converged (code 0) to R's log-likelihood (within 1e-8)",
  },
  {
    fn: "clm",
    when: (c) => rWarned(c, /^\((1|-3)\) /) && Math.abs(nums(rv(c).logLik)[0]! - (ownFit(c, clmOf)?.logLik ?? NaN)) <= 1e-8 * Math.max(1, Math.abs(nums(rv(c).logLik)[0]!)),
    reason: "D1291 (NEW-reg-41, design): R's code 1 (\"Hessian is numerically singular: parameters are not uniquely determined\") or -3: the maximum is not a point (separated or nearly aliased data); the log-likelihoods agree (checked here) and the coefficients are other points of the same maximum",
  },
  {
    fn: "clm",
    when: (c) => rWarned(c, /^\((-1|-2|-3)\) /) && (ownFit(c, clmOf)?.convergence.code ?? 0) !== 0,
    reason: "D1291 (NEW-reg-40, design): neither fit converges (R's code -1, -2 or -3 and rStats.js's code not 0, both warn): separated data with weights of 1e8 or few rows whose estimates grow without bound; the points where the two stop differ",
  },
  {
    fn: "clm",
    when: (c) => /^Cannot compute Newton step at iteration \d+/.test(c.r.error ?? "") && ownFit(c, clmOf)?.convergence.code === 1,
    reason: "D1288 (NEW-reg-92, r-fails): R's clm stops with \"Cannot compute Newton step at iteration k\" where its Hessian cannot be factorized (seed 1351016: #2534, x1 near 1e8 with a scale and a nominal part on x2, at iteration 37; #2507, a given start whose linear predictor is near 1e9 under a weight of 1e8, cauchit, at iteration 0); rStats.js regularises the Newton step there (H plus (|its smallest eigenvalue| + 1) I) and returns where it stops with its code 1 warning, the Hessian singular (checked: R's error, rStats.js's code 1)",
  },
  {
    fn: "clm",
    when: (c) => c.opts.start !== undefined && /^Non-finite log-likelihood at starting value/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1279 (NEW-reg-39, r-fails): R's clm stops where its log-likelihood at the given start is not finite (a fitted probability below the double range on x1 near 1e8 or an outlier); rStats.js evaluates the log-probabilities on the log scale and fits",
  },
  {
    fn: "clm",
    when: (c) => c.opts.start === undefined && /^Non-finite log-likelihood at starting value/.test(c.r.error ?? "") && Number.isFinite(ownFit(c, clmOf)?.logLik ?? NaN),
    reason: "D1279 (NEW-reg-39, r-fails) at R's own start: R's clm stops where the log-likelihood at its default start is not finite (seed 1351007: cloglog with a scale formula, an outlier and a weight of 1e8); rStats.js fits (a finite log-likelihood; there with its code 1 warning, the Hessian singular under the weight of 1e8)",
  },
  {
    fn: "polr",
    when: (c) => weightRatio(c) >= 1e6 && (() => {
      const r = nums(rv(c).deviance)[0]!, j = ownFit(c, polrOf)?.deviance;
      return j !== undefined && j - r > 0 && j - r <= 1e-8 * r;
    })(),
    reason: "D1285 (NEW-reg-79, r-inaccurate): R's polr deviance with a weight of 1e8 is off by the heavy row's rounding times 1e8 (seed 1351010, #383: 69 rows, probit, an offset; R reports 1822.1727480659526, its own estimates give 1822.1727550675 in 60 digits and rStats.js's 1822.1727545183, which rStats.js reports: experiments/check1351-p3m-polrdev1.{py,txt}); rStats.js's deviance is the larger by at most 1e-8 relative (checked) though its estimates are the better ones; the cause, rounding times a weight 1e6 or more times the smallest positive one, checked",
  },
  {
    fn: "confint.polr",
    // checked: every limit R leaves NA lies beyond the reach of MASS's default profile, maxsteps (10) steps of
    // del = zmax / 5 standard errors, zmax = qnorm(1 - (1 - level) / 8) (confint's alpha (1 - level) / 4)
    when: (c) => (c.opts.method ?? "profile") === "profile" && (() => {
      const j = jsFields(c), f = ownFit(c, polrOf);
      if (j === undefined || f === undefined) return false;
      const rvals = nums(rv(c).values), jv = nums(j.values), names = j.rows as string[], v = polrVcov(f);
      const level = c.opts.level === undefined ? 0.95 : nums(c.opts.level)[0]!, reach = 2 * qnorm(1 - (1 - level) / 8);
      const na = rvals.map((x, k) => Number.isNaN(x) && Number.isFinite(jv[k]!));
      return rvals.length === jv.length && na.some(Boolean) && na.every((x, k) => {
        if (!x) return true;
        const name = names[Math.floor(k / 2)]!, at = v.rows.indexOf(name);
        return at >= 0 && Math.abs(jv[k]! - f.coefficients[name]!) / Math.sqrt(v.values[at]![at]!) > reach;
      });
    })(),
    reason: "D1534 (r-fails; UNRESOLVED-reg-5 until 1.47.0): an outlier of x1 (near 248) makes x1's profile flat: MASS's default profile of polr reaches only z -0.95 and -1.13 below the estimate in its 10 steps (cases 1501 and 1607, the cutoffs -1.645 and -1.96), so R's lower limit is NA; with maxsteps = 200 it crosses the cutoff at rStats.js's limit (-0.4366 and -0.3989, 11 and 12 standard errors out; experiments/w147/w3/35-polr-profile.R). R's other limits are its spline's (1e-4 to 2e-3 of the width from the exact ones)",
  },
  ...["nominal_test", "scale_test"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^'length = 2' in coercion to 'logical\(1\)'/.test(c.r.error ?? "") && rWarned(c, /^\(-?\d\) [^]*\nIn addition: /) && thrownBy(c) === "",
    reason: "D1288 (NEW-reg-80, r-fails): R's nominal_test and scale_test stop with \"'length = 2' in coercion to 'logical(1)'\" where a fit they make has two convergence messages (checked: R's warning of a code with \"In addition: ...\", e.g. code 2 or 3, \"nearly unidentifiable\", with \"Absolute and relative convergence criteria were met\"): a condition on a vector of length 2 (seed 1351013, #3430: scope x1, ties and an outlier); rStats.js gives the test",
  })),
  {
    fn: "confint.clm",
    when: (c) => (c.opts.method ?? "profile") === "profile" && /^Non-finite log-likelihood at starting value/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1279's kind (NEW-reg-39) (r-fails) for confint.clm: R's profile refits from a start where its log-likelihood is not finite and stops (x1 near 1e8 with an outlier on 14 rows, R's fit not converged, code -1: seed 1351013, #3219); rStats.js profiles on the columns divided by powers of 2",
  },
  {
    fn: "polr",
    when: (c) => c.r.error === undefined && emptyResponseLevel(c) && /^length of 'start' must be/.test(thrownBy(c)),
    reason: "D0979's kind (design): a level of the response whose rows are all dropped (a missing x1 on the only row of y1: seed 1351012, #466) stays a level of R's factor, with a cut-point that has no estimate (R's stays at its start, -11.77); rStats.js's levels are those of the rows used (with levels given, the empty one is an error, D0979), so the given start of R's length is one too long",
  },
  {
    fn: "confint.multinom",
    when: (c) => {
      // separated data that rStats.js does not flag: a variance above 1e6 (a flat direction), R's estimates where its
      // optimiser stopped (seed 1351007: 10 rows, y4 in 6 of them)
      try {
        return multinomVcov(multinom(`y ~ ${rhs(c.input)}`, dataOf(c.input))).vcov.some((r, i) => r[i]! > 1e6);
      } catch {
        return false;
      }
    },
    reason: "D0743's kind (separated data, no maximum) without rStats.js's warning: a coefficient variance above 1e6 (checked); R's limits are where its optimiser stopped",
  },

];

export const PARTS: FuzzPart[] = [
  { name: "polr", fns: ["polr", "summary.polr", "vcov.polr", "anova.polr"], select: () => true },
  { name: "polr2", fns: ["predict.polr", "confint.polr"], select: () => true },
  { name: "clm", fns: ["clm", ...CLM_FOLLOW], select: () => true },
  { name: "multinom", fns: ["multinom", ...MULTINOM_FOLLOW], select: () => true },
];
export const ownerOf = (k: KnownFuzz): string => PARTS.find((p) => p.fns.includes(k.fn))!.name;
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
