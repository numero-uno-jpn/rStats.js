// R's random number generators and the generator's state on covering arrays of their options, the classes of their
// arguments and the generator's kind (1.35.1 P3, briefs/check-1.35.1.ja.md; experiments/fuzz1351-distributions-random.R,
// the arrays briefs/check-1.35.1/arrays/fuzz1351-distributions-random.json). Each case sets its seed rseed with the kind
// of its row (rng: Mersenne-Twister, L'Ecuyer-CMRG, or sample.kind Rounding), draws, and draws one uniform afterwards
// (nxt: the number of uniforms used must agree); the kinds are put back to R's default after each case. The
// comparison is test/random.test.ts's: relative 1e-12 at every size (the last digits of log, exp, tan and the like
// differ between R's C library and V8), which for the discrete values and the state's integers is exact.
import { describe, expect, it } from "vitest";
import * as rs from "../src/index.js";
import { getRandomSeed, RNGkind, runif, sampleInt, setRandomSeed, setSeed } from "../src/index.js";
import { mvrnorm } from "../src/random/mvrnorm.js";
import { r2dtable } from "../src/random/r2dtable.js";
import { rWishart } from "../src/random/wishart.js";
import { rsmirnov } from "../src/entries/distributions.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-distributions-random";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;
const num1 = (v: unknown): number => nums(v)[0]!;
const TOL = 1e-12;

/** Sets the kind of the case and its seed, draws, then the next uniform; the kinds back to R's default */
function seeded(i: Input, f: () => number[]): Fields {
  try {
    RNGkind({ kind: i.rng === "lecuyer" ? "L'Ecuyer-CMRG" : "Mersenne-Twister", sampleKind: i.rng === "rounding" ? "Rounding" : "Rejection" });
    setSeed(num1(i.rseed));
    const x = f();
    return { v: x, nxt: runif(1) };
  } finally {
    RNGkind({ kind: "default", sampleKind: "default" });
  }
}
/** The summary of a large n: the sum, the index-weighted sum and the last 5 (oracle/random.R's summ) */
const summ = (v: number[]): number[] => [v.reduce((a, b) => a + b, 0), v.reduce((a, b, k) => a + b * (k + 1), 0), ...v.slice(-5)];
const rcall = (f: (i: Input, o: Opts) => number[]): FuzzCall => ({
  call: (i, o) => seeded(i, () => (i.summary === true ? summ(f(i, o)) : f(i, o))),
  relTol: TOL,
  options: { warnings: false },
});

// The families: the parameters passed by position (R's order) and those passed in the options (R's names).
type RFn = (n: number, ...args: unknown[]) => number[];
const FAMILIES: Record<string, { pos: string[]; named: string[] }> = {
  runif: { pos: [], named: ["min", "max"] },
  rnorm: { pos: [], named: ["mean", "sd"] },
  rexp: { pos: [], named: ["rate"] },
  rlnorm: { pos: [], named: ["meanlog", "sdlog"] },
  rlogis: { pos: [], named: ["location", "scale"] },
  rcauchy: { pos: [], named: ["location", "scale"] },
  rweibull: { pos: ["shape"], named: ["scale"] },
  rgamma: { pos: ["shape"], named: ["rate", "scale"] },
  rchisq: { pos: ["df"], named: ["ncp"] },
  rt: { pos: ["df"], named: ["ncp"] },
  rf: { pos: ["df1", "df2"], named: ["ncp"] },
  rbeta: { pos: ["shape1", "shape2"], named: ["ncp"] },
  rpois: { pos: ["lambda"], named: [] },
  rgeom: { pos: ["prob"], named: [] },
  rnbinom: { pos: ["size"], named: ["prob", "mu"] },
  rbinom: { pos: ["size", "prob"], named: [] },
  rhyper: { pos: ["m", "n", "k"], named: [] },
  rsignrank: { pos: ["n"], named: [] },
  rwilcox: { pos: ["m", "n"], named: [] },
};
const CALLS: Record<string, FuzzCall> = {};
for (const [fn, { pos, named }] of Object.entries(FAMILIES)) {
  const f = (rs as unknown as Record<string, RFn>)[fn]!;
  const count = ["rhyper", "rsignrank", "rwilcox"].includes(fn) ? "nn" : "n";
  CALLS[fn] = rcall((i) => {
    const params: Opts = {};
    for (const p of named) if (i[p] !== undefined) params[p] = num1(i[p]);
    const args = pos.map((p) => num1(i[p]));
    return f(num1(i[count]), ...args, ...(named.length ? [params] : []));
  });
}
const matrixOf = (m: { m: unknown; nrow: number }): number[][] => rows(m.m, m.nrow);
CALLS.rmultinom = rcall((i) => rs.rmultinom(num1(i.n), num1(i.size), nums(i.prob)).flat());
CALLS.sample = rcall((i, o) => rs.sample(nums(i.x), { ...o, ...(o.prob === undefined ? {} : { prob: nums(o.prob) }) }));
CALLS["sample.int"] = rcall((i, o) => sampleInt(num1(i.n), { ...o, ...(o.prob === undefined ? {} : { prob: nums(o.prob) }) }).map((k) => k + 1));
CALLS.r2dtable = rcall((i) => r2dtable(num1(i.n), nums(i.r), nums(i.c)).flatMap((t) => t.flat()));
CALLS.rsmirnov = rcall((i, o) => rsmirnov(num1(i.n), nums(i.sizes), { ...o, ...(i.z == null ? {} : { z: nums(i.z) }) }));
// mvrnorm in 3 or more dimensions: the draws depend on the signs of the eigenvectors, which are LAPACK's dsyevr's in R
// and rStats.js's own there (src/random/mvrnorm.ts, the owner's decision of 2026-11-25): only the uniforms used are
// compared (the values of 1 and 2 dimensions are R's)
CALLS.mvrnorm = {
  ...rcall((i, o) => mvrnorm(num1(i.n), nums(i.mu), matrixOf(i.Sigma), o).flat()),
  options: (c) => ({ warnings: false, ...(c.input.Sigma.nrow >= 3 ? { skip: ["v"] } : {}) }),
};
CALLS.rWishart = rcall((i) => rWishart(num1(i.n), num1(i.df), matrixOf(i.Sigma)).flatMap((m) => m.flat()));

/** The state after a call: .Random.seed, three uniforms and sample.int(100, 2) */
const stateValue = (): Fields => {
  const seed = Array.from(getRandomSeed());
  return { seed, u: runif(3), i: sampleInt(100, { size: 2 }).map((k) => k + 1) };
};
const setKind = (rng: string): void => {
  RNGkind({ kind: rng === "lecuyer" ? "L'Ecuyer-CMRG" : "Mersenne-Twister", sampleKind: rng === "rounding" ? "Rounding" : "Rejection" });
};
const stateCall = (f: (i: Input, o: Opts) => Fields): FuzzCall => ({
  call: (i, o) => {
    try {
      return f(i, o);
    } finally {
      RNGkind({ kind: "default", sampleKind: "default" });
    }
  },
  relTol: TOL,
  options: { warnings: false },
});
CALLS["set.seed"] = stateCall((i) => {
  setKind(i.rng);
  setSeed(num1(i.seed));
  return stateValue();
});
CALLS.RNGkind = stateCall((i, o) => {
  setKind(i.rng);
  setSeed(num1(i.rseed));
  const prev = RNGkind(o);
  return { prevKind: [prev.kind], prevSample: [prev.sampleKind], ...stateValue() };
});
CALLS[".Random.seed"] = stateCall((i) => {
  setKind(i.rng);
  setSeed(num1(i.rseed));
  if (num1(i.skip) > 0) runif(num1(i.skip));
  return stateValue();
});
CALLS[".Random.seed<-"] = stateCall((i) => {
  setSeed(1);
  setRandomSeed(nums(i.state));
  return stateValue();
});

const par = (c: FuzzCase, k: string, def = NaN): number => (c.input[k] === undefined ? def : num1(c.input[k]));
// experiments/check1351-p3a-log.md section 6
const KNOWN: KnownFuzz[] = [
  { fn: "rlogis", when: (c) => par(c, "scale", 1) < 0, reason: "D1141 (NEW-rand-1): R's rlogis draws with a negative scale (location + scale logit(u), the mirror image), where dlogis, plogis and qlogis are NaN; rStats.js NaN, as its density, without drawing differently (the next uniform agrees)" },
  { fn: "rweibull", when: (c) => par(c, "scale", 1) === 0 && !(par(c, "shape") > 0), reason: "D1142 (NEW-rand-2): R's rweibull with scale 0 is 0 whatever the shape (also shape 0, which defines no distribution); rStats.js NaN for a shape that is not positive" },
  { fn: "rWishart", when: (c) => Number.isNaN(par(c, "df")), reason: "D1143 (NEW-rand-3): R's rWishart with df NaN returns NaN matrices; rStats.js stops (\"inconsistent degrees of freedom and dimension\", as for any df below the dimension)" },
  { fn: "rWishart", when: (c) => !(par(c, "n") > 0), reason: "D1143 (NEW-rand-4): R's rWishart(n, df, Sigma) with n = 0, -1, NA or NaN returns one matrix (and uses its draws) instead of none or an error; rStats.js none for 0 and an error for the others" },
  { fn: "rWishart", when: (c) => c.r.error?.includes("not positive-definite") === true, reason: "D0401's kind: R's rWishart stops for a singular Sigma (\"'scal' matrix is not positive-definite\", its Cholesky factor); rStats.js draws from the positive semidefinite Sigma" },
  { fn: "mvrnorm", when: (c) => c.r.error?.includes("non-conformable") === true && !Number.isInteger(par(c, "n")), reason: "D0401's kind: MASS's mvrnorm stops for a non-integer n above one dimension (\"non-conformable arguments\": matrix(rnorm(n p), n) does not fill); rStats.js truncates n, as rnorm" },
  { fn: "mvrnorm", when: (c) => c.opts.tol !== undefined && num1(c.opts.tol) < 1e-8 && (c.factors?.sform === "nearSingular" || c.factors?.sform === "singular"), reason: "D1144 (NEW-rand-5, rounding): with tol below 1e-8 the check of a singular Sigma (the near-singular one is singular after its rounding to 6 decimals) is decided by the sign of eigenvalues of the order of 1e-17, which R's LAPACK and rStats.js round differently" },
  { fn: "rf", when: (c) => c.input.ncp !== undefined && par(c, "df1") === 0, reason: "D0282: R's noncentral rf with df1 = 0 is Inf or NaN depending on the draw (division by df1 = 0); rStats.js NaN, after the same draws (seed 1351014)" },
  ...["rt", "rf"].map((fn) => ({ fn, when: (c: FuzzCase) => c.input.ncp !== undefined && ["df", "df1", "df2"].some((k) => par(c, k, 0) === Infinity), reason: "D0281: R's noncentral rt and rf with an infinite df are NaN (\"NAs produced\"); rStats.js the limits, from the same draws" })),
];

describe("random numbers and the generator's state on covering arrays against R (fuzz1351-distributions-random)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
void (null as unknown as FuzzCase);
