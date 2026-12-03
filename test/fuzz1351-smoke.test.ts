// The sample of experiments/fuzz1351-lib.R (1.35.1, briefs/check-1.35.1.ja.md section 3): t.test and wilcox.test on
// the rows of a covering array of their options and four input axes (experiments/fuzz1351-smoke.R), read from the
// experiment's output (no fixture: it shows that the parts work and is the example of scripts/fuzz-shrink.mjs).
import { describe, expect, it } from "vitest";
import { tTest, wilcoxTest } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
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

// The kind found by this sample, shrunk by scripts/fuzz-shrink.mjs (case 80: experiments/fuzz1351-smoke-shrink80.R) to
// the factors paired, confInt, @ties and @smallN: d = x - y = (2, 2, -6), so with ties and n = 3 the normal
// approximation cannot reach the level; R gives the interval (-6, Inf), the smallest Walsh average and Inf, rStats.js
// (-Inf, Inf). Not investigated in P0 (to be sorted out in P4 as section 4 says).
const KNOWN: KnownFuzz[] = [
  {
    fn: "wilcox.test",
    when: (c) => c.factors?.paired === "true" && c.factors.confInt === "true" && c.factors["@ties"] === "yes" && c.factors["@smallN"] === "yes",
    reason: "NEW-smoke-1: paired, conf.int, ties and n <= 5: R's lower limit is the smallest Walsh average where rStats.js gives -Inf",
  },
];

describe("fuzz1351-smoke: t.test and wilcox.test on a covering array", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(["t.test", "wilcox.test"]);
  });
});
