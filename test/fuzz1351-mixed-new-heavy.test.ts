// The cases of experiments/fuzz1351-mixed-new.R outside its covering arrays (largeN, confint's default nsim,
// simulate's newparams sigma, confint's seed with the profile) and the glmer profiles with nAGQ > 1 where R stops,
// against R: a part of that experiment's comparison (test/fuzz1351-mixed-new.test.ts; the calls and the known
// differences test/helpers/fuzzMixedNew.ts), in a file of its own to stay under the test timeout (1.35.1 P3j).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedNew.js";

describe("the mixed-model options of 1.35.0 outside the arrays and the heavy glmer profiles against R (fuzz1351-mixed-new, part heavy)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(Object.keys(checkPart("heavy")).length).toBeGreaterThan(0);
  });
});
