// the cases outside the arrays (largeN: clmm and summary) against R: a part of the comparison of experiments/fuzz1351-mixed-clmm.R
// (test/fuzz1351-mixed-clmm.test.ts; the calls and the known differences test/helpers/fuzzMixedClmm.ts), in a file of
// its own to stay under 40 s alone.
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedClmm.js";

describe("clmm: the cases outside the arrays (largeN: clmm and summary) (fuzz1351-mixed-clmm, part large)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(Object.keys(checkPart("large")).length).toBeGreaterThan(0);
  });
});
