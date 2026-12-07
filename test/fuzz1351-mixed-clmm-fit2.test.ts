// clmm on the arrays of the seeds 1354202 and 1354203 and each level alone against R: a part of the comparison of experiments/fuzz1351-mixed-clmm.R
// (test/fuzz1351-mixed-clmm.test.ts; the calls and the known differences test/helpers/fuzzMixedClmm.ts), in a file of
// its own to stay under 40 s alone.
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedClmm.js";

describe("clmm: clmm on the arrays of the seeds 1354202 and 1354203 and each level alone (fuzz1351-mixed-clmm, part fit2)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(Object.keys(checkPart("fit2")).length).toBeGreaterThan(0);
  });
});
