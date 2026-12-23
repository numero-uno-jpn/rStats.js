// PMCMRplus's Friedman-type multiple comparisons and pageTest on covering arrays of their options and the input axes
// (1.35.1 P3n, the tests area's group A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAfrd.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAfrd.json). The blocks are the rows of y. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { frdAllPairsConoverTest, frdAllPairsNemenyiTest, frdManyOneNemenyiTest, pageTest, type PMCMRResult } from "../src/entries/tests.js";
import { pnorm } from "../src/entries/distributions.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestAfrd";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const pm = (t: PMCMRResult) => ({ statistic: t.statistic.flat(), p: t.pValue.flat(), warnings: t.warnings });
const blocks = (i: Any): number[][] => (i.y as unknown[]).map((r) => nums(r));
const friedman = (f: (y: number[][], o: Any) => PMCMRResult): FuzzCall => ({ call: (i, o) => pm(f(blocks(i), o)) });

const CALLS: Record<string, FuzzCall> = {
  frdAllPairsConoverTest: friedman(frdAllPairsConoverTest),
  frdAllPairsNemenyiTest: friedman((y) => frdAllPairsNemenyiTest(y)),
  frdManyOneNemenyiTest: friedman(frdManyOneNemenyiTest),
  pageTest: {
    call: (i, o) => {
      const t = pageTest(blocks(i), o as Any);
      return { statistic: t.statistic, p: t.pValue, estimate: t.estimate!, warnings: t.warnings };
    },
  },
};

/**
 * The case differs from R in its p-values only, each within `tol` (absolute), the statistics within 1e-6 (the comparison's own tolerance):
 * for R's p-values from a random integration (D0885, D0127), so that the rest of the case is still compared
 */
const onlyP = (c: FuzzCase, f: (i: Any, o: Any) => { statistic: number[]; p: number[] }, tol: number): boolean => {
  const v = c.r.value as Any;
  if (v === undefined) return false;
  let t: { statistic: number[]; p: number[] };
  try {
    t = f(c.input, camelOptions(c.opts));
  } catch {
    return false;
  }
  const same = (a: number[], b: number[], ok: (x: number, y: number) => boolean): boolean =>
    a.length === b.length && a.every((x, k) => (Number.isNaN(x) && Number.isNaN(b[k]!)) || ok(x, b[k]!));
  return same(t.statistic, nums(v.statistic), (x, y) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y)))
    && same(t.p, nums(v.p), (x, y) => Math.abs(x - y) <= tol);
};
const rErr = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);

/**
 * pageTest against PMCMRplus, which subtracts the continuity correction 0.5 for every alternative: from R's z the
 * difference d = L - E, corrected towards 0 for the alternative (1.49.2)
 */
const pageCorrection = (c: FuzzCase): boolean => {
  const v = c.r.value as Any;
  if (v === undefined) return false;
  const y = blocks(c.input);
  const n = y.length, k = y[0]!.length;
  const sd = Math.sqrt((n * k ** 2 * (k - 1) * (k + 1) ** 2) / 144);
  const d = nums(v.statistic)[0]! * sd + 0.5;
  const alternative = (camelOptions(c.opts) as Any).alternative ?? "two.sided";
  const z = (alternative === "greater" ? d - 0.5 : alternative === "less" ? d + 0.5 : Math.sign(d) * Math.max(0, Math.abs(d) - 0.5)) / sd;
  const p = alternative === "less" ? pnorm(z) : alternative === "greater" ? pnorm(z, { lowerTail: false }) : 2 * pnorm(-Math.abs(z));
  const t = pageTest(y, camelOptions(c.opts) as Any);
  return Math.abs((t.statistic as number) - z) <= 1e-9 * Math.max(1, Math.abs(z)) && Math.abs(t.pValue - p) <= 1e-9;
};

const KNOWN: KnownFuzz[] = [
  { fn: "pageTest", when: pageCorrection, reason: "1.49.2 (review htest-6 F2, r-bug): PMCMRplus subtracts 0.5 from L - E for every alternative (\"less\" rejects too often, and the two-sided p-value depends on the order of the treatments); rStats.js moves L half a unit towards E" },
  // (pageTest with a missing value: ranked largest in its block as PMCMRplus from 1.47.0, D0678)
  ...["frdAllPairsConoverTest", "frdAllPairsNemenyiTest", "frdManyOneNemenyiTest"].map((fn) => ({
    fn,
    when: (c: FuzzCase) => blocks(c.input).length === 1 && rErr(c, /dim\(X\) must have a positive length/),
    reason: "D1325 (NEW-htestA-8, r-fails): one block: PMCMRplus's Friedman-type comparisons stop (\"dim(X) must have a positive length\"); rStats.js returns NaN (no degrees of freedom)",
  })),
  {
    fn: "frdManyOneNemenyiTest",
    when: (c) => onlyP(c, (i, o) => pm(frdManyOneNemenyiTest(blocks(i), o as Any)), 1e-3),
    reason: "D0885: the single-step many-to-one p-values are exact in rStats.js; R integrates them at random (pmvnorm, abseps 1e-3: up to 1e-4 off). Known only where the statistics agree to 1e-6 and the p-values to 1e-3 (pmvnorm's abseps; 2.9e-4 seen with 2500 blocks)",
  },
];

describe("fuzz1351-tests-htestAfrd: Friedman-type comparisons and Page on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
