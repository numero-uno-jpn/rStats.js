// The sample of experiments/fuzz1351-lib.R (1.35.1, briefs/check-1.35.1.ja.md section 3): t.test and wilcox.test on
// the rows of the covering arrays of their options and four input axes (experiments/fuzz1351-smoke.R, the arrays made
// by scripts/fuzz-array.mjs), read from the experiment's output (no fixture: it shows that the parts work and is the
// example of scripts/fuzz-shrink.mjs).
import { describe, expect, it } from "vitest";
import { tTest, wilcoxTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-smoke";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ht = (t: any): Fields => ({
  statistic: t.statistic ?? [],
  p: t.pValue,
  parameter: t.parameter,
  conf: t.confInt,
  estimate: t.estimate,
  warnings: t.warnings ?? [],
});

const CALLS: Record<string, FuzzCall> = {
  "t.test": { call: (i, o) => ht(tTest(nums(i.x), nums(i.y), o)) },
  "wilcox.test": { call: (i, o) => ht(wilcoxTest(nums(i.x), nums(i.y), o)) },
};

// P0's array of this sample (made in R then) had the case x = (12, 8, 4), y = (10, 6, 10), paired, conf.int, two.sided:
// d = x - y = (2, 2, -6) has ties, so R 4.6 takes the exact conditional interval, whose lower end R puts where
// P(V > v) <= alpha' (a strict tail) and so never at -Inf: R (-6, Inf), rStats.js (-Inf, Inf). That is D0078 (an
// error of R, already in the database of differences); the arrays of scripts/fuzz-array.mjs do not make that case.
// D0079: the exact two-sample interval with ties (the conditional interval): R 4.6.2 scans with the shifted data's own
// null distribution, rStats.js follows R-devel r91087 (the original data's)
const twoSampleExactTied = (c: FuzzCase): boolean => {
  if (c.input.y === null || c.input.y === undefined || c.opts.paired === true || c.opts["conf.int"] !== true || c.opts.exact === false) return false;
  const mu = Number(c.opts.mu ?? 0);
  const x = nums(c.input.x).filter((v) => !Number.isNaN(v));
  const y = nums(c.input.y).filter((v) => !Number.isNaN(v));
  if (c.opts.exact !== true && !(x.length < 50 && y.length < 50)) return false;
  const all = [...x.map((v) => v - mu), ...y];
  return new Set(all).size < all.length;
};
const KNOWN: KnownFuzz[] = [{ fn: "wilcox.test", when: twoSampleExactTied, reason: "D0079: the conditional exact interval with ties follows R-devel r91087 (the original data's null distribution)" }];

describe("fuzz1351-smoke: t.test and wilcox.test on a covering array", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(["t.test", "wilcox.test"]);
  });
});
