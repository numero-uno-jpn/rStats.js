// mle, mleSummary, mleConfint and mleProfile of /regression on covering arrays of their options and the input axes
// (1.35.1 P3, p3k, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-mle.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-mle.json). The minus log-likelihood is the experiment's normal one in
// (mu, lsig), with the same operations in the same order; SANN draws from R's generator seeded as in the experiment.
import { describe, expect, it } from "vitest";
import { setSeed } from "../src/index.js";
import { mle, mleConfint, mleProfile, mleSummary, type MleFit, type MleParams } from "../src/entries/regression.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-mle";
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

// the raw options of the case being compared
let raw: FuzzCase["opts"] = {};
/** the experiment's minus log-likelihood of the sample X (nll_of) */
const nllOf = (X: readonly number[]) => (p: MleParams): number => {
  const s = Math.exp(p.lsig!);
  let t = 0;
  for (const v of X) {
    const d = (v - p.mu!) / s;
    t = t + 0.5 * d * d;
  }
  return t + X.length * (p.lsig! + 0.91893853320467267);
};
const params = (v: unknown): MleParams => Object.fromEntries(Object.entries(v as In).map(([k, x]) => [k, nums(x)[0]!]));
/** a recorded control value: a vector given is { values: [...] }, a level's number itself */
const one = (v: unknown): unknown => (typeof v === "object" && v !== null && !Array.isArray(v) && "values" in v ? nums((v as { values: unknown }).values) : nums(v)[0]);
function mleOptions(): Opts {
  const o: Opts = { start: raw.start === undefined ? { mu: 0, lsig: 0 } : params(raw.start) };
  for (const k of ["fixed", "lower", "upper"]) if (raw[k] !== undefined) o[k] = params(raw[k]);
  if (raw.method !== undefined) o.method = raw.method;
  if (raw.nobs !== undefined) o.nobs = nums(raw.nobs)[0];
  if (raw.control !== undefined) o.control = Object.fromEntries(Object.entries(raw.control as In).map(([k, v]) => [k, one(v)]));
  return o;
}
const fitOf = (i: In): MleFit => {
  setSeed(nums(i.seed ?? 0)[0]!);
  return mle(nllOf(nums(i.x)), mleOptions());
};
/** the follow-up functions' fit (fu_fit): the start at the sample's rounded median and log sd */
function fuFit(i: In): MleFit {
  const X = nums(i.x);
  const finite = X.filter(Number.isFinite);
  const sorted = [...finite].sort((a, b) => a - b);
  const n = sorted.length;
  const med = n === 0 ? NaN : n % 2 === 1 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
  const mean = finite.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(finite.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  const round3 = (v: number): number => Math.round(v * 1000) / 1000;
  const mu = Number.isFinite(med) ? round3(med) : 0, lsig = Number.isFinite(sd) && sd > 0 ? round3(Math.log(sd)) : 0;
  return mle(nllOf(X), { start: { mu, lsig } });
}

const CALLS: Record<string, FuzzCall> = {
  mle: {
    call: (i) => {
      const f = fitOf(i);
      return {
        coef: Object.values(f.coef), names: Object.keys(f.coef), vcov: f.vcov.flat(), min: f.min, convergence: f.details?.convergence ?? NaN,
        ...(raw.nobs === undefined ? {} : { bic: f.bic }), warnings: f.warnings,
      };
    },
  },
  "summary.mle": {
    call: (i) => {
      const s = mleSummary(fuFit(i));
      return { coef: s.names.flatMap((_, k) => [s.estimate[k]!, s.stdError[k]!]), m2logL: s.m2logL, warnings: s.warnings };
    },
  },
  "confint.mle": {
    call: (i) => {
      const o: Opts = { method: raw.method ?? "spline" };
      if (raw.parm !== undefined) o.parm = [raw.parm];
      if (raw.level !== undefined) o.level = nums(raw.level)[0];
      const c = mleConfint(fuFit(i), o);
      return { lower: c.lower, upper: c.upper, warnings: c.warnings };
    },
  },
  "profile.mle": {
    call: (i) => {
      const o: Opts = {};
      if (raw.which !== undefined) o.which = [raw.which];
      for (const k of ["maxsteps", "alpha", "zmax", "del"]) if (raw[k] !== undefined) o[k] = nums(raw[k])[0];
      const out: Fields = {};
      for (const p of mleProfile(fuFit(i), o)) {
        out[`${p.name}.z`] = p.z;
        out[`${p.name}.par`] = p.parVals.flat();
      }
      return out;
    },
  },
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
const rv = (c: FuzzCase): Fields => (c.r.value as Fields | undefined) ?? {};
/** rStats.js's fields of a case (undefined where it throws) */
function js(c: FuzzCase): Fields | undefined {
  raw = c.opts;
  try {
    return CALLS[c.fn]!.call(c.input, {});
  } catch {
    return undefined;
  }
}
/** rStats.js's error message ("" where it returns) */
function thrown(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, {});
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
/** the case agrees with R within a relative `tol` (the warnings as R's) */
function within(c: FuzzCase, tol: number, skip: string[] = []): boolean {
  const j = js(c);
  if (j === undefined || c.r.error !== undefined) return false;
  return compareCall({ ...c.r, warnings: (j.warnings as string[] | undefined) ?? c.r.warnings }, () => j, { tol, skip }).length === 0;
}
/** only the warnings differ */
const onlyWarnings = (c: FuzzCase): boolean => within(c, 1e-6);

const KNOWN: KnownFuzz[] = [
  {
    fn: "mle",
    when: (c) => c.opts.method === "SANN" && nums((c.opts.control as In | undefined)?.temp ?? 1)[0]! <= 0 && /^'temp' must be a positive finite number/.test(js(c) === undefined ? thrown(c) : ""),
    reason: "D0401's kind (design, as optim's): SANN's temp at or below 0 is an error; R's optim takes a negative one (the acceptance probability exp(-delta / T) then prefers uphill moves) and fails on 0",
  },
  {
    fn: "mle",
    when: (c) => ["Nelder-Mead", "CG"].includes(String(c.opts.method)) && nums((c.opts.control as In | undefined)?.maxit ?? 1)[0]! <= 0 && /^non-finite finite-difference value/.test(c.r.error ?? "") && js(c) !== undefined,
    reason: "NEW-num-10 (r-bug, as optim's): Nelder-Mead and CG with maxit 0 or negative: R's par is memory never set, so its hessian at that point fails (\"non-finite finite-difference value\"); rStats.js takes no step and returns the start",
  },
  {
    fn: "mle",
    when: (c) => nums(rv(c).convergence)[0] === 1 && within(c, 1e-3),
    reason: "NEW-reg-76 (note): both stop at maxit (R's convergence 1) at the same point, not a minimum (the covariance has negative variances): the numerical Hessian there is taken from rounding-sized differences and agrees within 1e-3 only",
  },
  {
    fn: "mle",
    when: (c) => /^invalid class .mle. object: invalid object for slot "nobs"/.test(c.r.error ?? "") && !Number.isInteger(nums(c.opts.nobs)[0]!),
    reason: "NEW-reg-74 (design): R's mle keeps nobs in a slot of class integer, so a fractional nobs is an error (\"invalid class 'mle' object: invalid object for slot 'nobs'\"); rStats.js takes the number (its BIC uses log(nobs))",
  },
  {
    fn: "mle",
    when: (c) => nums(c.opts.nobs)[0]! < 0 && c.r.warnings.includes("NaNs produced") && onlyWarnings(c),
    reason: "NEW-reg-74 (design): a negative nobs: R's BIC (called by the experiment on the fit) warns \"NaNs produced\" for log(nobs); rStats.js's fit has the BIC (NaN) without a warning",
  },
  {
    fn: "mle",
    when: (c) => c.opts.method === "CG" && (() => {
      const j = js(c);
      const r = nums(rv(c).min)[0]!;
      return j !== undefined && nums(j.min)[0]! <= r + 1e-12 * Math.abs(r) && within(c, 1e-3, ["convergence"]);
    })(),
    reason: "D0106 (r-bug): R's cgmin tries the midpoint of the accepted step where rStats.js tries the parabola's minimum; rStats.js's minimum is at least as low (checked) and the estimates within 1e-3 (R may stop at maxit, convergence 1, where rStats.js has converged)",
  },
  {
    fn: "confint.mle",
    when: (c) => c.opts.method === "exact" && within(c, 1e-2),
    reason: "D0920 (design): mleConfint's method \"exact\" gives the roots of the profile likelihood; R interpolates its profile grid (rStats.js's \"spline\"): within 1e-2 here",
  },
  {
    fn: "profile.mle",
    when: (c) => (c.opts.maxsteps !== undefined || c.opts.del !== undefined) && (() => {
      // the grids differ in their numbers of points
      const j = js(c);
      return j !== undefined && Object.keys(rv(c)).some((k) => k.endsWith(".z") && nums(rv(c)[k]).length !== nums(j[k]).length);
    })(),
    reason: "D0969 (design): mleProfile takes up to maxsteps steps of del standard errors on each side; R takes its first step on each side as that and then continues with smaller steps, and does not stop at maxsteps below 1 (its grids of 5 to 13 points against rStats.js's 1 to 5; with del 0, 209 points against 201)",
  },
  ...["profile.mle"].map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "pow2") && has(c, "offset") && within(c, 1e-4),
    reason: "NEW-reg-75 (note): a sample at 95.367 (1e8 times 2^-20) with a spread near 2e-6: the minus log-likelihood's minimum in lsig (near -13) is resolved only to the rounding of its sums of squares (about 1e-5): R's and rStats.js's BFGS stop 5e-5 apart in lsig (checked within 1e-4)",
  })),
];

describe("mle and its follow-up functions on covering arrays against R (fuzz1351-regression-mle)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
