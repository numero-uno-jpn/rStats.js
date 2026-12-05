// cv.glmnet on the covering arrays of experiments/fuzz1351-regression-glmnet.R against R: a part of that experiment's
// comparison (test/fuzz1351-regression-glmnet.test.ts; the calls and the known differences
// test/fuzz1351-regression-glmnet.shared.ts), in a file of its own to stay under the test timeout (1.35.1 P3, p3o):
// the cases of the array's first seed (the others: -cv3.test.ts, 1.35.1 P3, p3r).
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-regression-glmnet.shared.js";

describe("cv.glmnet on covering arrays against R (fuzz1351-regression-glmnet, part cv: the first seed)", () => {
  it("agrees with R except the known differences", () => {
    expect(checkPart("cv")["cv.glmnet"] ?? 0).toBeGreaterThan(0);
  });
});
