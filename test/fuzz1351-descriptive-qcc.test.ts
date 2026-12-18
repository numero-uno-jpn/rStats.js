// qcc's charts and tools on covering arrays of their options and of the input axes (1.35.1 P3,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-descriptive-qcc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-descriptive-qcc.json): qcc, shewhartRules, cusum, ewma, ewmaSmooth, ocCurves,
// processCapability, mqcc, qccOverdispersionTest, paretoChart, qccGroups. The comparison is the area's (each number
// within 1e-6 of max(1, |R's value|)), as test/qcc.test.ts on fixed data; qcc's warnings are not compared here.
import { describe, expect, it } from "vitest";
import { cusum, ewma, ewmaSmooth, qcc, shewhartRules, type QccData } from "../src/descriptive/qcc.js";
import { mqcc, ocCurves, paretoChart, processCapability, qccGroups, qccOverdispersionTest } from "../src/descriptive/qccTools.js";
import { camelOptions, checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-descriptive-qcc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const num1 = (v: unknown): number => nums(v)[0]!;
/** A recorded matrix ({ m, nrow }, by rows) or vector as qcc's data: NA as null */
const dataOf = (d: Any): QccData =>
  d !== null && typeof d === "object" && !Array.isArray(d) && "nrow" in d
    ? (rows(d.m, d.nrow).map((r) => r.map((v) => (Number.isNaN(v) ? null : v))) as never)
    : (nums(d).map((v) => (Number.isNaN(v) ? null : v)) as never);
const matOf = (d: Any): number[][] => rows(d.m, d.nrow);
/** A number or a vector of numbers (one value as a number) */
const numOrVec = (v: unknown): number | number[] => (nums(v).length === 1 ? num1(v) : nums(v));
const strOrNum = (v: unknown): number | string => (typeof v === "string" && !/^-?[0-9.]/.test(v) ? v : num1(v));
/**
 * R's record with NA left out of the lists of points out of control: an NA statistic is in none of rStats.js's lists
 * (qcc puts NA into them; src/descriptive/qcc.ts shewhartRules)
 */
const dropNa = (c: FuzzCase): Any => {
  const v = c.r.value as Record<string, unknown> | undefined;
  if (v === undefined) return c.r;
  const out: Record<string, unknown> = { ...v };
  for (const k of ["beyond", "runs", "beyond_pred"]) if (out[k] !== undefined) out[k] = [out[k]].flat().filter((x) => x !== "NA");
  return { ...c.r, value: out };
};
const call = (f: (i: Any, o: Any) => Fields): FuzzCall => ({ call: f, options: { warnings: false }, keepStrings: true, prepareR: dropNa });

/** The options of qcc, cusum and ewma that they share */
function chartOptions(o: Any): Any {
  const out: Any = {};
  if (o.type !== undefined) out.type = o.type;
  if (o.sizes !== undefined) out.sizes = numOrVec(o.sizes);
  if (o.center !== undefined) out.center = num1(o.center);
  if (o.stdDev !== undefined) out.stdDev = strOrNum(o.stdDev);
  if (o.newdata !== undefined) out.newdata = dataOf(o.newdata);
  if (o.newsizes !== undefined) out.newsizes = numOrVec(o.newsizes);
  return out;
}
/** The columns of a matrix (rows of rows) in R's order (column by column) */
const byColumn = (m: number[][]): number[] => (m.length === 0 ? [] : m[0]!.flatMap((_, j) => m.map((r) => r[j]!)));

const CALLS: Record<string, FuzzCall> = {
  qcc: {
    ...call((i, o) => {
      const opts: Any = chartOptions(o);
      if (o.limits !== undefined) opts.limits = nums(o.limits);
      if (o.labels !== undefined) opts.labels = [o.labels].flat().map(String);
      if (o.newlabels !== undefined) opts.newlabels = [o.newlabels].flat().map(String);
      for (const k of ["nsigmas", "confidenceLevel", "runLength", "k"]) if (o[k] !== undefined) opts[k] = num1(o[k]);
      // the arrays' invalid levels as qcc reads them, so that the rest of the chart is still compared (the errors of
      // rStats.js there: test/check1351Fixes-p3a.test.ts): a run length that is not a positive integer is left out and
      // the runs not compared (NEW-qcc-1); a confidence level outside (0, 1) is not used with limits given, and above 1
      // it is qcc's number of sigmas (NEW-qcc-2; below 0 both stop where it is used)
      if (opts.runLength !== undefined && notPositiveInteger(opts.runLength)) delete opts.runLength;
      if (opts.confidenceLevel !== undefined && !(opts.confidenceLevel > 0 && opts.confidenceLevel < 1)) {
        if (opts.limits !== undefined) delete opts.confidenceLevel;
        else if (opts.confidenceLevel > 1) {
          opts.nsigmas = opts.confidenceLevel;
          delete opts.confidenceLevel;
        }
      }
      // qcc passes nsigmas to its limits functions as their conf, which below 1 is a confidence level (NEW-qcc-4)
      if (opts.confidenceLevel === undefined && opts.limits === undefined && opts.nsigmas > 0 && opts.nsigmas < 1) {
        opts.confidenceLevel = opts.nsigmas;
        delete opts.nsigmas;
      }
      const q = qcc(dataOf(i.data), opts);
      return {
        statistics: q.statistics, sizes: q.sizes, center: [q.center].flat(), "std.dev": [q.stdDev].flat(), lcl: q.limits.lcl, ucl: q.limits.ucl,
        beyond: q.violations.beyondLimits, runs: q.violations.violatingRuns, newstats: q.newstatistics,
      };
    }),
    options: (c) => ({ warnings: false, ...(badRunLength(c) ? { skip: ["runs"] } : {}) }),
  },
  // (a run length that is not a positive integer: left out, the runs not compared, NEW-qcc-1)
  "shewhart.rules": {
    ...call((i, o) => {
      const rl = o.runLength === undefined ? undefined : num1(o.runLength);
      const v = shewhartRules(nums(i.statistics), num1(i.center), { lcl: nums(i.lcl), ucl: nums(i.ucl) }, rl === undefined || notPositiveInteger(rl) ? {} : { runLength: rl });
      return { beyond: v.beyondLimits, runs: v.violatingRuns };
    }),
    options: (c) => ({ warnings: false, ...(badRunLength(c) ? { skip: ["runs"] } : {}) }),
  },
  cusum: call((i, o) => {
    const opts: Any = chartOptions(o);
    for (const k of ["headStart", "decisionInterval", "seShift"]) if (o[k] !== undefined) opts[k] = num1(o[k]);
    const q = cusum(dataOf(i.data), opts);
    return { statistics: q.statistics, center: [q.center], "std.dev": [q.stdDev], pos: q.pos, neg: q.neg, lower: q.violations.lower, upper: q.violations.upper };
  }),
  ewma: call((i, o) => {
    const opts: Any = chartOptions(o);
    for (const k of ["lambda", "nsigmas"]) if (o[k] !== undefined) opts[k] = num1(o[k]);
    const q = ewma(dataOf(i.data), opts);
    return { statistics: q.statistics, center: [q.center], "std.dev": [q.stdDev], y: q.y, sigma: q.sigma, lcl: q.limits.lcl, ucl: q.limits.ucl, violations: q.violations };
  }),
  ewmaSmooth: call((i, o) => {
    const s = ewmaSmooth(nums(i.x), nums(i.y), { ...(o.lambda === undefined ? {} : { lambda: num1(o.lambda) }), ...(o.start === undefined ? {} : { start: num1(o.start) }) });
    return { x: s.x, y: s.y };
  }),
  "oc.curves": call((i, o) => {
    const chart = qcc(dataOf(i.data), { type: i.type, ...(i.sizes === undefined || i.sizes === null ? {} : { sizes: num1(i.sizes) }) });
    const b = ocCurves(chart, { ...(o.n === undefined ? {} : { n: nums(o.n) }), ...(o.c === undefined ? {} : { c: nums(o.c) }), ...(o.nsigmas === undefined ? {} : { nsigmas: num1(o.nsigmas) }) });
    const m = b.beta as number[] | number[][];
    return Array.isArray(m[0]) ? { beta: byColumn(m as number[][]), dim: [m.length, (m[0] as number[]).length] } : { beta: m as number[], dim: [m.length] };
  }),
  "process.capability": call((i, o) => {
    const chart = qcc(dataOf(i.data), { type: i.type });
    const opts: Any = {};
    for (const k of ["target", "stdDev", "nsigmas", "confidenceLevel"]) if (o[k] !== undefined) opts[k] = num1(o[k]);
    const p = processCapability(chart, nums(i.spec), opts);
    return { nobs: [p.nobs], center: [p.center], "std.dev": [p.stdDev], target: [p.target], indices: [...p.indices.value, ...p.indices.lower, ...p.indices.upper], exp: p.exp, obs: p.obs };
  }),
  mqcc: call((i, o) => {
    const data = Array.isArray(i.data) ? (i.data as Any[]).map(matOf) : matOf(i.data);
    const opts: Any = {};
    if (o.type !== undefined) opts.type = o.type;
    if (o.center !== undefined) opts.center = nums(o.center);
    if (o.cov !== undefined) opts.cov = matOf(o.cov);
    if (o.predLimits !== undefined) opts.predLimits = o.predLimits === true;
    if (o.newdata !== undefined) opts.newdata = Array.isArray(o.newdata) ? (o.newdata as Any[]).map(matOf) : matOf(o.newdata);
    if (o.confidenceLevel !== undefined) opts.confidenceLevel = num1(o.confidenceLevel);
    const q = mqcc(data as never, opts);
    const pred = opts.predLimits === true && q.predLimits !== null ? [q.predLimits.lcl, q.predLimits.ucl] : [];
    return {
      statistics: q.statistics, center: q.center, cov: q.cov.flat(), limits: [q.limits.lcl, q.limits.ucl], pred,
      beyond: q.violations.beyondLimits, beyond_pred: (q.violations as Any).beyondPredLimits ?? [], newstats: q.newstatistics,
    };
  }),
  "qcc.overdispersion.test": {
    ...call((i, o) => {
      const t = qccOverdispersionTest(nums(i.x), { ...(o.size === undefined ? {} : { size: numOrVec(o.size) }), ...(o.type === undefined ? {} : { type: o.type }) });
      return { v: [t.ratio, t.statistic, Number(t.pValue.toPrecision(5))] };
    }),
    // qcc rounds the p-value to 5 significant digits (test/qcc.test.ts)
    options: { warnings: false, fieldTol: { v: 1e-9 } },
  },
  "pareto.chart": call((i) => {
    const x = nums(i.x);
    const names = [i.names].flat().map(String);
    const p = paretoChart(Object.fromEntries(names.map((n, k) => [n, x[k]!])));
    return { names: p.names, table: [...p.frequency, ...p.cumFrequency, ...p.percentage, ...p.cumPercentage] };
  }),
  "qcc.groups": call((i) => {
    const g = qccGroups(nums(i.data), nums(i.sample));
    return { rows: g.names, m: g.groups.flat(), dim: [g.groups.length, g.groups[0]?.length ?? 0] };
  }),
};

// ---- the known differences (1.35.1 P3e, experiments/check1351-p3a-log.md section 11; R's behaviour on the arrays'
// levels: experiments/check1351-p3e-qcc-probe1.{R,txt}). The arrays draw most options from invalid levels (sizes 0
// or below, a run length of 0.5, nsigmas 0, a confidence level of 1.5, k = 0.3); where qcc's reading of such a level
// is known the call above passes it as qcc reads it, so that the rest is still compared (NEW-qcc-1, -2, -4).
const has = (c: FuzzCase, k: string): boolean => c.opts[k] !== undefined;
const optNums = (c: FuzzCase, k: string): number[] => (has(c, k) ? nums(c.opts[k]) : []);
const notPositiveInteger = (v: number): boolean => !(Number.isInteger(v) && v >= 1);
const chartType = (c: FuzzCase): string => (c.opts.type as string | undefined) ?? "xbar";
const hasNa = (v: unknown): boolean => JSON.stringify(v).includes("\"NA\"");
const isMatrixData = (c: FuzzCase): boolean => {
  const d = c.input.data as Any;
  return d !== null && typeof d === "object" && !Array.isArray(d) && "nrow" in d;
};
const emptyRow = (c: FuzzCase): boolean => isMatrixData(c) && rows((c.input.data as Any).m, (c.input.data as Any).nrow).some((r) => r.every(Number.isNaN));
const dataValues = (c: FuzzCase): number[] => (isMatrixData(c) ? nums((c.input.data as Any).m) : nums(c.input.data)).filter((v) => !Number.isNaN(v));
/** A run length that is not a positive integer (qcc.options' run.length) */
const badRunLength = (c: FuzzCase): boolean => has(c, "run.length") && notPositiveInteger(num1(c.opts["run.length"]));
/** A confidence level outside (0, 1) */
const badConf = (c: FuzzCase): boolean => has(c, "confidence.level") && !(num1(c.opts["confidence.level"]) > 0 && num1(c.opts["confidence.level"]) < 1);
/** qcc: sizes (or newsizes) that are not positive, or for the p and np charts not counts of at least 1 */
const badSizes = (c: FuzzCase): boolean => ["sizes", "newsizes"].some((k) => optNums(c, k).some((v) => !(v > 0) || (["p", "np"].includes(chartType(c)) && notPositiveInteger(v))));
/** cusum and ewma: sizes or newsizes that are not positive integers */
const badGroupSizes = (c: FuzzCase): boolean => ["sizes", "newsizes"].some((k) => optNums(c, k).some(notPositiveInteger));
/** Sizes given with the groups of a matrix */
const matrixSizes = (c: FuzzCase): boolean => isMatrixData(c) && (has(c, "sizes") || has(c, "newsizes"));
/** cusum and ewma: sizes other than 1 with one value per group and sigma estimated (not a number) */
const vectorSizes = (c: FuzzCase): boolean => !isMatrixData(c) && optNums(c, "sizes").some((v) => v !== 1) && Number.isNaN(num1(c.opts["std.dev"] ?? "NaN"));
/** cusum and ewma: a std.dev below 0 or nsigmas of 0 or below */
const badChartScale = (c: FuzzCase): boolean => num1(c.opts["std.dev"] ?? "1") < 0 || num1(c.opts.nsigmas ?? "1") <= 0;
/** R's statistics all missing, or its std.dev missing with a missing value in the data (cusum) */
const rMissing = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  return v !== undefined && ([v.statistics].flat().every((x: string) => x === "NA" || x === "NaN") || ([v["std.dev"]].flat()[0] === "NA" && hasNa(c.input.data)));
};
/** A k of the moving ranges (xbar.one with MR) other than 2 */
const givenK = (c: FuzzCase): boolean => chartType(c) === "xbar.one" && (c.opts["std.dev"] ?? "MR") === "MR" && has(c, "k") && num1(c.opts.k) !== 2;
const badCapability = (c: FuzzCase): boolean => (has(c, "std.dev") && !(num1(c.opts["std.dev"]) >= 0)) || (has(c, "nsigmas") && !(num1(c.opts.nsigmas) > 0));
const sd0 = (c: FuzzCase): boolean => c.r.value !== undefined && num1((c.r.value as Any)["std.dev"]) === 0;
const equalHuge = (c: FuzzCase): boolean => {
  const v = dataValues(c);
  return v.length > 1 && v.every((x) => x === v[0]) && Math.abs(v[0]!) > 1e200;
};
const rNonFinite = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  return v !== undefined && [v.statistics, v.cov].some((x: unknown) => [x].flat().some((y) => ["NA", "NaN", "Inf", "-Inf"].includes(y as string)));
};
/** The LCL of a discrete chart of an oc.curves case on the count scale, when it is positive and not an integer */
const fractionalLcl = (c: FuzzCase): boolean => {
  const t = c.input.type as string;
  if (!["p", "np", "c", "u"].includes(t)) return false;
  try {
    const q = qcc(dataOf(c.input.data), { type: t as never, ...(c.input.sizes == null ? {} : { sizes: num1(c.input.sizes) }) });
    const l = q.limits.lcl[0]! * (t === "p" || t === "u" ? num1(c.input.sizes) : 1);
    return l > 0 && !Number.isInteger(l);
  } catch {
    return false;
  }
};

// (NEW-qcc-1, -2 and -4 are read as qcc reads them in the calls above; their reasons here for the cases left)
const RUN_LENGTH = "D0401 (NEW-qcc-1, D0401's kind): a run length (qcc.options' run.length) that is not a positive integer is an error; qcc reports the run's points shifted by the fraction (run.length 2.5 gives the point 4.5), none for 0, and points before the run for a negative one; shewhart.rules stops on NA limits with such a run length";
const CONF = "D1180 (NEW-qcc-2, D0401's kind): a confidence level outside (0, 1) is an error (qcc's help: between 0 and 1); qcc stops below 0 and takes one above 1 as a number of sigmas (its limits functions' conf; not so for the np chart), also when limits are given and the level is not used";
// (NEW-qcc-3, sizes given with a matrix, was a difference until 1.35.1 P3n: rStats.js now uses them as qcc does, the
// owner's decision of 2026-12-05, experiments/check1351-p3n-qcc-sizes1.txt; test/check1351Fixes-p3n.test.ts)
const MATRIX_SIZES_BAD = "D1181 (NEW-qcc-5, R's value has no meaning): sizes or newsizes given with a matrix (xbar, R, S, cusum, ewma) below 2 or not integers: qcc's d2, d3 and c4 at them (NA, or the table's value at the integer part: sigma 0 for sizes 3.2), where rStats.js stops (\"sizes must be positive integers\", or \"group sizes must be larger than one\" for sizes 1 where sigma is estimated)";
const QTUKEY = "D0211 and D0779: the R chart's probability limits at large sizes (about 40 and more, given with a matrix): R's qtukey fails (\"convergence failed in 'qtukey'\", the limit NaN)";
const OVERFLOW = "D0305's kind (r-fails): data near 1e294 and above, where qcc's standard deviations overflow (RMSDF at sizes above 25, UWAVE-SD, the sums of squares) to Inf, and the statistics, sums and limits after them are Inf or NaN; rStats.js's are finite";
const SIZES = "D1181 (NEW-qcc-5, R's value has no meaning): sizes of 0 or below, below 1, or (p, np, cusum, ewma) not integers: qcc's limits and standard errors at those sizes (NaN, Inf or negative limits); rStats.js computes its own formulas at them";
const K = "D1182 (NEW-qcc-6, design): rStats.js's k is the length of the moving ranges of xbar.one's MR estimate (sd.xbar.one's k; an integer of at least 2, else an error); qcc's qcc() does not use k (the estimate of k = 2 for k = 3, 0.5 or 1)";
const C_NA = "D1183 (NEW-qcc-7, R stops): a c chart with a missing count in data or newdata; qcc counts its size as 0 and stops on unequal sizes";
const NEWSIZES = "D1184 (NEW-qcc-8, design, documented): newsizes of p, np and u charts default to sizes when that is one number, and newsizes without newdata are not used; qcc stops (\"sample sizes must be given\", \"dims do not match\")";
const EMPTY_GROUP = "D1185 (NEW-qcc-9, R's value has no meaning): a group of an R or xbar chart without values; qcc's range is -Inf (with min and max's warnings), rStats.js's NaN, or its error where sigma is estimated";
const VECTOR_SIZES = "D1186 (NEW-qcc-10, design): cusum and ewma of one value per group with sizes take sigma from xbar.one's methods (MR by default, SD; the sizes in the standard errors); qcc takes the values as group means of an xbar chart and applies the methods of groups (UWAVE-R by default) to groups of one value (sigma 0)";
const CHART_SCALE = "D1185 (NEW-qcc-22, R's value has no meaning): cusum and ewma with a std.dev below 0 or nsigmas of 0 or below (qcc's sigma of the ewma is the absolute value, its limits swapped)";
const CHART_MISSING = "D1187 (NEW-qcc-23, r-fails): cusum where qcc's statistics or std.dev are missing: individual values with a missing value give qcc's MR estimate NA in cusum (qcc's qcc leaves the missing moving ranges out, as rStats.js)";
const ONE_GROUP_SD0 = "D1185 (NEW-qcc-11, R's value has no meaning): cusum of one group (seen with std.dev 0 and with sizes given); qcc's pos and neg have two values (0 and NaN) for the one statistic";
const CAPABILITY = "D1185 (NEW-qcc-12, R's value has no meaning, or R stops): process.capability with a std.dev below 0 or nsigmas of 0 or below; qcc's indices are NaN or of the wrong sign, or its plot stops (\"need finite 'ylim' values\")";
const CPM_SD0 = "D0981 (NEW-qcc-13, r-fails): process.capability with a standard deviation of 0: qcc's Cpm and its limits are NaN (as Cp / sqrt(1 + d^2) with d = (center - target) / 0); rStats.js's Cpm is (USL - LSL) / (2 k |center - target|), +-Inf with Cp where the center is the target";
const CAPABILITY_STOPS = "D1188 (NEW-qcc-14, R stops): process.capability of a chart with a missing value and a target, or with LSL = USL = the target and a standard deviation of 0: qcc's \"missing value where TRUE/FALSE needed\"; rStats.js leaves the missing values out";
const CENTER_ULP = "D1189 (NEW-qcc-15, rounding): a specification limit at the center of the chart to rounding: the indices are differences of a few ulps (qcc's center of equal values near 1e294 is one ulp above the value, 1.9073486328125004e294 for 1.9073486328125001e294: Cp_u -3.8e275 for 0 and P(X > USL) 1 for 0.5; Cp_l -1e-17 and its Bissell limits +-0.32 where rStats.js's center is the limit and the limits NaN)";
const OVERDISPERSION = "D1184 (NEW-qcc-16, design, documented): qccOverdispersionTest's size may be one number for all groups; qcc stops (\"arguments x and size must be vector of same length\")";
const OC_FLOOR = "D1190 (NEW-qcc-17, r-bug): the OC curves of the p, np, c and u charts count floor(LCL) as in control where the LCL (times n for p and u) is not an integer: qcc's beta is P(X <= UCL) - P(X <= LCL - 1) (pbinom and ppois at a fraction), so a count the chart signals (4 < LCL 4.33) is counted as not detected (beta 0.0159 for 0.00257 at p = 0.05, n = 20); rStats.js's in-control counts are ceiling(LCL) to floor(UCL)";
const OC_STOPS = "D1191 (NEW-qcc-18, R stops): oc.curves of a p or np chart with a missing count stops in qcc's plot (\"'x' and 'y' lengths differ\")";
const MQCC_NAN = "D0780 (NEW-qcc-19, R's value has no meaning): mqcc where qcc's covariance or statistics are NaN, NA or Inf (a missing value, or equal values near 1e300 whose covariance overflows in R); rStats.js stops (\"the covariance matrix is singular\")";
const MQCC_STOPS = "D1192 (NEW-qcc-20, R stops): mqcc of type T2 with a center, a covariance or newdata given stops in qcc (\"'names' attribute must be the same length as the vector\"), and the covariance of data near 1e-300 (whose products underflow) is \"exactly singular\" in R's solve";
const LAMBDA = "D0401 (NEW-qcc-21, D0401's kind): ewmaSmooth's lambda outside [0, 1] is an error (qcc's help: between 0 and 1); qcc returns a series for a lambda between -1 and 0 (weights of alternating sign) and stops below -1";

const MQCC_ILL = "D0780 (NEW-qcc-24, R's value has no meaning): mqcc T2.single with a center given 1e8 away from the data and no covariance: the covariance about the center is of rank one to about 1e-16 (its determinant below 1e-10 of the product of its diagonal); qcc's T2 near 1 are rounding, rStats.js stops (\"singular\")";
/** R's 2 x 2 or 3 x 3 covariance nearly singular (its determinant below 1e-10 of the product of its diagonal) */
const rIllCov = (c: FuzzCase): boolean => {
  const v = nums((c.r.value as Any)?.cov);
  if (v.length === 4) return Math.abs(v[0]! * v[3]! - v[1]! * v[2]!) < 1e-10 * v[0]! * v[3]!;
  if (v.length !== 9) return false;
  const det = v[0]! * (v[4]! * v[8]! - v[5]! * v[7]!) - v[1]! * (v[3]! * v[8]! - v[5]! * v[6]!) + v[2]! * (v[3]! * v[7]! - v[4]! * v[6]!);
  return Math.abs(det) < 1e-10 * v[0]! * v[4]! * v[8]!;
};

const CENTER_NA = "D1187 (NEW-qcc-25, r-fails): xbar.one with a missing value and sizes or newsizes given: qcc's center is NA (a weighted mean with the NA; without them it leaves the NA out, as rStats.js), and with std.dev = \"SD\" its sd is NA too";

const NP_CENTER = "D1185 (NEW-qcc-26, R's value has no meaning): an np chart with a center given above a group's size (np above n): qcc's probability limits there; rStats.js's qbinom at p > 1 is NaN";
/** process.capability where a specification limit is the center to rounding (1e-13 relative) */
const specAtCenter = (c: FuzzCase): boolean => {
  const ctr = num1((c.r.value as Any)?.center);
  return nums(c.input.spec).some((l) => Number.isFinite(l) && Math.abs(l - ctr) <= 1e-13 * Math.abs(ctr));
};

const OC_P_ABOVE = "D1191 (NEW-qcc-18, R stops): oc.curves of a p chart with a count above its size (p above 1) stops in qcc's plot (\"'x' and 'y' lengths differ\", with NaNs from the binomial)";

/** A matrix's sizes or newsizes given that are below 2 or not integers */
const badMatrixSizes = (c: FuzzCase): boolean => isMatrixData(c) && ["sizes", "newsizes"].some((k) => optNums(c, k).some((v) => !(Number.isInteger(v) && v >= 2)));
/** Data or newdata near 1e294 or above with one of R's statistics, standard deviations or limits not finite */
const rOverflow = (c: FuzzCase): boolean => {
  const all = [...dataValues(c), ...nums((c.opts.newdata as Any)?.m ?? c.opts.newdata ?? [])].filter((v) => !Number.isNaN(v));
  const v = c.r.value as Any;
  return all.some((x) => Math.abs(x) >= 1e294) && v !== undefined
    && ["statistics", "std.dev", "sigma", "newstats", "pos", "lcl"].some((k) => [v[k]].flat().some((y) => ["NA", "NaN", "Inf", "-Inf"].includes(y as string)));
};
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));

/** Data or newdata near 1e-300 (all values not 0 below 1e-290) where qcc's standard deviation underflows to 0 */
const rUnderflow = (c: FuzzCase): boolean => {
  const all = [...dataValues(c), ...nums((c.opts.newdata as Any)?.m ?? c.opts.newdata ?? [])].filter((v) => !Number.isNaN(v) && v !== 0);
  return all.length > 0 && all.every((x) => Math.abs(x) <= 1e-290) && [(c.r.value as Any)?.["std.dev"]].flat()[0] === "0";
};
/** A run length longer than all the points, where R still records runs */
const runsBeyondData = (c: FuzzCase): boolean => {
  const n = dataValues(c).length + nums((c.opts.newdata as Any)?.m ?? c.opts.newdata ?? []).length;
  return has(c, "run.length") && num1(c.opts["run.length"]) > n && [(c.r.value as Any)?.runs].flat().filter((x) => x !== undefined).length > 0;
};

const KNOWN: KnownFuzz[] = [
  // (the arrays made again for qcc's four groups of the machine, 1.35.1 P3n: the kinds below are new there; NEW-qcc-9's
  // empty groups of the R and xbar charts no longer occur in the arrays and their entries are gone)
  { fn: "qcc", when: (c) => chartType(c) === "np" && hasNa(c.input.data) && ["center", "std.dev"].some((k) => [(c.r.value as Any)?.[k]].flat().includes("NA")), reason: "D1187 (NEW-qcc-28, r-fails): an np chart with a missing count and unequal sizes: qcc's pooled proportion is NA, so its center (or, with a center given, its std.dev) is one NA; rStats.js leaves the missing count out (a center and a std.dev per group)" },
  { fn: "qcc", when: rUnderflow, reason: "D0305's kind: data near 1e-300 whose squares underflow: qcc's statistics and std.dev are 0 (an S chart's limits 0 to 0); rStats.js's are scaled" },
  {
    fn: "qcc",
    when: (c) => {
      if (!runsBeyondData(c)) return false;
      // rStats.js with qcc's default run length 7 gives R's runs
      const { runLength: _, ...rest } = camelOptions(c.opts, true) as Any;
      try {
        const js = CALLS.qcc!.call(c.input, rest) as Any;
        return JSON.stringify(nums(js.runs)) === JSON.stringify(nums((c.r.value as Any)?.runs));
      } catch {
        return false;
      }
    },
    reason: "D1513 (r-bug, suspected; was UNRESOLVED-qcc-1): qcc.options(run.length = ...) called inside a function does not change the run length qcc uses (the option seen there is still 7; experiments/w147/w3/11c-qcc-options-scope.R), and the experiment set it inside its wrapper: case 665 (run.length 16, 12 points) has the runs of run length 7, which rStats.js gives with runLength 7; at top level R gives none, as rStats.js with 16",
  },
  { fn: "qcc", when: (c) => chartType(c) === "R" && rWarned(c, /convergence failed in 'qtukey'/), reason: QTUKEY },
  { fn: "qcc", when: rOverflow, reason: OVERFLOW },
  { fn: "cusum", when: rOverflow, reason: OVERFLOW },
  { fn: "ewma", when: rOverflow, reason: OVERFLOW },
  { fn: "qcc", when: (c) => ["xbar", "R", "S"].includes(chartType(c)) && badMatrixSizes(c), reason: MATRIX_SIZES_BAD },
  { fn: "cusum", when: badMatrixSizes, reason: MATRIX_SIZES_BAD },
  { fn: "ewma", when: badMatrixSizes, reason: MATRIX_SIZES_BAD },
  { fn: "oc.curves", when: (c) => c.input.type === "p" && nums(c.input.data).some((x) => x > num1(c.input.sizes)) && c.r.error !== undefined, reason: OC_P_ABOVE },
  { fn: "qcc", when: (c) => chartType(c) === "np" && has(c, "center") && optNums(c, "sizes").some((n) => num1(c.opts.center) > n), reason: NP_CENTER },
  { fn: "process.capability", when: specAtCenter, reason: CENTER_ULP },
  { fn: "qcc", when: (c) => chartType(c) === "xbar.one" && hasNa(c.input.data) && [(c.r.value as Any)?.center].flat()[0] === "NA", reason: CENTER_NA },
  { fn: "mqcc", when: (c) => has(c, "center") && !has(c, "cov") && rIllCov(c), reason: MQCC_ILL },
  { fn: "qcc", when: badConf, reason: CONF },
  { fn: "qcc", when: (c) => chartType(c) === "c" && (hasNa(c.input.data) || hasNa(c.opts.newdata ?? [])) && c.r.error !== undefined, reason: C_NA },
  { fn: "qcc", when: (c) => ["p", "np", "u"].includes(chartType(c)) && c.r.error !== undefined && /sample sizes must be given|dims \[product/.test(c.r.error), reason: NEWSIZES },
  { fn: "qcc", when: badSizes, reason: SIZES },
  { fn: "qcc", when: givenK, reason: K },
  { fn: "shewhart.rules", when: badRunLength, reason: RUN_LENGTH },
  { fn: "cusum", when: (c) => isMatrixData(c) && Number((c.input.data as Any).nrow) === 1 && (num1(c.opts["std.dev"]) === 0 || [(c.r.value as Any)?.pos].flat().length > 1), reason: ONE_GROUP_SD0 },
  { fn: "cusum", when: badGroupSizes, reason: SIZES },
  { fn: "cusum", when: vectorSizes, reason: VECTOR_SIZES },
  { fn: "cusum", when: rMissing, reason: CHART_MISSING },
  { fn: "ewma", when: badGroupSizes, reason: SIZES },
  { fn: "ewma", when: vectorSizes, reason: VECTOR_SIZES },
  { fn: "ewma", when: badChartScale, reason: CHART_SCALE },
  { fn: "ewmaSmooth", when: (c) => has(c, "lambda") && num1(c.opts.lambda) < 0 && num1(c.opts.lambda) > -1, reason: LAMBDA },
  { fn: "oc.curves", when: fractionalLcl, reason: OC_FLOOR },
  { fn: "oc.curves", when: (c) => ["p", "np"].includes(c.input.type as string) && hasNa(c.input.data) && c.r.error !== undefined, reason: OC_STOPS },
  { fn: "oc.curves", when: emptyRow, reason: EMPTY_GROUP },
  { fn: "process.capability", when: equalHuge, reason: CENTER_ULP },
  { fn: "process.capability", when: sd0, reason: CPM_SD0 },
  { fn: "process.capability", when: (c) => c.r.error === "missing value where TRUE/FALSE needed", reason: CAPABILITY_STOPS },
  { fn: "process.capability", when: badCapability, reason: CAPABILITY },
  { fn: "mqcc", when: rNonFinite, reason: MQCC_NAN },
  { fn: "mqcc", when: (c) => c.r.error !== undefined && /'names' attribute|exactly singular/.test(c.r.error), reason: MQCC_STOPS },
  { fn: "qcc.overdispersion.test", when: (c) => optNums(c, "size").length === 1 && c.input.x.length > 1, reason: OVERDISPERSION },
];

describe("qcc's charts and tools on covering arrays against R (fuzz1351-descriptive-qcc)", () => {
  // (sorted in 1.35.1 P3e, briefs/check-1.35.1/p3a-done.ja.md section 3: most of the differences are the arrays'
  // invalid levels, known above with their reasons)
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
