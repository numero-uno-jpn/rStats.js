// confintGlmer on the covering arrays of experiments/fuzz1351-mixed-new.R (but the profiles of seed 1351002:
// -glmer-profile-1351002.test.ts) against R: a part of that experiment's comparison (test/fuzz1351-mixed-new.test.ts;
// the calls and the known differences test/helpers/fuzzMixedNew.ts), in a file of its own to stay under 40 s alone
// (1.35.1 P3j, P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedNew.js";

describe("confintGlmer on covering arrays against R (fuzz1351-mixed-new, part glmer)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(checkPart("glmer")["confint.glmer"] ?? 0).toBeGreaterThan(0);
  });
});
