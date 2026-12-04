// optim and optimHess of /numerics on covering arrays of their options, the input axes and an extra factor fn (1.35.1
// P2d, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-optim.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-optim.json). Each case names its objective with the numbers that make
// it; the objectives and gradients here are the experiment's, with the same operations in the same order. SANN draws
// from R's generator seeded as in the experiment (setSeed).
//
// The comparison is relative (FuzzCall.relTol of test/helpers/fuzz.ts): rStats.js follows R's iterations
// (oracle/optim-behaviour.md), so par, value and hessian agree to rounding and counts, convergence and message exactly.
import { describe, expect, it } from "vitest";
import { setSeed } from "../src/index.js";
import { optim, optimHess } from "../src/entries/numerics.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-optim";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const TOL = 1e-12;

type In = Record<string, unknown>;
interface Problem { fn: string; a: number[]; c: number[]; s: number; sh: number }
const problemOf = (i: In): Problem => ({ fn: String(i.fn), a: nums(i.a), c: nums(i.c), s: nums(i.s)[0]!, sh: nums(i.shift)[0]! });

/** The experiment's objective: s g(u), u = x - shift, d = u - c */
function objective({ fn, a, c, s, sh }: Problem): (x: number[]) => number {
  switch (fn) {
    case "quad":
      return (x) => {
        let t = 0;
        for (let i = 0; i < x.length; i++) {
          const d = x[i]! - sh - c[i]!;
          t = t + a[i]! * d * d;
        }
        return s * t;
      };
    case "rosen":
      return (x) => {
        const n = x.length;
        let t = 0;
        for (let i = 0; i < n; i++) {
          const u = x[i]! - sh;
          t = t + (1 - u) * (1 - u);
          if (i < n - 1) {
            const v = x[i + 1]! - sh - u * u;
            t = t + 100 * v * v;
          }
        }
        return s * t;
      };
    case "quartic":
      return (x) => {
        let t = 0;
        for (let i = 0; i < x.length; i++) {
          const d = x[i]! - sh - c[i]!;
          t = t + a[i]! * d * d * d * d + 0.1 * d * d;
        }
        return s * t;
      };
    case "abs":
      return (x) => {
        let t = 0;
        for (let i = 0; i < x.length; i++) t = t + a[i]! * Math.abs(x[i]! - sh - c[i]!);
        return s * t;
      };
    case "flat":
      return (x) => s * (1 + 0 * x[0]!);
    default:
      throw new Error(`no objective ${fn}`);
  }
}

/** Its gradient (R's sign(0) is 0, as Math.sign) */
function gradient({ fn, a, c, s, sh }: Problem): (x: number[]) => number[] {
  switch (fn) {
    case "quad":
      return (x) => x.map((v, i) => s * (2 * a[i]! * (v - sh - c[i]!)));
    case "rosen":
      return (x) => {
        const n = x.length;
        return x.map((_, i) => {
          const u = x[i]! - sh;
          let gi = -2 * (1 - u);
          if (i < n - 1) gi = gi - 400 * u * (x[i + 1]! - sh - u * u);
          if (i > 0) {
            const w = x[i - 1]! - sh;
            gi = gi + 200 * (u - w * w);
          }
          return s * gi;
        });
      };
    case "quartic":
      return (x) => x.map((v, i) => {
        const d = v - sh - c[i]!;
        return s * (4 * a[i]! * d * d * d + 0.2 * d);
      });
    case "abs":
      return (x) => x.map((v, i) => s * (a[i]! * Math.sign(v - sh - c[i]!)));
    case "flat":
      return (x) => x.map((v) => 0 * v);
    default:
      throw new Error(`no gradient ${fn}`);
  }
}

function runOptim(i: In, o: Record<string, unknown>) {
  const p = problemOf(i);
  const { gr, ...rest } = o;
  setSeed(nums(i.seed)[0]!);
  return optim(nums(i.par), objective(p), { ...(rest as Opts), ...(gr === true ? { gr: gradient(p) } : {}) });
}


/** A recorded option: a vector given is { values: [...] } in the record (the experiment's note), a number as itself */
function unwrap(o: Record<string, unknown>): Record<string, unknown> {
  const one = (v: unknown): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) && "values" in v ? nums((v as { values: unknown }).values) : v);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    out[k] = k === "control" && typeof v === "object" && v !== null ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, one(b)])) : one(v);
  }
  return out;
}

const CALLS: Record<string, FuzzCall> = {
  optim: {
    call: (i, o0) => {
      const o = unwrap(o0);
      const r = runOptim(i, o);
      return {
        par: r.par, value: r.value, counts: r.counts, convergence: r.convergence, message: r.message ?? "NULL",
        ...(r.hessian === undefined ? {} : { hessian: r.hessian.flat(), nrow: r.hessian.length }),
        warnings: r.warnings,
      };
    },
    relTol: TOL,
  },
  optimHess: {
    call: (i, o0) => {
      const o = unwrap(o0);
      const p = problemOf(i);
      const h = optimHess(nums(i.par), objective(p), i.gr === true ? gradient(p) : undefined, o as Opts);
      return { value: h.flat(), nrow: h.length };
    },
    relTol: TOL,
  },
};

type Fields = Record<string, unknown>;
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const rNum = (c: FuzzCase, k: string): number[] => nums(rv(c)[k]);
/** rStats.js's fields of a case (undefined when it throws) */
function js(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, c.opts) as Fields;
  } catch {
    return undefined;
  }
}
const near = (a: number, b: number): boolean => (Number.isNaN(a) && Number.isNaN(b)) || a === b || Math.abs(a - b) <= TOL * Math.abs(b);
/** rStats.js agrees with R on these fields (numbers relatively, strings exactly) */
function same(c: FuzzCase, fields: string[]): boolean {
  const j = js(c);
  if (j === undefined) return false;
  return fields.every((f) => {
    const r = rv(c)[f];
    if (typeof r === "string") return String(j[f]) === r;
    const a = nums(j[f]);
    const b = nums(r);
    return a.length === b.length && a.every((x, k) => near(x, b[k]!));
  });
}
/** rStats.js's error message for a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, c.opts);
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/**
 * The rounding noise of a hessian by differences of gradients at the case's point (R's par for optim): 16 eps
 * (|f| / (ndeps^2 parscale) + |gr| / ndeps + |H| (1 + |x|) / (ndeps parscale)) with the smallest |ndeps| (1e-3 by default) and |parscale|, |f| the largest
 * at the point and the points of the differences, |gr| at the point (where an analytic gradient is given)
 */
function hessianNoise(c: FuzzCase): number {
  const u = unwrap(c.opts);
  const ctl = (c.fn === "optim" ? u.control : u) as Record<string, unknown> | undefined;
  const nd = Math.min(...nums(ctl?.ndeps ?? 1e-3).map(Math.abs));
  const ps = Math.min(1, ...nums(ctl?.parscale ?? 1).map(Math.abs));
  const p = problemOf(c.input);
  const at = c.fn === "optim" ? rNum(c, "par") : nums(c.input.par);
  // |f| at the point and at the points of the differences (about the optimum f(par) itself may be 0)
  const fn = objective(p);
  let f = Math.abs(fn(at));
  for (let k = 0; k < at.length; k++) {
    for (const h of [nd, 2 * nd, nd * ps]) {
      for (const sgn of [1, -1]) {
        const y = at.slice();
        y[k] = y[k]! + sgn * h;
        f = Math.max(f, Math.abs(fn(y)));
      }
    }
  }
  const withGr = c.fn === "optim" ? c.opts.gr === true : c.input.gr === true;
  const g = withGr ? Math.max(...gradient(p)(at).map(Math.abs)) : 0;
  // and the rounding of the points x +- h themselves: a relative eps (1 + |x|) / h of the hessian's entries
  const h = Math.max(0, ...rNum(c, c.fn === "optim" ? "hessian" : "value").filter(Number.isFinite).map(Math.abs));
  const x = Math.max(0, ...at.filter(Number.isFinite).map(Math.abs));
  return 16 * Number.EPSILON * (f / (nd * nd * ps) + g / nd + (h * (1 + x)) / (nd * ps));
}
const lbfgsbInputError = (c: FuzzCase): boolean => /^ERROR: (M \.LE\. 0|NO FEASIBLE SOLUTION|FACTR \.LT\. 0|N \.LE\. 0|INVALID NBD)$/.test(String(rv(c).message));

const KNOWN: KnownFuzz[] = [
  {
    fn: "optim",
    when: (c) => lbfgsbInputError(c) && rNum(c, "counts").every((v) => v === 0) && Math.abs(rNum(c, "value")[0]!) < 1e-300 &&
      nums(js(c)?.value)[0] === 0 && same(c, ["par", "counts", "convergence", "message"]),
    reason: "NEW-num-9 (r-bug): where L-BFGS-B refuses its input (\"ERROR: M .LE. 0\" for lmm < 1, \"NO FEASIBLE SOLUTION\" for lower > upper, \"FACTR .LT. 0\") before evaluating fn, R's value is memory never set (6.8e-313, 1.36e-312, differing between runs); rStats.js returns 0 with R's par, counts 0, convergence 52 and message",
  },
  {
    fn: "optim",
    when: (c) => ["Nelder-Mead", "CG"].includes(String(c.opts.method ?? "Nelder-Mead")) && Number(c.opts.control?.maxit) <= 0 &&
      rNum(c, "par").some((v, k) => v !== nums(c.input.par)[k]) && same(c, ["counts", "convergence", "message"]),
    reason: "NEW-num-10 (r-bug): Nelder-Mead and CG with maxit 0 or negative: R's par is memory never set (1.36e-312, 2.7e-312, -1.5e-323, or values left by earlier calls such as (-0.339, 0.053) for a start at 1e8; its hessian is taken there, NaN or another matrix); rStats.js takes no step and returns the start, with R's counts, convergence and message",
  },
  {
    fn: "optim",
    when: (c) => c.opts.method === "CG" && c.opts.gr === undefined && same(c, ["par", "value", "convergence", "message"]),
    reason: "D0106 (r-bug): R's cgmin tries the midpoint of the accepted step where rStats.js tries the parabola's minimum, so the counts differ (101 against R's 201) at the same solution",
  },


  {
    fn: "optim",
    when: (c) => c.opts.gr === true && c.opts.hessian === true && /non-finite value of the gradient \[\d+\] supplied by 'gr'/.test(thrownBy(c)),
    reason: "D0401 (issue #355): a gradient gr that is not finite (here at the hessian's points, scaled by parscale and fnscale) is an error; R's hessian takes the NaN",
  },
  ...(["optim", "optimHess"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => {
      const j = js(c);
      const field = fn === "optim" ? "hessian" : "value";
      const a = nums(j?.[field]);
      const b = rNum(c, field);
      if (j === undefined || a.length !== b.length || b.length === 0 || !(fn === "optimHess" || same(c, ["par", "value", "counts", "convergence", "message"]))) return false;
      return Math.max(...a.map((x, k) => Math.abs(x - b[k]!))) <= hessianNoise(c);
    },
    reason: "UNRESOLVED-num-4 (one experiment, check1351-p2d-optimhess1.R: the steps are R's, ndeps in x for the hessian and ndeps parscale for its numerical gradient): the hessian's differences of gradients cancel and its last bits differ from R's, within the rounding noise of those differences, 16 eps (|f| / (ndeps^2 parscale) + |gr| / ndeps + |H| (1 + |x|) / (ndeps parscale)) (relative 1.2e-11 with parscale 0.5 and an outlier; entries of +-2^-28 where R has 0 among 40 parameters; the zero hessian of abs at 1e300 as +-3e290 in other places)",
  })),
  {
    fn: "optim",
    when: (c) => c.opts.method === "SANN" && Number(c.opts.control?.maxit) < 0 && rNum(c, "counts")[0] === Number(c.opts.control?.maxit) && same(c, ["par", "value", "convergence"]),
    reason: "NEW-num-19 (r-bug): SANN with a negative maxit: R makes no evaluation but reports maxit (-1) as its count; rStats.js reports 0",
  },

  {
    fn: "optimHess",
    when: (c) => /non-finite value of the gradient \[\d+\] supplied by 'gr'/.test(thrownBy(c)),
    reason: "D0401 (issue #355): optimHess stops where the (numerical, here scaled) gradient is not finite; R's hessian takes the NaN",
  },
];

describe("optim and optimHess on covering arrays against R (fuzz1351-numerics-optim)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
