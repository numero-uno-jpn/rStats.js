// TrialSize's two-sample sample sizes and McNemar.Test on covering arrays of extra factors of their positional
// arguments (1.44.0 stage 3; experiments/fuzz1351-ssize-trial.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-ssize-trial.json,
// the specification oracle/ssize144-behaviour.md section 1). Each case's input holds R's arguments and `ref`, the
// formula of the specification in base R (the limits of the survival variance, expm1, the upper-tail quantile below
// 1e-8): where R's value differs, the known difference checks that rStats.js's is the reference's. See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  coxEquality,
  coxEquivalence,
  coxNis,
  mcnemarSampleSize,
  setWarningHandler,
  twoSampleMeanEquality,
  twoSampleMeanEquivalence,
  twoSampleMeanNis,
  twoSampleProportionEquality,
  twoSampleProportionEquivalence,
  twoSampleProportionNis,
  twoSampleSurvivalEquality,
  twoSampleSurvivalEquivalence,
  twoSampleSurvivalNis,
} from "../src/entries/tests.js";
import { qnorm } from "../src/entries/distributions.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-ssize-trial";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Fn = (...a: number[]) => number;

/** R's functions, their rStats.js counterparts and their arguments in R's order */
const FNS: Record<string, [Fn, string[]]> = {
  "TwoSampleProportion.Equality": [twoSampleProportionEquality as Fn, ["alpha", "beta", "p1", "p2", "k"]],
  "TwoSampleProportion.Equivalence": [twoSampleProportionEquivalence as Fn, ["alpha", "beta", "p1", "p2", "k", "delta", "margin"]],
  "TwoSampleProportion.NIS": [twoSampleProportionNis as Fn, ["alpha", "beta", "p1", "p2", "k", "delta", "margin"]],
  "TwoSampleMean.Equality": [twoSampleMeanEquality as Fn, ["alpha", "beta", "sigma", "k", "margin"]],
  "TwoSampleMean.Equivalence": [twoSampleMeanEquivalence as Fn, ["alpha", "beta", "sigma", "k", "delta", "margin"]],
  "TwoSampleMean.NIS": [twoSampleMeanNis as Fn, ["alpha", "beta", "sigma", "k", "delta", "margin"]],
  "TwoSampleSurvival.Equality": [twoSampleSurvivalEquality as Fn, ["alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma"]],
  "TwoSampleSurvival.Equivalence": [twoSampleSurvivalEquivalence as Fn, ["alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"]],
  "TwoSampleSurvival.NIS": [twoSampleSurvivalNis as Fn, ["alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"]],
  "Cox.Equality": [coxEquality as Fn, ["alpha", "beta", "loghr", "p1", "d"]],
  "Cox.Equivalence": [coxEquivalence as Fn, ["alpha", "beta", "loghr", "p1", "d", "delta"]],
  "Cox.NIS": [coxNis as Fn, ["alpha", "beta", "loghr", "p1", "d", "delta"]],
  "McNemar.Test": [mcnemarSampleSize as Fn, ["alpha", "beta", "psai", "paid"]],
};

const num1 = (v: unknown): number => nums(v)[0]!;

/** The value and the warnings of a call (the handler of checkFuzz put back after) */
function withWarnings(f: () => number): Any {
  const seen: string[] = [];
  const previous = setWarningHandler((m) => seen.push(m));
  try {
    return { value: f(), warnings: seen };
  } finally {
    setWarningHandler(previous);
  }
}

const NULL_SIDE = "the true difference is on the null side: no sample size reaches the power";
const isSurvival = (fn: string): boolean => fn.startsWith("TwoSampleSurvival");
const rel = (a: number, b: number): number => (a === b ? 0 : Math.abs(a - b) / Math.abs(b));

/**
 * The smaller probability of an event of a survival case, about λ (T − T0/2) when small (1 otherwise): R's event
 * probability 1 + a b, with a b near −1 there, loses about 1e-16 / P relative, and so does the reference written in
 * that form (rStats.js's is a sum of non-negative terms since 2026-12-12: experiments/ssize144-log.md)
 */
function eventP(c: FuzzCase): number {
  if (!isSurvival(c.fn)) return 1;
  const [l1, l2, T, T0] = ["lam1", "lam2", "ttotal", "taccrual"].map((k) => num1(c.input[k])) as [number, number, number, number];
  return Math.min(...[l1, l2].map((l) => -Math.expm1(-l * (T - T0 / 2))));
}
/** The tolerance against the reference (and R's error from the small P): 1e-12, or 1e-15 / P for the survival functions */
const tolOf = (c: FuzzCase): number => Math.max(1e-12, 1e-15 / eventP(c));

const CALLS: Record<string, FuzzCall> = Object.fromEntries(
  Object.entries(FNS).map(([fn, [f, names]]) => [
    fn,
    {
      call: (i: Any) => withWarnings(() => f(...names.map((k) => num1(i[k])))),
      relTol: 1e-12,
    } as FuzzCall,
  ]),
);

// ---- the causes of the known differences ----

/** The levels that enter the quantiles: alpha/2 (equality, McNemar) or alpha, beta/2 (equivalence) or beta */
function levels(c: FuzzCase): [number, number] {
  const a = num1(c.input.alpha);
  const b = num1(c.input.beta);
  if (c.fn.endsWith("Equality") || c.fn === "McNemar.Test") return [a / 2, b];
  if (c.fn.endsWith("Equivalence")) return [a, b / 2];
  return [a, b];
}
const zR = (p: number): number => qnorm(1 - p) as number;
const zJ = (p: number): number => (p < 1e-8 ? (qnorm(p, { lowerTail: false }) as number) : zR(p));

/** z(1 − alpha') + z(1 − beta') not positive: the power asked for does not exceed the level (rStats.js's error) */
const powerNotAboveLevel = (c: FuzzCase): boolean => {
  const [a, b] = levels(c);
  if (c.fn === "McNemar.Test" && num1(c.input.psai) !== 1) {
    // McNemar's numerator za (ψ + 1) + zb √((ψ + 1)² − (ψ − 1)² π), divided by |ψ − 1|
    const [psai, paid] = [num1(c.input.psai), num1(c.input.paid)];
    const d = Math.abs(psai - 1);
    const cc = (psai + 1) / d;
    return !(zJ(a) * cc + zJ(b) * Math.sqrt(((psai > 1 ? 2 : 2 * psai) / d) * (cc + 1) + (1 - paid)) > 0);
  }
  return !(zJ(a) + zJ(b) > 0);
};
/** A level below 1e-8: R's qnorm(1 − p) loses the digits of p (Inf below 1.1e-16); rStats.js takes the upper tail */
const tinyLevel = (c: FuzzCase): boolean => Math.min(...levels(c)) < 1e-8;
/** R's value with its quantiles qnorm(1 − p): rStats.js's value times the squared ratio of the sums (McNemar: R's formula) */
function withRQuantiles(c: FuzzCase, js: number): number {
  const [a, b] = levels(c);
  if (c.fn === "McNemar.Test") {
    const psai = num1(c.input.psai);
    const paid = num1(c.input.paid);
    return (zR(a) * (psai + 1) + zR(b) * Math.sqrt((psai + 1) ** 2 - (psai - 1) ** 2 * paid)) ** 2 / ((psai - 1) ** 2 * paid);
  }
  return js * ((zR(a) + zR(b)) / (zJ(a) + zJ(b))) ** 2;
}
/** Arguments whose squares (or products) leave the doubles' range: below 1e-150 or above 1e150 in absolute value */
const SCALED = ["sigma", "margin", "delta", "lam1", "lam2", "ttotal", "taccrual", "gamma", "loghr", "psai"];
const extremeScale = (c: FuzzCase): boolean =>
  SCALED.some((k) => {
    if (!(k in c.input)) return false;
    const x = Math.abs(num1(c.input[k]));
    return x > 1e150 || (x > 0 && x < 1e-150);
  });
/**
 * gamma at 0 or at a hazard (R's NaN, D1450), or near either: x = the smallest of |gamma T0|, |(lam1 − gamma) T0|,
 * |(lam2 − gamma) T0| below 1e-3 (R's 1 − exp(−γT0) and λ − γ lose the digits there)
 */
function gammaNearLimit(c: FuzzCase): number | null {
  if (!isSurvival(c.fn)) return null;
  const [l1, l2, T0, g] = ["lam1", "lam2", "taccrual", "gamma"].map((k) => num1(c.input[k])) as [number, number, number, number];
  const x = Math.min(Math.abs(g * T0), Math.abs((l1 - g) * T0), Math.abs((l2 - g) * T0));
  return x < 1e-3 ? x : null;
}
/** gamma T0 below −700 (entries at the end of the accrual): R's e^(−γT0) overflows */
const gammaHuge = (c: FuzzCase): boolean => isSurvival(c.fn) && num1(c.input.gamma) * num1(c.input.taccrual) < -700;
/** The proportion equality with p1 = p2 both 0 or both 1: no difference and no variance (R 0/0) */
const equalAtBound = (c: FuzzCase): boolean => {
  if (c.fn !== "TwoSampleProportion.Equality") return false;
  const [p1, p2] = [num1(c.input.p1), num1(c.input.p2)];
  return p1 === p2 && (p1 === 0 || p1 === 1);
};
/** The true difference on the null side (oracle/ssize144.R's null_side; rStats.js warns, Choice 5) */
function nullSide(c: FuzzCase): boolean {
  const v = (k: string): number => num1(c.input[k]);
  switch (c.fn) {
    case "TwoSampleProportion.Equivalence":
      return Math.abs(v("delta")) >= v("margin");
    case "TwoSampleProportion.NIS":
      return v("delta") <= v("margin");
    case "TwoSampleMean.Equivalence":
      return Math.abs(v("margin")) >= v("delta");
    case "TwoSampleMean.NIS":
      return v("margin") <= v("delta");
    case "TwoSampleSurvival.Equivalence":
      return Math.abs(v("lam1") - v("lam2")) >= v("margin");
    case "TwoSampleSurvival.NIS":
      return v("lam2") - v("lam1") <= v("margin");
    case "Cox.Equivalence":
      return Math.abs(v("loghr")) >= v("delta");
    case "Cox.NIS":
      return v("loghr") <= v("delta");
    default:
      return false;
  }
}

/**
 * Whether every difference of a case from R has a known cause (and rStats.js is right where its value differs): an
 * error only where the power does not exceed the level; a value that differs only where a cause applies and equals the
 * reference (`ref`, the specification's formula in base R; for psai beyond 1e150, McNemar's limit; for p1 = p2 at 0 or
 * 1, Infinity); warnings only on the null side.
 */
function explained(c: FuzzCase): boolean {
  let js: Any;
  try {
    js = CALLS[c.fn]!.call(c.input, {});
  } catch (e) {
    return /must exceed the significance level/.test(String(e)) && powerNotAboveLevel(c);
  }
  if (powerNotAboveLevel(c)) return false;
  const r = num1((c.r.value as Any)?.value);
  const v = js.value as number;
  const tol = tolOf(c);
  const same = (a: number, b: number, t: number): boolean => (Number.isNaN(b) ? Number.isNaN(a) : rel(a, b) <= t);
  if (!same(v, r, 1e-12)) {
    const ref = num1(c.input.ref);
    const near = gammaNearLimit(c);
    let right: boolean;
    if (equalAtBound(c)) right = v === Infinity;
    else if (c.fn === "McNemar.Test" && num1(c.input.psai) > 1e150) {
      const [a, b] = levels(c);
      const paid = num1(c.input.paid);
      right = rel(v, (zJ(a) + zJ(b) * Math.sqrt(1 - paid)) ** 2 / paid) <= 1e-12;
    } else right = same(v, ref, tol);
    if (!right) return false;
    // a cause of R's value: the level's quantile (R's value then that of R's quantiles, unless another cause applies
    // too), the scale, gamma at or near its limits, gamma T0 below −700, p1 = p2 at a bound
    const other = extremeScale(c) || near !== null || gammaHuge(c) || equalAtBound(c) || smallP(c);
    const tinyExplains = tinyLevel(c) && (other || same(r, withRQuantiles(c, v), 1e-9));
    // (R's 1 − exp(−γT0) or λ − γ off by about 1e-16 / x relative, and the event probability 1 + a b by that over P)
    const nearExplains = near !== null && (near === 0 ? Number.isNaN(r) : rel(r, v) <= 1e-14 / (near * eventP(c)));
    // (R's 1 + a b off by about 1e-16 / P)
    const smallPExplains = smallP(c) && rel(r, v) <= tol;
    if (!(tinyExplains || nearExplains || smallPExplains || extremeScale(c) || gammaHuge(c) || equalAtBound(c))) return false;
  }
  const want = nullSide(c) ? [NULL_SIDE] : [];
  return JSON.stringify(js.warnings) === JSON.stringify(want) && c.r.warnings.length === 0;
}

/** A survival case whose event probability is below 1e-3: R's 1 + a b loses its digits beyond 1e-12 there */
const smallP = (c: FuzzCase): boolean => isSurvival(c.fn) && eventP(c) < 1e-3;

const FN_NAMES = Object.keys(FNS);
const SURVIVAL = FN_NAMES.filter(isSurvival);
const known = (fns: readonly string[], cause: (c: FuzzCase) => boolean, reason: string): KnownFuzz[] =>
  fns.map((fn) => ({ fn, when: (c: FuzzCase) => cause(c) && explained(c), reason }));

const KNOWN: KnownFuzz[] = [
  ...known(FN_NAMES, powerNotAboveLevel, "D1452: the power asked for does not exceed the level (z(1 − alpha') + z(1 − beta') not positive): an error; R squares the sum and returns a number (check: the sum, rStats.js's error)"),
  ...known(SURVIVAL, (c) => gammaNearLimit(c) !== null, "D1450: gamma at 0 or at a hazard (R NaN), or within 1e-3 of either relative to the accrual (R loses the digits, by about 1e-16 / |x|): rStats.js takes the limits and keeps the digits (check: equals the reference, R's error within 1e-14 / |x| or R NaN at the limit)"),
  ...known(SURVIVAL, smallP, "D1450 (a sentence to add: R's form 1 + a b for a small event probability P): R's event probability loses about 1e-16 / P relative where P is small (a trial short against the hazard); rStats.js's is a sum of non-negative terms (check: P below 1e-3, R within 1e-15 / P of rStats.js, which equals the reference)"),
  ...known(FN_NAMES.filter((fn) => !fn.startsWith("TwoSampleProportion")), extremeScale, "D1454: the scale beyond the squares' range (sigma, margins, hazards, the trial's lengths, gamma, the log hazard ratio or psai below 1e-150 or above 1e150): R squares them and returns Inf, 0, NaN or a value off by the digits of subnormal numbers; rStats.js forms the quotients first (check: equals the reference, or McNemar's limit for psai beyond 1e150)"),
  ...known(SURVIVAL, gammaHuge, "D1450 (gamma T0 below −700): gamma T0 below −700 (entries crowded at the end of the accrual): R's e^(−γT0) overflows; rStats.js takes the logarithms (check: equals the limit 1 − e^(−λ(T − T0)) |γ| / (|γ| + λ) in the reference)"),
  ...known(FN_NAMES, tinyLevel, "D0163 (TrialSize's sample sizes): alpha' or beta' below 1e-8 (alpha/2 for equality, beta/2 for equivalence): R's qnorm(1 − p) loses the digits of p (Inf below 1.1e-16); rStats.js takes the upper-tail quantile (check: equals the reference, and R's value is that with qnorm(1 − p))"),
  ...known(["TwoSampleProportion.Equality"], equalAtBound, "D1455: p1 = p2 both 0 or both 1: R's 0/0 is NaN; rStats.js returns Infinity as for any p1 = p2 (no difference to detect) (check: p1 = p2 at a bound, Infinity)"),
  ...known(FN_NAMES.filter((fn) => /Equivalence|NIS/.test(fn)), nullSide, "D1451: the true difference on the null side: rStats.js returns R's value with the warning \"the true difference is on the null side: no sample size reaches the power\" (check: the null-side condition, only the warning differs)"),
];

describe("fuzz1351-ssize-trial: TrialSize's sample sizes on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

