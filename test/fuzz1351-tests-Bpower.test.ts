// R's power.t.test, power.prop.test and power.anova.test on covering arrays of their options (1.35.1 P3t, the tests
// area's group B, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bpower.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Bpower.json): the quantity solved for is left out (sd and sig.level:
// null). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { powerAnovaTest, powerPropTest, powerTTest } from "../src/entries/tests.js";
import { compareCall } from "./helpers/degenerate.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bpower";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const NAMES: Record<string, string> = { "sig.level": "sigLevel", "between.var": "betweenVar", "within.var": "withinVar" };

/** R's options as the function's: numbers, strings, booleans, null (solved for) */
function options(o: Record<string, unknown>): Any {
  const out: Any = {};
  for (const [k, v] of Object.entries(o)) {
    const name = NAMES[k] ?? k;
    const x = [v].flat()[0];
    out[name] = v === null ? null : typeof x === "boolean" ? x : typeof x === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(x) ? x : nums(v)[0];
  }
  return out;
}
/** The numeric fields of a result under R's names */
function fields(r: Any): Record<string, unknown> {
  const back = Object.fromEntries(Object.entries(NAMES).map(([a, b]) => [b, a]));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) if (typeof v === "number") out[back[k] ?? k] = v;
  return { ...out, warnings: r.warnings };
}
const powerCall = (f: (o: Any) => Any): FuzzCall => ({ call: (_i, o) => fields(f(options(o))), keepStrings: true });

const CALLS: Record<string, FuzzCall> = {
  "power.t.test": powerCall(powerTTest),
  "power.prop.test": powerCall(powerPropTest),
  "power.anova.test": powerCall(powerAnovaTest),
};

const PRECISION = /^(full precision may not have been achieved in |NaNs produced$)/;
/** R's value without its warnings of the distribution functions' precision equals rStats.js's */
const agreesButPrecision = (c: FuzzCase): boolean =>
  c.r.error === undefined && c.r.warnings.some((w) => PRECISION.test(w)) &&
  compareCall({ ...c.r, warnings: c.r.warnings.filter((w) => !PRECISION.test(w)) }, () => CALLS[c.fn]!.call(c.input, c.opts)).length === 0;
const num1 = (v: unknown): number => nums(v)[0]!;
const rValue = (c: FuzzCase, k: string): number => num1((c.r.value as Record<string, unknown> | undefined)?.[k]);

const NO_SIG = "No significance level [0, 1] can be found to achieve the desired power";
/** R's sig.level outside [0, 1] (with "NaNs produced"), where rStats.js warns as power.prop.test; the values agree */
const sigOutsideWarned = (c: FuzzCase): boolean =>
  c.r.error === undefined && c.opts["sig.level"] === null && !(rValue(c, "sig.level") >= 0 && rValue(c, "sig.level") <= 1) &&
  compareCall({ ...c.r, warnings: [...c.r.warnings.filter((w) => !PRECISION.test(w)), NO_SIG] }, () => CALLS[c.fn]!.call(c.input, c.opts)).length === 0;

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

/** p1 = 0 and p2 solved for, or p2 = 0 and p1, an error in R: ours is a proportion that gives the power asked for back */
const zeroProportion = (c: FuzzCase): boolean => {
  const zero = (["p1", "p2"] as const).find((k) => k in c.opts && c.opts[k] !== null && num1(c.opts[k]) === 0);
  if (c.r.error === undefined || zero === undefined || num1(c.opts.power) === null) return false;
  const name = zero === "p1" ? "p2" : "p1";
  const found = (CALLS[c.fn]!.call(c.input, c.opts) as Record<string, number>)[name]!;
  const back = (CALLS[c.fn]!.call(c.input, { ...c.opts, [name]: found, power: null }) as { power: number }).power;
  return found >= 0 && found <= 1 && Math.abs(back - num1(c.opts.power)) < 1e-3;
};

const KNOWN: KnownFuzz[] = [
  { fn: "power.prop.test", when: zeroProportion, reason: "1.49.2: with p1 = 0 R's search for p2 ends in an error, with p2 = 0 that for p1; rStats.js finds the root (check: it gives the power back)" },
  ...["power.t.test", "power.prop.test", "power.anova.test"].map((fn): KnownFuzz => ({ fn, when: smallLevel, reason: "D1631: a significance level solved for that is below 2e-4 or misses the power by more than 0.5 % is refined to the doubles; R's uniroot stops at an absolute tolerance of 1.2e-4 (check: the level gives back the power, and the other values agree)" })),
  { fn: "power.t.test", when: sigOutsideWarned, reason: "D1467 (1.44.3 X4): a sig.level solved for outside [0, 1] warns \"No significance level [0, 1] can be found to achieve the desired power\" (power.prop.test's warning) where R warns only \"NaNs produced\"; the values agree (check: the case agrees with that warning in place of R's)" },
  { fn: "power.t.test", when: agreesButPrecision, reason: "D0435: R's distribution functions' warnings of their own precision (\"full precision may not have been achieved in 'pnt{final}'\") are not returned, nor \"NaNs produced\" of R's search for sig.level at trial points outside (0, 1); the values agree (check: the case agrees without them)" },
  { fn: "power.t.test", when: (c) => "sd" in c.opts && c.opts.sd !== null && num1(c.opts.sd) <= 0 && c.r.error === undefined, reason: "D0403 (to extend): sd <= 0 in powerTTest is an error (R: a power)" },
  // quantities that have no meaning: errors (R: a value or NaN)
  { fn: "power.t.test", when: (c) => "n" in c.opts && num1(c.opts.n) < 2 && c.r.error === undefined, reason: "D0403 (to extend): n < 2 in powerTTest is an error (R: a power for n = 1 or 0, NaN below)" },
  { fn: "power.prop.test", when: (c) => "n" in c.opts && num1(c.opts.n) <= 0 && c.r.error === undefined, reason: "D0403: n <= 0 in powerPropTest is an error (R: a power for n = 0, NaN below)" },
  { fn: "power.prop.test", when: (c) => ["p1", "p2"].some((k) => k in c.opts && !(num1(c.opts[k]) >= 0 && num1(c.opts[k]) <= 1)) && c.r.error === undefined, reason: "D0403 (to extend): a probability outside [0, 1] in powerPropTest is an error (R: NaN)" },
  { fn: "power.anova.test", when: (c) => (num1(c.opts["between.var"]) < 0 || num1(c.opts["within.var"]) <= 0) && c.r.error === undefined, reason: "D0403 (to extend): a negative between.var or a within.var <= 0 in powerAnovaTest is an error (R: NaN)" },
  // the power does not depend on the quantity solved for (betweenVar 0), as #311
  { fn: "power.anova.test", when: (c) => num1(c.opts["between.var"]) === 0 && (!("n" in c.opts) || !("groups" in c.opts)), reason: "D0403: with between.var 0 the power does not depend on n or the groups: rStats.js says so; R fails (\"f() values at end points not of opposite sign\") or, where the power is exactly the level, returns its interval's end (check: between.var is 0 and n or groups is solved for)" },
  // solving for delta where the power is 0 (one-sided): no finite delta has that power
  {
    fn: "power.t.test",
    when: (c) => c.r.error === undefined && ((!("delta" in c.opts) && num1(c.opts.power) === 0) || (c.opts.sd === null && num1(c.opts.power) === num1(c.opts["sig.level"] ?? 0.05))),
    reason: "D1311 (NEW-Bpower-1): a power reached only in a limit: 0 for delta (one-sided: delta -> -Infinity), the level for sd (sd -> Infinity); R and rStats.js stop at different ends of their extended searches (delta -4.19 and -33.55 for sd 2; sd 1.07e8 and 4.15e8) (check: power 0 with delta solved for, or the power equal to the level with sd solved for)",
  },
  // solving for n where the power is reached below n = 2 (fewer than 2 degrees of freedom)
  { fn: "power.t.test", when: (c) => !("n" in c.opts) && rValue(c, "n") < 2, reason: "D1311 (NEW-Bpower-2): solving for n where the power is reached below n = 2 (the t distribution with fewer than 2 degrees of freedom, a given n < 2 being refused): R's and rStats.js's roots there differ (1.00026 and 1.000007, 1.036 and 1.018) (check: R's n is below 2)" },
  // solving for sd with a negative delta (one-sided): R returns a negative sd
  { fn: "power.t.test", when: (c) => c.opts.sd === null && num1(c.opts.delta) < 0 && rValue(c, "sd") < 0, reason: "D1311 (NEW-Bpower-3): solving for sd with a negative delta and a one-sided alternative: R returns a negative sd (-1.4e-11, an end of its search), not a standard deviation; rStats.js searches the other way and returns the sd with that power (check: R's sd is negative)" },
];

describe("fuzz1351-tests-Bpower: R's power functions on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
