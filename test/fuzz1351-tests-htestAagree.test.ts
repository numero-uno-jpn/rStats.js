// Agreement and reliability on covering arrays of their options and the input axes (1.35.1 P3n, the tests area's
// group A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAagree.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAagree.json): irr's kappa2, kappam.fleiss, kendall and icc, psych's
// alpha and partial.r, DescTools' GoodmanKruskalGamma. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { cronbachAlpha, goodmanKruskalGamma, icc, kappa2, kappamFleiss, kendallW, partialR } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestAagree";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const mat = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));

const CALLS: Record<string, FuzzCall> = {
  kappa2: {
    call: (i, o) => {
      const t = kappa2(mat(i.ratings), o as Any);
      return { value: t.value, statistic: t.statistic, p: t.pValue, warnings: t.warnings };
    },
  },
  "kappam.fleiss": {
    call: (i, o) => {
      const t = kappamFleiss(mat(i.ratings), o as Any);
      return { value: t.value, ...(t.statistic === undefined ? {} : { statistic: t.statistic, p: t.pValue! }), warnings: t.warnings };
    },
  },
  kendall: {
    call: (i, o) => {
      const t = kendallW(mat(i.ratings), o as Any);
      return { value: t.value, statistic: t.statistic, df: t.df, p: t.pValue, notes: t.warnings };
    },
    // (irr's note on ties is its element error, recorded as notes, not a warning: experiments/check1351-p3n-kendall1.txt)
    options: { warnings: false },
  },
  icc: {
    call: (i, o) => {
      const t = icc(mat(i.ratings), o as Any) as Any;
      return { value: t.value, Fvalue: t.Fvalue, df1: t.df1, df2: t.df2, p: t.pValue, lbound: t.lbound, ubound: t.ubound, warnings: t.warnings };
    },
  },
  alpha: {
    call: (i) => {
      const t = cronbachAlpha(mat(i.x));
      return { raw_alpha: t.rawAlpha, "std.alpha": t.stdAlpha, average_r: t.averageR, "alpha.drop": t.alphaDrop, warnings: t.warnings };
    },
  },
  "partial.r": { call: (i) => ({ r: partialR(mat(i.x), nums(i.i)[0]! - 1, nums(i.j)[0]! - 1) }) },
  GoodmanKruskalGamma: {
    call: (i, o) => {
      const t = goodmanKruskalGamma(mat(i.table), o as Any);
      return { gamma: o.confLevel === undefined ? [t.estimate] : [t.estimate, ...t.confInt], warnings: t.warnings };
    },
  },
};

const ax = (c: FuzzCase, a: string): boolean => (c.axes ?? []).includes(a);
const scaled = (c: FuzzCase): boolean => ax(c, "scaleHuge") || ax(c, "scaleTiny");
const values = (c: FuzzCase): number[] => nums(c.input.ratings ?? c.input.x);
const hasNa = (c: FuzzCase): boolean => values(c).some(Number.isNaN);

/** Fewer than two rows without a missing value */
const fewComplete = (c: FuzzCase): boolean => (c.input.ratings as unknown[]).filter((r) => !nums(r).some(Number.isNaN)).length < 2;
const constant = (c: FuzzCase): boolean => new Set(values(c).filter((v) => !Number.isNaN(v))).size === 1;
const SCALE = "D0275: ratings near 1e+-300: irr's and psych's sums of squares overflow or underflow (NaN, Inf, 0, or R's errors \"'x' is empty\", \"infinite or missing values in 'x'\"); rStats.js scales by powers of 2";
const NA = "D1323 (NEW-htestA-5, design, documented): icc, kappamFleiss and partialR take ratings without missing values (an error); irr gives NA or stops (\"subscript out of bounds\"), psych's partial.r uses pairwise complete correlations";

const KNOWN: KnownFuzz[] = [
  ...["icc", "alpha", "partial.r"].map((fn) => ({ fn, when: scaled, reason: SCALE })),
  ...["icc", "kappam.fleiss", "partial.r"].map((fn) => ({ fn, when: hasNa, reason: NA })),
  ...["kappa2", "icc"].map((fn) => ({ fn, when: fewComplete, reason: "D0401: fewer than two complete subjects have no agreement (rStats.js: \"at least 2 complete rating pairs are needed\", \"at least 2 subjects and 2 raters are needed\"); irr returns NaN" })),
  // (alpha removed in 1.44.3 (Y1): cronbachAlpha deletes the constant items and stops with fewer than two left, as psych)
  ...["partial.r"].map((fn) => ({ fn, when: (c: FuzzCase) => constant(c) && c.r.error !== undefined, reason: "D0979's kind: all values equal (no variance, no correlation): psych stops (partial.r: \"infinite or missing values in 'x'\"); rStats.js returns NaN" })),
  { fn: "icc", when: (c) => c.opts.r0 !== undefined && !(Number(c.opts.r0) >= -1 && Number(c.opts.r0) < 1), reason: "D0401: an r0 outside [-1, 1) has no meaning (an error in rStats.js); irr returns its F test against it" },
  { fn: "alpha", when: (c) => ax(c, "largeN") && (c.r.warnings ?? []).every((w) => /Number of categories should be increased/.test(w)), reason: "D1324 (NEW-htestA-6, R's warning): psych's alpha of 10000 rows warns \"Number of categories should be increased in order to count frequencies\" (its table of response frequencies, not part of alpha); the coefficients agree" },
];

describe("fuzz1351-tests-htestAagree: agreement and reliability on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
