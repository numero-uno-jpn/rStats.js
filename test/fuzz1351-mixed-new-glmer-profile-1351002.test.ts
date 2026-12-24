// confintGlmer's profiles (method "profile") on the covering array of seed 1351002 of experiments/fuzz1351-mixed-new.R
// against R: a part of that experiment's comparison (test/fuzz1351-mixed-new.test.ts; the calls and the known
// differences test/helpers/fuzzMixedNew.ts), in a file of its own to stay under 40 s alone (1.35.1 P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedNew.js";

describe("confintGlmer's profiles on the covering array of seed 1351002 against R (fuzz1351-mixed-new, part glmer-profile-1351002)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(checkPart("glmer-profile-1351002")["confint.glmer"] ?? 0).toBeGreaterThan(0);
  }, 600_000);
});
