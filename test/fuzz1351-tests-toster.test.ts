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

// TOSTER's low_eqbound/high_eqbound are rStats.js's lowEqbound/highEqbound
const eqbOf = ({ low_eqbound: lo, high_eqbound: hi, ...o }: Opts): Opts => ({
  ...o,
  ...(o.eqb === undefined ? {} : { eqb: nums(o.eqb) }),
  ...(lo === undefined ? {} : { lowEqbound: lo }),
  ...(hi === undefined ? {} : { highEqbound: hi }),
});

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
      const ranks = opts.digitsRank === undefined ? {} : { digitsRank: opts.digitsRank as number };
      // D1072: TOSTER tests the bounds themselves, rStats.js mu + the bounds: with mu, TOSTER's bound tests are
      // rStats.js's wilcoxTest at the bounds (normal approximation with continuity correction, as wilcoxTOST)
      const bound = (b: number, alternative: "less" | "greater"): number[] => {
        const t = y === undefined
          ? wilcoxTest(x, { mu: b, alternative, exact: false, correct: true, ...ranks })
          : wilcoxTest(x, y, { mu: b, alternative, paired: opts.paired ?? false, exact: false, correct: true, ...ranks });
        return [t.statistic as number, t.pValue];
      };
      const equ = r.hypothesis === "EQU";
      const tost = mu === 0
        ? { lower: [r.lower.statistic, r.lower.pValue], upper: [r.upper.statistic, r.upper.pValue] }
        : { lower: bound(r.bounds[0], equ ? "greater" : "less"), upper: bound(r.bounds[1], equ ? "less" : "greater") };
      // D1072: TOSTER's MET note compares its own bound tests (of the bounds, not mu + the bounds) with the test of mu
      const metNote = "MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.";
      const messages = mu === 0 ? r.warnings : r.warnings.filter((w) => w !== metNote);
      if (mu !== 0 && !equ && r.bounds[0] <= 0 && r.bounds[1] >= 0 && Math.min(tost.lower[1]!, tost.upper[1]!) <= r.test.pValue) messages.push(metNote);
      const signed = y === undefined || opts.paired === true;
      // D1072: TOSTER's signed-rank effect sizes are of y - x - mu (paired) or -x (one sample): the opposite sign
      const flip = (v: number): number => (!signed ? v : r.ses.type === "cstat" ? 1 - v : r.ses.type === "odds" ? 1 / v : -v);
      const ses = signed ? [flip(r.ses.estimate), flip(r.ses.confInt[1]), flip(r.ses.confInt[0])] : [r.ses.estimate, ...r.ses.confInt];
      // the default tolerance of wilcoxTest's root search is finer than R's 1e-4 for data whose range is below 0.1: the
      // location with R's, which must be near ours (test/fix1492-m2-rootTolerance.test.ts has the finer one)
      const rough = { mu, paired: opts.paired ?? false, exact: false, correct: true, confInt: true, confLevel: r.confLevel, tolRoot: 1e-4, ...ranks } as const;
      const asR = y === undefined ? wilcoxTest(x, { ...rough, paired: false }) : wilcoxTest(x, y, rough);
      const location = [asR.estimate as number, ...asR.confInt!];
      const ours = [r.location.estimate + mu, r.location.confInt[0] + mu, r.location.confInt[1] + mu];
      const all = [...x, ...(y ?? [])].filter((v) => !Number.isNaN(v)), small = Math.max(...all) - Math.min(...all) < 0.1;
      const same = small && ours.every((v, i) => Math.abs(v - location[i]!) <= 3e-4);
      return {
        test: [r.test.statistic, r.test.pValue],
        lower: tost.lower,
        upper: tost.upper,
        rows: ["NHST", "TOST Lower", "TOST Upper"],
        location: [...(same ? location : ours), r.confLevel],
        ses: [...ses, r.confLevel],
        sesLabel: r.ses.label,
        method: r.method,
        hypothesis: r.hypothesis === "EQU" ? "Hypothesis Tested: Equivalence" : "Hypothesis Tested: Minimal Effect",
        messages: [...new Set(messages)].sort(),
        warnings: [],
      };
    },
    // differences tied up to rounding by default, where R splits them (experiments/fix1492/J5/log.md)
    rankedAsComputed: [90, 127, 244],
    // D1072: with mu and signed ranks TOSTER's effect sizes are of the data without mu (rStats.js: x - y - mu)
    options: (c: FuzzCase) => (c.opts.mu !== undefined && c.opts.mu !== 0 && (c.input.y === undefined || c.opts.paired === true) ? { skip: ["ses"] } : {}),
  },
};

// the bounds of a wilcox_TOST case as TOSTER takes them: eqb first (one number: -|e|, |e|), else low/high
const tosterBounds = (o: Opts): [number, number] => {
  if (o.eqb !== undefined) {
    const e = nums(o.eqb);
    return e.length === 1 ? [-Math.abs(e[0]!), Math.abs(e[0]!)] : [Math.min(e[0]!, e[1]!), Math.max(e[0]!, e[1]!)];
  }
  return [Number(o.low_eqbound), Number(o.high_eqbound)];
};
// the signed-rank differences of a case (one sample: x; paired: x - y), NaN dropped
const signedDiffs = (c: FuzzCase): number[] | undefined => {
  if (c.input.y !== undefined && c.opts.paired !== true) return undefined;
  const x = nums(c.input.x);
  const y = c.input.y === undefined ? undefined : nums(c.input.y);
  return x.map((v, i) => (y === undefined ? v : v - y[i]!)).filter((v) => !Number.isNaN(v));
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
  {
    fn: "wilcox_TOST",
    when: (c) => c.opts.eqb === undefined && Number(c.opts.low_eqbound) > Number(c.opts.high_eqbound),
    reason: "D0401 (NEW-toster-1, D0401): low_eqbound above high_eqbound is an error in rStats.js; TOSTER tests the reversed bounds (experiments/check1351-toster-eqb1.R: bounds (2, 0.5), the note \"Equivalence interval does not include zero.\")",
  },
  {
    fn: "wilcox_TOST",
    when: (c) => {
      const mu = Number(c.opts.mu ?? 0);
      const d = signedDiffs(c);
      const b = tosterBounds(c.opts);
      return mu !== 0 && d !== undefined && d.length > 0 && b.some((e) => d.every((v) => v === mu + e));
    },
    reason: "D1072 and the signed rank test with only zero differences (rStats.js's error, R's NaN: test/wilcox.test.ts): rStats.js tests the bounds at mu + the bounds, where every difference of these data is 0; TOSTER tests the bounds themselves",
  },
  {
    fn: "wilcox_TOST",
    when: (c) => c.factors?.["@scaleHuge"] === "yes" && [(c.r.value as { messages?: string[] } | undefined)?.messages ?? []].flat().includes("_NOT_ converged in 1000 iterations"),
    reason: "D1366 (NEW-toster-2): data of about 1e300 with zeros and ties: the root search of R's normal-approximation interval (wilcox.test, absolute tolerance 1e-4) does not converge in 1000 iterations and stops anywhere near the jump at 0 (experiments/check1351-toster-eqb1.R: R's limit -2.46e58, at scale 1 the limit is 8.8e-5); rStats.js's search converges",
  },
];

describe("fuzz1351-tests-toster: log_TOST and wilcox_TOST on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
