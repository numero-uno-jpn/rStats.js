// TOSTER's log_TOST and wilcox_TOST of 1.35.0 on covering arrays of their options and four input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-toster.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-tests-toster.json). TOSTER's messages and the warnings of its call (sorted) are compared with rStats.js's warnings. The calls give rStats.js's
// results in TOSTER's conventions where D1072 says they differ by design (test/tosterExtra.test.ts does the same): the
// bound tests and the location with mu, the sign of the signed-rank effect sizes. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { logTOST, wilcoxTest, wilcoxTOST } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-toster";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

const eqbOf = (o: Opts): Opts => (o.eqb === undefined ? o : { ...o, eqb: nums(o.eqb) });

const CALLS: Record<string, FuzzCall> = {
  log_TOST: {
    call: (i, o) => {
      const r = logTOST(nums(i.x), nums(i.y), eqbOf(o));
      const row = (t: { t: number; se: number; df: number; pValue: number }): number[] => [t.t, t.se, t.df, t.pValue];
      return {
        test: row(r.tTest),
        lower: row(r.lower),
        upper: row(r.upper),
        rows: ["t-test", "TOST Lower", "TOST Upper"],
        eqbLog: [...r.bounds.log],
        eqbRatio: [...r.bounds.ratio],
        log: [r.log.estimate, r.log.se, ...r.log.confInt, r.confLevel],
        ratio: [r.ratio.estimate, NaN, ...r.ratio.confInt, r.confLevel],
        method: r.method,
        hypothesis: r.hypothesis === "EQU" ? "Hypothesis Tested: Equivalence" : "Hypothesis Tested: Minimal Effect",
        messages: [...new Set(r.warnings)].sort(),
        warnings: [],
      };
    },
  },
  wilcox_TOST: {
    call: (i, o) => {
      const x = nums(i.x);
      const y = i.y === undefined ? undefined : nums(i.y);
      const opts = eqbOf(o);
      const r = wilcoxTOST(x, y, opts);
      const mu: number = opts.mu ?? 0;
      // D1072: TOSTER tests the bounds themselves, rStats.js mu + the bounds: with mu, TOSTER's bound tests are
      // rStats.js's wilcoxTest at the bounds (normal approximation with continuity correction, as wilcoxTOST)
      const bound = (b: number, alternative: "less" | "greater"): number[] => {
        const t = y === undefined
          ? wilcoxTest(x, { mu: b, alternative, exact: false, correct: true })
          : wilcoxTest(x, y, { mu: b, alternative, paired: opts.paired ?? false, exact: false, correct: true });
        return [t.statistic as number, t.pValue];
      };
      const equ = r.hypothesis === "EQU";
      const tost = mu === 0
        ? { lower: [r.lower.statistic, r.lower.pValue], upper: [r.upper.statistic, r.upper.pValue] }
        : { lower: bound(r.bounds[0], equ ? "greater" : "less"), upper: bound(r.bounds[1], equ ? "less" : "greater") };
      const signed = y === undefined || opts.paired === true;
      // D1072: TOSTER's signed-rank effect sizes are of y - x - mu (paired) or -x (one sample): the opposite sign
      const flip = (v: number): number => (!signed ? v : r.ses.type === "cstat" ? 1 - v : r.ses.type === "odds" ? 1 / v : -v);
      const ses = signed ? [flip(r.ses.estimate), flip(r.ses.confInt[1]), flip(r.ses.confInt[0])] : [r.ses.estimate, ...r.ses.confInt];
      return {
        test: [r.test.statistic, r.test.pValue],
        lower: tost.lower,
        upper: tost.upper,
        rows: ["NHST", "TOST Lower", "TOST Upper"],
        location: [r.location.estimate + mu, r.location.confInt[0] + mu, r.location.confInt[1] + mu, r.confLevel],
        ses: [...ses, r.confLevel],
        sesLabel: r.ses.label,
        method: r.method,
        hypothesis: r.hypothesis === "EQU" ? "Hypothesis Tested: Equivalence" : "Hypothesis Tested: Minimal Effect",
        messages: [...new Set(r.warnings)].sort(),
        warnings: [],
      };
    },
    // D1072: with mu and signed ranks TOSTER's effect sizes are of the data without mu (rStats.js: x - y - mu)
    options: (c: FuzzCase) => (c.opts.mu !== undefined && c.opts.mu !== 0 && (c.input.y === undefined || c.opts.paired === true) ? { skip: ["ses"] } : {}),
  },
};

const KNOWN: KnownFuzz[] = [
  {
    fn: "log_TOST",
    when: (c) => c.factors?.["@na"] === "yes",
    reason: "D1072: logTOST drops NaN, TOSTER's log_TOST fails (\"missing value where TRUE/FALSE needed\")",
  },
  {
    fn: "wilcox_TOST",
    when: (c) => c.opts.ses === "logodds",
    reason: "D1072: \"logodds\" is offered, TOSTER fails (\"'row.names' should specify one of the variables\")",
  },
];

describe("fuzz1351-tests-toster: log_TOST and wilcox_TOST on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
