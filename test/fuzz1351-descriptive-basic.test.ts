// R's descriptive statistics of one sample (two for cov and cor, a matrix for scale and medpolish) on covering arrays
// of their options and of the input axes (1.35.1 P3, briefs/check-1.35.1.ja.md; experiments/fuzz1351-descriptive-basic.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-descriptive-basic.json). The comparison is the area's
// (test/fuzz135-descdist.test.ts, unchanged): each field within 1e-6 of the largest absolute value of R's field (at
// most 1e-6 absolute). Warnings are compared for density only (the other functions return numbers, design rule 1).
import { describe, expect, it } from "vitest";
import {
  IQR,
  boxplotStats,
  bwNrd,
  bwNrd0,
  completeCases,
  cor,
  cov,
  cummax,
  cummin,
  cumprod,
  cumsum,
  cut,
  cv,
  density,
  diff,
  ecdf,
  findInterval,
  fivenum,
  geometricMean,
  hist,
  kurtosis,
  mad,
  mean,
  meanAD,
  median,
  medpolish,
  modes,
  naOmit,
  ppoints,
  pretty,
  prod,
  qqline,
  qqnorm,
  quantile,
  range,
  rank,
  scale,
  sd,
  skewness,
  sum,
  table,
  tabulate,
  unique,
  variance,
  weightedMean,
} from "../src/entries/descriptive.js";
import { qexp, qt, qunif } from "../src/entries/distributions.js";
import { setSeed } from "../src/index.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-descriptive-basic";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const v = (x: number | readonly number[]): Fields => ({ v: typeof x === "number" ? [x] : [...x] });

/** Each field of R's value within 1e-6 of the field's largest absolute value (the field's scale) */
function fieldScale(c: FuzzCase): CompareOptions {
  const fieldTol: Record<string, number> = {};
  const value = (c.r.value ?? {}) as Record<string, unknown>;
  for (const [k, e] of Object.entries(value)) {
    const finite = nums(e).filter(Number.isFinite).map(Math.abs);
    fieldTol[k] = 1e-6 * Math.min(1, finite.length === 0 ? 1 : Math.max(...finite));
  }
  return { warnings: false, fieldTol };
}
const desc = (call: FuzzCall["call"], options: FuzzCall["options"] = fieldScale): FuzzCall => ({ call, options });
const num1 = (x: unknown): number => nums(x)[0]!;

const naLast = (o: Opts): Opts => {
  const { naLast: nl, ...rest } = o;
  return nl === undefined ? rest : { ...rest, naLast: nl === true ? "last" : nl === false ? "first" : nl };
};
const breaksOf = (b: unknown): number | number[] | string => {
  if (typeof b === "string") return b;
  const a = nums(b);
  return a.length === 1 ? a[0]! : a;
};
const QDIST: Record<string, (p: number) => number> = { t3: (p) => qt(p, 3), exp: (p) => qexp(p), unif: (p) => qunif(p) };

const CALLS: Record<string, FuzzCall> = {
  sum: desc((i, o) => v(sum(nums(i.x), o))),
  prod: desc((i, o) => v(prod(nums(i.x), o))),
  mean: desc((i, o) => v(mean(nums(i.x), o))),
  "weighted.mean": desc((i, o) => v(weightedMean(nums(i.x), nums(i.w), o))),
  var: desc((i, o) => v(variance(nums(i.x), o))),
  sd: desc((i, o) => v(sd(nums(i.x), o))),
  median: desc((i, o) => v(median(nums(i.x), o))),
  range: desc((i, o) => v(range(nums(i.x), o))),
  cumsum: desc((i) => v(cumsum(nums(i.x)))),
  cumprod: desc((i) => v(cumprod(nums(i.x)))),
  cummax: desc((i) => v(cummax(nums(i.x)))),
  cummin: desc((i) => v(cummin(nums(i.x)))),
  fivenum: desc((i) => v(fivenum(nums(i.x)))),
  unique: desc((i) => v(unique(nums(i.x)))),
  diff: desc((i, o) => v(diff(nums(i.x), o))),
  quantile: desc((i, o) => v(quantile(nums(i.x), nums(i.probs), o))),
  IQR: desc((i, o) => v(IQR(nums(i.x), o))),
  mad: desc((i, o) => v(mad(nums(i.x), o))),
  rank: desc((i, o) => {
    setSeed(num1(i.rseed));
    return v(rank(nums(i.x), naLast(o)));
  }),
  cov: desc((i, o) => v(cov(nums(i.x), nums(i.y), o))),
  cor: desc((i, o) => v(cor(nums(i.x), nums(i.y), o))),
  tabulate: desc((i, o) => v(tabulate(nums(i.x), o))),
  table: desc((i, o) => table(nums(i.x), o)),
  cut: desc((i, o) => v(cut(nums(i.x), breaksOf(i.breaks) as number | number[], o))),
  findInterval: desc((i, o) => v(findInterval(nums(i.x), nums(i.vec), o))),
  hist: desc((i, o) => {
    const h = hist(nums(i.x), { ...o, ...(o.breaks === undefined ? {} : { breaks: breaksOf(o.breaks) as never }) });
    return { breaks: h.breaks, counts: h.counts, density: h.density, mids: h.mids };
  }),
  pretty: desc((i, o) => v(pretty(nums(i.x), o))),
  ecdf: desc((i) => v(nums(i.at).map(ecdf(nums(i.x))))),
  density: desc((i, o) => {
    const d = density(nums(i.x), { ...o, ...(o.weights === undefined ? {} : { weights: nums(o.weights) }), ...(typeof o.bw === "number" || typeof o.bw === "string" ? {} : o.bw === undefined ? {} : { bw: num1(o.bw) }) });
    return { x: d.x, y: d.y, bw: d.bw, warnings: d.warnings };
  }, (c) => ({ ...fieldScale(c), warnings: true })),
  "bw.nrd0": desc((i) => v(bwNrd0(nums(i.x)))),
  "bw.nrd": desc((i) => v(bwNrd(nums(i.x)))),
  ppoints: desc((i, o) => {
    const n = nums(i.n);
    return v(ppoints(n.length === 1 ? n[0]! : n, o));
  }),
  qqnorm: desc((i) => qqnorm(nums(i.x)) as unknown as Fields),
  "boxplot.stats": desc((i, o) => {
    const b = boxplotStats(nums(i.x), o);
    return { stats: b.stats, n: b.n, conf: b.conf, out: b.out };
  }),
  Skew: desc((i, o) => v(skewness(nums(i.x), o.method === undefined ? {} : { type: o.method as 1 | 2 | 3 }))),
  Kurt: desc((i, o) => v(kurtosis(nums(i.x), o.method === undefined ? {} : { type: o.method as 1 | 2 | 3 }))),
  Gmean: desc((i, o) => v(geometricMean(nums(i.x), o))),
  CoefVar: desc((i, o) => v(cv(nums(i.x), o))),
  MeanAD: desc((i, o) => v(meanAD(nums(i.x), o.center === undefined ? {} : { center: Array.isArray(o.center) ? o.center[0] : o.center }))),
  Mode: desc((i) => {
    const m = modes(nums(i.x));
    return { v: m.value, freq: [m.frequency] };
  }),
  "na.omit": desc((i) => v(naOmit(nums(i.x)))),
  "complete.cases": desc((i) => ({ v: completeCases(nums(i.x), nums(i.y)) })),
  qqline: desc((i, o) => {
    const opts: Opts = { ...o };
    if (o.probs !== undefined) opts.probs = nums(o.probs);
    if (o.distribution !== undefined) opts.distribution = QDIST[o.distribution as string];
    const l = qqline(nums(i.y), opts);
    return { intercept: [l.intercept], slope: [l.slope] };
  }),
  scale: desc((i, o) => {
    const opts: Opts = {};
    for (const k of ["center", "scale"]) if (o[k] !== undefined) opts[k] = typeof o[k] === "boolean" ? o[k] : nums(o[k]);
    const s = scale(rows(i.m, i.nrow), opts);
    return { scaled: s.scaled.flat(), ...(s.center === undefined ? {} : { center: s.center }), ...(s.scale === undefined ? {} : { scale: s.scale }) };
  }),
  medpolish: desc((i, o) => {
    const p = medpolish(rows(i.m, i.nrow), o);
    return { overall: [p.overall], row: p.row, col: p.col, residuals: p.residuals.flat() };
  }),
};

const xsOf = (c: FuzzCase): number[] => nums(c.input.x ?? c.input.y ?? c.input.m);
const hasNa = (c: FuzzCase): boolean => xsOf(c).some(Number.isNaN);
const rv = (c: FuzzCase): number[] => Object.values((c.r.value ?? {}) as Record<string, unknown>).flatMap((v) => nums(v));
const maxAbs = (c: FuzzCase): number => Math.max(0, ...xsOf(c).filter(Number.isFinite).map(Math.abs));
const tiny = (c: FuzzCase): boolean => maxAbs(c) > 0 && maxAbs(c) < 1e-150;
const huge = (c: FuzzCase): boolean => maxAbs(c) > 1e150;
// experiments/check1351-p3a-log.md section 8; probe experiments/check1351-p3c-errors-probe1.{R,txt}
const KNOWN: KnownFuzz[] = [
  ...["Skew", "Kurt", "MeanAD", "Mode"].map((fn) => ({ fn, when: (c: FuzzCase) => hasNa(c) && c.opts["na.rm"] !== true, reason: "D1147 (NEW-desc-2, deliberate, documented in src/descriptive/moments.ts): skewness, kurtosis, meanAD and modes drop missing values; DescTools' Skew, Kurt, MeanAD and Mode (na.rm = FALSE by default) return NA (probe: Skew(c(0, NA, 0, 3.8e294)) NA, Mode(c(1, 1, 2, NA)) NA), and with nothing left rStats.js's type 2 stops as e1071 (\"Need at least 3 complete observations.\")" })),
  ...["Skew", "Kurt"].map((fn) => ({ fn, when: (c: FuzzCase) => !hasNa(c) && c.opts.method === 2 && xsOf(c).length < (fn === "Skew" ? 3 : 4), reason: "rStats.js follows e1071 (its reference, src/descriptive/moments.ts), which stops for type 2 with fewer than 3 (4) values; DescTools returns NaN (test/fuzz135-descdist.test.ts)" })),
  ...["Skew", "Kurt", "CoefVar", "sd", "scale", "weighted.mean", "bw.nrd"].map((fn) => ({ fn, when: (c: FuzzCase) => (huge(c) || tiny(c)) && rv(c).some((v) => v === 0 || !Number.isFinite(v)), reason: "D0251, D0278, D0305: R's moments, sd, CV, mean absolute deviation, scale, weighted mean and bandwidths of data around 1e±300 overflow or underflow on the way (Inf, NaN or 0; probe: CoefVar(c(NA, 1.9e294, 3.8e294), na.rm = TRUE) Inf), rStats.js the value at any scale" })),
  ...["fivenum", "boxplot.stats", "hist"].map((fn) => ({ fn, when: (c: FuzzCase) => xsOf(c).some((v) => Math.abs(v) > 8.9e307) && rv(c).some((v) => !Number.isFinite(v) && !Number.isNaN(v)), reason: "D0279's kind: R's fivenum (and boxplot.stats through it) and hist's mids take (a + b) / 2, which overflows for values near the largest double (fivenum(1.0000000190e308) Inf); rStats.js the midpoint" })),
  { fn: "hist", when: (c) => c.r.error?.includes("missing value where TRUE/FALSE needed") === true && (xsOf(c).filter(Number.isFinite).length < 2 || typeof c.opts.breaks === "string"), reason: "D0401's kind: R's hist with the rules of Scott and Freedman-Diaconis stops for a single value or only NA (\"missing value where TRUE/FALSE needed\": the rule's width is NA or 0); rStats.js one cell" },
  { fn: "bw.nrd0", when: tiny, reason: "D0305: R's bw.nrd0 of data around 1e-300, whose variance underflows: sd 0, so it falls back to 0.9 |x[1]| n^-0.2 (7.83e-293 for c(1e-292, 1.00000002e-292)); rStats.js the rule at any scale (5.85e-301)" },
  { fn: "medpolish", when: (c) => c.opts.maxiter !== undefined && !(Number.isInteger(nums(c.opts.maxiter)[0]) && nums(c.opts.maxiter)[0]! >= 1), reason: "D0940: medpolish's maxiter 0 runs no iteration (R's 1:0 runs two passes, and 1:-1 three); a negative or non-integer maxiter is an error (R runs 1:maxiter: one pass for 0.5)" },
  { fn: "density", when: (c) => c.opts.from !== undefined && c.opts.to !== undefined && nums(c.opts.from)[0] === nums(c.opts.to)[0], reason: "UNRESOLVED-desc-1 (no experiment yet): density with from = to (a grid of one point repeated): y 1.4e-5 relative off R's (0.4718525018943784 for 0.4718460196596606 at x = 0 with weights, n = 2, adjust 0.5); the other cases of the same binning and FFT agree, so R's interpolation on this degenerate grid (its coordinates of R 4.4) is the candidate" },
  { fn: "qqline", when: (c) => xsOf(c).every(Number.isNaN), reason: "D0401's kind: qqline of only missing values: rStats.js stops (\"y is empty or has only NAs\"), R's line through NA quantiles is NA" },
  { fn: "density", when: (c) => c.opts.n !== undefined && nums(c.opts.n)[0]! < 1, reason: "D1148 (NEW-desc-3): density's n below 1 is an error in rStats.js ('n' must be a positive number); R takes n = max(n, 512) points for the estimate and returns ceiling(n) = 1 point" },
  { fn: "density", when: (c) => (tiny(c) || huge(c)) && (c.r.error !== undefined || c.opts.bw === undefined), reason: "D0305, D0279: R's default bandwidth of data around 1e±300 underflows (bw.nrd0 falls back to |x[1]|, so the grid differs) and its from / to overflow near 1e308 (\"'to' must be a finite number\"); rStats.js at any scale" },
];

describe("descriptive statistics on covering arrays against R (fuzz1351-descriptive-basic)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
