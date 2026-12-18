// nlm, nlminb and constrOptim of /numerics on covering arrays of their options, the input axes and extra factors
// (1.35.1 P2d, briefs/check-1.35.1.ja.md; experiments/fuzz1351-numerics-nlm.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-numerics-nlm.json). The objectives are those of fuzz1351-numerics-optim (the same
// operations as the experiment); estimates are compared less the shift of the problem and values over its scale.
//
// nlm and nlminb: rStats.js's own methods reach R's optimum, not R's path (D0912): the estimates to R's stopping
// tolerance (compareCall's tolerance, absolute below 1 and relative above), codes by their kind (nlm's 1, 2 and 3 as
// one), nlminb's message by its kind, iterations and evaluations not compared. constrOptim follows optim's paths
// (relative 1e-12).
import { describe, expect, it } from "vitest";
import { setSeed } from "../src/index.js";
import { constrOptim, nlm, nlminb } from "../src/entries/numerics.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-numerics-nlm";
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

/** The analytic hessian (nlminb's hessian), as the experiment */
function hessianOf({ fn, a, c, s, sh }: Problem): (x: number[]) => number[][] {
  return (x) => {
    const n = x.length;
    const h = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      if (fn === "quad") h[i]![i] = s * (2 * a[i]!);
      else if (fn === "quartic") {
        const d = x[i]! - sh - c[i]!;
        h[i]![i] = s * (12 * a[i]! * d * d + 0.2);
      } else if (fn === "rosen") {
        const u = x[i]! - sh;
        let hi = 2;
        if (i < n - 1) {
          hi = hi + 1200 * u * u - 400 * (x[i + 1]! - sh);
          h[i]![i + 1] = h[i + 1]![i] = s * (-400 * u);
        }
        if (i > 0) hi = hi + 200;
        h[i]![i] = s * hi;
      }
    }
    return h;
  };
}
const OK = ["X-convergence (3)", "relative convergence (4)", "both X-convergence and relative convergence (5)", "absolute function convergence (6)"];
const kind = (m: string): string => (OK.includes(m) ? "converged" : m);
const less = (v: readonly number[], sh: number): number[] => v.map((x) => x - sh);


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
  nlm: {
    call: (i, o0) => {
      const o = unwrap(o0);
      const p = problemOf(i);
      const f = objective(p);
      const g = gradient(p);
      const { typsize, ...rest } = o;
      const r = nlm(i.grad === true ? (x) => ({ value: f(x), gradient: g(x) }) : f, nums(i.par), { ...(rest as Opts), ...(typsize === undefined ? {} : { typsize: nums(typsize) }) });
      return {
        minimum: r.minimum / p.s, estimate: less(r.estimate, p.sh), code: r.code, iterations: r.iterations,
        ...(r.hessian === undefined ? {} : { hessian: r.hessian.flat().map((v) => v / p.s), nrow: r.hessian.length }), warnings: r.warnings,
      };
    },
    options: { tol: 1e-5, skip: ["iterations"] },
    map: { code: (v) => (v <= 3 ? 1 : v) },
  },
  nlminb: {
    call: (i, o0) => {
      const o = unwrap(o0);
      const p = problemOf(i);
      const { gradient: gr, hessian: he, control, ...rest } = o;
      // R's control names (eval.max) in camelCase
      const ctl = control === undefined ? {} : { control: Object.fromEntries(Object.entries(control as object).map(([k, v]) => [k.replace(/\.(\w)/g, (_, x: string) => x.toUpperCase()), v])) };
      const r = nlminb(nums(i.par), objective(p), { ...(rest as Opts), ...ctl, ...(gr === true ? { gradient: gradient(p) } : {}), ...(he === true ? { hessian: hessianOf(p) } : {}) });
      return { par: less(r.par, p.sh), objective: r.objective / p.s, convergence: r.convergence, kind: kind(r.message), iterations: r.iterations, evaluations: r.evaluations, warnings: r.warnings };
    },
    options: { tol: 1e-7, skip: ["iterations", "evaluations"] },
  },
  constrOptim: {
    call: (i, o0) => {
      const o = unwrap(o0);
      const p = problemOf(i);
      const n = nums(i.par).length;
      const ui = [...Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, j) => (j === k ? 1 : 0))), ...Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, j) => (j === k ? -1 : 0)))];
      const { grad, ...rest } = o;
      setSeed(nums(i.seed)[0]!);
      const r = constrOptim(nums(i.par), objective(p), ui, nums(i.ci), { ...(rest as Opts), ...(grad === true ? { grad: gradient(p) } : {}) });
      return {
        par: less(r.par, p.sh), value: r.value / p.s, counts: r.counts, convergence: r.convergence, message: r.message ?? "NULL",
        "outer.iterations": r.outerIterations, "barrier.value": r.barrierValue / p.s,
        ...(r.hessian === undefined ? {} : { hessian: r.hessian.flat().map((v) => v / p.s), nrow: r.hessian.length }), warnings: r.warnings,
      };
    },
    relTol: TOL,
  },
};

type Fields = Record<string, unknown>;
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
const rNum = (c: FuzzCase, k: string): number[] => nums(rv(c)[k]);
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes";
const ctl = (c: FuzzCase, k: string): number => Number((c.opts.control as Fields | undefined)?.[k]);
const opt = (c: FuzzCase, k: string): number[] => nums(c.opts[k]);
/** rStats.js's fields (undefined when it throws) and its error message ("" when it returns) */
function js(c: FuzzCase): Fields | undefined {
  try {
    return CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields;
  } catch {
    return undefined;
  }
}
function thrownBy(c: FuzzCase): string {
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const badlyScaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny") || has(c, "pow2") || has(c, "offset") || has(c, "outlier");
const LIMIT = /^(iteration limit reached|function evaluation limit reached)/;

/**
 * R's constrOptim counts without the last inner run where its convergence test ended the loop (D1506): rStats.js's
 * counts with one outer iteration fewer (where that is 0, R's scalar 0)
 */
function lastRunLeftOut(c: FuzzCase): boolean {
  const j = js(c);
  if (j === undefined || c.r.error !== undefined) return false;
  const r = rNum(c, "counts");
  const outer = nums(j["outer.iterations"])[0]!;
  if (outer === 1) return r.length === 1 && r[0] === 0;
  const fewer = CALLS.constrOptim!.call(c.input, { ...camelOptions(c.opts), outerIterations: outer - 1 }) as Fields;
  const f = nums(fewer.counts);
  return r.length === 2 && r.every((v, k) => (Number.isNaN(v) ? Number.isNaN(f[k]!) : v === f[k]));
}
/**
 * Only barrier.value differs, within 64 eps of the size of its terms (f at par, mu times |ui theta|, the barrier): R's
 * inner value less f(par) against rStats.js's barrier at par (D1507)
 */
function barrierRounded(c: FuzzCase): boolean {
  const j = js(c);
  if (j === undefined || c.r.error !== undefined) return false;
  const s = nums(c.input.s)[0]!;
  const sh = nums(c.input.shift)[0]!;
  const mu = Math.abs(c.opts.mu === undefined ? 1e-4 : Number(c.opts.mu));
  const same = (k: string): boolean => nums(j[k]).every((v, i) => { const e = rNum(c, k)[i]!; return Object.is(v, e) || Math.abs(v - e) <= TOL * Math.max(Math.abs(e), 1e-300); });
  if (!same("par") || !same("value")) return false;
  const x = rNum(c, "par").map((v) => v + sh);
  const size = Math.abs(rNum(c, "value")[0]! * s) + mu * 2 * x.reduce((a, v) => a + Math.abs(v), 0) + Math.abs(nums(j["barrier.value"])[0]! * s);
  const rb = rNum(c, "barrier.value")[0]!, jb = nums(j["barrier.value"])[0]!;
  return Number.isFinite(rb) && Math.abs(rb - jb) * s <= 64 * Number.EPSILON * size;
}

const KNOWN: KnownFuzz[] = [
  // nlm
  {
    fn: "nlm",
    when: (c) => opt(c, "steptol")[0]! < 0 && /^non-finite value supplied by 'nlm'$/.test(c.r.error ?? ""),
    reason: "D1509 (design-choice, was UNRESOLVED-num-6): a negative steptol never ends the iterations; R's then reach a non-finite value of f of 1e300 or at 1e8 and stop (\"non-finite value supplied by 'nlm'\", experiments/w147/w3/04c-nlm-steptol.R: with steptol 0 R stays at the start), rStats.js returns its last point with code 4 (as R where f stays finite); ndigit 0 is now R's error and a negative ndigit R's 15 (D1508)",
  },
  {
    fn: "nlm",
    when: (c) => c.input.grad === true && /probable coding error in analytic gradient/.test(c.r.error ?? ""),
    reason: "D0921 (unsupported, extension NEW-num-15): R checks an analytic gradient against its finite differences (check.analyticals) and stops where they disagree (here at 1e8 or with an outlier, where the differences lose the digits); rStats.js does not check it",
  },
  {
    fn: "nlm",
    when: (c) => (opt(c, "typsize").some((v) => v <= 0) || opt(c, "fscale")[0]! <= 0) && c.r.error === undefined && js(c) !== undefined,
    reason: "D1161 (NEW-num-16, design): nlm with a typsize <= 0 or an fscale <= 0: R uses them (its gradient test passes at the start, code 1 after 0 iterations, or its steps follow the negative sizes); rStats.js takes typsize 1 and its default fscale there, as for no value",
  },
  // nlminb
  {
    fn: "nlminb",
    when: (c) => has(c, "na") && /missing value in 'start'|the objective is not finite at the start/.test(thrownBy(c)),
    reason: "D0913 (r-bug): nlminb at a start with NA (or a non-finite objective there): R returns the start (objective NaN or Inf); rStats.js: an error",
  },
  {
    fn: "nlminb",
    when: (c) => /the objective is not finite at the start/.test(thrownBy(c)) && rNum(c, "objective").some((v) => !Number.isFinite(v)),
    reason: "D0913 (r-bug): nlminb where the objective overflows at the start: R returns the start with objective Inf; rStats.js: an error",
  },
  {
    fn: "nlminb",
    when: (c) => /'scale' must be positive and finite/.test(thrownBy(c)),
    reason: "D0401 (NEW-num-12, design, D0401's kind): a scale of nlminb that is 0 or negative is an error; R's PORT routines take it",
  },
  {
    fn: "nlminb",
    when: (c) => /'lower' must not be greater than 'upper'/.test(thrownBy(c)),
    reason: "D0401 (NEW-num-12, design, D0401's kind): lower above upper in nlminb is an error; R's PORT routines return a point",
  },
  {
    fn: "nlminb",
    when: (c) => has(c, "scaleTiny") && ctl(c, "abs.tol") > 0 && rv(c).kind === "converged" && rNum(c, "iterations")[0]! <= 1 &&
      js(c) !== undefined && nums(js(c)!.objective)[0]! <= rNum(c, "objective")[0]!,
    reason: "D1163 (NEW-num-21, r-bug): nlminb of an objective of size 1e-20 or below (here 1e-300): R's PORT ends at the start after one iteration with \"both X-convergence and relative convergence (5)\" (experiments/check1351-p2e-nlminb-abstol1); rStats.js, with abs.tol > 0, steps to the minimum and reports absolute function convergence (without abs.tol it also stays at the start)",
  },
  {
    fn: "nlminb",
    when: (c) => rv(c).kind === "false convergence (8)" && c.input.fn === "abs" && js(c) !== undefined && nums(js(c)!.objective)[0]! <= rNum(c, "objective")[0]!,
    reason: "D0912 (design): on the kinked abs at an offset of 1e8 (finite differences of steps 1e-6 |x| = 100 across the kink) R's PORT stops with \"false convergence (8)\" and rStats.js's method ends at another point short of the minimum, at a value no larger than R's",
  },
  {
    fn: "nlminb",
    when: (c) => LIMIT.test(String(rv(c).kind)) && (ctl(c, "eval.max") <= 5 || ctl(c, "iter.max") <= 5),
    reason: "D0912 (design): a limit of 5 or fewer evaluations or iterations (or 0 or negative): R stops at it, rStats.js's own method has converged or stopped elsewhere (its counts are its own)",
  },

  // constrOptim
  {
    fn: "constrOptim",
    when: (c) => c.opts.method === "SANN" && /'temp' must be a positive finite number/.test(thrownBy(c)),
    reason: "D0401: a SANN temperature that is not positive is an error (in constrOptim's inner optim; R returns NaN or stops)",
  },
  {
    fn: "constrOptim",
    when: (c) => c.opts.grad !== true && (/a gradient \('grad'\) is needed/.test(thrownBy(c)) || /could not find function "grad"/.test(c.r.error ?? "")),
    reason: "D0917 (r-bug): constrOptim with BFGS, CG or L-BFGS-B and no grad: rStats.js stops with a clear message; R stops with \"could not find function \\\"grad\\\"\" where it needs the gradient, or runs where its inner optim makes no step",
  },
  {
    fn: "constrOptim",
    when: (c) => c.opts.method === "L-BFGS-B" && (ctl(c, "lmm") < 1 || ctl(c, "factr") < 0) && js(c) !== undefined && nums(js(c)!.par).every((v, k) => Math.abs(v - rNum(c, "par")[k]!) <= TOL * Math.max(1, Math.abs(rNum(c, "par")[k]!))),
    reason: "D1164 (NEW-num-9, r-bug), in constrOptim: L-BFGS-B refuses its input (lmm < 1, factr < 0) before evaluating; R's inner value is memory never set, so its outer test does not hold (\"Barrier algorithm ran out\" where rStats.js's no-step run converges, with L-BFGS-B's message) and its barrier.value, formed from that value, is minus f (rStats.js's the barrier at par), at the same par",
  },
  {
    fn: "constrOptim",
    when: (c) => (c.opts.method ?? (c.opts.grad === true ? "BFGS" : "Nelder-Mead")) === "Nelder-Mead" && ctl(c, "maxit") <= 0,
    reason: "D1167 (r-bug), in constrOptim: Nelder-Mead with maxit 0 or negative returns a par that is memory never set (1e-312, -0), from which R's value, barrier.value (NaN outside the region) and its outer stop (\"Objective function increased\" at the garbage point) follow; rStats.js returns the start",
  },
  {
    fn: "constrOptim",
    when: (c) => c.opts.method === "SANN" && ctl(c, "maxit") < 0 && rNum(c, "counts")[0] === ctl(c, "maxit") * 2,
    reason: "D1169 (r-bug), in constrOptim: SANN with a negative maxit makes no evaluation but reports maxit as its count (two outer runs: -2); rStats.js 0",
  },
  {
    fn: "constrOptim",
    when: lastRunLeftOut,
    reason: "D1506 (r-bug, suspected; was UNRESOLVED-num-9 and -12): R's counts leave out the last inner run where its convergence test ends the loop (a scalar 0 where that is the first run), against its help page (\"the sum of all optim()$counts\"); rStats.js sums every run (checked: rStats.js's counts with one outer iteration fewer are R's; experiments/w147/w3/03-constroptim.R)",
  },

  {
    fn: "constrOptim",
    when: (c) => c.opts.method === "CG" && rv(c).convergence !== undefined,
    reason: "D0106 (r-bug): constrOptim's inner optim with CG, whose path differs from R's cgmin (the parabola's minimum against R's midpoint), so its outer iterations end elsewhere",
  },
  {
    fn: "constrOptim",
    when: (c) => (c.opts.method ?? (c.opts.grad === true ? "BFGS" : "Nelder-Mead")) === "Nelder-Mead" && Number(c.opts.mu) === 0 && nums(c.input.s)[0]! >= 1e300 && js(c) !== undefined &&
      nums(js(c)!.par).every((v, k) => v === rNum(c, "par")[k]) && nums(js(c)!.counts)[0]! < rNum(c, "counts")[0]!,
    reason: "UNRESOLVED-num-11 (narrowed in 1.47.0, experiments/w147/w3/log.md): Nelder-Mead on an objective of 1e300 with mu 0 (infeasible points NaN): the same simplex path and point as R's, but R's second inner run counts 31 evaluations where rStats.js's counts 27 (R's optim of the same barrier objective alone from the first run's point: 31; experiments/w147/w3/03c-constroptim-3021.R); where R evaluates 4 more times is not visible from its output",
  },
  {
    fn: "nlm",
    when: (c) => c.r.error === undefined && js(c) !== undefined && (opt(c, "iterlim")[0]! < 10 ||
      ((opt(c, "steptol")[0]! >= 1e-6 || opt(c, "ndigit")[0]! < 6) && (nums(js(c)!.code)[0]! <= 3) === (rNum(c, "code")[0]! <= 3))),
    reason: "D0912 (design): a loose steptol (1e-3) or few digits stop nlm before the optimum, R and rStats.js with a code of the same kind at different points; with few iterations (3) R may stop after one with code 1 or 2 where rStats.js reaches the limit (code 4)",
  },
  {
    fn: "nlm",
    when: (c) => c.r.error === undefined && js(c) !== undefined && nums(js(c)!.minimum)[0]! <= rNum(c, "minimum")[0]!,
    reason: "D0912 (design): R and rStats.js stop at different points with a code of the same kind (gradtol 0 or a kinked objective, where only the step tolerance ends the search), rStats.js at a value no larger than R's",
  },

  {
    fn: "nlm",
    when: (c) => /function value is not finite at the starting point/.test(thrownBy(c)),
    reason: "D0913 (r-bug): nlm where f is not finite at the start (here f of values near 1e300 overflowing): R returns the start; rStats.js: an error",
  },
  {
    fn: "constrOptim",
    when: (c) => /missing value where TRUE\/FALSE needed/.test(c.r.error ?? "") && Number((c.opts.control as Fields | undefined)?.maxit) <= 0 && js(c) !== undefined,
    reason: "D1165 (NEW-num-20, r-fails): constrOptim whose inner optim makes no step (maxit 0) while maximising (fnscale -1): R's outer test meets NaN and stops (\"missing value where TRUE/FALSE needed\"); rStats.js returns the start",
  },
  {
    fn: "constrOptim",
    when: barrierRounded,
    reason: "D1507 (r-inaccurate): R's barrier.value is its inner value less f(par), which keeps only the digits of the barrier above f's rounding (0 for a barrier of 1e-3 next to f of 1e300, 1e-8 off at an offset of 1e8); rStats.js computes the barrier at par (equal within 64 eps of the terms' size; experiments/w147/w3/03b-constroptim-value.R)",
  },
];

describe("nlm, nlminb and constrOptim on covering arrays against R (fuzz1351-numerics-nlm)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
