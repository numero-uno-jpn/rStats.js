// clmm's case 60 (a cauchit fit of two terms with a weight of 1e8, 33 s) against R: a part of the comparison of experiments/fuzz1351-mixed-clmm.R
// (test/fuzz1351-mixed-clmm.test.ts; the calls and the known differences test/helpers/fuzzMixedClmm.ts), in a file of
// its own to stay under 40 s alone.
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedClmm.js";

describe("clmm: clmm's case 60 (a cauchit fit of two terms with a weight of 1e8, 33 s) (fuzz1351-mixed-clmm, part fit-slow)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(Object.keys(checkPart("fit-slow")).length).toBeGreaterThan(0);
  });
});
