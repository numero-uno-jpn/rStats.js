// grad, hessian and jacobian of /numerics (numDeriv's) on covering arrays of their options, the input axes and extra
// factors (1.35.1 P2d, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-deriv.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-deriv.json). Each case names its function with its coefficients; the
// functions here are the experiment's, written with the same operations in the same order (+, -, *, / and sqrt, all
// correctly rounded), so that R and rStats.js difference the same values.
//
// The comparison is relative (FuzzCall.relTol of test/helpers/fuzz.ts): the same differences and extrapolation.
import { describe, expect, it } from "vitest";
import { grad, hessian, jacobian } from "../src/entries/numerics.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-deriv";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const TOL = 1e-12;

type In = Record<string, unknown>;
const num1 = (v: unknown): number => nums(v)[0]!;

/** The scalar functions of the experiment (grad, hessian) */
function sfun(i: In): (x: number[]) => number {
  const a = nums(i.a);
  const cc = num1(i.c);
  const poly = (x: number[]): number => {
    let s = 0;
    for (let k = 0; k < x.length; k++) s = s + a[k]! * x[k]! * x[k]! * x[k]!;
    for (let k = 0; k < x.length - 1; k++) s = s + x[k]! * x[k + 1]!;
    return s;
  };
  switch (String(i.fn)) {
    case "poly":
      return poly;
    case "rat":
      return (x) => {
        let s = 0;
        for (let k = 0; k < x.length; k++) s = s + (a[k]! * x[k]!) / (1 + x[k]! * x[k]!);
        return s;
      };
    case "sqrt":
      return (x) => {
        let s = 1;
        for (let k = 0; k < x.length; k++) s = s + a[k]! * x[k]! * x[k]!;
        return Math.sqrt(s);
      };
    case "rosen":
      return (x) => {
        let s = 0;
        for (let k = 0; k < x.length; k++) {
          const u = k < x.length - 1 ? x[k + 1]! - x[k]! * x[k]! : 0;
          s = s + 100 * u * u + (1 - x[k]!) * (1 - x[k]!);
        }
        return s;
      };
    case "nan":
      return (x) => (x[0]! > cc ? NaN : poly(x));
    default:
      throw new Error(`no function ${String(i.fn)}`);
  }
}

/** The vector functions of the experiment (jacobian) */
function vfun(i: In): (x: number[]) => number[] {
  const a = nums(i.a);
  const cc = num1(i.c);
  const lin = (x: number[]): number[] => {
    const n = x.length;
    const y: number[] = [];
    for (let j = 1; j <= n + 1; j++) {
      let s = 0;
      for (let k = 1; k <= n; k++) s = s + a[((j + k - 2) % n)]! * (j - k) * x[k - 1]!;
      y.push(s);
    }
    return y;
  };
  switch (String(i.fn)) {
    case "lin":
      return lin;
    case "rat":
      return (x) => x.map((v, k) => (a[k]! * v) / (1 + x[(k + 1) % x.length]! * x[(k + 1) % x.length]!));
    case "sqrt":
      return (x) => x.map((v, k) => Math.sqrt(1 + a[k]! * v * v) * x[(k + 1) % x.length]!);
    case "nan":
      return (x) => {
        const y = lin(x);
        if (x[0]! > cc) y[1] = NaN;
        return y;
      };
    case "len1":
      return (x) => {
        let s = 0;
        for (let k = 0; k < x.length; k++) s = s + a[k]! * x[k]! * x[k]!;
        return [s];
      };
    default:
      throw new Error(`no function ${String(i.fn)}`);
  }
}

const CALLS: Record<string, FuzzCall> = {
  grad: { call: (i, o) => ({ value: grad(sfun(i), nums(i.x), o as Opts) }), relTol: TOL },
  hessian: {
    call: (i, o) => {
      const h = hessian(sfun(i), nums(i.x), o as Opts);
      return { value: h.flat(), nrow: h.length };
    },
    relTol: TOL,
  },
  jacobian: {
    call: (i, o) => {
      const j = jacobian(vfun(i), nums(i.x), o as Opts);
      return { value: j.flat(), nrow: j.length };
    },
    relTol: TOL,
  },
};

const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const opt = (c: FuzzCase, k: string): number | undefined => (c.opts[k] === undefined ? undefined : Number(c.opts[k]));
const rFails = (c: FuzzCase): boolean => c.r.error !== undefined;
/** rStats.js's error for this case (undefined when it returns) */
function thrown(c: FuzzCase): string | undefined {
  try {
    CALLS[c.fn]!.call(c.input, Object.fromEntries(Object.entries(c.opts).map(([k, v]) => [k === "zero.tol" ? "zeroTol" : k, v])));
    return undefined;
  } catch (e) {
    return (e as Error).message;
  }
}
/** R's value has NaN or NA where rStats.js throws (or R stops too) */
const rNaN = (c: FuzzCase): boolean => rFails(c) || nums((c.r.value as Record<string, unknown> | undefined)?.value).some(Number.isNaN);
const FNS = ["grad", "hessian", "jacobian"];
// the entries that cannot apply: grad stops on an NA or a step of 0 as numDeriv does; hessian has no method "simple"
const STALE = new Set(["grad D0401 (NEW-num-6, de", "grad D0401 (issue", "hessian D0401: the s"]);

const KNOWN: KnownFuzz[] = FNS.flatMap((fn): KnownFuzz[] => [
  {
    fn,
    when: (c) => opt(c, "r") === 2.5 && /'r' must be a positive integer/.test(thrown(c) ?? ""),
    reason: "D0401 (NEW-num-4, design, D0401's kind): a number of Richardson iterations r that is not an integer is an error; numDeriv takes r = 2.5 (its results are those of a truncated count)",
  },
  {
    fn,
    when: (c) => opt(c, "r") === 1 && /subscript out of bounds/.test(c.r.error ?? ""),
    reason: `D1158 (NEW-num-5, r-fails): numDeriv stops with "subscript out of bounds" for r = 1 (no extrapolation: the central difference at the step h); rStats.js returns that difference`,
  },
  {
    fn,
    when: (c) => has(c, "na") && rNaN(c) && /the step for x\[\d+\] is NaN/.test(thrown(c) ?? ""),
    reason: `D0401 (NEW-num-6, design, D0401's kind, as the steps of issues #213 and #246): an NA coordinate of x has the step NaN, an error; numDeriv's grad stops ("function returns NA"), its jacobian and hessian return NA`,
  },
  {
    fn,
    when: (c) => rNaN(c) && /the step for x\[\d+\] is (0|Infinity)|'d' must be a finite nonzero number/.test(thrown(c) ?? ""),
    reason: "D0401 (issues #213 and #246): a step d |x[i]| (+ eps) of 0 or beyond the doubles is an error; numDeriv's grad stops, its jacobian and hessian return NaN",
  },
  {
    fn,
    when: (c) => c.opts.method === "simple" && opt(c, "eps") === 0 && rNaN(c) && /'eps' must be a finite nonzero number/.test(thrown(c) ?? ""),
    reason: `D0401: the step eps = 0 of the method "simple" is an error; numDeriv's quotients are 0/0 = NaN`,
  },
]).filter((k) => !STALE.has(`${k.fn} ${k.reason.slice(0, 12)}`) && !STALE.has(`${k.fn} ${k.reason.slice(0, 20)}`));

describe("grad, hessian and jacobian on covering arrays against R (fuzz1351-numerics-deriv)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
