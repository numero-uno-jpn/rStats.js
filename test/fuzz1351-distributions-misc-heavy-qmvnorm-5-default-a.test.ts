// mvtnorm's qmvnorm in five dimensions with maxpts at its default and abseps at its default or below 0 with the heavy
// budgets outside the covering arrays of experiments/fuzz1351-distributions-misc.R (abseps at its default, below 0, 0
// or 1e-6 with maxpts at its default, 25000 or 1e5, in three and five dimensions: heavy_cover of the experiment)
// against R: a part of that experiment's comparison (test/fuzz1351-distributions-misc.test.ts; the calls and the known
// differences test/helpers/fuzzDistributionsMisc.ts), in a file of its own to stay under 40 s alone (1.35.1 P3j, P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzDistributionsMisc.js";

describe("qmvnorm in five dimensions with maxpts at its default and abseps at its default or below 0 with the heavy budgets against R (fuzz1351-distributions-misc, part heavy-qmvnorm-5-default-a)", () => {
  it("agrees with R except the known differences", () => {
    expect(Object.values(checkPart("heavy-qmvnorm-5-default-a")).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
});
