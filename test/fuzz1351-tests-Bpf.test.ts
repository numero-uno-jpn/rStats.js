// power.free1way.test on covering arrays of its options (1.35.1 P3v, the tests area's group B,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Bpf.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-Bpf.json).
// R's power comes from nsim simulated data sets whose stream rStats.js does not have (powerFree1wayTest uses the exact
// expected information: D0947), so the power and a quantity solved for are not compared: R's errors and the fields
// that do not rest on the simulation are (the significance level, the shifts and the size given). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { powerFree1wayTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Bpf";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const NAMES: Record<string, string> = { "sig.level": "sigLevel", alloc_ratio: "allocRatio", strata_ratio: "strataRatio" };
/** R's options as rStats.js's: vectors of length 1 as numbers */
function options(o: Any): Any {
  const out: Any = {};
  for (const [k, v] of Object.entries(o)) {
    const x = nums(v);
    out[NAMES[k] ?? k] = typeof v === "string" ? v : k === "prob" || x.length > 1 ? x : x[0];
  }
  return out;
}

const CALLS: Record<string, FuzzCall> = {
  "power.free1way.test": {
    call: (i, o) => {
      const r = powerFree1wayTest(nums(i.n)[0]!, options(o));
      return { n: r.n, power: r.power, delta: r.delta, sigLevel: r.sigLevel, warnings: r.warnings };
    },
    keepStrings: true,
    // the simulated power (D0947), and the shift where solved for from a given power (or left at its default)
    options: (c) => ({ skip: ["power", ...(c.opts.delta === undefined || c.opts.power !== undefined ? ["delta"] : [])] }),
  },
};

const FN = "power.free1way.test";
const num = (v: unknown): number => nums(v)[0]!;
const KNOWN: KnownFuzz[] = [
  { fn: FN, when: (c) => c.opts.strata_ratio !== undefined && nums(c.opts.strata_ratio).some((v) => v === 0) && c.r.error === undefined, reason: "D1310 (NEW-Bpf-1, deliberate): a strata_ratio of 0 makes a block empty: an error in rStats.js (its group sizes must be positive integers); R computes the power without that block (check: strata_ratio 0)" },
  { fn: FN, when: (c) => c.r.error === undefined && nums((c.r.value as Any)?.delta).length === 0 && c.opts.delta !== undefined, reason: "D1310 (NEW-Bpf-2, deliberate): R's result often has no delta (always with more than two groups, \"effect size can only be computed for two-sample problems\", and in many two-group designs); rStats.js returns the shifts given (check: R's delta empty, shifts given)" },
  { fn: FN, when: (c) => /did not succeed extending the interval endpoints/.test(c.r.error ?? "") && c.opts.power !== undefined, reason: "D0947: R fails to bracket the shift for some powers (\"did not succeed extending the interval endpoints\"); rStats.js solves it (check: R's error, a power given)" },
  {
    fn: FN,
    when: (c) => c.opts.power !== undefined && c.opts.delta === undefined && num(c.opts.power) < num(c.opts["sig.level"] ?? 0.05) && c.r.error === undefined,
    reason: "D1310 (NEW-Bpf-3, to look at): solving for the shift where the power asked for is below the significance level (a one-sided test at sig.level 0.99, power 0.5): only a negative shift reaches it; rStats.js searches positive shifts and fails with uniroot's \"f() values at end points not of opposite sign\", R returns a shift (check: power below sig.level, shift solved for)",
  },
  // (last, so that the entries above keep their cases)
  { fn: FN, when: (c) => c.opts.alternative === "less" && c.opts.power !== undefined && c.opts.delta === undefined && /f\.upper = f\(upper\) is NA/.test(c.r.error ?? ""), reason: "1.49.2 (U4, r-fails): R searches delta above 0 whatever the alternative and fails; for \"less\" the shift is below mu (check: R's error, alternative less, a power given)" },
];

describe("fuzz1351-tests-Bpf: power.free1way.test's errors and deterministic fields on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
