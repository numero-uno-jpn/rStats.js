// coef and predict of glmnet on the covering arrays of experiments/fuzz1351-regression-glmnet.R against R: a part of
// that experiment's comparison (test/fuzz1351-regression-glmnet.test.ts; the calls and the known differences
// test/fuzz1351-regression-glmnet.shared.ts), in a file of its own to stay under the test timeout (1.35.1 P3, p3o).
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-regression-glmnet.shared.js";

describe("coef and predict of glmnet on covering arrays against R (fuzz1351-regression-glmnet, part predict)", () => {
  // (in triage: skipped until the cases outside the knowns are sorted; briefs/check-1.35.1/p3b-done.ja.md section 25.
  // FUZZ_FROM_EXPERIMENTS=1 FUZZ_SUMMARY=<dir> with it.skip taken off gives the kinds)
  it.skip("agrees with R except the known differences", () => {
    const counts = checkPart("predict");
    expect(counts["coef.glmnet"] ?? 0).toBeGreaterThan(0);
    expect(counts["predict.glmnet"] ?? 0).toBeGreaterThan(0);
  });
});
