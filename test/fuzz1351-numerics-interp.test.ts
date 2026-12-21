// The interpolation of /numerics and polyroot on covering arrays of their options, the input axes and extra factors
// (1.35.1 P2b, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-interp.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-interp.json): stats' approx, spline, splinefun (its value or a
// derivative at given points), splinefunH and base's polyroot. pracma's barylag is not here (not a reference package of
// scripts/r-experiment-check.mjs).
//
// The comparison is normwise (FuzzCall.normTol of test/helpers/fuzz.ts: each field within the tolerance times its
// largest absolute value), as an interpolant's values near 0 come from sums of values of the data's size. The
// warnings are compared.
import { describe, expect, it } from "vitest";
import { setWarningHandler } from "../src/index.js";
import { approx, polyroot, spline, splinefun, splinefunH } from "../src/entries/numerics.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-interp";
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

/** The options as rStats.js takes them: one-number arrays (R's num()) as numbers, ties { fun: "sum" } as the function */
function opts(o: Record<string, unknown>): Opts {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (k === "ties" && (v as { fun?: unknown } | null)?.fun === "sum") out[k] = (t: number[]) => t.reduce((a, b) => a + b, 0);
    else if (Array.isArray(v) && v.length === 1 && k !== "xout") out[k] = v[0];
    else out[k] = v;
  }
  return out;
}

const CALLS: Record<string, FuzzCall> = {
  approx: { call: (i, o) => warned(() => approx(nums(i.x), nums(i.y), opts(o))), normTol: TOL },
  spline: { call: (i, o) => warned(() => spline(nums(i.x), nums(i.y), opts(o))), normTol: TOL },
  splinefun: { call: (i, o) => warned(() => ({ v: splinefun(nums(i.x), nums(i.y), opts(o))(nums(i.xq), Number(i.deriv)) })), normTol: TOL },
  splinefunH: { call: (i) => warned(() => ({ v: splinefunH(nums(i.x), nums(i.y), nums(i.m))(nums(i.xq), Number(i.deriv)) })), normTol: TOL },
  polyroot: { call: (i) => warned(() => polyroot(nums(i.z))), normTol: 1e-10 },
};

const rValue = (c: FuzzCase): boolean => c.r.error === undefined;
/** The x of the pairs without NaN */
const pairsX = (c: FuzzCase): number[] => {
  const x = nums(c.input.x);
  const y = nums(c.input.y);
  return x.filter((v, i) => !Number.isNaN(v) && !Number.isNaN(y[i]!));
};
const ordered = (c: FuzzCase): boolean => c.opts.ties === "ordered";
/** x out of order, or tied, among the pairs without NaN */
const unsortedOrTied = (c: FuzzCase): boolean => pairsX(c).some((v, k, a) => k > 0 && v <= a[k - 1]!);
const distinctX = (c: FuzzCase): number => new Set(pairsX(c)).size;

/** rStats.js's roots are R's in another order (each within 1e-10 of the largest modulus) */
function sameRoots(c: FuzzCase): boolean {
  const z = nums(c.input.z);
  if (!z.every(Number.isFinite)) return false;
  const r = c.r.value as { re: unknown; im: unknown };
  const rr = nums(r.re), ri = nums(r.im);
  const j = polyroot(z);
  if (j.re.length !== rr.length) return false;
  const scale = Math.max(1e-300, ...rr.map((v, k) => Math.hypot(v, ri[k]!)));
  const used = new Set<number>();
  return rr.every((v, k) => {
    const m = j.re.findIndex((w, q) => !used.has(q) && Math.hypot(w - v, j.im[q]! - ri[k]!) <= 1e-10 * scale);
    if (m < 0) return false;
    used.add(m);
    return true;
  });
}

/** The sorted distinct x of the pairs without NaN and the largest |y| */
function knots(c: FuzzCase): { x: number[]; ymax: number } {
  const y = nums(c.input.y);
  return { x: [...new Set(pairsX(c))].sort((a, b) => a - b), ymax: Math.max(0, ...y.filter(Number.isFinite).map(Math.abs)) };
}
const rv = (c: FuzzCase, k: string): number[] => nums((c.r.value as Record<string, unknown> | undefined)?.[k]);

const KNOWN: KnownFuzz[] = [
  ...["approx", "spline", "splinefun"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => ordered(c) && unsortedOrTied(c),
    reason: "D0998: ties \"ordered\" with x out of order (approx, spline, splinefun) or tied (spline, splinefun) is an error; R assumes the order and returns what its search finds, or NaN/Inf",
  })),
  { fn: "approx", when: (c) => rValue(c) && Number(nums(c.opts.rule)[0]) === 0, reason: "D0401: rule 0 has no meaning (1 or 2): an error; R gives a value" },
  { fn: "polyroot", when: (c) => nums(c.input.z).some(Number.isNaN), reason: "D0401: a missing coefficient is an error (\"invalid polynomial coefficient\"); R gives no roots" },
  { fn: "polyroot", when: (c) => rValue(c) && sameRoots(c), reason: "D0918: the same roots, sorted by modulus then argument (R's order is its algorithm's; with coefficients of 1e-300 or 1e300 its order changes)" },
  ...["spline", "splinefun"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => c.opts.method === "hyman" && distinctX(c) === 1,
    reason: "D1159 (NEW-num-1, r-fails): method \"hyman\" on data that regularize to one point: R gives NA (spline; splinefun NA, or values such as 1.4e-312 for the derivatives), rStats.js the constant and derivatives 0, as the other methods",
  })),
  ...["splinefun"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => {
      const h = knots(c).x.map((v, k, a) => (k > 0 ? v - a[k - 1]! : 0));
      return c.opts.method === "periodic" && Math.max(...h) ** 2 === Infinity && rv(c, "v").some((v) => !Number.isFinite(v));
    },
    reason: "D1160 (NEW-num-2, r-fails): the periodic spline with knots more than about 1.3e154 apart (the square of a spacing overflows): R gives Inf, -Inf or NaN, rStats.js finite values",
  })),
  {
    fn: "spline",
    when: (c) => {
      const x = knots(c).x;
      return c.opts.method === "hyman" && x.length >= 2 && x[x.length - 1]! - x[0]! > 2 ** 100;
    },
    reason: "UNRESOLVED-num-2 (both wrong, one experiment): the hyman spline of knots about 1e300 apart: the cubes of the spacings overflow and both R and rStats.js give wrong values (the knot value 9.67e299 comes out 2.947e300; the data times 2^-996 give the right ones on both sides, experiments/check1351-numerics-hyman1.R); they differ beyond the last knot (R -5.68e300, rStats.js -4.63e300). Building the spline in x / 2^k for ranges outside [2^-100, 2^100] (knotScale) fixed rStats.js but moved 20 cases at 1e+-300 away from R, each to be checked against R on scaled data: not done",
  },
  {
    fn: "splinefun",
    when: (c) => {
      // a derivative that is 0 in R where rStats.js's is a rounding error at the derivative's scale max |y| / h^d
      const d = Number(c.input.deriv);
      const { x, ymax } = knots(c);
      const h = Math.min(...x.map((v, k) => (k > 0 ? v - x[k - 1]! : Infinity)));
      if (!(d >= 1) || !rv(c, "v").every((v) => v === 0)) return false;
      const j = splinefun(nums(c.input.x), nums(c.input.y), opts(c.opts))(nums(c.input.xq), d);
      let scale = ymax;
      for (let k = 0; k < d; k++) scale /= h; // (h^d itself can overflow)
      return j.every((v) => Math.abs(v) <= 1e-12 * scale);
    },
    reason: "tolerance: R's derivative is 0 and rStats.js's a rounding error at the derivative's scale max |y| / h^d (a spline of knots near 1e308 built in x / 2^k, brought back by 2^(-dk): -2.8e-317 against the scale 1.6e-302)",
  },
];

describe("interpolation and polyroot on covering arrays against R (fuzz1351-numerics-interp)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
