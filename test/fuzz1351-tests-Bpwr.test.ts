// pwr's power functions, cohen.ES, ES.h, ES.w1 and ES.w2 on covering arrays of their options (1.35.1 P3t, the tests
// area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bpwr.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Bpwr.json): the quantity solved for is left out (sig.level: null). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  cohenES,
  esH,
  esW1,
  esW2,
  pwr2p2nTest,
  pwr2pTest,
  pwrAnovaTest,
  pwrChisqTest,
  pwrF2Test,
  pwrNormTest,
  pwrPTest,
  pwrRTest,
  pwrT2nTest,
  pwrTTest,
} from "../src/entries/tests.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bpwr";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** R's options as the function's: numbers (a recorded vector of one), strings ("large", "less"), null (solved for) */
function options(o: Record<string, unknown>): Any {
  const out: Any = {};
  for (const [k, v] of Object.entries(o)) {
    const name = k === "sig.level" ? "sigLevel" : k;
    if (v === null) out[name] = null;
    else {
      const x = [v].flat()[0];
      out[name] = typeof x === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(x) ? x : nums(v)[0];
    }
  }
  return out;
}
/** The numeric fields of a result under R's names */
function fields(r: Any): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) if (typeof v === "number") out[k === "sigLevel" ? "sig.level" : k] = v;
  return { ...out, warnings: r.warnings };
}
const pwrCall = (f: (o: Any) => Any): FuzzCall => ({ call: (_i, o) => fields(f(options(o))), keepStrings: true });

const CALLS: Record<string, FuzzCall> = {
  "pwr.t.test": pwrCall(pwrTTest),
  "pwr.t2n.test": pwrCall(pwrT2nTest),
  "pwr.2p.test": pwrCall(pwr2pTest),
  "pwr.2p2n.test": pwrCall(pwr2p2nTest),
  "pwr.p.test": pwrCall(pwrPTest),
  "pwr.norm.test": pwrCall(pwrNormTest),
  "pwr.r.test": pwrCall(pwrRTest),
  "pwr.chisq.test": pwrCall(pwrChisqTest),
  "pwr.anova.test": pwrCall(pwrAnovaTest),
  "pwr.f2.test": pwrCall(pwrF2Test),
  "cohen.ES": { call: (i, o) => ({ effectSize: (o.size === undefined ? cohenES(i.test as string) : cohenES(i.test as string, o.size as string)).effectSize }), keepStrings: true },
  "ES.h": { call: (i) => ({ value: esH(nums(i.p1)[0]!, nums(i.p2)[0]!) }) },
  "ES.w1": { call: (i) => ({ value: esW1(nums(i.p0), nums(i.p1)) }) },
  "ES.w2": { call: (i) => ({ value: esW2((i.P as unknown[]).map((r) => nums(r))) }) },
};

const PRECISION = /^full precision may not have been achieved in /;
/** R's value without its warnings of the distribution functions' precision equals rStats.js's */
const agreesButPrecision = (c: FuzzCase): boolean => {
  if (c.r.error !== undefined || !c.r.warnings.some((w) => PRECISION.test(w))) return false;
  return compareCall({ ...c.r, warnings: c.r.warnings.filter((w) => !PRECISION.test(w)) }, () => CALLS[c.fn]!.call(c.input, c.opts)).length === 0;
};
// (the functions whose search for the effect size met such a case in the arrays)
const PWR = ["pwr.t.test", "pwr.t2n.test", "pwr.2p.test", "pwr.2p2n.test", "pwr.p.test", "pwr.norm.test", "pwr.chisq.test"];
const ES_KEYS = ["d", "h", "r", "w", "f", "f2"];
/** The effect size R gives is an end of its search interval (1e-10, or -10, -5, 5, 10): uniroot's end where f is 0 */
const intervalEnd = (c: FuzzCase): boolean => {
  const v = c.r.value as Record<string, unknown> | undefined;
  const k = ES_KEYS.find((e) => v?.[e] !== undefined && !(e in c.opts));
  return k !== undefined && [1e-10, -10, -5, 5, 10].includes(nums(v![k])[0]!);
};

const SIZE_KEYS = ["n", "n1", "n2"];
/** Solving for a sample size with an effect size of 0 */
const sizeWithoutEffect = (c: FuzzCase): boolean =>
  ES_KEYS.some((e) => e in c.opts && nums(c.opts[e])[0] === 0) && SIZE_KEYS.some((k) => !(k in c.opts) && ((c.fn === "pwr.t2n.test" || c.fn === "pwr.2p2n.test") ? k !== "n" : k === "n"));

/** One-sided pwr.r.test at a level above 0.5, given or solved for (rStats.js's answer) */
const levelAboveHalf = (c: FuzzCase): boolean => {
  if (c.opts.alternative !== "greater" && c.opts.alternative !== "less") return false;
  const level = c.opts["sig.level"];
  if (level !== null && level !== undefined) return nums(level)[0]! > 0.5;
  try {
    // (solved for: pwr's power falls again above 0.5, so that its uniroot has no change of sign for any answer)
    return level === null && (c.r.error?.includes("not of opposite sign") === true || pwrRTest(options(c.opts)).sigLevel > 0.5);
  } catch {
    return false;
  }
};

/**
 * A sig.level solved for: rStats.js's has the power asked for (a relative 1e-8), everything else agrees, and R's is off
 * (its uniroot stops at an absolute 1.2e-4): a level below 2e-4, or one whose power misses the power asked for by more
 * than 0.5 % of the smaller of it and 1 minus it
 */
const smallLevel = (c: FuzzCase): boolean => {
  if (c.opts["sig.level"] !== null || c.r.error !== undefined) return false;
  const ours = CALLS[c.fn]!.call(c.input, c.opts) as Record<string, unknown>;
  const level = ours["sig.level"] as number;
  const powerAt = (sig: unknown): number => (CALLS[c.fn]!.call(c.input, { ...Object.fromEntries(Object.entries(c.opts).filter(([k]) => k !== "power")), "sig.level": sig, power: null }) as { power: number }).power;
  const power = ours.power as number;
  if (!(level > 0 && level < 1)) return false;
  if (level >= 2e-4 && !(Math.abs(powerAt((c.r.value as Record<string, unknown>)["sig.level"]) - power) > 0.005 * Math.min(power, 1 - power))) return false;
  const theirs = { ...(c.r.value as Record<string, unknown>), "sig.level": level };
  return Math.abs(powerAt(level) / power - 1) < 1e-8 &&
    compareCall({ ...c.r, value: theirs, warnings: c.r.warnings.filter((w) => !PRECISION.test(w)) }, () => ours).length === 0;
};

const KNOWN: KnownFuzz[] = [
  ...["pwr.t.test", "pwr.t2n.test", "pwr.2p.test", "pwr.2p2n.test", "pwr.p.test", "pwr.norm.test", "pwr.chisq.test", "pwr.anova.test", "pwr.f2.test"].map((fn): KnownFuzz => ({ fn, when: smallLevel, reason: "D1631: a significance level solved for that is below 2e-4 or misses the power by more than 0.5 % is refined to the doubles; R's uniroot stops at an absolute tolerance of 1.2e-4 (check: the level gives back the power, and the other values agree)" })),
  { fn: "pwr.r.test", when: levelAboveHalf, reason: "pwr's critical correlation is a positive square root also where the critical t is negative (one-sided, sig.level > 0.5), so its power is that of the level 1 - sig.level (1.49.2)" },
  // the power does not depend on the sample size with no effect (as #311 in power.ts)
  ...["pwr.t.test", "pwr.t2n.test", "pwr.2p.test", "pwr.2p2n.test"].map((fn): KnownFuzz => ({ fn, when: (c) => c.r.error === undefined && sizeWithoutEffect(c), reason: "D0403 (to extend): solving for a sample size with an effect size of 0, where the power is the level at every size: rStats.js says the power does not depend on it; pwr's uniroot fails (\"f() values at end points not of opposite sign\") or, where the power is exactly the level, returns the lower end of its interval, as the rounding goes (check: the effect size is 0 and a sample size is solved for)" })),
  // R's warnings of the noncentral t's precision: not returned (D0435), the values agree
  ...["pwr.t.test", "pwr.t2n.test"].map((fn): KnownFuzz => ({ fn, when: agreesButPrecision, reason: "D0435: R's distribution functions' warnings of their own precision (\"full precision may not have been achieved in 'pnt{final}'\") are not returned; the values agree (check: the case agrees without them)" })),
  // a quantity that has no meaning: an error (R: NaN)
  { fn: "pwr.t.test", when: (c) => nums(c.opts.n)[0]! < 2 && c.r.error === undefined, reason: "D0403: n < 2 in pwrTTest is an error (pwr: NaN)" },
  { fn: "pwr.r.test", when: (c) => Math.abs(nums(c.opts.r)[0]!) > 1 && c.r.error === undefined, reason: "D0403: a correlation outside [-1, 1] in pwrRTest is an error (pwr: NaN)" },
  { fn: "pwr.chisq.test", when: (c) => nums(c.opts.df)[0]! <= 0 && c.r.error === undefined, reason: "D0401: df <= 0 in pwrChisqTest is an error (pwr: NaN)" },
  ...["ES.h", "ES.w1", "ES.w2"].map((fn): KnownFuzz => ({ fn, when: (c) => JSON.stringify(c.input).includes("\"NA\""), reason: "D0403: a missing probability in esH, esW1 and esW2 is an error (R: NA)" })),
  // an empty row or column of esW2's matrix: its cells add nothing (R: 0 / 0)
  { fn: "ES.w2", when: (c) => { const m = (c.input.P as unknown[]).map((r) => nums(r)); return m.some((r) => r.every((v) => v === 0)) || m[0]!.some((_, j) => m.every((r) => r[j] === 0)); }, reason: "D1312 (NEW-Bpwr-1): esW2 of a matrix with an empty row or column: those cells (p0 = p = 0) add nothing; R's sum has 0 / 0 and gives NaN (check: a row or column of zeros)" },
  // solving for the effect size where the power is the level (two-sided) or 0: R's uniroot returns an end of its interval
  ...PWR.map((fn): KnownFuzz => ({ fn, when: (c) => c.r.error === undefined && intervalEnd(c), reason: "D1311 (NEW-Bpwr-2): solving for the effect size where the power equals the significance level (two-sided) or is 0 (one-sided): there is no effect size with that power but 0 or an infinite one; pwr's uniroot finds f exactly 0 at an end of its interval and returns that end (1e-10, -5); rStats.js says there is no root (\"f() values at end points not of opposite sign\") (check: R's effect size is an end of the interval)" })),
];

describe("fuzz1351-tests-Bpwr: pwr's power functions and effect sizes on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
