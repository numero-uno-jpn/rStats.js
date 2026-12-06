// The calls and the known differences of the comparison of experiments/fuzz1351-distributions-misc.R with R, shared
// by its test files (1.35.1 P3j: split over test/fuzz1351-distributions-misc*.test.ts to keep each under the test
// timeout).
//
// dmultinom, the birthday problem, the two-sample Smirnov distribution and the multivariate normal and t probabilities
// and quantiles on covering arrays of their options and of the classes of their arguments (1.35.1 P3,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-distributions-misc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-distributions-misc.json).
//
// The univariate ones are compared as the d/p/q functions (test/fuzz1351-distributions-dpq.test.ts: on the scale
// sign(v) (800 + log|v|) within 6e-10). mvtnorm's probabilities above two dimensions are Monte Carlo with an error
// estimate (attribute "error"); rStats.js's are quasi-Monte Carlo with its own estimate: they agree when they differ by
// at most 4 times the sum of the two estimates (both are estimates of about 3 standard errors; in two dimensions both
// are deterministic and R's estimate is 1e-15) plus 1e-14. mvtnorm's quantiles are roots of such probabilities to
// ptol = 0.001 (its f.quantile is P(quantile) - p): the two quantiles are compared through rStats.js's probability, P at
// rStats.js's quantile against P at R's, within |f.quantile| + 4 (R's abseps + rStats.js's) + ptol.
import { dmultinom, pbirthday, pbvnorm, pmvnorm, pmvt, psmirnov, qbirthday, qmvnorm, qmvt, qsmirnov } from "../../src/entries/distributions.js";
import { checkFuzzPart, nums, rows, type FuzzCall, type FuzzCase, type FuzzPart, type KnownFuzz } from "./fuzz.js";
import type { CompareOptions, Fields } from "./degenerate.js";
import type { RCall } from "./degenerate.js";

export const EXP = "fuzz1351-distributions-misc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const num1 = (v: unknown): number => nums(v)[0]!;
const logScale = (x: number): number => (x === 0 || !Number.isFinite(x) ? x : Math.sign(x) * (800 + Math.log(Math.abs(x))));
const DIST: CompareOptions = { tol: 6e-10, warnings: false };
const distCall = (call: FuzzCall["call"]): FuzzCall => ({ call, map: { v: logScale }, options: DIST });
const v = (x: number | readonly number[]): Fields => ({ v: typeof x === "number" ? [x] : [...x] });

/** The matrices of the recorded options (by rows with their size) as rStats.js's */
function mvOptions(o: Opts): Opts {
  const out: Opts = { ...o };
  for (const k of ["corr", "sigma"]) if (o[k] !== undefined) out[k] = rows(o[k].m, o[k].nrow);
  for (const k of ["abseps", "maxpts"]) if (o[k] !== undefined) out[k] = num1(o[k]);
  return out;
}
const R_ABSEPS = 1e-3;
const JS_ABSEPS = 1e-6;
const rAbseps = (c: FuzzCase): number => (c.opts.abseps === undefined ? R_ABSEPS : Math.max(0, num1(c.opts.abseps)));
const jsAbseps = (c: FuzzCase): number => (c.opts.abseps === undefined ? JS_ABSEPS : Math.max(0, num1(c.opts.abseps)));

/** A probability of rStats.js and its error estimate, against R's value and its "error" */
function probCall(f: (i: FuzzCase["input"], o: Opts) => { value: number; error: number }): FuzzCall {
  // (computed once per case for the value and the error estimate: the probability is deterministic, and the options'
  // keys are the same in R's and rStats.js's names; the second computation doubled the test's time)
  const done = new WeakMap<object, { r: { value: number; error: number } } | { thrown: unknown }>();
  const run = (i: FuzzCase["input"], o: Opts): { value: number; error: number } => {
    let h = done.get(i);
    if (h === undefined) {
      try {
        h = { r: f(i, mvOptions(o)) };
      } catch (e) {
        h = { thrown: e };
      }
      done.set(i, h);
    }
    if ("thrown" in h) throw h.thrown;
    return h.r;
  };
  return {
    call: (i, o) => {
      const r = run(i, o);
      return { v: [r.value] };
    },
    options: (c) => {
      let jsErr = 0;
      try {
        jsErr = run(c.input, c.opts).error;
      } catch {
        // compared as an error
      }
      const rErr = c.r.value === undefined ? 0 : num1((c.r.value as Opts).error);
      return { warnings: false, skip: ["error", "msg"], fieldTol: { v: 4 * ((Number.isFinite(rErr) ? rErr : 0) + (Number.isFinite(jsErr) ? jsErr : 0)) + 1e-14 } };
    },
  };
}

/** The probability of the equicoordinate rectangle of a quantile q (as the quantile's tail) */
function quantileProb(c: FuzzCase, q: number, abseps = 1e-6): number {
  const o = mvOptions(c.opts);
  // (the dimension of the matrix given; without one, mvtnorm's qmvt is one-dimensional: the array's dim is that of a
  // matrix not passed)
  const d = (o.corr ?? o.sigma)?.length ?? 1;
  const tail = (o.tail as string | undefined) ?? "lower.tail";
  const lower = new Array<number>(d).fill(tail === "upper.tail" ? q : tail === "both.tails" ? -q : -Infinity);
  const upper = new Array<number>(d).fill(tail === "upper.tail" ? Infinity : q);
  const m: number[][] = o.corr ?? o.sigma ?? Array.from({ length: d }, (_, i) => Array.from({ length: d }, (_, j) => (i === j ? 1 : 0)));
  const sd = m.map((r, i) => Math.sqrt(r[i]!));
  // (the reference probability to abseps 1e-6, not 1e-8 (1.35.1 P3j): at 1e-8 it ran to maxpts in nearly every case,
  // twice per case, most of this test's time. Its error, at most about 2e-6 (3.5 standard errors), is 1/500 of the
  // smallest tolerance below (1e-3), which is unchanged; on the five seeds of the previous arrays the 1548 quantile
  // cases had the same verdict at both (P at the two quantiles moved by at most 1.0e-6, the closest case 4.3e-5 from
  // its tolerance))
  const opts = { corr: m.map((r, i) => r.map((x, j) => x / sd[i]! / sd[j]!)), abseps };
  const lo = lower.map((x, i) => (o.sigma === undefined ? x : x / sd[i]!));
  const up = upper.map((x, i) => (o.sigma === undefined ? x : x / sd[i]!));
  return c.input.df === undefined ? pmvnorm(lo, up, opts).value : pmvt(lo, up, num1(c.input.df), opts).value;
}
/** A quantile compared through rStats.js's probability at it and at R's */
function quantCall(f: (i: FuzzCase["input"], o: Opts) => number): FuzzCall {
  // (the cases where R stops: compareCall then asks only whether rStats.js throws, so the probability at rStats.js's
  // quantile is computed to abseps 1, which throws exactly where 1e-6 does (pmvnorm and pmvt check their arguments
  // before they integrate) and skips the integration to 1e-6 (1.35.1 P3j); prepareR runs before call)
  const rStopped = new WeakSet<object>();
  return {
    call: (i, o) => {
      const c = { input: i, opts: o } as unknown as FuzzCase;
      // D0951: rStats.js's default tail is "both.tails", mvtnorm's "lower.tail": R's default is passed by name
      const q = f(i, { tail: "lower.tail", ...mvOptions(o) });
      return { v: [Number.isNaN(q) ? NaN : quantileProb(c, q, rStopped.has(i) ? 1 : 1e-6)] };
    },
    prepareR: (c): RCall => {
      const r = c.r.value as Opts | undefined;
      if (r === undefined) {
        rStopped.add(c.input);
        return c.r;
      }
      const q = num1(r.v);
      // (the probability at R's quantile for an invalid df or matrix is NaN: rStats.js's pmvt stops there)
      let pr = NaN;
      try {
        if (!Number.isNaN(q)) pr = quantileProb(c, q);
      } catch {
        // NaN
      }
      return { ...c.r, value: { v: [Number.isNaN(pr) ? "NaN" : String(pr)] } };
    },
    options: (c) => {
      const fq = c.r.value === undefined ? 0 : Math.abs(num1((c.r.value as Opts).fq));
      return { warnings: false, fieldTol: { v: (Number.isFinite(fq) ? fq : 0) + 4 * (rAbseps(c) + jsAbseps(c)) + 1e-3 } };
    },
  };
}

export const CALLS: Record<string, FuzzCall> = {
  dmultinom: distCall((i, o) => v(dmultinom(nums(i.x), nums(i.prob), o))),
  pbirthday: distCall((i, o) => v(pbirthday(num1(i.x), o))),
  qbirthday: distCall((i, o) => v(qbirthday(num1(i.x), o))),
  psmirnov: distCall((i, o) => v(psmirnov(nums(i.x), nums(i.sizes), { ...o, ...(i.z == null ? {} : { z: nums(i.z) }) }))),
  qsmirnov: distCall((i, o) => v(qsmirnov(nums(i.x), nums(i.sizes), { ...o, ...(i.z == null ? {} : { z: nums(i.z) }) }))),
  pbvnorm: probCall((i) => ({ value: pbvnorm(nums(i.lower), nums(i.upper), num1(i.rho)), error: 1e-15 })),
  pmvnorm: probCall((i, o) => pmvnorm(nums(i.lower), nums(i.upper), o)),
  pmvt: probCall((i, o) => pmvt(nums(i.lower), nums(i.upper), num1(i.df), o)),
  qmvnorm: quantCall((i, o) => qmvnorm(num1(i.p), o)),
  qmvt: quantCall((i, o) => qmvt(num1(i.p), num1(i.df), o)),
};

// ---- the known differences (1.35.1 P3e, experiments/check1351-p3a-log.md section 12; R's behaviour on the arrays'
// levels: experiments/check1351-p3e-misc-probe1.{R,txt}, references experiments/check1351-p3e-misc-mpmath1.{py,txt})
const has = (c: FuzzCase, k: string): boolean => c.opts[k] !== undefined;
const notPositiveInteger = (v: number): boolean => !(Number.isInteger(v) && v >= 1);
/** pbirthday and qbirthday: classes below 1, or coincident not a positive integer */
const badBirthday = (c: FuzzCase): boolean => (has(c, "classes") && !(num1(c.opts.classes) >= 1)) || (has(c, "coincident") && notPositiveInteger(num1(c.opts.coincident)));
/** psmirnov and qsmirnov: sizes that are not positive integers */
const badSmirnovSizes = (c: FuzzCase): boolean => nums(c.input.sizes).some(notPositiveInteger);
/** qsmirnov at p = 0 or 1, or where R gives -1 or Inf (above P(D < the largest value)) */
const smirnovEdge = (c: FuzzCase): boolean => nums(c.input.x).some((p) => p === 0 || p === 1) || [(c.r.value as Opts | undefined)?.v].flat().some((v) => v === "Inf" || v === "-1");
/** z = sqrt(m n / (m + n)) q in [0.7, 1) for one of the points (D1002) */
const nearOne = (c: FuzzCase): boolean => {
  const [m, n] = nums(c.input.sizes);
  return nums(c.input.x).some((q) => { const z = Math.sqrt((m! * n!) / (m! + n!)) * q; return z >= 0.7 && z < 1; });
};
/** Limits with lower > upper somewhere */
const reversed = (c: FuzzCase): boolean => nums(c.input.lower).some((l, i) => l > nums(c.input.upper)[i]!);

const BIRTHDAY = "D0401 (NEW-misc-1, D0401's kind): pbirthday and qbirthday with classes below 1 or coincident not a positive integer are an error; R's values have no meaning (pbirthday(32, classes = 0.5) 1.8e42, qbirthday(1, coincident = 0.5) -181.5)";
const QBIRTHDAY_P = "D0401 (NEW-misc-2, D0401's kind, documented @throws): qbirthday of a probability outside [0, 1] is an error; R gives 1 below 0 and c (k - 1) + 1 above 1";
const R_STOPS = "D0401's kind (R stops): pbirthday of NaN (R: \"NA/NaN argument\"; rStats.js NaN as its other distribution functions)";
const DMULTINOM = "D0401 (NEW-misc-3, D0401's kind): dmultinom of counts that are not non-negative integers is an error; R returns a value (0.236 for x = c(5.5, 3), 0 on the log scale for x = -1)";
const SMIRNOV_SIZES = "D0401 (NEW-misc-4, D0401's kind): psmirnov and qsmirnov with sizes that are not positive integers are an error; R returns values (0 and 1 at the ends, Inf with a warning for sizes 0)";
const pbvReversed = "D0401's kind (R stops): lower > upper; mvtnorm stops (\"at least one element of 'lower' is larger than 'upper'\"), rStats.js gives 0";
const PSMIRNOV_LOG = "D1115 (NEW-misc-5, r-inaccurate, rounding): psmirnov's log of a lower tail of 1 (P(D >= 1) = 0 given z): R -2.2e-16, rStats.js log1p(-0) = 0 (experiments/check1351-p3e-misc-probe1.txt)";
const PBVNORM_NEAR1 = "D1116 (NEW-misc-6, r-inaccurate): pbvnorm at rho = 1 - 8.2e-11: R 0.20688134649787, off by 9.5e-12 (mpmath 0.20688134648837963, rStats.js 0.2068813464883797; experiments/check1351-p3e-misc-mpmath1.txt)";

const rNaN = (c: FuzzCase): boolean => [(c.r.value as Opts | undefined)?.v].flat().includes("NaN");
const nonIntegerDf = (c: FuzzCase): boolean => { const d = num1(c.input.df); return Number.isFinite(d) && d > 0 && !Number.isInteger(d); };
const oneDimCorr = (c: FuzzCase): boolean => nums(c.input.lower ?? []).length === 1 && c.r.error !== undefined && /sigma.*not specified/.test(c.r.error);
const MV_REVERSED = "D0401's kind (R stops): lower > upper; mvtnorm stops (\"at least one element of 'lower' is larger than 'upper'\"), rStats.js gives 0";
const MV_ONE_DIM = "D0401's kind (R stops): pmvnorm and qmvnorm in one dimension with corr only; mvtnorm stops (\"'sigma' not specified: cannot compute pnorm\" or qnorm)";
const MV_TAIL_NAN = "D1117 (NEW-misc-7, r-fails): mvtnorm's pmvnorm and pmvt are NaN (with error NaN, \"Normal Completion\") for rectangles far in the upper tail (every lower limit above 5, the upper limits Inf), where the probability is 2.4e-40 (mpmath, experiments/check1351-p3e-misc-mpmath1.txt #402) or 4.6e-4 for df = 2";

const rError = (re: RegExp) => (c: FuzzCase): boolean => c.r.error !== undefined && re.test(c.r.error);
const Q_STOPS = "D0401's kind (R stops): mvtnorm's qmvnorm and qmvt stop on a two-sided quantile for p < 0.5 (\"cannot compute two-sided quantile for p < 0.5\"; P(-c <= X <= c) = p has its root), on p = 0 or 1 (qmvnorm in two or more dimensions: \"'upper' not specified or contains NA\", qmvt: \"'p' is not a double between zero and one\"; rStats.js the ends of the support, as R's one-dimensional qmvnorm), on a univariate sigma other than 1 in qmvt, and after the experiment's 30 s";
const Q_MINPTS = "D1118 (NEW-misc-8, r-inaccurate): qmvnorm and qmvt with maxpts below 1000 and abseps of 0 or below: mvtnorm integrates with its minimum number of points (752 in three dimensions, its help), and its probability at its quantile is 1e-3 off the target (more than its f.quantile and the tolerances)";
const Q_NEGATIVE_DF = "D0401's kind (R stops): qmvt with a negative df: rStats.js NaN, as mvtnorm in most cases (\"NaNs produced\"), where mvtnorm's root search stops for some (\"f.lower = f(lower) is NA\")";
/** maxpts below 1000 with abseps of 0 or below (mvtnorm's minimum number of points, no tolerance) */
const lowBudget = (c: FuzzCase): boolean => has(c, "maxpts") && !(num1(c.opts.maxpts) >= 1000) && has(c, "abseps") && num1(c.opts.abseps) <= 0;

/** Two dimensions far in the upper tail: every lower limit above 5, every upper limit Inf */
const farTail2 = (c: FuzzCase): boolean => nums(c.input.lower).length === 2 && nums(c.input.lower).every((v) => v > 5) && nums(c.input.upper).every((v) => v === Infinity);
const PMVT_TAIL_LARGE_DF = "D1119 (NEW-misc-10, r-inaccurate): mvtnorm's two-dimensional pmvt far in the upper tail with a large df (89651, lower limits 5.658 and 6.889, rho 0.5): R 3.54e-14 with error 1e-15, where the normal's probability is 1.9151e-14 (pbvnorm) and the t's can be at most a few per mille above it at that df (rStats.js 1.9318e-14 to 3.5e-17 with maxpts 1e6; with df 1000 4.06e-14); 1.35.1 P3j, case 1811";
const PMVT_TAIL_LOW_BUDGET = "D1120 (NEW-misc-11, rStats.js's limitation): pmvt in two dimensions far in the upper tail (probability 1e-11 to 1e-8) with maxpts below 1000 (64 to 100 points a shift): rStats.js's quasi-Monte Carlo misses the small values of the chi factor that carry the tail, and its value and error estimate are too small (3.2e-13 with 7.7e-13 for R's 3.94e-11; with maxpts 1e6 3.52e-11 with 1.9e-11); mvtnorm's two-dimensional t is computed exactly (error 1e-15); 1.35.1 P3j, cases 1847, 2223, 2240";
const BIRTHDAY_INF = "D1121 (NEW-misc-9, R's value has no meaning): pbirthday with classes not an integer and n above them: R's product 1 - prod (1 - i / c) runs through negative factors and gives Inf (pbirthday(691805, classes = 365.5)); rStats.js 1 (n > c: a coincidence is certain)";

export const KNOWN: KnownFuzz[] = [
  { fn: "psmirnov", when: (c) => c.r.warnings.some((w) => w.startsWith("computation of exact probability failed")), reason: "D0898: psmirnov with log.p where a q has probability 0: R replaces the vector by a Monte Carlo approximation with its warning" },
  { fn: "qbirthday", when: (c) => c.r.error === "reached elapsed time limit", reason: "R does not finish within the experiment's 30 s (qbirthday with coincident 1 and p near 1); rStats.js gives 1" },
  { fn: "pbirthday", when: (c) => !Number.isInteger(num1(c.opts.classes ?? 365)) && num1(c.input.x) > num1(c.opts.classes ?? 365) && [(c.r.value as Opts | undefined)?.v].flat()[0] === "Inf", reason: BIRTHDAY_INF },
  { fn: "qmvnorm", when: rError(/sigma.*not specified/), reason: MV_ONE_DIM },
  { fn: "qmvnorm", when: rError(/two-sided quantile|not specified or contains NA/), reason: Q_STOPS },
  { fn: "qmvnorm", when: lowBudget, reason: Q_MINPTS },
  { fn: "qmvt", when: rError(/'df' is not an integer|.df. is not an integer/), reason: "D0949: mvtnorm's qmvt takes an integer df only (\"'df' is not an integer\")" },
  { fn: "qmvt", when: rError(/two-sided quantile|not specified or contains NA|not a double between zero and one|not implemented for univariate|elapsed time limit/), reason: Q_STOPS },
  { fn: "qmvt", when: lowBudget, reason: Q_MINPTS },
  { fn: "qmvt", when: (c) => num1(c.input.df) < 0 && c.r.error !== undefined, reason: Q_NEGATIVE_DF },
  { fn: "pmvnorm", when: reversed, reason: MV_REVERSED },
  { fn: "pmvnorm", when: oneDimCorr, reason: MV_ONE_DIM },
  { fn: "pmvnorm", when: rNaN, reason: MV_TAIL_NAN },
  { fn: "pmvt", when: nonIntegerDf, reason: "D0949: mvtnorm's pmvt takes an integer df only (\"'df' is not an integer\")" },
  { fn: "pmvt", when: reversed, reason: MV_REVERSED },
  { fn: "pmvt", when: rNaN, reason: MV_TAIL_NAN },
  { fn: "pmvt", when: (c) => farTail2(c) && num1(c.input.df) >= 1e3, reason: PMVT_TAIL_LARGE_DF },
  { fn: "pmvt", when: (c) => farTail2(c) && has(c, "maxpts") && num1(c.opts.maxpts) < 1000, reason: PMVT_TAIL_LOW_BUDGET },
  { fn: "pbirthday", when: badBirthday, reason: BIRTHDAY },
  { fn: "pbirthday", when: (c) => Number.isNaN(num1(c.input.x)) && c.r.error !== undefined, reason: R_STOPS },
  { fn: "qbirthday", when: badBirthday, reason: BIRTHDAY },
  { fn: "qbirthday", when: (c) => !(num1(c.input.x) >= 0 && num1(c.input.x) <= 1), reason: QBIRTHDAY_P },
  { fn: "dmultinom", when: (c) => nums(c.input.x).some((v) => !(Number.isInteger(v) && v >= 0)), reason: DMULTINOM },
  { fn: "psmirnov", when: badSmirnovSizes, reason: SMIRNOV_SIZES },
  { fn: "psmirnov", when: (c) => c.opts.exact === false && nearOne(c), reason: "D1002: the asymptotic Kolmogorov p-value where z = sqrt(m n / (m + n)) q is just below 1" },
  { fn: "psmirnov", when: (c) => c.opts["log.p"] === true && c.input.z !== undefined && nums(c.input.x).includes(1), reason: PSMIRNOV_LOG },
  { fn: "qsmirnov", when: badSmirnovSizes, reason: SMIRNOV_SIZES },
  { fn: "qsmirnov", when: smirnovEdge, reason: "D0897: qsmirnov at p = 0 and above P(D < the largest value) gives the ends of the support; R -1 for a one-sided statistic at 0 and Inf above (with a warning), or a lower value at p = 1 where its P(D < q) rounds to 1" },
  { fn: "pbvnorm", when: reversed, reason: pbvReversed },
  { fn: "pbvnorm", when: (c) => Math.abs(num1(c.input.rho)) > 1 - 1e-9 && Math.abs(num1(c.input.rho)) < 1, reason: PBVNORM_NEAR1 },
];

// ---- the parts: the comparison split over test files, each under the test timeout (1.35.1 P3j; FuzzPart) ----
// The quantiles are split by the arrays' seeds (each case's set) and, within a seed, by the array's dimension (a: the
// levels one and default, b: three and five); qmvt's a by the array's abseps (a0: its level 0, where the one-dimensional
// t runs to maxpts): 4 to 30 s a part alone, almost all of it rStats.js's quantile and the reference probabilities to
// abseps 1e-6 (1.35.1 P3q; by the seeds alone they took 43 to 72 s alone, by pairs of seeds for qmvnorm, and up to
// 120 s with other tests in parallel).
/** A case outside the arrays: the heavy budgets of mvtnorm's functions (no array seed; heavy_cover of the experiment) */
const outsideArrays = (c: FuzzCase): boolean => c.set === undefined;
const SEEDS = [1351011, 1351012, 1351013, 1351014, 1351015];
/** The array's dimension of a case: one or default (a), three or five (b) */
const lowDim = (c: FuzzCase): boolean => c.factors?.dim === "one" || c.factors?.dim === "default";
const seedPart = (fn: string, seed: number, half: "a" | "b"): FuzzPart => ({ name: `${fn}-${seed}-${half}`, fns: [fn], select: (c) => c.set === seed && lowDim(c) === (half === "a") });
/** qmvt's a of a seed without (a) or with (a0) the array's abseps 0 */
const qmvtLowPart = (seed: number, zero: boolean): FuzzPart => ({ name: `qmvt-${seed}-${zero ? "a0" : "a"}`, fns: ["qmvt"], select: (c) => c.set === seed && lowDim(c) && (c.factors?.abseps === "0") === zero });
/** abseps at its default or below 0 (a), or 0 or 1e-6 (b), of a case outside the arrays */
const abseps = (c: FuzzCase, half: "a" | "b"): boolean => (!has(c, "abseps") || num1(c.opts.abseps) < 0) === (half === "a");
const heavyDim = (c: FuzzCase, d: number): boolean => outsideArrays(c) && num1(c.input.dim) === d;
const maxpts = (c: FuzzCase): number | undefined => (has(c, "maxpts") ? num1(c.opts.maxpts) : undefined);
export const PARTS: readonly FuzzPart[] = [
  { name: "arrays", fns: ["dmultinom", "pbirthday", "qbirthday", "psmirnov", "qsmirnov", "pbvnorm", "pmvnorm", "pmvt"], select: (c) => !outsideArrays(c) },
  ...SEEDS.flatMap((seed) => [seedPart("qmvnorm", seed, "a"), seedPart("qmvnorm", seed, "b")]),
  ...SEEDS.flatMap((seed) => [qmvtLowPart(seed, false), qmvtLowPart(seed, true), seedPart("qmvt", seed, "b")]),
  // the heavy budgets outside the arrays: the probabilities together; the quantiles by dimension and maxpts (its
  // default, 25000 or 1e5), and in five dimensions by abseps (3 to 10 s a quantile in five dimensions)
  { name: "heavy-p", fns: ["pmvnorm", "pmvt"], select: outsideArrays },
  ...["qmvnorm", "qmvt"].flatMap((fn): FuzzPart[] => [
    { name: `heavy-${fn}-3-default`, fns: [fn], select: (c) => heavyDim(c, 3) && maxpts(c) === undefined },
    { name: `heavy-${fn}-3-maxpts`, fns: [fn], select: (c) => heavyDim(c, 3) && maxpts(c) !== undefined },
    ...(["a", "b"] as const).map((half) => ({ name: `heavy-${fn}-5-default-${half}`, fns: [fn], select: (c: FuzzCase) => heavyDim(c, 5) && maxpts(c) === undefined && abseps(c, half) })),
    { name: `heavy-${fn}-5-25000`, fns: [fn], select: (c) => heavyDim(c, 5) && maxpts(c) === 25000 },
    ...(["a", "b"] as const).map((half) => ({ name: `heavy-${fn}-5-1e5-${half}`, fns: [fn], select: (c: FuzzCase) => heavyDim(c, 5) && maxpts(c) === 1e5 && abseps(c, half) })),
  ]),
];
/**
 * The part that checks a known difference for staleness (by its function and reason; the others: the first part of
 * its function). From a run of every part with all its known differences checked (1.35.1 P3j, again for P3q's parts):
 * each occurs in the first part of its function but these three (none only outside the arrays).
 */
const OWNERS = new Map<string, string>([
  [`qmvnorm ${Q_MINPTS}`, "qmvnorm-1351012-b"],
  [`qmvt ${Q_MINPTS}`, "qmvt-1351011-b"],
  [`qmvt ${Q_NEGATIVE_DF}`, "qmvt-1351011-b"],
]);
export const ownerOf = (k: KnownFuzz): string => OWNERS.get(`${k.fn} ${k.reason}`) ?? PARTS.find((p) => p.fns.includes(k.fn))!.name;
/** The comparison of one part (checkFuzz's counts) */
export const checkPart = (name: string): Record<string, number> => checkFuzzPart(EXP, CALLS, KNOWN, PARTS, name, ownerOf);
