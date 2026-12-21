// TOSTER's boot_t_TOST (bootTTOST of 1.35.0) on covering arrays of its options and input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-boottost.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-tests-boottost.json). The same seed draws R's resamples; the p-values are compared through TOSTER's
// statistic (bootTTOSTCore's "toster": rStats.js's own studentizes each resample, D1082, checked in test/bootTTOST.test.ts).
// The replicates are compared by their first five, count and mean. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { runif, setSeed } from "../src/entries/distributions.js";
import { bootTTOSTCore } from "../src/htest/tostExtra.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-boottost";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const R_NAMES: Record<string, string> = {
  low_eqbound: "lowEqbound", high_eqbound: "highEqbound", "var.equal": "varEqual", eqbound_type: "eqboundType",
  bias_correction: "biasCorrection", rm_correction: "rmCorrection", boot_ci: "bootCi",
};
const optionsOf = (o: Opts): Opts =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [R_NAMES[k] ?? k, k === "eqb" ? nums(v) : v]));
const digest = (b: number[]) => ({ first: b.slice(0, 5), n: b.length, mean: b.reduce((s, v) => s + v, 0) / b.length });
const row = (t: { t: number; se: number; df: number; pValue: number }): number[] => [t.t, t.se, t.df, t.pValue];

const CALLS: Record<string, FuzzCall> = {};
CALLS.boot_t_TOST = {
  call: (i, o) => {
    const opts = optionsOf(o);
    setSeed(nums(i.seed)[0]!);
    const r = bootTTOSTCore(nums(i.x), i.y === undefined ? undefined : nums(i.y), opts, "toster");
    const next = runif(1)[0]!;
    return {
      test: row(r.tTest), lower: row(r.lower), upper: row(r.upper),
      eqbRaw: r.bounds.raw, eqbSmd: r.bounds.smd,
      raw: [r.raw.estimate, r.raw.se, ...r.raw.confInt, r.confLevel],
      smd: [r.smd.estimate, r.smd.se, ...r.smd.confInt, r.confLevel], smdLabel: r.smd.label,
      bootRaw: digest(r.boot.raw) as never, bootSmd: digest(r.boot.smd) as never,
      method: r.method, hypothesis: r.hypothesis === "EQU" ? "Hypothesis Tested: Equivalence" : "Hypothesis Tested: Minimal Effect",
      messages: [...new Set(r.warnings)].sort(),
      next, warnings: [],
    };
  },
  // D1083: with mu TOSTER's bound tests, bounds and SMD are of the difference itself (rStats.js: minus mu); glass and
  // rm_correction change rStats.js's SMD only (TOSTER ignores them). The boot package's warnings are among the messages
  options: (c: FuzzCase) => {
    const skip: string[] = [];
    const mu = Number(c.opts.mu ?? 0);
    if (mu !== 0) skip.push("lower", "upper", "eqbRaw", "eqbSmd", "smd", "bootSmd", "test");
    if (c.opts.glass !== undefined || c.opts.rm_correction === true) skip.push("smd", "bootSmd", "smdLabel", "eqbSmd");
    return { skip };
  },
};

/** R's raw bounds converted with the pooled (var.equal) or average SD where glass is given (D1514) */
function glassIgnored(c: FuzzCase): boolean {
  if (c.opts.eqbound_type !== "SMD" || c.opts.glass === undefined || c.opts.paired === true || c.r.error !== undefined) return false;
  const x = nums(c.input.x).filter((v) => !Number.isNaN(v)), y = nums(c.input.y).filter((v) => !Number.isNaN(v));
  const v = (a: number[]): number => { const m = a.reduce((s, t) => s + t, 0) / a.length; return a.reduce((s, t) => s + (t - m) ** 2, 0) / (a.length - 1); };
  const sd = c.opts["var.equal"] === true ? Math.sqrt(((x.length - 1) * v(x) + (y.length - 1) * v(y)) / (x.length + y.length - 2)) : Math.sqrt((v(x) + v(y)) / 2);
  const hi = nums((c.r.value as Record<string, unknown>).eqbRaw)[1]!;
  return Math.abs(hi - Number(c.opts.eqb ?? c.opts.high_eqbound) * sd) <= 1e-10 * Math.abs(hi);
}

const KNOWN: KnownFuzz[] = [
  {
    fn: "boot_t_TOST",
    when: (c) => c.r.error === "data are essentially constant",
    reason: "D1083: a resample (or the data) with no t statistic: TOSTER's t test stops (\"data are essentially constant\"), rStats.js leaves the replicate out with a warning",
  },
  {
    fn: "boot_t_TOST",
    when: (c) => ["'mu' must be a single number", "'partial' index 0 outside bounds", "missing values and NaN's not allowed if 'na.rm' is FALSE", "missing value where TRUE/FALSE needed"].includes(c.r.error ?? ""),
    reason: "D1366 (NEW-boottost-2, R fails; the inputs not examined): TOSTER stops (\"'mu' must be a single number\" with eqbound_type SMD, \"'partial' index 0 outside bounds\" in its quantiles, \"missing values and NaN's not allowed\" with a missing value, \"missing value where TRUE/FALSE needed\"), rStats.js gives the result",
  },
  {
    fn: "boot_t_TOST",
    when: (c) => Number(c.opts.mu ?? 0) !== 0 && c.opts.hypothesis === "MET",
    reason: "D1083: with mu TOSTER's bound tests are of the difference itself, so its MET note (which compares them with the test of mu) differs from rStats.js's",
  },
  {
    fn: "boot_t_TOST",
    when: (c) => c.opts.eqb === undefined && Number(c.opts.low_eqbound) > Number(c.opts.high_eqbound),
    reason: "D0401 (NEW-toster-1, D0401): low_eqbound above high_eqbound is an error in rStats.js; TOSTER tests the reversed bounds",
  },
  {
    fn: "boot_t_TOST",
    when: glassIgnored,
    reason: "D1514 (r-bug, suspected; was UNRESOLVED-boottost-1): two samples, bounds on the SMD scale and glass: TOSTER's boot_t_TOST converts the bounds with the pooled (var.equal) or average SD whatever glass says, its t_TOST with the SD of the group glass names, as rStats.js's bootTTOST and tTOST (checked: R's raw bounds are eqb times the pooled or average SD; experiments/w147/w3/12-boottost-glass.R, 12b-ttost-glass.R)",
  },
];

describe("fuzz1351-tests-boottost: boot_t_TOST on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
