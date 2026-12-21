// nortest's normality tests and outliers' Grubbs test on covering arrays of their options and the input axes (1.35.1
// P3n, the tests area's group A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAnorm.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAnorm.json): adTest, cvmTest, lillieTest, sfTest, pearsonTest,
// grubbsTest (type 10), pgrubbs and qgrubbs. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { adTest, cvmTest, grubbsTest, lillieTest, pearsonTest, pgrubbs, qgrubbs, sfTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestAnorm";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const normality = (f: (x: number[]) => Any): FuzzCall => ({
  call: (i) => {
    const t = f(nums(i.x));
    return { statistic: t.statistic, p: t.pValue, ...(t.parameter === undefined ? {} : { parameter: t.parameter }), warnings: t.warnings ?? [] };
  },
});

const CALLS: Record<string, FuzzCall> = {
  "ad.test": normality(adTest),
  "cvm.test": normality(cvmTest),
  "lillie.test": normality(lillieTest),
  "sf.test": normality(sfTest),
  "pearson.test": {
    call: (i, o) => {
      const t = pearsonTest(nums(i.x), o as Any);
      return { statistic: t.statistic, p: t.pValue, parameter: t.parameter!, warnings: t.warnings };
    },
  },
  "grubbs.test": {
    call: (i, o) => {
      const t = grubbsTest(nums(i.x), o as Any);
      return { statistic: t.statistic, p: t.pValue, alternative: t.alternative, warnings: t.warnings };
    },
  },
  // (the distribution functions return NaN without R's warning "NaNs produced", as test/fuzz1351-distributions-dpq.test.ts)
  pgrubbs: { call: (i) => ({ p: pgrubbs(nums(i.q)[0]!, nums(i.n)[0]!) as number }), options: { warnings: false } },
  qgrubbs: { call: (i) => ({ q: qgrubbs(nums(i.p)[0]!, nums(i.n)[0]!) as number }), options: { warnings: false } },
};

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
const scaled = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");
/** Fewer than two distinct values that are not missing (a constant sample, one value or none) */
const degenerate = (c: FuzzCase): boolean => new Set(nums(c.input.x).filter((v) => !Number.isNaN(v))).size < 2;
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
const rP = (c: FuzzCase): string | undefined => [(c.r.value as Any)?.p].flat()[0];
const SAMPLE_TESTS = ["ad.test", "cvm.test", "lillie.test", "sf.test", "pearson.test", "grubbs.test"];

const SCALE = "D0275 (r-fails; grubbs.test not yet named there): data near 1e+-300 (scaleHuge, scaleTiny): R's sums of squares overflow or underflow, so its statistics are Inf, 0 or off; rStats.js's equal R's on the same data times a power of 2 that brings them near 1 (38 of 38 such cases, experiments/check1351-p3n-scale1.{R,txt})";
const DEGENERATE = "D0401: fewer than two distinct values (constant, one value, or all missing) have no test: rStats.js stops (\"all 'x' values are identical\", \"sample size must be at least 2\") or, for grubbsTest of a constant sample, gives p NaN (documented); R returns numbers (p 0 or 1, or NaN)";
const NO_DF = "D0966: pearsonTest's nClasses that is not an integer or leaves no degrees of freedom (0, 0.5, 2 with adjust, or the default class count of an empty sample) is an error; R's p-value is NaN with \"NaNs produced\"";
const G_AT_MAX = "D1324 (NEW-htestA-2, R's warning): G at its largest value (n - 1) / sqrt(n) (all values but one equal): outliers' p-value takes the square root of a rounding residue below 0 (\"NaNs produced\") and is 0, as rStats.js's without the warning";
const PGRUBBS = "D1330 (NEW-htestA-3, R's value has no meaning): pgrubbs at q NaN (R 1) or below 0 (R 0.5 for n = 3, 0.028 for n = 6, from its formula outside the support; the statistic G is not negative, so rStats.js's CDF is 0), and qgrubbs at p 0 and 1 (R NaN; rStats.js the ends of G's support)";
const GRUBBS_N = "D0401's kind: pgrubbs and qgrubbs at an n below 3 or not an integer: NaN in rStats.js (no Grubbs statistic for such n); R NaN for n = 2, numbers from its formula for n = 7.5";

const KNOWN: KnownFuzz[] = [
  // (ad.test, cvm.test and lillie.test stop on such samples as rStats.js does; sf.test differs at 1e+-300 only there)
  ...["sf.test", "pearson.test", "grubbs.test"].map((fn) => ({ fn, when: degenerate, reason: DEGENERATE })),
  ...SAMPLE_TESTS.filter((fn) => fn !== "sf.test").map((fn) => ({ fn, when: scaled, reason: SCALE })),
  { fn: "pearson.test", when: (c) => rP(c) === "NaN" && rWarned(c, /NaNs produced/), reason: NO_DF },
  { fn: "grubbs.test", when: (c) => rP(c) === "0" && rWarned(c, /NaNs produced/), reason: G_AT_MAX },
  { fn: "pgrubbs", when: (c) => !(nums(c.input.q)[0]! >= 0), reason: PGRUBBS },
  { fn: "qgrubbs", when: (c) => [0, 1].includes(nums(c.input.p)[0]!), reason: PGRUBBS },
  ...["pgrubbs", "qgrubbs"].map((fn) => ({ fn, when: (c: FuzzCase) => !(Number.isInteger(nums(c.input.n)[0]!) && nums(c.input.n)[0]! >= 3), reason: GRUBBS_N })),
];

describe("fuzz1351-tests-htestAnorm: normality tests and Grubbs on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
