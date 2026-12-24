// confintGlmer's profiles with nAGQ > 1 on the covering arrays of experiments/fuzz1351-mixed-new.R where R stops
// (rStats.js computes the whole profile only to see that it gives limits) against R: a part of that experiment's
// comparison (test/fuzz1351-mixed-new.test.ts; the calls and the known differences test/helpers/fuzzMixedNew.ts), in a
// file of its own (1.35.1 P3q; two long cases in files of their own since 1.49.2).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedNew.js";

describe("confintGlmer's profiles with nAGQ > 1 where R stops against R (fuzz1351-mixed-new, part heavy-agq-huge-x)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(checkPart("heavy-agq-huge-x")["confint.glmer"] ?? 0).toBeGreaterThan(0);
  }, 600_000);
});
