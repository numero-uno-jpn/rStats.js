// integrate, optimize and uniroot of /numerics on covering arrays of their options, the input axes and extra factors
// (1.35.1 P2b, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-roots.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-roots.json). Each case names its function with the numbers that make
// it; the functions here are the experiment's, written with the same operations (x * x, not x ** 2).
//
// The comparison is relative (FuzzCall.relTol of test/helpers/fuzz.ts): the same algorithms (QUADPACK's dqags and
// dqagi, Brent's localmin and zeroin) on the same function values. The warnings are compared.
import { describe, expect, it } from "vitest";
import { setWarningHandler } from "../src/index.js";
import { integrate, optimize, uniroot } from "../src/entries/numerics.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-roots";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const TOL = 1e-12;

/** A call with rStats.js's warnings as R's are recorded (each once, in order) */
function warned<T extends Record<string, unknown>>(f: () => T): T & { warnings: string[] } {
  const w: string[] = [];
  const previous = setWarningHandler((m) => {
    if (!w.includes(m)) w.push(m);
  });
  try {
    return { ...f(), warnings: w };
  } finally {
    setWarningHandler(previous);
  }
}

const BASE: Record<string, (u: number, c: number) => number> = {
  poly: (u) => u * u * u - 2 * u + 1,
  gauss: (u) => Math.exp((-u * u) / 2),
  osc: (u) => Math.sin(5 * u),
  sing: (u) => 1 / Math.sqrt(Math.abs(u)),
  peak: (u) => 1 / (1e-4 + u * u),
  quad: (u, c) => (u - c) * (u - c),
  cos: (u) => Math.cos(u),
  abs: (u, c) => Math.abs(u - c),
  flat: (u) => 0 * u + 1,
  edge: (u) => u,
  lin: (u, c) => u - c,
  cubic: (u, c) => u * u * u - c,
  exp: (u, c) => Math.exp(u) - c,
  noroot: (u) => u * u + 1,
  zero: (u) => 0 * u,
};

/** The case's function: s times the named function of u = x - shift, NaN above na */
function fnOf(i: Record<string, unknown>): (x: number) => number {
  const g = BASE[String(i.fn)]!;
  const [c, s, shift, na] = [i.c, i.s, i.shift, i.na].map((v) => nums(v)[0]!) as [number, number, number, number];
  return (x) => {
    const u = x - shift;
    return u > na ? NaN : s * g(u, c);
  };
}
const ends = (i: Record<string, unknown>): [number, number] => [nums(i.lower)[0]!, nums(i.upper)[0]!];

const CALLS: Record<string, FuzzCall> = {
  integrate: {
    call: (i, o) => warned(() => {
      const r = integrate(fnOf(i), ...ends(i), o as Opts);
      return { value: r.value, "abs.error": r.absError, subdivisions: r.subdivisions, message: r.message };
    }),
    relTol: TOL,
  },
  optimize: {
    call: (i, o) => warned(() => {
      const r = optimize(fnOf(i), ...ends(i), o as Opts);
      return { optimum: r.optimum, objective: r.objective };
    }),
    relTol: TOL,
  },
  uniroot: {
    call: (i, o) => {
      const r = uniroot(fnOf(i), ...ends(i), o as Opts);
      return { root: r.root, "f.root": r.fRoot, iter: r.iter, "init.it": r.initIt, "estim.prec": r.estimPrec, warnings: r.warnings };
    },
    relTol: TOL,
  },
};

const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const rNum = (c: FuzzCase, k: string): number => nums((c.r.value as Record<string, unknown> | undefined)?.[k])[0] ?? NaN;
/** |rStats.js's optimum - R's| */
function optimumGap(c: FuzzCase): number {
  const r = optimize(fnOf(c.input), ...ends(c.input), c.opts as Opts);
  return Math.abs(r.optimum - rNum(c, "optimum"));
}
/** rStats.js's integrate gives R's value and error estimate (relative 1e-12) */
function sameIntegral(c: FuzzCase): boolean {
  const o = Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k.replace(/\.(\w)/g, (_, a: string) => a.toUpperCase()), v]));
  const r = integrate(fnOf(c.input), ...ends(c.input), o as Opts);
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12 * Math.abs(b);
  return near(r.value, rNum(c, "value")) && near(r.absError, rNum(c, "abs.error"));
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "optimize",
    when: (c) => has(c, "scaleTiny") && c.r.error === undefined && optimumGap(c) <= Number(c.opts.tol ?? Number.EPSILON ** 0.25),
    reason: "D1172 (NEW-num-3, both, rounding): a function of values about 1e-300: the products of their differences in Brent's parabolic step are subnormal or 0, so the path follows their rounding; R and rStats.js stop at points within the requested tol of each other",
  },
  {
    fn: "optimize",
    when: (c) => !has(c, "scaleTiny") && c.r.error === undefined && optimumGap(c) <= 1e-12 * (Math.abs(rNum(c, "optimum")) + Math.abs(nums(c.input.lower)[0]!) + Math.abs(nums(c.input.upper)[0]!)),
    reason: "tolerance: an optimum near 0 (3.4e-9) compared relatively; the gap (9e-17) is a rounding at the interval's scale",
  },
  {
    fn: "integrate",
    when: (c) => rNum(c, "abs.error") !== 0 && Math.abs(rNum(c, "abs.error")) < 2.2250738585072014e-308,
    reason: "tolerance: an error estimate in the subnormal range (an integrand of 1e-300), where each operation loses digits (6.00606304e-310 against R's 6.00606307e-310)",
  },
  {
    fn: "integrate",
    when: (c) => c.opts["stop.on.error"] === false && c.r.error === undefined && has(c, "offset") && sameIntegral(c),
    reason: "D1505 (r-bug, suspected; was UNRESOLVED-num-1): the same value, error estimate and subintervals, another message: R labels QUADPACK's \"extremely bad integrand behaviour\" (a subinterval at the resolution of the doubles near the singularity at 1e8) \"roundoff error is detected in the extrapolation table\", one code higher (experiments/w147/w3/02-integrate-codes.R); on an integrand of 1e300 over the whole line the sums overflow and the two stop at different subdivisions (R \"maximum number of subdivisions reached\", rStats.js \"the integral is probably divergent\")",
  },
  {
    fn: "integrate",
    when: (c) => Math.abs(rNum(c, "abs.error")) > 1e280 && Number(nums(c.input.s)[0]) >= 1e299 && c.r.error === undefined && (c.r.value as { message?: string } | undefined)?.message === "OK",
    optional: true,
    reason: "Node 22 only (1.35.1, the whole suite on Node 22): an error estimate of an integrand of 1e300 is 1.2e-7 off R's (6.441291710307939e+290 against 6.441292453816393e+290, case 146) on Node 22 and within the tolerance on Node 24; the estimate is a difference of quadrature sums at that scale, and Node 22's Math functions differ from Node 24's in the last bits (as fuzz135-realdata's smooth.spline, 1.34.1); the value of the integral agrees on both",
  },
];

describe("integrate, optimize and uniroot on covering arrays against R (fuzz1351-numerics-roots)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
