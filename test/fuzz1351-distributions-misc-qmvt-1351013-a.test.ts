// mvtnorm's qmvt on the covering arrays of experiments/fuzz1351-distributions-misc.R (the array of seed 1351013, its
// dimensions one and default, its abseps other than 0) against R: a part of that experiment's comparison
// (test/fuzz1351-distributions-misc.test.ts; the calls and the known differences
// test/helpers/fuzzDistributionsMisc.ts), in a file of its own to stay under 40 s alone (1.35.1 P3j, P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzDistributionsMisc.js";

describe("qmvt on covering arrays (seed 1351013, dimensions one and default, its abseps other than 0) against R (fuzz1351-distributions-misc, part qmvt-1351013-a)", () => {
  it("agrees with R except the known differences", () => {
    expect(Object.values(checkPart("qmvt-1351013-a")).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});
