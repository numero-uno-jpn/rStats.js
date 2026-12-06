// The density, distribution and quantile functions of R's 20 families on covering arrays of their options and of the
// classes of their points and parameters (1.35.1 P3, briefs/check-1.35.1.ja.md; experiments/fuzz1351-distributions-dpq.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-distributions-dpq.json). Each case is one call on a few points of one
// class. The comparison is that of test/fuzz135-descdist.test.ts (the area's tolerance, unchanged): on the scale
// sign(v) (800 + log|v|) within 6e-10, a relative tolerance of 6e-10 (800 + log|v|). R's warnings are not compared (the
// distribution functions return NaN for invalid parameters without R's warnings, design rule 1).
import { describe, expect, it } from "vitest";
import * as dist from "../src/entries/distributions.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-distributions-dpq";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const num1 = (v: unknown): number => nums(v)[0]!;
/** The scale of the comparisons: sign(v) (800 + log|v|) (0 at 0; NaN and the infinities kept) */
const logScale = (x: number): number => (x === 0 || !Number.isFinite(x) ? x : Math.sign(x) * (800 + Math.log(Math.abs(x))));
const OPTIONS: CompareOptions = { tol: 6e-10, warnings: false };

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
const CALLS: Record<string, FuzzCall> = {};
for (const [fam, { pos, named }] of Object.entries(FAMILIES)) {
  for (const k of ["d", "p", "q"]) {
    const f = (dist as unknown as Record<string, DistFn | undefined>)[k + fam];
    if (f === undefined) continue;
    CALLS[k + fam] = {
      call: (i, o): Fields => {
        const params: Opts = {};
        for (const p of named) if (i[p] !== undefined) params[p] = num1(i[p]);
        return { v: f(nums(i.x), ...pos.map((p) => num1(i[p])), { ...params, ...o }) };
      },
      map: { v: logScale },
      options: OPTIONS,
    };
  }
}

const hasNcp = (c: FuzzCase): boolean => c.input.ncp !== undefined;
/** A parameter of the case (its default where not given: NaN unless one is named) */
const par = (c: FuzzCase, k: string, def = NaN): number => (c.input[k] === undefined ? def : num1(c.input[k]));
const xs = (c: FuzzCase): number[] => nums(c.input.x);
/** The smallest tail probability of a quantile case's p (min(p, 1 - p), from the log with log.p) */
const tailP = (c: FuzzCase): number =>
  Math.min(...xs(c).filter((v) => !Number.isNaN(v)).map((v) => (c.opts["log.p"] === true ? Math.exp(v) : v)).map((p) => Math.min(p, 1 - p)).filter((p) => p > 0));

const KNOWN: KnownFuzz[] = [
  // ---- 1.34.1's known differences (test/fuzz135-descdist.test.ts), the same conditions ----
  { fn: "dchisq", when: hasNcp, reason: "D1018: R's noncentral dchisq loses accuracy in the tails (1.34.1, experiments/check135-descdist-log.md)" },
  { fn: "pchisq", when: hasNcp, reason: "D0003: noncentral upper tails (and the log of a lower tail near 1) from 1 - lower tail in R" },
  { fn: "qchisq", when: hasNcp, reason: "D0003: R's noncentral qchisq inverts with low accuracy and is cut off in the tails" },
  { fn: "dt", when: hasNcp, reason: "D0003: R's noncentral dt is computed from pt (its help page); D1020 for df < 1" },
  { fn: "pt", when: hasNcp, reason: "D0003 (upper tails, |ncp| > 37.62); D1020: R's noncentral pt with df < 1" },
  { fn: "qt", when: hasNcp, reason: "D0003: R's noncentral qt inverts its pt with low accuracy and is cut off in the tails" },
  { fn: "df", when: hasNcp, reason: "D0003: R's noncentral df in the tails (via its noncentral beta density)" },
  { fn: "pf", when: hasNcp, reason: "D0003 (upper tails, ncp = 0 through the noncentral algorithm); D1019 (absolute error up to 1e-9 in the lower tail)" },
  { fn: "qf", when: hasNcp, reason: "D0003: R's noncentral qf inverts its noncentral pf" },
  { fn: "pbeta", when: hasNcp, reason: "D0003; D1019: R's noncentral pbeta has an absolute error up to about 1e-9" },
  { fn: "qbeta", when: hasNcp, reason: "D0003: R's noncentral qbeta inverts its noncentral pbeta" },
  { fn: "qf", when: (c) => !hasNcp(c), reason: "D1021: R's central qf loses the quantiles near 0" },
  { fn: "qsignrank", when: (c) => nums(c.input.x).includes(-Infinity), reason: "D0414: log p = -Inf: R NaN, rStats.js the lower end of the support" },
  { fn: "qwilcox", when: (c) => nums(c.input.x).includes(-Infinity), reason: "D0414: log p = -Inf: R NaN, rStats.js the lower end of the support" },
  // ---- 1.35.1 P3 (experiments/check1351-p3a-log.md section 2; probe 1 experiments/check1351-p3a-dpq-probe1.{R,txt}, the
  // mpmath values in the log) ----
  { fn: "pbeta", when: (c) => (par(c, "shape1") === 0 || par(c, "shape2") === 0) && xs(c).some((v) => v < 0), reason: "D0359: pbeta with a shape 0 below the support: R 0.5 or 1 (probe 1: pbeta(-Inf, 0, 0) 0.5, pbeta(-Inf, 0, 3) 1), rStats.js 0" },
  { fn: "df", when: (c) => !hasNcp(c) && xs(c).includes(Infinity) && par(c, "df1") < 2, reason: "D0197: df(Inf, df1, df2) with df1 < 2: R NaN (probe 1: df(Inf, 0.5, 0.003)), rStats.js 0; in the same case NEW-dist-1 (D0034's kind): R's central df at x = 1e300 with a df below 1e-100 is -Inf where the log density is finite (df(1e300, 6.1e-117, 4.5e-273, log) R -Inf, mpmath -1318.574129436, rStats.js the same)" },
  { fn: "qgamma", when: (c) => par(c, "scale") <= 0 || par(c, "rate") < 0 || par(c, "shape") < 0, reason: "D0476: qgamma with a scale <= 0 (or a negative shape) is NaN also at p = 0 and 1; R returns the ends of the support there (probe 1)" },
  { fn: "qnbinom", when: (c) => par(c, "size") < 0, reason: "D0475: qnbinom with a negative size is NaN, also at p = 0 and 1 where R returns 0 (probe 1)" },
  { fn: "qnbinom", when: (c) => c.r.error?.includes("elapsed time limit") === true && (par(c, "mu") > 1e100 || par(c, "prob") < 1e-100), reason: "D0961's kind: R's qnbinom does not return within 20 s for a mean above 1e100 (size 0.3 and mu 1.4e207; size 178 and prob 2e-272)" },
  { fn: "qhyper", when: (c) => c.opts["log.p"] === true && xs(c).includes(-Infinity), reason: "D0414: log p = -Inf: R NaN, rStats.js the end of the support (probe 1)" },
  { fn: "qhyper", when: (c) => tailP(c) < 1e-12, reason: "D0220: R's qhyper for a tail probability below about 1e-12 (probe 1: R's phyper gives the quantile 4 that rStats.js gives, R's qhyper 12)" },
  { fn: "qsignrank", when: (c) => tailP(c) < 1e-12, reason: "D0413, D0973: R's qsignrank in the far tails (probe 1: R's own psignrank brackets rStats.js's quantiles 9357, 101924, 100140, not R's 0, 101923, 100135)" },
  { fn: "qwilcox", when: (c) => tailP(c) < 1e-12, reason: "D0413: R's qwilcox in the far tails (probe 1: R's own pwilcox brackets rStats.js's quantiles 6433, 5646, 6466, 5396, 104, 1276, not R's)" },
  { fn: "pgamma", when: (c) => par(c, "rate") === 0 && xs(c).includes(Infinity), reason: "D0419's kind: pgamma(Inf, shape, rate = 0): R NaN (Inf × 0, probe 1), rStats.js 1" },
  { fn: "dweibull", when: (c) => xs(c).some((v) => Number.isFinite(v) && (v / (par(c, "scale") || 1)) ** par(c, "shape") === Infinity), reason: "D0202: R's dweibull where (x / scale)^shape overflows: NaN (probe 1: dweibull(1e300, 200)), rStats.js 0" },
  { fn: "dbeta", when: (c) => hasNcp(c) && ((xs(c).some((v) => v === 0 || v === 1) && Math.max(par(c, "shape1"), par(c, "shape2")) >= 1e10) || par(c, "ncp") >= 1e100), reason: "D1123 (NEW-dist-2, D0363's and D0036's kind): R's noncentral dbeta is NaN at x = 0 or 1 with a shape of 1e10 or more, where the density is 0 (probe 1: dbeta(1, 21.2, 1.2e69, ncp = 52531) NaN, the central one 0), and at every x with an ncp above 1e100, where the log density is about -ncp (1 - x) / 2 (rStats.js -1.4694e176 at x = 0.75, ncp = 1.18e177)" },
  { fn: "qunif", when: (c) => { const a = Math.abs(par(c, "min", 0)), b = Math.abs(par(c, "max", 1)); return a > 0 && b > 0 && Math.max(a, b) > 1e15 * Math.min(a, b); }, reason: "D1124 (NEW-dist-3, D0407's kind): R's qunif as min + p (max - min) cancels where |min| or |max| is 1e15 times the other: 0 for qunif(1, -2.5e198, 2.787), qunif(1.3e-121, -1.25e256, lower.tail = FALSE) and qunif(2.1e-76, -1615.9, 1.7e-131, lower.tail = FALSE), rStats.js 2.787, -1.6e135 and -3.4e-73" },
  { fn: "qweibull", when: (c) => c.opts["log.p"] === true && xs(c).some((v) => v < -708), reason: "D0049: R's qweibull at a log p whose exp underflows: 0 (qweibull(-3050.4, 16.989, log.p = TRUE), truth exp(-3050.4 / 16.989) = e^-179.5)" },
  { fn: "qt", when: (c) => !hasNcp(c) && c.opts["log.p"] === true && xs(c).some((v) => v < -300), reason: "D1125 (NEW-dist-4, D0193's kind): R's central qt at a log p below -300 loses digits (qt(-468.0916, 1.66, log.p = TRUE) R -1.7025e122, mpmath -1.6957486969319e122, rStats.js the same)" },
  { fn: "dhyper", when: (c) => c.opts.log === true && Math.max(par(c, "m"), par(c, "n")) > 1e10, reason: "D1126 (NEW-dist-5): R's dhyper on the log scale near 0 with m or n above 1e10 (dhyper(1, 412141592897, 7, 1, log = TRUE) R 4e-6 relative off, mpmath -1.69844541792945e-11, rStats.js the same)" },
  { fn: "dlogis", when: (c) => xs(c).some((v) => Number.isFinite(v) && Math.abs(v - par(c, "location", 0)) / par(c, "scale", 1) > 700) && par(c, "scale", 1) < 1e-50, reason: "D1127 (NEW-dist-6, D0368's kind): R's dlogis with a tiny scale where exp(-|x - location| / scale) underflows though the density, divided by the scale, does not: 0 (dlogis(2.05e-185, 0, 2.41e-188) R 0, mpmath 9.5767931725e-182, rStats.js the same)" },
  { fn: "dcauchy", when: (c) => xs(c).some((v) => { const z = (v - par(c, "location", 0)) / par(c, "scale", 1); return Number.isFinite(v) && Math.PI * par(c, "scale", 1) * (1 + z * z) === Infinity; }), reason: "D0200, D0042: R's dcauchy as 1 / (pi scale (1 + z^2)), whose denominator overflows: 0 (log -Inf) where the density is subnormal or its log finite (dcauchy(-2.7e158) R 0, truth 1 / (pi z^2) = 4.3e-318)" },
  { fn: "dlnorm", when: (c) => par(c, "sdlog", 1) > 0 && par(c, "sdlog", 1) < 1e-15, reason: "D1128 (NEW-dist-7): R's log x - meanlog rounds to 0 where the difference is about 1e-17 and sdlog below 1e-15 makes it count: R the density at the mode (dlnorm(5427558.721880707, 15.507, 5.02e-253) R 1.46e245, mpmath 1.5e-89556081697093514637272…; dlnorm(2.275045381235993, 0.822, 5.16e-19) R 3.4e17, mpmath 5.5717168357e-257, rStats.js the same)" },
  { fn: "plnorm", when: (c) => par(c, "sdlog", 1) >= 0 && par(c, "sdlog", 1) < 1e-15, reason: "D1128 (NEW-dist-7): R's log q - meanlog, rounded, decides where sdlog is 0 or below 1e-15 (the side of the point mass at exp(meanlog) for sdlog 0: plnorm(922.41939924003941, 6.827, 0) R 1, log q - meanlog -1.57e-17 by mpmath so 0, rStats.js 0 since 1.35.1); for sdlog > 0 R 0.5 (plnorm(0.056983131132034036, -2.865, 4.3e-238) R 0.5, mpmath 1; plnorm(1.8663786452864723, 0.624, 4.5e-39) R 0.5, mpmath 8.4e-8188839562352687201473018201778219286817341)" },
  { fn: "dgamma", when: (c) => xs(c).some((v) => v > 0 && v < 2.3e-308) && par(c, "shape") < 1e-100, reason: "D1129 (NEW-dist-8): R's dgamma at the smallest normal x with a shape below 1e-100 is 0 (dgamma(2.2250738585072014e-308, 4.5e-278, rate = 3.4e-54) R 0, mpmath 2.0214874434206255e30, rStats.js the same)" },
  { fn: "pweibull", when: (c) => xs(c).some((v) => Number.isFinite(v) && v / par(c, "scale", 1) === Infinity) && par(c, "shape") < 1, reason: "D1130 (NEW-dist-9): R's pweibull where x / scale overflows and the shape is tiny: R -Inf for the log upper tail, the value -(x / scale)^shape = -1 (pweibull(1e300, 2.26e-89, 2.37e-267, lower.tail = FALSE, log.p = TRUE), mpmath -1)" },
  { fn: "pf", when: (c) => !hasNcp(c) && par(c, "df2") < 1e-100 && xs(c).some((v) => Number.isFinite(v) && (v * par(c, "df1")) / par(c, "df2") > 1e16), reason: "D1131 (NEW-dist-10): R's central pf where df1 q / (df1 q + df2) rounds to 1 (df2 below 1e-100): 1 (pf(1e300, 16.653, 8.8e-117, log.p = TRUE) R 0, mpmath at 800 digits -261.0566871132975, rStats.js the same)" },
  { fn: "dnbinom", when: (c) => par(c, "size") === 0 && xs(c).some((v) => v > 0 && v < 1e-7), reason: "D1132 (NEW-dist-11): dnbinom(1e-9, size = 0, mu): R NaN (probe 1; 0 at x = 0), rStats.js takes 1e-9 as the integer 0 (R's tolerance for non-integers) and gives 1" },
  // ---- the fourth seed 1351014 (experiments/check1351-p3a-log.md section 3; probe experiments/check1351-p3c-dpq-probe1.{R,txt},
  // mpmath experiments/check1351-p3c-dpq-mpmath1.{py,txt}) ----
  { fn: "dlnorm", when: (c) => xs(c).some((v) => Number.isFinite(v) && v * par(c, "sdlog", 1) === Infinity), reason: "D1133 (NEW-dist-12, D0279's kind): R's dlnorm where x sdlog overflows: 0 and -Inf on the log scale (dlnorm(1e300, 11.927, 8.99e52, log = TRUE) R -Inf, mpmath -813.62493416352314, rStats.js the same)" },
  { fn: "pcauchy", when: (c) => xs(c).some((v) => Number.isFinite(v) && Math.abs((v - par(c, "location", 0)) / par(c, "scale", 1)) === Infinity), reason: "D0279: R's pcauchy where (x - location) / scale overflows: 0 and 1 (-Inf and 0 in logs) although the tail is subnormal or its log finite (pcauchy(-1e100, 13.048, 1.46e-213, log.p = TRUE) R -Inf, mpmath -721.47242938240007; pcauchy(1e300, 0, 5.5e-15, log.p = TRUE) R 0, mpmath -1.7576531795977083e-315; rStats.js the same)" },
  { fn: "qcauchy", when: (c) => c.opts["log.p"] === true && xs(c).some((v) => v < -708), reason: "D0049's kind: R's qcauchy at a log p whose exp underflows: -Inf although a small scale brings the quantile into range (qcauchy(-1072.05, 0, 1.03e-188, log.p = TRUE) R -Inf, mpmath -e^638.04401145287735, rStats.js the same)" },
  { fn: "dgamma", when: (c) => par(c, "shape") < 1e-100 && c.opts.log !== true && nums((c.r.value as Opts | undefined)?.v).some((v, k) => v === 0 && xs(c)[k]! > 0), reason: "D1129 (NEW-dist-8): R's dgamma with a shape below 1e-100 underflows on the way (0 where its own log = TRUE is finite: dgamma(7.98e-282, 1.45e-120, scale = 9.56e-285) R 0, log -463.595033739635 in R and mpmath; rStats.js e^-463.595)" },
  { fn: "pgamma", when: (c) => par(c, "shape") === Infinity && (par(c, "rate", 1) < 1 || par(c, "scale", 1) > 1), reason: "D0419's kind: pgamma with shape = Inf and a rate below 1: R NaN (Inf x 0; probe: pgamma(50, Inf, rate = 2.1e-159, lower.tail = FALSE) NaN, 1 with the default rate), rStats.js the limit 1" },
  { fn: "qgamma", when: (c) => par(c, "shape") < 1e-100 && nums((c.r.value as Opts | undefined)?.v).includes(2.2250738585072014e-308), reason: "D1134 (NEW-dist-13): R's qgamma with a shape below 1e-100 and a scale above 1 returns the smallest normal double 2.225e-308 (probe: qgamma(0.912, 9.28e-158, scale = 1.31e17, lower.tail = FALSE), 0 with scale 1) where the quantile underflows (mpmath log q = -2.6194353412688241e157; rStats.js 0)" },
  { fn: "qchisq", when: (c) => par(c, "df") < 0, reason: "D0476's kind: qchisq with a negative df is NaN also at p = 0 and 1, where R returns 0 and Inf (probe: qchisq(c(-Inf, 0), -3.622, log.p = TRUE))" },
  { fn: "df", when: (c) => !hasNcp(c) && (par(c, "df1") > 1e100 || par(c, "df2") < 1e-100) && nums((c.r.value as Opts | undefined)?.v).some((v) => Number.isNaN(v)) && !xs(c).some((v) => Number.isNaN(v)), reason: "D0197's kind: R's central df with df1 above 1e100 or df2 below 1e-100 is NaN at x = Inf and near the lower end (probe: df(c(Inf, 2.15e-218), 6.58e121, 2.31e-216) NaN, -Inf with log = TRUE), where the density is 0 at Inf and e^-49.844503741695551 at 2.15e-218 (mpmath; rStats.js the same since 1.35.1, it was e^3.99)" },
  { fn: "df", when: (c) => !hasNcp(c) && c.opts.log === true && Math.min(par(c, "df1"), par(c, "df2")) < 1e-100 && Math.max(par(c, "df1"), par(c, "df2")) > 1e100 && nums((c.r.value as Opts | undefined)?.v).includes(-Infinity), reason: "D0197's kind (seed 1351015): R's central df with one df below 1e-100 and the other above 1e100 is -Inf on the log scale at a large x, where the log density is finite (df(3.05e234, 3.21e-231, 9.30e230, log = TRUE) R -Inf, mpmath -5957.885542777202, rStats.js the same)" },
  { fn: "dbeta", when: (c) => hasNcp(c) && par(c, "ncp") >= 1e10 && nums((c.r.value as Opts | undefined)?.v).some((v, k) => Number.isNaN(v) && !Number.isNaN(xs(c)[k]!)), reason: "D1123 (NEW-dist-2): R's noncentral dbeta is NaN from an ncp of 1e10 (probe: dbeta(c(1, 0.5), 0.3, 10.3, ncp = 1e10) NaN NaN; ncp = 5 gives 0 and 0.4003), where the density at 1 is 0 for shape2 > 1 and elsewhere about exp(-ncp (1 - x) / 2)" },
  { fn: "dnbinom", when: (c) => par(c, "size") < 1e-100 && par(c, "mu") > 1e100, reason: "D1132's kind (NEW-dist-11): R's dnbinom with a size below 1e-100 and mu above 1e100 is 0 at x = 0 (probe: dnbinom(1e-9, 1.01e-199, mu = 8.46e234, log = TRUE) -Inf; 1e-9 counts as 0 in R, probe), where the density is (size / (size + mu))^size (mpmath log -1.0089864742682863e-196, rStats.js the same)" },
  { fn: "ptukey", when: () => true, reason: "D0005, D0014, D0849: R's ptukey (8 digits at best; 0 for tiny lower tails; 1 to 300 % off at df 2)" },
  { fn: "qtukey", when: () => true, reason: "D0005, D0211: R's qtukey (4 digits; NaN with \"convergence failed\")" },
];

describe("d/p/q functions on covering arrays against R (fuzz1351-distributions-dpq)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
