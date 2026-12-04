// mvtnorm's qmvt on the covering arrays of experiments/fuzz1351-distributions-misc.R (the arrays of seed 1351011) against R:
// a part of that experiment's comparison (test/fuzz1351-distributions-misc.test.ts; the calls and the known differences
// test/helpers/fuzzDistributionsMisc.ts), in a file of its own to stay under the test timeout (1.35.1 P3j).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzDistributionsMisc.js";

describe("qmvt on covering arrays against R (fuzz1351-distributions-misc, part qmvt-1351011)", () => {
  it("agrees with R except the known differences", () => {
    expect(checkPart("qmvt-1351011").qmvt ?? 0).toBeGreaterThan(0);
  });
});
