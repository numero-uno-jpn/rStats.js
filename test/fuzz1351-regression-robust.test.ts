// rlm, rlmSummary, rlmVcov and the psi functions of /regression on covering arrays of their options and the input axes
// (1.35.1 P3b, briefs/check-1.35.1.ja.md; experiments/fuzz1351-regression-robust.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-regression-robust.json). R's rlm is given maxit 1000 and acc 1e-10 where the
// row leaves them at the default (R's default stopping ends before the solution, rStats.js iterates to it: its
// defaults), so that both report the solution of the estimating equations.
import { describe, expect, it } from "vitest";
import { psiBisquare, psiHampel, psiHuber, rlm, rlmSummary, rlmVcov, type RlmResult } from "../src/entries/regression.js";
import { lm } from "../src/entries/tests.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-regression-robust";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
type In = Record<string, unknown>;
type Fields = Record<string, unknown>;

const dataOf = (i: In): Record<string, number[]> => {
  const d: Record<string, number[]> = { y: nums(i.y), x1: nums(i.x1), x2: nums(i.x2) };
  if (i.w !== undefined) d.w = nums(i.w);
  return d;
};
// the raw options of the case being compared (camelOptions has turned its strings into numbers)
let raw: FuzzCase["opts"] = {};
const fitOf = (i: In, o: Record<string, unknown>): RlmResult => {
  const opts: Opts = { ...o };
  if (typeof raw.init === "string") opts.init = raw.init;
  else if (raw.init !== undefined) opts.init = nums(raw.init);
  if (raw.weights !== undefined) opts.weights = typeof raw.weights === "string" ? raw.weights : nums(raw.weights);
  return rlm("y ~ x1 + x2", dataOf(i), opts);
};
const fitFields = (f: RlmResult): Fields => ({
  coefficients: Object.values(f.coefficients), names: Object.keys(f.coefficients), s: f.scale,
  // MASS's w: the psi weights, times the case weights with wt.method "case" (with "inv" the weights scale the rows)
  w: f.model.wtMethod === "case" ? f.workingWeights : f.robustWeights,
  fitted: f.fittedValues, converged: f.converged, warnings: f.warnings,
});
const psiCall = (g: (u: number[], o: Opts) => unknown): FuzzCall => ({ call: (i, o) => ({ value: g(nums(i.u), o), warnings: [] }) });
const CALLS: Record<string, FuzzCall> = {
  rlm: { call: (i, o) => fitFields(fitOf(i, o)) },
  "summary.rlm": {
    call: (i) => {
      const f = rlm("y ~ x1 + x2", dataOf(i));
      return { values: rlmSummary(f).values.flat(), sigma: f.scale, warnings: f.warnings };
    },
  },
  "vcov.rlm": { call: (i) => ({ values: rlmVcov(rlm("y ~ x1 + x2", dataOf(i))).values.flat(), warnings: [] }) },
  "psi.huber": psiCall((u, o) => psiHuber(u, o)),
  "psi.hampel": psiCall((u, o) => psiHampel(u, o)),
  "psi.bisquare": psiCall((u, o) => psiBisquare(u, o)),
};
for (const fn of Object.keys(CALLS)) CALLS[fn] = { ...CALLS[fn]!, prepareR: (c) => { raw = c.opts; return c.r; } };

/** rStats.js's error message of a case ("" when it returns) */
function thrownBy(c: FuzzCase): string {
  raw = c.opts;
  try {
    CALLS[c.fn]!.call(c.input, camelOptions(c.opts));
    return "";
  } catch (e) {
    return (e as Error).message;
  }
}
const has = (c: FuzzCase, axis: string): boolean => c.axes?.includes(axis) === true;
/**
 * R's rlm fit of a case is its first step (D1261's kind, W3 reg-1): rStats.js's fit with maxit 1 has R's coefficients
 * or R's psi weights (the redescending psi, whose first step rStats.js halves: D1293), or R's scale is 0 or Inf and its
 * coefficients are the weighted least-squares fit (its psi weights all 1)
 */
function rFirstStep(c: FuzzCase): boolean {
  const r = c.r.value as Record<string, unknown> | undefined;
  if (r === undefined) return false;
  const rc = nums(r.coefficients), rw = nums(r.w), rs = nums(r.s)[0]!;
  const same = (a: readonly number[], b: readonly number[], tol: number): boolean =>
    a.length === b.length && a.every((v, i) => Math.abs(v - b[i]!) <= tol * Math.max(Math.abs(v), Math.abs(b[i]!)));
  raw = c.opts;
  try {
    const f = fitOf(c.input, { ...camelOptions(c.opts), maxit: 1 });
    if (same(Object.values(f.coefficients), rc, 1e-7) || same(f.workingWeights, rw, 1e-6)) return true;
  } catch {
    // (no first step: the comparison with the least-squares fit below)
  }
  if (rs !== 0 && Number.isFinite(rs)) return false;
  const d = dataOf(c.input);
  const w = typeof raw.weights === "string" ? d.w : raw.weights === undefined ? undefined : nums(raw.weights);
  const ls = lm("y ~ x1 + x2", d, w === undefined ? {} : { weights: w });
  // (to 1e-5: with y near 1e8 times 1e-300 the slopes keep 7 or 8 digits in both, #111)
  return same(ls.coefficients as number[], rc, 1e-5);
}
const scaled = (c: FuzzCase): boolean => has(c, "scaleHuge") || has(c, "scaleTiny");
const PSI = ["psi.huber", "psi.hampel", "psi.bisquare"] as const;
const near = (a: number, b: number, tol = 1e-6): boolean => (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), Number.MIN_VALUE);
/**
 * rStats.js is equivariant on a case of the scale axes: its fit of (y, x1) times 1e300 (or 1e-300) is its fit of the
 * data divided back, with the intercept, the x2 coefficient and the scale times the factor (or both fail alike)
 */
function equivariant(c: FuzzCase): boolean {
  const f = has(c, "scaleHuge") ? 1e300 : 1e-300;
  const back: In = { ...c.input, y: nums(c.input.y).map((v) => v / f), x1: nums(c.input.x1).map((v) => v / f) };
  const o = camelOptions(c.opts);
  let a: RlmResult | undefined, b: RlmResult | undefined, ea = "", eb = "";
  raw = c.opts;
  try { a = fitOf(c.input, o); } catch (e) { ea = (e as Error).message; }
  try { b = fitOf(back, o); } catch (e) { eb = (e as Error).message; }
  if (a === undefined || b === undefined) return ea !== "" && ea === eb;
  const [a0, a1, a2] = Object.values(a.coefficients), [b0, b1, b2] = Object.values(b.coefficients);
  return near(a0!, b0! * f) && near(a1!, b1!) && near(a2!, b2! * f) && near(a.scale, b.scale * f) && a.converged === b.converged;
}
/** R's coefficients and scale solve rStats.js's estimating equations for the case (another root of a redescending psi) */
function rRoot(c: FuzzCase): boolean {
  try {
    return rRootOf(c);
  } catch {
    return false;
  }
}
function rRootOf(c: FuzzCase): boolean {
  const v = c.r.value as Fields | undefined;
  if (v === undefined) return false;
  const beta = nums(v.coefficients), s = nums(v.s)[0]!;
  const d = dataOf(c.input);
  const o = camelOptions(c.opts);
  const w = raw.weights === undefined ? undefined : typeof raw.weights === "string" ? d.w! : nums(raw.weights);
  const inv = o.wtMethod !== "case";
  const rows = d.y!.map((_, i) => i).filter((i) => [d.y![i]!, d.x1![i]!, d.x2![i]!].every(Number.isFinite));
  const tune = Object.fromEntries(["a", "b", "c"].filter((k) => o[k] !== undefined && (o.psi === "hampel" || k === "c")).map((k) => [k, o[k]]));
  const psiW = (u: number): number => o.psi === "hampel" ? psiHampel(u, tune) as number : psiBisquare(u, tune) as number;
  for (const col of [() => 1, (i: number) => d.x1![i]!, (i: number) => d.x2![i]!]) {
    let score = 0, size = 0;
    for (const i of rows) {
      const wi = w?.[i] ?? 1, rw = inv ? Math.sqrt(wi) : wi;
      const u = (inv ? Math.sqrt(wi) : 1) * (d.y![i]! - beta[0]! - beta[1]! * d.x1![i]! - beta[2]! * d.x2![i]!) / s;
      const t = rw * col(i) * u * psiW(u);
      score += t;
      size += Math.abs(t);
    }
    if (!(Math.abs(score) <= 1e-6 * size)) return false;
  }
  return true;
}

const KNOWN: KnownFuzz[] = [
  ...PSI.map((fn): KnownFuzz => ({
    fn,
    when: (c) => /must be positive and finite|requires 0 < a < b < c/.test(thrownBy(c)),
    reason: "D0401: a psi function's tuning constant at or below 0 (or Hampel's corners out of order, 0 < a < b < c) is an error; MASS returns weights of no meaning (negative, NaN, or 1 everywhere)",
  })),
  {
    fn: "rlm",
    when: (c) => /must be positive and finite|requires 0 < a < b < c|must be a positive integer/.test(thrownBy(c)),
    reason: "D0401: rlm's k, k2, c at or below 0, Hampel's corners out of order (0 < a < b < c), maxit below 1 and acc at or below 0 are errors; MASS fits with them (NA coefficients, a fit that ignores k2 for the MAD scale, the start for maxit 0 or below, a fit that never converges for acc 0 or below)",
  },
  {
    fn: "rlm",
    when: (c) => c.opts.method === "MM" && c.opts.init !== undefined && c.opts.weights !== undefined,
    reason: "D0531 (design; 1.48.0: MM ignores init, as R, so these cases are fitted, where they stopped at the init error): MM with case weights, whose S start is deterministic and weighted here, where MASS's lqs start is random and does not take the weights",
  },
  {
    fn: "rlm",
    when: (c) => c.opts.method === "MM" && /MM estimation (always uses|requires a redescending|does not support case weights)/.test(thrownBy(c)),
    reason: "D0531 (design): MM is its own estimator: an init, the Huber psi and case weights are errors with it; MASS's MM ignores init and psi (its S start and bisquare step) and takes case weights",
  },
  {
    fn: "rlm",
    when: (c) => c.r.warnings.includes("some of ... do not match") && (c.opts.a !== undefined || c.opts.b !== undefined || c.opts.c !== undefined || c.opts.k !== undefined),
    reason: "D1293 (NEW-reg-1, design): a tuning constant the chosen psi does not use (a or b with Huber's, k with Hampel's) is ignored silently; MASS passes it to the psi function's ... and warns \"some of ... do not match\"",
  },
  {
    fn: "rlm",
    when: (c) => Number(c.opts.acc) >= 1,
    reason: "D1293 (NEW-reg-2, design): rlm's stopping rule is the estimating equations' relative score and the scale's relative change (acc, default 1e-10); MASS's is the change of the residuals (default 1e-4). With acc 1 or more MASS stops after the first step, rStats.js where its own criterion is met: the two stop at different points",
  },
  ...(["rlm", "summary.rlm", "vcov.rlm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => has(c, "constant"),
    reason: "D0531 (design): a constant response (more than half the observations exactly on the fitted line) gives scale 0 and NaN inference with a warning; MASS reports a rounding-size scale and the weights, standard errors and covariance computed from it",
  })),
  ...(["rlm", "summary.rlm", "vcov.rlm"] as const).map((fn): KnownFuzz => ({
    fn,
    when: (c) => scaled(c) && /^(missing value where TRUE\/FALSE needed|system is computationally singular|NA\/NaN\/Inf in foreign function call)/.test(c.r.error ?? "") && thrownBy(c) === "",
    reason: "D1261 (NEW-reg-3, r-fails, D0684's kind): data near 1e300 or 1e-300 make MASS's rlm fail (its scale or X'X overflows or underflows: \"missing value where TRUE/FALSE needed\", \"system is computationally singular\"); rStats.js fits",
  })),
  {
    fn: "rlm",
    when: (c) => scaled(c) && equivariant(c),
    reason: "D1261 (NEW-reg-3, r-inaccurate, D0684's kind): near 1e300 or 1e-300 MASS's rlm loses accuracy (squares and the scale under- or overflow) or stops; rStats.js's fit is that of the data divided back by the factor, scaled (checked here)",
  },
  {
    fn: "rlm",
    when: (c) => c.opts.init === "lts" && /^'quantile' must be at most \d+$/.test(c.r.error ?? ""),
    reason: "D1294 (NEW-reg-4, r-fails): init \"lts\" on a few complete rows (n - 1 or fewer than the design needs): MASS's lqs stops (\"'quantile' must be at most ...\"); rStats.js's deterministic LTS search starts the fit",
  },
  {
    fn: "rlm",
    when: (c) => (c.opts.psi === "hampel" || c.opts.psi === "bisquare") && c.opts.method !== "MM" && rRoot(c),
    reason: "D1293 (NEW-reg-5, design): Hampel's and the bisquare psi are redescending and have several roots; rStats.js's IRLS takes half steps for them (deterministic, staying in the start's basin) where MASS takes full steps, and the two can end at different roots (MASS's solves rStats.js's estimating equations: checked here)",
  },
  {
    fn: "rlm",
    when: (c) => c.r.warnings.some((w) => /^'rlm' failed to converge in \d+ steps$/.test(w)),
    reason: "D1293 (NEW-reg-2, design): where MASS does not converge within maxit, the two stop at different points of their iterations (their steps and stopping rules differ)",
  },
  {
    fn: "rlm",
    when: (c) => scaled(c) && c.opts["wt.method"] === "case" && rFirstStep(c),
    reason: "D1261 (r-inaccurate; UNRESOLVED-reg-1 until 1.47.0): case weights on 4 or 5 rows near 1e±300: MASS's rlm stops after its first iteration (its stopping test on the residuals under- or overflows; on the same data times 2^k it iterates on, to rStats.js's fit in #98 and #111, experiments/w147/w3/42-rlm-scaled.R), so R's fit is its first step (checked: rStats.js's fit with maxit 1 has R's coefficients or psi weights, or, where R's scale is 0 or Inf at the start, R's coefficients are the weighted least-squares fit). The fits are degenerate (one or two residual degrees of freedom, the scale collapsing toward 0 as the heavy rows are fitted exactly; MASS's case weights are the rows replicated, as rStats.js's: 41-rlm-case-weights.R)",
  },
  {
    fn: "rlm",
    when: (c) => {
      raw = c.opts;
      const w = raw.weights === undefined || typeof raw.weights === "string" ? dataOf(c.input).w : nums(raw.weights);
      return raw.weights !== undefined && raw["wt.method"] !== "case" && w!.some((v) => v === 0);
    },
    reason: "1.49.2 (design): with wt.method \"inv\" MASS counts a row of weight 0 as a residual of 0, so that every such row shrinks the scale and the standard errors; rStats.js leaves it out, as lm and glm (and wt.method \"case\") do (experiments/fix1492/J4/03-rlm-weight0.txt)",
  },
];

describe("rlm, its summary and vcov, and the psi functions on covering arrays against R (fuzz1351-regression-robust)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    for (const fn of Object.keys(CALLS)) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
