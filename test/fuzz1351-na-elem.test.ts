// Missing values in the arguments of the elementwise functions against R (1.43.0 stage 3, briefs/na-143.ja.md section 3,
// experiments/fuzz1351-na-elem.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-na-elem.json): each case gives one
// argument a missing value (R's NA or NaN; rStats.js's NaN). The values within 1e-10 (relative above 1), R's NA as NaN
// (D0399); the generators also the next two uniforms (whether the stream moved). R's warnings are not compared (the
// distribution functions return NaN without R's "NaNs produced", design rule 1).
import { describe, expect, it } from "vitest";
import * as R from "../src/api-reference.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-na-elem";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const A = R as unknown as Record<string, (...a: any[]) => any>;
type In = Record<string, unknown>;
const n1 = (v: unknown): number => nums(v)[0]!;
const OPT = { tol: 1e-10, warnings: false };
/** A 2 x 2 matrix recorded by columns (R's as.vector), as rows */
const mat2 = (v: unknown): number[][] => {
  const a = nums(v);
  return [[a[0]!, a[2]!], [a[1]!, a[3]!]];
};

// the families: the parameters after the first argument passed by position and those passed in the options
const FAMILIES: Record<string, { pos: string[]; named: string[] }> = {
  norm: { pos: [], named: ["mean", "sd"] }, lnorm: { pos: [], named: ["meanlog", "sdlog"] }, unif: { pos: [], named: ["min", "max"] },
  exp: { pos: [], named: ["rate"] }, logis: { pos: [], named: ["location", "scale"] }, cauchy: { pos: [], named: ["location", "scale"] },
  weibull: { pos: ["shape"], named: ["scale"] }, gamma: { pos: ["shape"], named: ["rate"] }, chisq: { pos: ["df"], named: [] },
  t: { pos: ["df"], named: [] }, f: { pos: ["df1", "df2"], named: [] }, beta: { pos: ["shape1", "shape2"], named: [] },
  binom: { pos: ["size", "prob"], named: [] }, pois: { pos: ["lambda"], named: [] }, geom: { pos: ["prob"], named: [] },
  nbinom: { pos: ["size"], named: ["prob"] }, hyper: { pos: ["m", "n", "k"], named: [] }, signrank: { pos: ["n"], named: [] },
  wilcox: { pos: ["m", "n"], named: [] }, tukey: { pos: ["nmeans", "df"], named: [] }, invgamma: { pos: ["alpha"], named: ["beta"] },
  kumar: { pos: ["a", "b"], named: [] }, pareto: { pos: [], named: ["a", "b"] }, triang: { pos: [], named: ["a", "b", "c"] },
  laplace: { pos: [], named: ["mu", "sigma"] },
};
const named = (i: In, names: string[]): Record<string, number> => Object.fromEntries(names.map((p) => [p, n1(i[p])]));

/** A generator's draws (flattened) and the next two uniforms, from the case's seed */
const drawn = (i: In, f: () => unknown): Fields => {
  R.setSeed(n1(i.rseed));
  const v = [f()].flat(3) as number[];
  return { v, u: R.runif(2) };
};

const CALLS: Record<string, FuzzCall> = {};
for (const [fam, { pos, named: nm }] of Object.entries(FAMILIES)) {
  for (const k of ["d", "p", "q"]) {
    const f = A[k + fam];
    if (f === undefined) continue;
    CALLS[k + fam] = { call: (i) => ({ v: f(nums(i.x), ...pos.map((p) => n1(i[p])), named(i, nm)) }), options: OPT };
  }
  const r = A[`r${fam}`];
  if (r === undefined || fam === "tukey") continue;
  const first = ["hyper", "signrank", "wilcox"].includes(fam) ? "nn" : "n";
  CALLS[`r${fam}`] = { call: (i) => drawn(i, () => r(n1(i[first]), ...pos.map((p) => n1(i[p])), ...(nm.length ? [named(i, nm)] : []))), options: OPT };
}
// (R's qtukey is accurate to about 4 digits: D0005)
CALLS.qtukey = { ...CALLS.qtukey!, options: { ...OPT, tol: 1e-4 } };
Object.assign(CALLS, {
  dmultinom: { call: (i) => ({ v: R.dmultinom(nums(i.x), nums(i.prob)) }), options: OPT },
  rmultinom: { call: (i) => drawn(i, () => R.rmultinom(n1(i.n), n1(i.size), nums(i.prob))), options: OPT },
  sample: { call: (i) => drawn(i, () => R.sample(nums(i.x), { size: n1(i.size) })), options: OPT },
  "sample.int": { call: (i) => drawn(i, () => R.sampleInt(n1(i.n), { size: n1(i.size) }).map((k) => k + 1)), options: OPT },
  r2dtable: { call: (i) => drawn(i, () => R.r2dtable(n1(i.n), nums(i.r), nums(i.c))), options: OPT },
  mvrnorm: {
    call: (i) => {
      R.setSeed(n1(i.rseed));
      const m = R.mvrnorm(n1(i.n), nums(i.mu), mat2(i.Sigma));
      // (R's matrix by columns)
      return { v: [0, 1].flatMap((j) => m.map((row) => row[j]!)), u: R.runif(2) };
    },
    options: OPT,
  },
  rWishart: { call: (i) => drawn(i, () => R.rWishart(n1(i.n), n1(i.df), mat2(i.Sigma)).map((m) => [0, 1].flatMap((j) => m.map((row) => row[j]!)))), options: OPT },
  psmirnov: { call: (i) => ({ v: R.psmirnov(nums(i.x), nums(i.sizes)) }), options: OPT },
  qsmirnov: { call: (i) => ({ v: R.qsmirnov(nums(i.x), nums(i.sizes)) }), options: OPT },
  rsmirnov: { call: (i) => drawn(i, () => R.rsmirnov(n1(i.n), nums(i.sizes))), options: OPT },
  pbirthday: { call: (i) => ({ v: R.pbirthday(n1(i.n), { classes: n1(i.classes), coincident: n1(i.coincident) }) }), options: OPT },
  qbirthday: { call: (i) => ({ v: R.qbirthday(n1(i.prob), { classes: n1(i.classes), coincident: n1(i.coincident) }) }), options: OPT },
  pmvnorm: { call: (i) => ({ v: R.pmvnorm(nums(i.lower), nums(i.upper), { sigma: mat2(i.sigma) }).value }), options: { ...OPT, tol: 1e-3 } },
  qmvnorm: { call: (i) => ({ v: R.qmvnorm(n1(i.p), { sigma: mat2(i.sigma) }) }), options: { ...OPT, tol: 1e-3 } },
  pmvt: { call: (i) => ({ v: R.pmvt(nums(i.lower), nums(i.upper), n1(i.df), { sigma: mat2(i.sigma) }).value }), options: { ...OPT, tol: 1e-3 } },
  qmvt: { call: (i) => ({ v: R.qmvt(n1(i.p), n1(i.df), { sigma: mat2(i.sigma) }) }), options: { ...OPT, tol: 1e-3 } },
  pbvnorm: { call: (i) => ({ v: R.pbvnorm(nums(i.lower), nums(i.upper), n1(i.rho)) }), options: { ...OPT, tol: 1e-6 } },
  gamma: { call: (i) => ({ v: R.gamma(n1(i.x)) }), options: OPT },
  lgamma: { call: (i) => ({ v: R.lgamma(n1(i.x)) }), options: OPT },
  factorial: { call: (i) => ({ v: R.factorial(n1(i.x)) }), options: OPT },
  lfactorial: { call: (i) => ({ v: R.lfactorial(n1(i.x)) }), options: OPT },
  digamma: { call: (i) => ({ v: R.digamma(n1(i.x)) }), options: OPT },
  trigamma: { call: (i) => ({ v: R.trigamma(n1(i.x)) }), options: OPT },
  psigamma: { call: (i) => ({ v: R.psigamma(n1(i.x), n1(i.deriv)) }), options: OPT },
  beta: { call: (i) => ({ v: R.beta(n1(i.a), n1(i.b)) }), options: OPT },
  lbeta: { call: (i) => ({ v: R.lbeta(n1(i.a), n1(i.b)) }), options: OPT },
  choose: { call: (i) => ({ v: R.choose(n1(i.n), n1(i.k)) }), options: OPT },
  lchoose: { call: (i) => ({ v: R.lchoose(n1(i.n), n1(i.k)) }), options: OPT },
  besselI: { call: (i) => ({ v: R.besselI(n1(i.x), n1(i.nu)) }), options: OPT },
  besselK: { call: (i) => ({ v: R.besselK(n1(i.x), n1(i.nu)) }), options: OPT },
  besselJ: { call: (i) => ({ v: R.besselJ(n1(i.x), n1(i.nu)) }), options: OPT },
  besselY: { call: (i) => ({ v: R.besselY(n1(i.x), n1(i.nu)) }), options: OPT },
  gammainc: {
    call: (i) => {
      const g = R.gammainc(n1(i.x), n1(i.a));
      return { v: [g.lower, g.upper] };
    },
    options: OPT,
  },
  erfinv: { call: (i) => ({ v: R.erfinv(n1(i.y)) }), options: OPT },
  erfcinv: { call: (i) => ({ v: R.erfcinv(n1(i.y)) }), options: OPT },
} satisfies Record<string, FuzzCall>);

const arg = (c: FuzzCase): string => c.factors?.naArg ?? "";
const rErr = (c: FuzzCase, re: RegExp): boolean => re.test(c.r.error ?? "");
const KNOWN: KnownFuzz[] = [
  { fn: "rWishart", when: (c) => arg(c) === "default" || arg(c) === "df", reason: "D1143: R returns one matrix for n NA or NaN and NaN matrices for df NA; rStats.js stops" },
  { fn: "pbvnorm", when: (c) => rErr(c, /contains NA|missing value where/), reason: "D1421: mvtnorm's pmvnorm stops on a missing bound or correlation; rStats.js's pbvnorm returns NaN" },
  { fn: "gammainc", when: (c) => rErr(c, /real numbers|missing value where/), reason: "D1421: pracma's gammainc stops on a missing argument; rStats.js returns NaN" },
  { fn: "pbirthday", when: (c) => arg(c) === "default" && rErr(c, /NA\/NaN argument/), reason: "D1421: R's pbirthday stops on a missing number of people; rStats.js returns NaN" },
  { fn: "qbirthday", when: (c) => arg(c) === "default" && rErr(c, /missing value where/), reason: "D1421: R's qbirthday stops on a missing probability; rStats.js returns NaN" },
  { fn: "psmirnov", when: (c) => arg(c) === "default" && rErr(c, /missing value where/), reason: "D1422 (r-fails): R's psmirnov stops on a missing q; rStats.js returns NaN there" },
];

describe("missing values in the arguments of the elementwise functions against R (fuzz1351-na-elem)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
