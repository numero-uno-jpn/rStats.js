// R's descriptive statistics and the d/p/q functions of its distributions on random inputs with random combinations of
// their options (1.35.0; experiments/fuzz135-descdist.R, experiments/check135-descdist-log.md): quantile (types 1 to 9),
// IQR, fivenum, mad, median, mean (trim), var, sd, sum, prod, range, the cumulative functions, diff, weighted.mean,
// rank, tabulate, table, unique, cut, findInterval, hist, pretty, ecdf, boxplot.stats, lowess, density, the bandwidth
// rules, ppoints, qqnorm, scale, cov and cor (vectors and matrices, every method and use), DescTools' Skew, Kurt,
// Gmean, CoefVar and MeanAD; the density, distribution and quantile functions of 20 families (central and noncentral,
// the log scales and both tails), dmultinom, pbirthday, qbirthday, psmirnov and qsmirnov. Each case is one R call; see
// test/helpers/fuzz.ts.
//
// The comparisons are stricter than checkFuzz's default (1e-6 relative above 1, absolute below), which says nothing
// about values near 1e-8 or about tail probabilities:
//   - descriptive: each field within 1e-6 of the largest absolute value of R's field (relative to the field's scale);
//   - distributions: on the scale sign(v) (800 + log|v|) within 6e-10, i.e. a relative tolerance of 6e-10 (800 + log|v|):
//     3.3e-8 at the smallest subnormal, 4.8e-7 at 1, 9e-7 at the largest double (0 against a subnormal differs).
// The functions that return numbers have no warnings to compare (they are not tests, models or fits; the distribution
// functions return NaN for invalid parameters without R's warnings, design rule 1): only density's are compared.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  IQR,
  boxplotStats,
  bwNrd,
  bwNrd0,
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
  lowess,
  mad,
  mean,
  meanAD,
  median,
  ppoints,
  pretty,
  prod,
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
import * as dist from "../src/entries/distributions.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, fuzzCases, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import { compareCall, type CompareOptions, type Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-descdist";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

/** A number recorded as R's string (or a one-element vector) */
const num1 = (v: unknown): number => nums(v)[0]!;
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

/** The scale of the distribution comparisons: sign(v) (800 + log|v|) (0 at 0; NaN and the infinities kept) */
const logScale = (x: number): number => (x === 0 || !Number.isFinite(x) ? x : Math.sign(x) * (800 + Math.log(Math.abs(x))));
const DIST_OPTIONS: CompareOptions = { tol: 6e-10, warnings: false };
const distCall = (call: FuzzCall["call"]): FuzzCall => ({ call, map: { v: logScale }, options: DIST_OPTIONS });

const naLast = (o: Opts): Opts => {
  const { naLast: nl, ...rest } = o;
  return nl === undefined ? rest : { ...rest, naLast: nl === true ? "last" : nl === false ? "first" : nl };
};
const breaksOf = (b: unknown): number | number[] | string => {
  if (typeof b === "string") return b;
  const a = nums(b);
  return a.length === 1 ? a[0]! : a;
};

const CALLS: Record<string, FuzzCall> = {
  quantile: desc((i, o) => v(quantile(nums(i.x), nums(i.probs), o))),
  IQR: desc((i, o) => v(IQR(nums(i.x), o))),
  fivenum: desc((i) => v(fivenum(nums(i.x)))),
  mad: desc((i, o) => v(mad(nums(i.x), o))),
  median: desc((i, o) => v(median(nums(i.x), o))),
  mean: desc((i, o) => v(mean(nums(i.x), o))),
  var: desc((i, o) => v(variance(nums(i.x), o))),
  sd: desc((i, o) => v(sd(nums(i.x), o))),
  sum: desc((i, o) => v(sum(nums(i.x), o))),
  prod: desc((i, o) => v(prod(nums(i.x), o))),
  range: desc((i, o) => v(range(nums(i.x), o))),
  cumsum: desc((i) => v(cumsum(nums(i.x)))),
  cumprod: desc((i) => v(cumprod(nums(i.x)))),
  cummax: desc((i) => v(cummax(nums(i.x)))),
  cummin: desc((i) => v(cummin(nums(i.x)))),
  diff: desc((i, o) => v(diff(nums(i.x), o))),
  "weighted.mean": desc((i, o) => v(weightedMean(nums(i.x), nums(i.w), o))),
  rank: desc((i, o) => v(rank(nums(i.x), naLast(o)))),
  tabulate: desc((i, o) => v(tabulate(nums(i.x), o))),
  table: desc((i, o) => table(nums(i.x), o)),
  unique: desc((i) => v(unique(nums(i.x)))),
  cut: desc((i, o) => v(cut(nums(i.x), breaksOf(i.breaks) as number | number[], o))),
  findInterval: desc((i, o) => v(findInterval(nums(i.x), nums(i.vec), o))),
  hist: desc((i, o) => {
    const h = hist(nums(i.x), { ...o, breaks: breaksOf(i.breaks) as never });
    return { breaks: h.breaks, counts: h.counts, density: h.density, mids: h.mids };
  }),
  pretty: desc((i, o) => v(pretty(nums(i.x), o))),
  ecdf: desc((i) => v(nums(i.at).map(ecdf(nums(i.x))))),
  "boxplot.stats": desc((i, o) => {
    const b = boxplotStats(nums(i.x), o);
    return { stats: b.stats, n: b.n, conf: b.conf, out: b.out };
  }),
  lowess: desc((i, o) => lowess(nums(i.x), nums(i.y), o)),
  density: desc((i, o) => {
    const d = density(nums(i.x), o);
    return { x: d.x, y: d.y, bw: d.bw, warnings: d.warnings };
  }, (c) => ({ ...fieldScale(c), warnings: true })),
  "bw.nrd0": desc((i) => v(bwNrd0(nums(i.x)))),
  "bw.nrd": desc((i) => v(bwNrd(nums(i.x)))),
  ppoints: desc((i, o) => v(ppoints(i.n as number, o))),
  qqnorm: desc((i) => qqnorm(nums(i.x)) as unknown as Fields),
  scale: desc((i, o) => {
    const s = scale(rows(i.m, i.nrow), o);
    return { scaled: s.scaled.flat(), ...(s.center === undefined ? {} : { center: s.center }), ...(s.scale === undefined ? {} : { scale: s.scale }) };
  }),
  cov: desc((i, o) => v(cov(nums(i.x), nums(i.y), o))),
  cor: desc((i, o) => v(cor(nums(i.x), nums(i.y), o))),
  "cov.matrix": desc((i, o) => v((cov(rows(i.m, i.nrow), undefined, o) as number[][]).flat())),
  "cor.matrix": desc((i, o) => v((cor(rows(i.m, i.nrow), undefined, o) as number[][]).flat())),
  Skew: desc((i, o) => v(skewness(nums(i.x), o.method === undefined ? {} : { type: o.method as 1 | 2 | 3 }))),
  Kurt: desc((i, o) => v(kurtosis(nums(i.x), o.method === undefined ? {} : { type: o.method as 1 | 2 | 3 }))),
  Gmean: desc((i, o) => v(geometricMean(nums(i.x), o))),
  CoefVar: desc((i, o) => v(cv(nums(i.x), o))),
  MeanAD: desc((i, o) => v(meanAD(nums(i.x), o.center === undefined ? {} : { center: Array.isArray(o.center) ? o.center[0] : o.center }))),
  dmultinom: distCall((i, o) => v(dist.dmultinom(nums(i.x), nums(i.prob), o))),
  pbirthday: distCall((i, o) => v(dist.pbirthday(num1(i.x), o))),
  qbirthday: distCall((i, o) => v(dist.qbirthday(num1(i.x), o))),
  psmirnov: distCall((i, o) => v(dist.psmirnov(nums(i.x), nums(i.sizes), { ...o, ...(i.z == null ? {} : { z: nums(i.z) }) }))),
  qsmirnov: distCall((i, o) => v(dist.qsmirnov(nums(i.x), nums(i.sizes), { ...o, ...(i.z == null ? {} : { z: nums(i.z) }) }))),
};

// The families: the parameters passed by position (R's order) and those passed in the options (R's names).
type DistFn = (x: number[], ...args: unknown[]) => number[];
const FAMILIES: Record<string, { pos: string[]; named: string[] }> = {
  norm: { pos: [], named: ["mean", "sd"] },
  lnorm: { pos: [], named: ["meanlog", "sdlog"] },
  unif: { pos: [], named: ["min", "max"] },
  exp: { pos: [], named: ["rate"] },
  logis: { pos: [], named: ["location", "scale"] },
  cauchy: { pos: [], named: ["location", "scale"] },
  weibull: { pos: ["shape"], named: ["scale"] },
  gamma: { pos: ["shape"], named: ["rate", "scale"] },
  chisq: { pos: ["df"], named: ["ncp"] },
  t: { pos: ["df"], named: ["ncp"] },
  f: { pos: ["df1", "df2"], named: ["ncp"] },
  beta: { pos: ["shape1", "shape2"], named: ["ncp"] },
  binom: { pos: ["size", "prob"], named: [] },
  pois: { pos: ["lambda"], named: [] },
  geom: { pos: ["prob"], named: [] },
  nbinom: { pos: ["size"], named: ["prob", "mu"] },
  hyper: { pos: ["m", "n", "k"], named: [] },
  signrank: { pos: ["n"], named: [] },
  wilcox: { pos: ["m", "n"], named: [] },
  tukey: { pos: ["nmeans", "df"], named: ["nranges"] },
};
for (const [fam, { pos, named }] of Object.entries(FAMILIES)) {
  for (const k of ["d", "p", "q"]) {
    const f = (dist as unknown as Record<string, DistFn | undefined>)[k + fam];
    if (f === undefined) continue;
    CALLS[k + fam] = distCall((i: Input, o) => {
      const params: Opts = {};
      for (const p of named) if (i[p] !== undefined) params[p] = num1(i[p]);
      return v(f(nums(i.x), ...pos.map((p) => num1(i[p])), { ...params, ...o }));
    });
  }
}

const hasNcp = (c: FuzzCase): boolean => c.input.ncp !== undefined;
/** A matrix column that is constant (among its values that are not missing) or, with use "everything", has a missing value */
function undefinedColumn(c: FuzzCase): boolean {
  const m = rows(c.input.m, c.input.nrow);
  const everything = c.opts.use === undefined || c.opts.use === "everything";
  return m[0]!.some((_, j) => {
    const col = m.map((r) => r[j]!);
    const present = col.filter((v) => !Number.isNaN(v));
    return (everything && present.length < col.length) || present.every((v) => v === present[0]);
  });
}
// The tables of differences: experiments/check135-descdist-log.md; probes 1 and 2 (experiments/check135-descdist-probe*.R)
// recompute the noncentral distributions from their definitions (Poisson mixtures of central distributions, integrals over
// the chi-squared variable) and the studentized range (a double integral): rStats.js agrees with them to 1e-14 or better.
const KNOWN: KnownFuzz[] = [
  // ---- descriptive ----
  { fn: "cor.matrix", when: undefinedColumn, reason: "D0397: cor of a matrix has NaN on the diagonal for a constant column, or a column with a missing value with use \"everything\"; R puts 1 there" },
  { fn: "Skew", when: (c) => c.opts.method === 2 && nums(c.input.x).length < 3, reason: "rStats.js follows e1071 (its reference, src/descriptive/moments.ts), which stops for type 2 with fewer than 3 values (\"Need at least 3 complete observations.\"); DescTools' Skew returns NaN" },
  { fn: "Kurt", when: (c) => c.opts.method === 2 && nums(c.input.x).length < 4, reason: "rStats.js follows e1071 (its reference), which stops for type 2 with fewer than 4 values; DescTools' Kurt returns NaN" },
  { fn: "hist", when: (c) => (c.input.breaks === "Scott" || c.input.breaks === "FD") && nums(c.input.x).filter(Number.isFinite).length === 1, reason: "D1022: hist(x, breaks = \"Scott\" or \"FD\") of one value: R stops (\"missing value where TRUE/FALSE needed\": the width from the sd or IQR of one value), rStats.js gives one cell as for Sturges (probe 1)" },
  // ---- noncentral distributions (R's documented inaccuracy) ----
  { fn: "dchisq", when: hasNcp, reason: "D1018: R's noncentral dchisq loses accuracy in the tails (6e-4 relative at a density of 5e-12, log density -973 for -1137 far out; D0027 is one such point); rStats.js equals the Poisson mixture (probes 1 and 2)" },
  { fn: "pchisq", when: hasNcp, reason: "D0003: noncentral upper tails (and the log of a lower tail near 1) from 1 - lower tail in R (probe 1: rStats.js equals the mixture)" },
  { fn: "qchisq", when: hasNcp, reason: "D0003: R's noncentral qchisq inverts with low accuracy and is cut off in the tails (DBL_MIN or a bound for tiny answers)" },
  { fn: "dt", when: hasNcp, reason: "D0003: R's noncentral dt is computed from pt (its help page), with pt's absolute error and its approximation for |ncp| > 37.62; D1020 for df < 1 (probe 1: rStats.js equals independent quadratures)" },
  { fn: "pt", when: hasNcp, reason: "D0003 (upper tails, |ncp| > 37.62); D1020: R's noncentral pt with df < 1 is off in the body (pt(2.708e11, 0.1, ncp = 10) R 0.95, truth 0.91999; probe 1)" },
  { fn: "qt", when: hasNcp, reason: "D0003: R's noncentral qt inverts its pt (above) with low accuracy and is cut off in the tails (±Inf, -1.34e154)" },
  { fn: "df", when: hasNcp, reason: "D0003: R's noncentral df in the tails (via its noncentral beta density)" },
  { fn: "pf", when: hasNcp, reason: "D0003 (upper tails, ncp = 0 through the noncentral algorithm); D1019: the lower tail too has an absolute error up to about 1e-9 (pf(0.00503, 3, 10, ncp = 200) R 1e-100, truth 2.86e-47; probe 1)" },
  { fn: "qf", when: hasNcp, reason: "D0003: R's noncentral qf inverts its noncentral pf (above): 1.5e18 for an upper-tail p of 1e-10" },
  { fn: "pbeta", when: hasNcp, reason: "D0003; D1019: R's noncentral pbeta has an absolute error up to about 1e-9 in the lower tail too (pbeta(0.9616, 10, 0.5, ncp = 1000) R 1e-10, truth 3.99e-10; probe 1)" },
  { fn: "qbeta", when: hasNcp, reason: "D0003: R's noncentral qbeta inverts its noncentral pbeta (above): 1 - 7e-16 for 1 - 1e-10, DBL_MIN for tiny answers" },
  // ---- central distributions ----
  { fn: "qt", when: (c) => !hasNcp(c) && num1(c.input.df) < 1, reason: "D1023: R's central qt for df < 1 near p = 1 - 1e-10 (8.3e-6 relative at df 0.1); at the median with log p a rounding residue (4.7e-16 at df 0.1, where p is 0.5 + 1.2e-17 and the root about 8e-17; rStats.js 0, as R for df >= 1)" },
  { fn: "psmirnov", when: (c) => c.opts.exact === false, reason: "D1002: R's limiting distribution just below z = 1 (z = 0.87 here)" },
  { fn: "qf", when: (c) => !hasNcp(c), reason: "D1021: R's central qf loses the quantiles near 0 (0 for qf(1e-30, 3, 10), truth 7.69e-21; 1.2e-2 relative at qf(0.999, 0.5, 100, lower.tail = FALSE)); rStats.js's map back to p (probe 1)" },
  { fn: "qbeta", when: (c) => !hasNcp(c), reason: "D0404: qbeta whose answer underflows: R 2^-1024, 2^-1023 or DBL_MIN, rStats.js 0" },
  { fn: "qsignrank", when: (c) => nums(c.input.x).includes(-Infinity), reason: "D0414: log p = -Inf: R NaN, rStats.js the lower end of the support" },
  { fn: "qwilcox", when: (c) => nums(c.input.x).includes(-Infinity), reason: "D0414: log p = -Inf: R NaN, rStats.js the lower end of the support" },
  { fn: "ptukey", when: () => true, reason: "D0005, D0014, D0849: R's ptukey (8 digits at best; 0 for tiny lower tails; 1 to 300 % off at df 2, probe 1, where rStats.js equals a double integral)" },
  { fn: "qtukey", when: () => true, reason: "D0005, D0211: R's qtukey (4 digits; NaN with \"convergence failed\" also at p = 0.5 for 50 means and 1000 df; its tiny answers for tiny p)" },
  { fn: "qsmirnov", when: () => true, reason: "D0897 (extended): for p above P(D < 1) R gives Inf, rStats.js the largest value of the support (D0897 names only p = 1)" },
];

describe("R's descriptive statistics and distributions on random inputs and options (fuzz135-descdist)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
    // FUZZ_DUMP: also the known difference each differing case falls under (for the triage's counts)
    if (process.env.FUZZ_DUMP) {
      setWarningHandler(() => undefined);
      const by: Record<string, number[]> = {};
      fuzzCases(EXP).forEach((c, i) => {
        const f = CALLS[c.fn]!;
        const options = typeof f.options === "function" ? f.options(c) : f.options;
        const g = f.map?.v;
        const r = g === undefined || c.r.value === undefined ? c.r : { ...c.r, value: { v: nums((c.r.value as Fields).v).map(g) } };
        const call = (): Fields => {
          const out = f.call(c.input, camelOptions(c.opts));
          return g === undefined ? out : { ...out, v: nums(out.v).map(g) };
        };
        if (compareCall(r, call, options).length === 0) return;
        const k = KNOWN.find((x) => x.fn === c.fn && x.when(c))!;
        (by[`${k.fn}: ${k.reason.split(":")[0]}`] ??= []).push(i);
      });
      setWarningHandler(null);
      writeFileSync(`${process.env.FUZZ_DUMP}/${EXP}-known.json`, JSON.stringify(by, null, 1));
    }
  });
});
