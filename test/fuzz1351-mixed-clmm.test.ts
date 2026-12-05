// ordinal's clmm and the summary, vcov and anova of its fits on covering arrays of their options and the input axes
// (1.35.1 P3; experiments/fuzz1351-mixed-clmm.R, experiments/check1351-mclmm-log.md). The calls, the known differences
// and how the comparison is made: test/helpers/fuzzMixedClmm.ts. The comparison is split over seven test files, each
// under 40 s alone: this one (clmm on the arrays of the seed 1354201, and the check of the split), -fit2 (clmm's other
// rows), -fit-slow (its case 60), -post (summary and vcov), -anova, -large and -large2 (the cases outside the arrays).
import { describe, expect, it } from "vitest";
import { CALLS, EXP, KNOWN, PARTS, checkFuzzParts, checkPart, ownerOf } from "./helpers/fuzzMixedClmm.js";

describe("clmm on covering arrays (fuzz1351-mixed-clmm)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R on every case but the known differences (clmm on the arrays)", () => {
    expect(Object.keys(checkPart("fit"))).toEqual(["clmm"]);
  });
});
