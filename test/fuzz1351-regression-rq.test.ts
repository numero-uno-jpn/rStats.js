// rq, rqSummary, rqPredict, rqPredictInterval and rqAnova of /regression on covering arrays of their options and the
// input axes (1.35.1 P3b continued, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-rq.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-rq.json). maxit is rStats.js's own iteration limit; R is called
// without it.
import { describe, expect, it } from "vitest";
import { rq, rqAnova, rqPredict, rqPredictInterval, rqSummary, type RqResult } from "../src/entries/regression.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-rq";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
type Frame = Record<string, (number | string | null)[]>;

const strs = (v: unknown): (string | null)[] => [v].flat().map((x) => (x === "NA" || x === null ? null : String(x)));
const dataOf = (i: In): Frame => {
  const d: Frame = { y: nums(i.y), x1: nums(i.x1), g: strs(i.g) };
  for (const k of ["x3", "w"]) if (i[k] !== undefined) d[k] = nums(i[k]);
  return d;
};
const newdataOf = (v: unknown): Frame => ({ x1: nums((v as In).x1), g: strs((v as In).g) });
const rhs = (i: In): string => (i.x3 === undefined ? "x1 + g" : "x1 + g + x3");
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const fitOf = (i: In): RqResult => {
  const o: Opts = {};
  if (raw.tau !== undefined) o.tau = nums(raw.tau).length === 1 ? nums(raw.tau)[0] : nums(raw.tau);
  if (raw.method !== undefined) o.method = raw.method;
  for (const k of ["maxit", "eps"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
  if (raw.weights !== undefined) o.weights = typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  if (raw.contrasts !== undefined) o.contrasts = { ...(raw.contrasts as object) };
  if (raw.levels !== undefined) o.levels = { g: strs((raw.levels as In).g) as string[] };
  return rq(`y ~ ${rhs(i)}`, dataOf(i), o);
};
const def = (i: In, tau: number | number[] = 0.5): RqResult => rq(`y ~ ${rhs(i)}`, dataOf(i), { tau });

const CALLS: Record<string, FuzzCall> = {
  rq: {
    call: (i) => {
      const f = fitOf(i);
      return { coefficients: Object.values(f.coefficients).flat(), rho: [f.rho].flat(), fitted: [f.fittedValues].flat(2), warnings: f.warnings };
    },
  },
  "summary.rq": {
    call: (i) => {
      const o: Opts = {};
      for (const k of ["se", "covariance", "iid"]) if (raw[k] !== undefined) o[k] = raw[k];
      if (raw.level !== undefined) o.level = nums(raw.level)[0];
      const s = rqSummary(def(i), o);
      const rank = s.se === "rank";
      const values = s.coefficients.flatMap((c) => (rank ? [c.estimate, c.lower!, c.upper!] : [c.estimate, c.stdError, c.statistic, c.pValue]));
      return { values, ...(s.covariance === undefined ? {} : { covariance: s.covariance.flat(2) }), warnings: s.warnings };
    },
  },
  "predict.rq": { call: (i) => { const f = def(i); return { fit: [rqPredict(f, newdataOf(i.newdata))].flat(2), warnings: f.warnings }; } },
  "predict.rq.interval": {
    call: (i) => {
      const o: Opts = {};
      for (const k of ["interval", "type"]) if (raw[k] !== undefined) o[k] = raw[k];
      if (raw.level !== undefined) o.level = nums(raw.level)[0];
      const f = def(i);
      const p = rqPredictInterval(f, newdataOf(i.newdata), o);
      return { fit: [p.fit].flat(2), ...(p.lower === undefined ? {} : { lower: [p.lower].flat(2), upper: [p.upper].flat(2) }), warnings: f.warnings };
    },
  },
  "anova.rq": {
    call: (i) => {
      const form = raw.form as string | undefined;
      const tests = form === "nested" ? [rqAnova(def(i), rq("y ~ x1", dataOf(i)))] : [rqAnova(def(i, [0.25, 0.5, 0.75]), form !== "separate")].flat();
      return { values: tests.flatMap((t) => [t.df, t.dfResidual, t.statistic, t.pValue]), warnings: tests[0]!.warnings };
    },
  },
};
// (R's column names of the summary and anova tables are recorded for reading, and the follow-up functions' rho of
// their fit for the known differences; the values are compared)
const withoutColumns = (c: FuzzCase): FuzzCase["r"] => {
  const v = c.r.value as Fields | undefined;
  if (v === undefined || (v.columns === undefined && (c.fn === "rq" || v.rho === undefined))) return c.r;
  const { columns: _columns, rho, ...rest } = v;
  void _columns;
  return { ...c.r, value: c.fn === "rq" ? { ...rest, rho } : rest };
};
// R reports an unbounded rank interval as -+.Machine$double.xmax, rStats.js as -+Infinity (RqCoefficientSummary.lower;
// NEW-reg-32 for the database): R's are read as infinities
const DBL_MAX = "1.7976931348623157e+308";
const unbounded = (r: FuzzCase["r"]): FuzzCase["r"] => {
  const v = r.value as Fields | undefined;
  if (v?.values === undefined) return r;
  const values = [v.values].flat().map((x) => (x === DBL_MAX ? "Inf" : x === `-${DBL_MAX}` ? "-Inf" : x));
  return { ...r, value: { ...v, values } };
};
for (const fn of Object.keys(CALLS)) {
  CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; const r = withoutColumns(c); return fn === "summary.rq" ? unbounded(r) : r; } };
}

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
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const NONUNIQUE = "Solution may be nonunique";
/** rStats.js's fit of a case (the case's own for rq, the default fit for the follow-up functions) */
function fitOfCase(c: FuzzCase): RqResult | undefined {
  raw = c.opts;
  try {
    return c.fn === "rq" ? fitOf(c.input) : def(c.input, c.fn === "anova.rq" && raw.form !== "nested" ? [0.25, 0.5, 0.75] : 0.5);
  } catch {
    return undefined;
  }
}
/**
 * rStats.js's objective at its fit equals R's (relative 1e-9, or within the rounding of the residuals: 64 n eps max|y|,
 * as on a response far from 0, 1e8 + y): another point of the same minimum
 */
function sameRho(c: FuzzCase): boolean {
  const f = fitOfCase(c), r = nums(rv(c).rho);
  if (f === undefined || r.length === 0) return false;
  // (the nested anova's record has the rho of both fits, the full one's first)
  let j = [f.rho].flat();
  if (c.fn === "anova.rq" && raw.form === "nested") {
    try { j = [...j, ...[rq("y ~ x1", dataOf(c.input)).rho].flat()]; } catch { return false; }
  }
  const rounding = 64 * f.model.y.length * Number.EPSILON * f.model.y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return j.length === r.length && j.every((v, k) => Math.abs(v - r[k]!) <= Math.max(1e-9 * Math.max(Math.abs(v), Math.abs(r[k]!)), rounding));
}
const nonunique = (c: FuzzCase): boolean => c.r.warnings.includes(NONUNIQUE) || fitOfCase(c)?.warnings.includes(NONUNIQUE) === true;
/** R's rho with weights is the unweighted sum of the check losses at its solution (checked from rStats.js's coefficients) */
function unweightedRho(c: FuzzCase): boolean {
  const f = fitOfCase(c);
  if (f === undefined || raw.weights === undefined) return false;
  const taus = f.model.tau, r = nums(rv(c).rho);
  // every row of the model frame, those of weight 0 included (R's residuals keep them)
  const res = taus.length === 1 ? [f.residuals as number[]] : (f.residuals as number[][]);
  return taus.every((tau, k) => {
    let sum = 0;
    for (const u of res[k]!) sum += u * (tau - (u < 0 ? 1 : 0));
    return Math.abs(sum - r[k]!) <= 1e-9 * Math.max(Math.abs(sum), Math.abs(r[k]!));
  });
}

const FIS = /^\d+ non-positive fis$/;
/** The case agrees with R but for the count of "n non-positive fis" (the values and the other warnings agree) */
function onlyFisCount(c: FuzzCase): boolean {
  const r = CALLS[c.fn]!.prepareR!(c);
  if (r.error !== undefined) return false;
  const strip = (w: unknown): string[] => (w as string[]).filter((m) => !FIS.test(m));
  return compareCall({ ...r, warnings: strip(r.warnings) }, () => {
    const out = CALLS[c.fn]!.call(c.input, {});
    return { ...out, warnings: strip(out.warnings) };
  }).length === 0;
}

const FOLLOW = ["summary.rq", "predict.rq", "predict.rq.interval", "anova.rq"] as const;
const KNOWN: KnownFuzz[] = [
  ...(["rq", ...FOLLOW] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => nonunique(c) && sameRho(c),
    reason: "D1295 (NEW-reg-28, design): the solution set of the linear program is not a point (ties, few rows); R warns \"Solution may be nonunique\" and returns a vertex, rStats.js another point of the same minimum (its objective equal to R's, checked here) and warns only where it detects the degeneracy itself; the coefficients and what follows from them (the summary's intervals, the predictions, the Wald tests) differ",
  })),
  {
    fn: "rq",
    when: (c) => raw.weights !== undefined && unweightedRho(c),
    reason: "D1296 (NEW-reg-29, r-inaccurate): with weights R's rq reports rho as the unweighted sum of the check losses at its solution (checked here), not the weighted objective it minimises (?rq: \"the value(s) of objective function at the solution\"); rStats.js reports the weighted objective.",
  },
  ...(["rq", "predict.rq.interval"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "scaleTiny") && nums(rv(c).rho)[0]! > [fitOfCase(c)?.rho ?? Number.NaN].flat()[0]!,
    reason: "D1279 (NEW-reg-20, r-inaccurate, D0684's kind): data near 1e-300: R's rq stops short of the minimum (its rho the larger, checked here), so that its fit and what follows from it differ (rStats.js's point may be flagged nonunique where R's is not)",
  })),
  {
    fn: "rq",
    when: (c) => raw.maxit !== undefined && /did not converge within maxit/.test(thrownBy(c)),
    reason: "D0401 (NEW-reg-23, design): maxit is rStats.js's own limit of its iterations (R's fitting functions take none); the interior-point method \"fn\" needs more than 2",
  },
  {
    fn: "rq",
    when: (c) => /^tau must contain values strictly between 0 and 1/.test(thrownBy(c)) && nums(raw.tau).some((t) => !(t > 0 && t < 1)),
    reason: "D0401's kind (design): a tau outside (0, 1) is an error; R's rq fits tau 0 (the lower envelope of the data) and, for a tau outside [0, 1], solves the whole quantile process (?rq), which rStats.js does not offer",
  },
  {
    fn: "rq",
    when: (c) => /^maxit must be a positive integer/.test(thrownBy(c)) && !(Number.isInteger(nums(raw.maxit)[0]) && nums(raw.maxit)[0]! >= 1),
    reason: "D0401 (NEW-reg-23, design, D0401's kind): maxit is rStats.js's own limit of its iterations (R's fitting functions take none, so R is called without it); a maxit below 1 or not whole is an error",
  },
  {
    fn: "rq",
    when: (c) => c.r.error === "Singular design matrix" && has(c, "weightsExtreme") && thrownBy(c) === "",
    reason: "D1297 (NEW-reg-30, r-fails): with a weight 1e8 times the others R's simplex judges the weighted design singular (qr's rank of the weighted columns under its relative tolerance 1e-7: 3 of 4 columns in experiments/check1351-p3b-rqprobe1.txt) and stops (\"Singular design matrix\"); the design is of full rank and rStats.js fits",
  },
  {
    fn: "rq",
    when: (c) => /^unused argument \(eps = /.test(c.r.error ?? "") && (raw.method === undefined || raw.method === "br"),
    reason: "D1298 (NEW-reg-24, design): eps is taken by both methods (the simplex \"br\" does not use it); R's rq.fit.br refuses it (\"unused argument (eps = ...)\")",
  },
  {
    fn: "rq",
    when: (c) => /singular design matrix/.test(thrownBy(c)) && (has(c, "singular") || has(c, "constant") || has(c, "smallN") || c.r.warnings.some((w) => /possibly singular design/.test(w))),
    reason: "D0401 (NEW-reg-25, design, D0401's kind): a singular design (aliased columns, fewer rows of positive weight than columns) is an error; R's \"fn\" warns \"possibly singular design\" and returns a point of no meaning, its \"br\" a vertex",
  },
  ...(["predict.rq.interval", "anova.rq"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /singular covariance matrix/.test(thrownBy(c)) && (has(c, "smallN") || has(c, "constant") || c.r.warnings.some((w) => /non-positive fis/.test(w))),
    reason: "D0401 (NEW-reg-26, design, D0401's kind): a singular nid covariance (few rows, or local sparsities that are not positive: R's \"non-positive fis\") is an error; R returns standard errors and intervals from it (NaN or of no meaning)",
  })),
  ...(["summary.rq", "predict.rq.interval"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^singular matrix in 'backsolve'/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1297 (NEW-reg-27, r-fails): R's nid or direct interval stops on \"singular matrix in 'backsolve'\" (a constant or tied response with few rows); rStats.js returns",
  })),
  {
    fn: "summary.rq",
    when: (c) => /^NA\/NaN\/Inf in foreign function call/.test(c.r.error ?? "") && has(c, "constant") && has(c, "smallN") && thrownBy(c) === "",
    reason: "D1297 (NEW-reg-33, r-fails): the rank intervals of a constant response with few rows (an exact fit, one residual degree of freedom): R stops (\"NA/NaN/Inf in foreign function call (arg 23)\", after \"NaNs produced\"); rStats.js returns them (unbounded at the levels whose critical value the rank statistic cannot reach)",
  },
  // (UNRESOLVED-reg-2 until 1.47.0: its two cases settled by the two entries below; experiments/w147/w3/log.md, batch 4)
  {
    fn: "summary.rq",
    when: (c) => {
      const f = fitOfCase(c);
      if (f === undefined || f.model.y.length - f.model.columnNames.length > 1 || !has(c, "offset") || nums(raw.level)[0] !== 0.5) return false;
      // every interval R's or, where R's is the estimate alone, rStats.js's with the estimate as one endpoint
      const r = nums(rv(c).values);
      let s;
      try { s = rqSummary(f, { se: "rank", level: 0.5 }); } catch { return false; }
      const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(Math.abs(a), Math.abs(b), 1e-300);
      return s.coefficients.every((co, j) => {
        const [est, lo, hi] = [r[3 * j]!, r[3 * j + 1]!, r[3 * j + 2]!];
        if (near(co.lower!, lo) && near(co.upper!, hi)) return true;
        return near(lo, est) && near(hi, est) && (near(co.lower!, est) || near(co.upper!, est));
      });
    },
    reason: "D1552 (r-inaccurate): the rank intervals at level 0.5 with one residual degree of freedom, y near 95.367 with differences of 1e-6 and x1 near 1e-5 (#122): R's interval of x1 is the estimate alone (0.2585), on the same data shifted by 95.367431640625 and x1 times 2^17 (exact) R's is [0.2585, 0.4709], rStats.js's at both scales (experiments/w147/w3/43-rq-rank-onedf.R; on designed data with one residual df the two agree at every level). Checked: each interval R's, or where R's is the estimate alone rStats.js's with the estimate as one endpoint",
  },
  {
    fn: "summary.rq",
    when: (c) => {
      if (!/^rank inversion: no feasible restricted basis at the estimate$/.test(thrownBy(c)) || !has(c, "constant")) return false;
      const r = nums(rv(c).values);
      // R's intervals: the estimates alone
      return r.length % 3 === 0 && r.every((v, i) => v === r[i - (i % 3)]);
    },
    reason: "D1553 (unsupported): the rank intervals of a constant response fitted exactly by every row, with one residual degree of freedom, at level 0.5 (#160): rStats.js stops (\"rank inversion: no feasible restricted basis at the estimate\": a degenerate vertex whose rows stay fitted exactly as the coefficient moves); R gives the estimates as both endpoints (checked; at higher levels both give unbounded intervals)",
  },
  {
    fn: "summary.rq",
    when: onlyFisCount,
    reason: "D0999: the count in \"n non-positive fis\" differs from R's by the rows at which both refits (tau -+ h) pass through the same point (a difference of 0 in exact arithmetic, R counts it or not by the sign of its rounding: 1.3e-15 in experiments/check1351-p3b-rqprobe2.txt); the values agree (checked here)",
  },
  {
    fn: "predict.rq.interval",
    when: (c) => /^not run: R's predict.rq crashes/.test(c.r.error ?? "") && raw.type === "percentile" && (raw.interval === undefined || raw.interval === "none"),
    reason: "D1297 (NEW-reg-31, r-fails): R's predict.rq crashes R (a segmentation fault) with type \"percentile\" and no interval (experiments/check1351-p3b-log.md section 5), so the case is not run in R; rStats.js returns the point predictions",
  },
];

describe("rq and its follow-up functions on covering arrays against R (fuzz1351-regression-rq)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
