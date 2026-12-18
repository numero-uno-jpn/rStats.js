// The special functions on covering arrays of the classes of their arguments (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-special-fns.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-special-fns.json): base R's gamma,
// lgamma, beta, lbeta, choose, lchoose, factorial, lfactorial, digamma, trigamma, psigamma and the Bessel functions, and
// pracma's gammainc, erfinv and erfcinv by their definitions in base R (as oracle/specialextra.R). Each case is one
// call at one point.
//
// The comparison is relative at every size, as the special functions' own tests (test/special.test.ts and the like,
// 1e-14; psigamma 2e-14): FuzzCall.relTol of test/helpers/fuzz.ts. R's warnings ("NaNs produced", Bessel's "precision
// lost") are not compared: the special functions return NaN without warnings (as the distribution functions, design
// rule 1).
//
// Where R is off, the known difference is decided against the mathematical value of the case: mpmath at up to 1000
// digits (experiments/fuzz1351-special-fns-mpmath.py, its output experiments/fuzz1351-special-fns-mpmath.jsonl, one
// line per case). "R is off" means R's number is not within the tolerance of that value while rStats.js's is; the
// cases where mpmath gives nothing (a timeout, no agreement) or where both are off are named by their own rules.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  besselI,
  besselJ,
  besselK,
  besselY,
  beta,
  choose,
  digamma,
  erfcinv,
  erfinv,
  factorial,
  gamma,
  gammainc,
  lbeta,
  lchoose,
  lfactorial,
  lgamma,
  psigamma,
  trigamma,
} from "../src/entries/special.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-special-fns";
const n1 = (v: unknown): number => nums(v)[0]!;
const TOL = 1e-14;
const OPT = { warnings: false };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

const one = (f: (x: number, o: Opts) => number): FuzzCall => ({ call: (i, o) => ({ v: f(n1(i.x), o) }), relTol: TOL, options: OPT });

const CALLS: Record<string, FuzzCall> = {
  gamma: one((x) => gamma(x)),
  lgamma: one((x) => lgamma(x)),
  factorial: one((x) => factorial(x)),
  lfactorial: one((x) => lfactorial(x)),
  digamma: one((x) => digamma(x)),
  trigamma: one((x, o) => trigamma(x, o)),
  psigamma: { call: (i, o) => ({ v: psigamma(n1(i.x), i.deriv === undefined ? 0 : n1(i.deriv), o) }), relTol: 2e-14, options: OPT },
  beta: { call: (i) => ({ v: beta(n1(i.a), n1(i.b)) }), relTol: TOL, options: OPT },
  lbeta: { call: (i) => ({ v: lbeta(n1(i.a), n1(i.b)) }), relTol: TOL, options: OPT },
  choose: { call: (i, o) => ({ v: choose(n1(i.n), n1(i.k), o) }), relTol: TOL, options: OPT },
  lchoose: { call: (i, o) => ({ v: lchoose(n1(i.n), n1(i.k), o) }), relTol: TOL, options: OPT },
  besselI: { call: (i, o) => ({ v: besselI(n1(i.x), n1(i.nu), o) }), relTol: TOL, options: OPT },
  besselK: { call: (i, o) => ({ v: besselK(n1(i.x), n1(i.nu), o) }), relTol: TOL, options: OPT },
  besselJ: { call: (i) => ({ v: besselJ(n1(i.x), n1(i.nu)) }), relTol: TOL, options: OPT },
  besselY: { call: (i) => ({ v: besselY(n1(i.x), n1(i.nu)) }), relTol: TOL, options: OPT },
  gammainc: {
    call: (i) => {
      const r = gammainc(n1(i.x), n1(i.a));
      return { lower: r.lower, upper: r.upper, logLower: r.logLower, logUpper: r.logUpper };
    },
    relTol: TOL,
    options: OPT,
  },
  erfinv: { call: (i) => ({ v: erfinv(n1(i.y)) }), relTol: TOL, options: OPT },
  erfcinv: { call: (i) => ({ v: erfcinv(n1(i.y)) }), relTol: TOL, options: OPT },
};

/** The mpmath values by case (the function and its input as recorded) */
const MPMATH = new Map<string, Record<string, string | null> | null>(
  readFileSync(new URL("../experiments/fuzz1351-special-fns-mpmath.jsonl", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l !== "")
    .map((l) => {
      const { key, ref } = JSON.parse(l) as { key: string; ref: Record<string, string | null> | null };
      return [key, ref];
    }),
);
/**
 * References computed otherwise where mpmath's own function gives none (1.47.0): besselJ at order 82061.97 and x
 * 107811.69 from Hankel's expansion at the fractional orders and the forward recurrence, at 80 and 120 digits alike
 * (experiments/w147/w3/c10-besselj.py; UNRESOLVED-special-1)
 */
const EXTRA: Record<string, Record<string, string>> = {
  'besselJ {"x":["107811.68595070182"],"nu":["82061.972360855492"]}': { v: "-0.00198684459028049343691834064453" },
};
const refOf = (c: FuzzCase): Record<string, string | null> | null | undefined => {
  const key = `${c.fn} ${JSON.stringify(c.input)}`;
  return EXTRA[key] ?? MPMATH.get(key);
};
const within = (v: number, ref: number, tol: number): boolean =>
  Number.isNaN(ref) ? false : !Number.isFinite(ref) ? v === ref : Number.isFinite(v) && Math.abs(v - ref) <= tol * Math.max(Math.abs(ref), 2 ** -1022);
/** The distance of a number from the mpmath value (Infinity for NaN, or for any other number against an infinity) */
const errorOf = (v: number, ref: number): number => (v === ref ? 0 : Number.isFinite(v) && Number.isFinite(ref) ? Math.abs(v - ref) : Infinity);
/**
 * Whether every field where R and rStats.js differ has an mpmath value, rStats.js's number within the tolerance of it,
 * R's number farther from it than rStats.js's and not within half the tolerance (two numbers more than the tolerance
 * apart cannot both be within half of it)
 */
function rOff(c: FuzzCase): boolean {
  const ref = refOf(c);
  if (ref === undefined || ref === null) return false;
  const call = CALLS[c.fn]!;
  const tol = call.relTol!;
  const js = call.call(c.input, camelOptions(c.opts)) as Record<string, number>;
  const r = c.r.value as Record<string, unknown> | undefined;
  if (r === undefined) return false;
  let differs = false;
  for (const [f, rv] of Object.entries(r)) {
    const rn = n1(rv);
    const jn = js[f]!;
    if (Object.is(rn, jn) || within(jn, rn, tol)) continue;
    differs = true;
    const m = ref[f];
    if (m === null || m === undefined) return false;
    const e = Number(m);
    if (!within(jn, e, tol) || within(rn, e, tol / 2) || !(errorOf(rn, e) > errorOf(jn, e))) return false;
  }
  return differs;
}
const rv = (c: FuzzCase, f = "v"): number => n1((c.r.value as Record<string, unknown> | undefined)?.[f]);
const jsv = (c: FuzzCase): number => (CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as { v: number }).v;
const arg = (c: FuzzCase, k: string): number => n1(c.input[k]);

/** R off where rStats.js is not, by the mpmath values (rOff), with the reason of the function */
const off = (fn: string, reason: string): KnownFuzz => ({ fn, when: rOff, reason: `R is off from mpmath where rStats.js is within the tolerance: ${reason}` });

/**
 * gammainc where R's pgamma(x, a) * gamma(a) is 0 * Inf or Inf * 0 (gamma(a) overflows above a = 171.62, or a or x is
 * infinite) and rStats.js gives the value or the limit: every field that differs is NaN in R
 */
function gammaincZeroTimesInf(c: FuzzCase): boolean {
  const a = arg(c, "a");
  const x = arg(c, "x");
  if (!(a > 171.62 || x === Infinity)) return false;
  const js = CALLS.gammainc!.call(c.input, {}) as Record<string, number>;
  const r = c.r.value as Record<string, unknown>;
  let differs = false;
  for (const [f, v] of Object.entries(r)) {
    const rn = n1(v);
    if (Object.is(rn, js[f]) || within(js[f]!, rn, TOL)) continue;
    if (!Number.isNaN(rn) || Number.isNaN(js[f]!)) return false;
    differs = true;
  }
  return differs;
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "gammainc",
    when: gammaincZeroTimesInf,
    reason: "D0151 (R's pgamma(x, a) * gamma(a) is NaN as 0 * Inf where gamma(a) overflows or x or a is infinite; rStats.js gives the value, 0 for the upper function at x = Inf, the limits at a = Inf)",
  },
  {
    fn: "besselJ",
    when: (c) => rv(c) === 0 && Number(refOf(c)?.v ?? 0) !== 0 && Math.abs(jsv(c)) > 2 ** -1022,
    reason: "D0229 (R's besselJ is 0 where the value is a normal number near the underflow threshold, 3.9e-307 at x = 27.1, nu = 322.9)",
  },
  off("gamma", "D0052 (R's gamma above about x = 10 and its reflection below 0 lose up to 1e-13 relative; the entry names factorial(170), NEW-special-1 extends it to gamma and the negative arguments)"),
  off("factorial", "D0052 (factorial(x) = gamma(x + 1): R loses up to 1e-13 relative above x = 10 and for negative non-integers)"),
  off("lfactorial", "D0229 (R's lfactorial(x) is 0 for |x| below about 1e-17, where it is -0.5772 x)"),
  off("beta", "D1145 (NEW-special-2, R's beta loses up to 1e-13 relative where a or b is above about 10 or negative)"),
  off("choose", "D0050, D0051 (R's choose with a non-integer n and k >= 30, and with small k near overflow)"),
  off("lchoose", "D0050 (R's lchoose with a non-integer n and k >= 30)"),
  off("digamma", "D0054 (R's digamma for large negative x and near its roots)"),
  off("trigamma", "D0054 (R's trigamma for large negative x)"),
  off("psigamma", "D0054, D0226 (R's psigamma for negative x: inaccurate, NaN for deriv >= 6)"),
  off("besselI", "D0228, D0229 (R's besselI overflows or underflows early at large orders)"),
  off("besselK", "D0229, D0238 (R's besselK underflows early at large orders)"),
  off("besselJ", "D0055, D0230, D0232, D0241 (R's besselJ for large x loses digits, 2.4e-14 at order 82062 and x 107812: experiments/w147/w3/c10-besselj.py; underflows early at large orders)"),
  off("besselY", "D0231, D0232, D0237 (R's besselY for large x and at large orders)"),
  off("gammainc", "D0151 (R's pgamma(x, a) * gamma(a): two roundings, and NaN as 0 * Inf where gamma(a) overflows)"),
  off("erfinv", "D0150 (pracma's erfinv through qnorm((1 - |y|) / 2) loses the small arguments)"),
  off("erfcinv", "D1146 (NEW-special-3, pracma's erfcinv through qnorm(z / 2) loses digits where z / 2 is subnormal)"),
];

describe("special functions on covering arrays against R (fuzz1351-special-fns)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});

