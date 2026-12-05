// glmnet on the covering arrays of experiments/fuzz1351-regression-glmnet.R against R, and the check of the split of
// that experiment's comparison over three test files to stay under the test timeout (1.35.1 P3, p3o): this one,
// -cv.test.ts (cv.glmnet) and -predict.test.ts (coef and predict). The calls and the known differences:
// test/fuzz1351-regression-glmnet.shared.ts.
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./fuzz1351-regression-glmnet.shared.js";

describe("glmnet on covering arrays against R (fuzz1351-regression-glmnet, part fit)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R except the known differences", () => {
    expect(checkPart("fit").glmnet ?? 0).toBeGreaterThan(0);
  });
});
