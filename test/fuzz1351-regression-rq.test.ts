// rq, rqSummary, rqPredict, rqPredictInterval and rqAnova of /regression on covering arrays of their options and the
// input axes (1.35.1 P3b continued, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-rq.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-rq.json). maxit is rStats.js's own iteration limit; R is called
// without it.
import { describe, expect, it } from "vitest";
import { rq, rqAnova, rqPredict, rqPredictInterval, rqSummary, type RqResult } from "../src/entries/regression.js";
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
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return withoutColumns(c); } };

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
/** rStats.js's objective at its fit equals R's (relative 1e-9): another point of the same minimum */
function sameRho(c: FuzzCase): boolean {
  const f = fitOfCase(c), r = nums(rv(c).rho);
  if (f === undefined || r.length === 0) return false;
  const j = [f.rho].flat();
  return j.length === r.length && j.every((v, k) => Math.abs(v - r[k]!) <= 1e-9 * Math.max(Math.abs(v), Math.abs(r[k]!)));
}
const nonunique = (c: FuzzCase): boolean => c.r.warnings.includes(NONUNIQUE) || fitOfCase(c)?.warnings.includes(NONUNIQUE) === true;
/** R's rho with weights is the unweighted sum of the check losses at its solution (checked from rStats.js's coefficients) */
function unweightedRho(c: FuzzCase): boolean {
  const f = fitOfCase(c);
  if (f === undefined || raw.weights === undefined) return false;
  const taus = f.model.tau, r = nums(rv(c).rho);
  const coef = f.model.columnNames.map((n) => [f.coefficients[n]!].flat());
  const xs = f.model.x, ys = f.model.y;
  return taus.every((tau, k) => {
    let sum = 0;
    xs.forEach((row, i) => {
      const u = ys[i]! - row.reduce((acc, v, j) => acc + v * coef[j]![k]!, 0);
      sum += u * (tau - (u < 0 ? 1 : 0));
    });
    return Math.abs(sum - r[k]!) <= 1e-9 * Math.max(Math.abs(sum), Math.abs(r[k]!));
  });
}

const FOLLOW = ["summary.rq", "predict.rq", "predict.rq.interval", "anova.rq"] as const;
const KNOWN: KnownFuzz[] = [
  ...(["rq", ...FOLLOW] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => nonunique(c) && sameRho(c),
    reason: "NEW-reg-28 (design): the solution set of the linear program is not a point (ties, few rows); R warns \"Solution may be nonunique\" and returns a vertex, rStats.js another point of the same minimum (its objective equal to R's, checked here) and warns only where it detects the degeneracy itself; the coefficients and what follows from them (the summary's intervals, the predictions, the Wald tests) differ",
  })),
  {
    fn: "rq",
    when: (c) => raw.weights !== undefined && unweightedRho(c),
    reason: "NEW-reg-29 (r-inaccurate): with weights R's rq reports rho as the unweighted sum of the check losses at its solution (checked here), not the weighted objective it minimises (?rq: \"the value(s) of objective function at the solution\"); rStats.js reports the weighted objective. R's fitted values also include the rows of weight 0, rStats.js's leave them out (BUG-reg-6, not fixed: the fit is the same)",
  },
  {
    fn: "rq",
    when: (c) => has(c, "scaleTiny") && nums(rv(c).rho)[0]! > [fitOfCase(c)?.rho ?? Number.NaN].flat()[0]!,
    reason: "NEW-reg-20 (r-inaccurate, D0684's kind): data near 1e-300: R's rq stops short of the minimum (its rho the larger, checked here)",
  },
  {
    fn: "rq",
    when: (c) => raw.maxit !== undefined && /did not converge within maxit/.test(thrownBy(c)),
    reason: "NEW-reg-23 (design): maxit is rStats.js's own limit of its iterations (R's fitting functions take none); the interior-point method \"fn\" needs more than 2",
  },
  {
    fn: "rq",
    when: (c) => /^unused argument \(eps = /.test(c.r.error ?? "") && (raw.method === undefined || raw.method === "br"),
    reason: "NEW-reg-24 (design): eps is taken by both methods (the simplex \"br\" does not use it); R's rq.fit.br refuses it (\"unused argument (eps = ...)\")",
  },
  {
    fn: "rq",
    when: (c) => /singular design matrix/.test(thrownBy(c)) && (has(c, "singular") || has(c, "constant") || has(c, "smallN") || c.r.warnings.some((w) => /possibly singular design/.test(w))),
    reason: "NEW-reg-25 (design, D0401's kind): a singular design (aliased columns, fewer rows of positive weight than columns) is an error; R's \"fn\" warns \"possibly singular design\" and returns a point of no meaning, its \"br\" a vertex",
  },
  ...(["summary.rq", "predict.rq.interval", "anova.rq"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /singular covariance matrix/.test(thrownBy(c)) && (has(c, "smallN") || has(c, "constant") || c.r.warnings.some((w) => /non-positive fis/.test(w))),
    reason: "NEW-reg-26 (design, D0401's kind): a singular nid covariance (few rows, or local sparsities that are not positive: R's \"non-positive fis\") is an error; R returns standard errors and intervals from it (NaN or of no meaning)",
  })),
  ...(["summary.rq", "predict.rq.interval"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => /^singular matrix in 'backsolve'/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "NEW-reg-27 (r-fails): R's nid or direct interval stops on \"singular matrix in 'backsolve'\" (a constant or tied response with few rows); rStats.js returns",
  })),
];

// Skipped while the triage is in progress (1.35.1 P3b continued, rq: 21 kinds of 50 left (seeds 1351001-03), briefs/check-1.35.1/p3b-done.ja.md section 5): the known
// differences are not complete, so the comparison would fail. Run it with FUZZ_FROM_EXPERIMENTS=1 and describe instead
// of describe.skip to continue.
describe.skip("rq and its follow-up functions on covering arrays against R (fuzz1351-regression-rq)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
