// extraDistr's inverse gamma, Kumaraswamy, Pareto, triangular and Laplace distributions (d, p, q, r) and parallel's
// nextRNGStream and nextRNGSubStream on covering arrays of their options and of the classes of their arguments (1.35.1
// P3, briefs/check-1.35.1.ja.md; experiments/fuzz1351-distributions-extra.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-distributions-extra.json). The d/p/q functions are compared as R's families
// (test/fuzz1351-distributions-dpq.test.ts: on the scale sign(v) (800 + log|v|) within 6e-10), the r functions as R's
// generators (test/fuzz1351-distributions-random.test.ts: the case's seed set with its kind, the draws and the next
// uniform within relative 1e-12), the streams exactly. extraDistr's warnings are not compared (design rule 1).
import { describe, expect, it } from "vitest";
import * as dist from "../src/entries/distributions.js";
import { RNGkind, runif, setSeed } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { CompareOptions, Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-distributions-extra";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Input = Record<string, any>;

const num1 = (v: unknown): number => nums(v)[0]!;
const logScale = (x: number): number => (x === 0 || !Number.isFinite(x) ? x : Math.sign(x) * (800 + Math.log(Math.abs(x))));
const OPTIONS: CompareOptions = { tol: 6e-10, warnings: false };

// The families: the parameters passed by position (rStats.js's order) and those passed in the options
type DistFn = (x: number[] | number, ...args: unknown[]) => number[];
const FAMILIES: Record<string, { pos: string[]; named: string[] }> = {
  invgamma: { pos: ["alpha"], named: ["beta"] },
  kumar: { pos: ["a", "b"], named: [] },
  pareto: { pos: [], named: ["a", "b"] },
  triang: { pos: [], named: ["a", "b", "c"] },
  laplace: { pos: [], named: ["mu", "sigma"] },
};
const fns = dist as unknown as Record<string, DistFn>;
const params = (i: Input, named: string[]): Opts => Object.fromEntries(named.filter((p) => i[p] !== undefined).map((p) => [p, num1(i[p])]));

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
/** The summary of a large n: the sum, the index-weighted sum and the last 5 */
const summ = (v: number[]): number[] => [v.reduce((a, b) => a + b, 0), v.reduce((a, b, k) => a + b * (k + 1), 0), ...v.slice(-5)];

const CALLS: Record<string, FuzzCall> = {};
for (const [fam, { pos, named }] of Object.entries(FAMILIES)) {
  for (const k of ["d", "p", "q"]) {
    const f = fns[k + fam]!;
    CALLS[k + fam] = {
      call: (i, o): Fields => ({ v: f(nums(i.x), ...pos.map((p) => num1(i[p])), { ...params(i, named), ...o }) }),
      map: { v: logScale },
      options: OPTIONS,
    };
  }
  const r = fns[`r${fam}`]!;
  CALLS[`r${fam}`] = {
    call: (i) =>
      seeded(i, () => {
        const args = [...pos.map((p) => num1(i[p])), ...(named.length ? [params(i, named)] : [])];
        const x = r(num1(i.n), ...args);
        return i.summary === true ? summ(x) : x;
      }),
    relTol: 1e-12,
    options: { warnings: false },
  };
}
for (const name of ["nextRNGStream", "nextRNGSubStream"] as const) {
  const step = dist[name];
  CALLS[name] = {
    call: (i) => {
      const out: number[] = [];
      let x: ArrayLike<number> = nums(i.state);
      for (let k = 0; k < num1(i.steps); k++) {
        x = step(x);
        out.push(...Array.from(x));
      }
      return { v: out };
    },
    options: { warnings: false },
  };
}

const par = (c: FuzzCase, k: string, def = NaN): number => (c.input[k] === undefined ? def : num1(c.input[k]));
const xs = (c: FuzzCase): number[] => nums(c.input.x);
const logP = (c: FuzzCase): boolean => c.opts["log.p"] === true;
/** A p just outside [0, 1] (-1e-300; on the log scale log p = 1e-300) */
const nearlyValidP = (c: FuzzCase): boolean => xs(c).some((v) => (logP(c) ? v > 0 && v < 1e-200 : v < 0 && v > -1e-200));
/** rStats.js's values of a case and R's, element by element, and whether they agree as the comparison does */
function elements(c: FuzzCase): { x: number; js: number; r: number; same: boolean }[] {
  const js = nums((CALLS[c.fn]!.call(c.input, camelOptions(c.opts)) as Fields).v);
  const r = nums((c.r.value as Opts | undefined)?.v);
  return js.map((v, k) => {
    const a = logScale(v);
    const b = logScale(r[k]!);
    const same = Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b)) || (Number.isFinite(b) && Math.abs(a - b) <= 6e-10 * Math.max(1, Math.abs(b)));
    return { x: xs(c)[k]!, js: v, r: r[k]!, same };
  });
}
/**
 * D0142: extraDistr's textbook formulas in the tails of a distribution function: every element that differs is one
 * where R computed 1 - P in doubles (within 2.3e-16 of rStats.js's probability, or of its log near 0) or took the log
 * after the probability underflowed (-Inf where rStats.js's log is finite)
 */
const textbookP = (c: FuzzCase): boolean =>
  elements(c).every((e) => e.same || Math.abs(e.r - e.js) <= 2.3e-16 || (logP(c) && e.r === -Infinity && Number.isFinite(e.js)));
/**
 * D0142's kind for the quantile functions: every element that differs has a tail probability (the smaller of p and
 * 1 - p) below 1e-5, where extraDistr's 1 - p (from the lower tail) loses the digits that the quantile depends on
 */
const textbookQ = (c: FuzzCase): boolean =>
  elements(c).every((e) => {
    if (e.same) return true;
    const p = logP(c) ? Math.exp(e.x) : e.x;
    const q = logP(c) ? -Math.expm1(e.x) : 1 - e.x;
    return Math.min(p, q) < 1e-5;
  });
const anyInf = (c: FuzzCase, ...k: string[]): boolean => k.some((p) => Math.abs(par(c, p, 0)) === Infinity);

// experiments/check1351-p3a-log.md section 4; mpmath at the exact doubles experiments/check1351-p3c-extra-mpmath1.{py,txt}
const KNOWN: KnownFuzz[] = [
  ...["dinvgamma", "qinvgamma", "rinvgamma"].map((fn) => ({ fn, when: (c: FuzzCase) => !(par(c, "alpha") > 0) || par(c, "beta", 1) <= 0, reason: "D0424 (alpha <= 0) and NEW-extra-1 (beta <= 0): rStats.js NaN for a shape or scale that is not positive, as pinvgamma; extraDistr's dinvgamma 0 at every x for beta = 0 (also at 0, where the mass is), its qinvgamma 0 and Inf at p = 0 and 1 for any alpha and beta <= 0 and 0 for beta = 0, its rinvgamma 0 for beta = 0 and Inf for alpha = 0" })),
  { fn: "dinvgamma", when: (c) => par(c, "alpha") === Infinity, reason: "D0424: alpha = Inf is the limit (all the mass at 0): density 0 at x = Inf too, where extraDistr gives NaN" },
  { fn: "pinvgamma", when: textbookP, reason: "D0142: extraDistr's pinvgamma in the tails (pinvgamma(0.000517, 1212.8, lower.tail = FALSE, log.p = TRUE) R 0, mpmath -9.4044832819659649e-70; pinvgamma(1.16e15, 11.363, 17.629, lower.tail = FALSE) R 0, mpmath 9.4485590571422561e-166; rStats.js the same)" },
  { fn: "dinvgamma", when: (c) => par(c, "alpha") > 1e15, reason: "D1135 (NEW-extra-2): extraDistr's dinvgamma for alpha above 1e15 from alpha log beta - lgamma(alpha) - (alpha + 1) log x - beta / x, whose terms cancel: a log density of +5.07e172 for dinvgamma(2.69e-216, 1.68e186, 4.5e-30, log = TRUE), mpmath -8.954284829543133e153 (rStats.js the same since 1.35.1)" },
  { fn: "pinvgamma", when: (c) => par(c, "alpha") > 1e15, reason: "D1135 (NEW-extra-2): extraDistr's pinvgamma for alpha above 1e15 at the rounded beta / x, whose rounding is up to eps sqrt(alpha) standard deviations: 0.5 for pinvgamma(1.28e-243, 1.23e244, 15.67, log.p = TRUE), where beta / x is 1.25e106 standard deviations below alpha so the probability is 1 (mpmath); 0.7 % off for pinvgamma(5.0577820892055301e-26, 1.98e25) (R 1.7781e-244, mpmath 1.765456058876596e-244, rStats.js the same since 1.35.1)" },
  ...["dkumar", "pkumar", "qkumar", "rkumar"].map((fn) => ({ fn, when: (c: FuzzCase) => anyInf(c, "a", "b"), reason: "D0424: an infinite a is the limit (all the mass at 1), an infinite b is NaN; extraDistr's formulas give NaN or stray values there (dkumar(1, Inf, 4.9) NaN; qkumar(0, Inf, b) 1; pkumar, qkumar and rkumar with b = Inf 0 or 1)" })),
  { fn: "qtriang", when: (c) => Math.max(Math.abs(par(c, "a", -1)), Math.abs(par(c, "b", 1))) > 1e150, reason: "D0279's kind: extraDistr's qtriang as a + sqrt(p (b - a)(c - a)), whose product overflows although the quantile is in range: Inf for qtriang(0.095, -3.74e290, 23.8, 0), mpmath -2.5904407354134011e290 (rStats.js the same)" },
  ...["qkumar", "qpareto", "qtriang", "qlaplace"].map((fn) => ({ fn, when: nearlyValidP, reason: "D1136 (NEW-extra-3): extraDistr's quantile functions take a p just outside [0, 1] (-1e-300, or log p = 1e-300 with log.p) as an end of the support, with a warning for the others (qkumar(-1e-300, 260.5, 0.0022, lower.tail = FALSE) 1, qlaplace(1e-300, -19.4, log.p = TRUE) Inf); rStats.js NaN, as R's own quantile functions" })),
  ...["qkumar", "qpareto", "qtriang", "qlaplace"].map((fn) => ({ fn, when: textbookQ, reason: "D0142's kind: extraDistr's quantile functions from 1 - p of the lower tail lose the far tails (qkumar(7.4e-33, 1.566, 15.0) R 0, mpmath 5.3908519409267078e-22; qkumar(-31.555, 12.98, 16.05, log.p = TRUE) R 0.07091028, mpmath 0.070954315259758753; qpareto(-672.5, 1, 14.077, lower.tail = FALSE, log.p = TRUE) R Inf, mpmath e^675.16; qlaplace(3.04e-194, 8.362, lower.tail = FALSE) R Inf, mpmath 453.25865301441379; qtriang(-581.57, 0, 7.97e23, 0, log.p = TRUE) R 0, mpmath 1.0627252700442684e-229; rStats.js the same)" })),
  ...["ppareto", "ptriang", "plaplace"].map((fn) => ({ fn, when: textbookP, reason: "D0142: extraDistr's distribution functions in the tails (ppareto(4.043, 7.66e-141, 1) R 0, mpmath 1.0699005533913623e-140; ptriang(-2, -5.96e12, 11483.8, log.p = TRUE) R 0, mpmath -7.4286996980378648e-18; plaplace(6601.63, 6673.88, 0.779, lower.tail = FALSE, log.p = TRUE) R 0, mpmath -2.6331694471298537e-41; rStats.js the same)" })),
  { fn: "qinvgamma", when: (c) => par(c, "alpha") < 1e-100 || nums((c.r.value as Opts | undefined)?.v).includes(2 ** 1022), reason: "D1137 (NEW-extra-5, also 2^1022 = 4.49e307 where the quantile is Inf, as qinvgamma(0.9999993, 0.00148, 1.08e-212) whose gamma quantile underflows, probe experiments/check1351-p3c-extra-probe1.txt): extraDistr's qinvgamma with alpha below 1e-100 (the gamma quantile of a tiny shape): 1.3 % off or the cap 4.49e307 for Inf (qinvgamma(-363.0, 8.5e-116, 5.3e-284, log.p = TRUE) R 5.7330192915423813e-286, mpmath 5.6596523345297122e-286; at log p = -17336.4 R 3.6e-286, mpmath 3.1013817607809758e-288; at -112.8 R 4.49e307, the quantile Inf; rStats.js the same as mpmath)" },
  { fn: "dkumar", when: (c) => xs(c).some((v) => v > 0 && v < 1 && -Math.expm1(par(c, "a") * Math.log(v)) < 1e-6), reason: "D0142's kind: extraDistr's dkumar from 1 - x^a, which cancels near x = 1 (dkumar(0.99999999991808752, 0.1114, 0.0516) R 169702362.9, mpmath 169702255.09832702, rStats.js the same)" },
  { fn: "qkumar", when: (c) => par(c, "b") / par(c, "a") > 1e9, reason: "D0142's kind: extraDistr's qkumar from 1 - (1 - p)^(1/b), which cancels for a large b (qkumar(0.024, 90.4, 7.6e132) R 0, mpmath 0.032556531200024724, rStats.js the same)" },
  { fn: "dkumar", when: (c) => par(c, "a") * par(c, "b") === Infinity, reason: "D1138 (NEW-extra-6): extraDistr's dkumar is NaN where a b overflows (probe: dkumar(c(0, 0.5, 1), 2.59e290, 1.28e131) NaN), also at 0 where the density is 0 for a > 1 (rStats.js 0)" },
  { fn: "dpareto", when: (c) => par(c, "a", 1) > 1e9, reason: "D1139 (NEW-extra-7): extraDistr's dpareto loses the density for a large a (probe: dpareto(0.726, a, 0.726) is 1.3997e15 for a = 1e15, 1.17e16 for 1e16 and 1 for 1e20, where it is a / b: 1.3774e15, 1.3774e16, 1.3774e20; rStats.js a / b)" },
  { fn: "rkumar", when: (c) => par(c, "b") / par(c, "a") > 100, reason: "D0142's kind: extraDistr's rkumar as (1 - u^(1/b))^(1/a): 1 - u^(1/b) cancels for a large b and 1/a amplifies it (rkumar with a = 191, b = 4.9e193 R 0, the quantile at the same uniform about 0.097; relative 2e-11 at a = 0.0445, b = 155)" },
  { fn: "ptriang", when: (c) => xs(c).some((v) => (v === par(c, "a", -1) && par(c, "c", (par(c, "a", -1) + par(c, "b", 1)) / 2) === v) || (v === par(c, "b", 1) && par(c, "c", (par(c, "a", -1) + par(c, "b", 1)) / 2) === v)), reason: "D1140 (NEW-extra-4): extraDistr's ptriang at x = a = c (the mode at the lower end) is NaN (0 / 0: ptriang(0, 0, 1, 0)); the probability there is 0 (rStats.js 0, log -Inf)" },
];

describe("extraDistr's distributions and parallel's streams on covering arrays against R (fuzz1351-distributions-extra)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
