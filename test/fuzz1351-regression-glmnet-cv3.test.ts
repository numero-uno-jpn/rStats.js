// cv.glmnet on the covering arrays of experiments/fuzz1351-regression-glmnet.R against R, the cases of the array's
// seeds after the first: a part of that experiment's comparison (test/fuzz1351-regression-glmnet.test.ts; the calls and the
// known differences test/fuzz1351-regression-glmnet.shared.ts), in a file of its own to stay under 40 s (1.35.1 P3,
// p3r; the first seed's cases: -cv.test.ts).
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-regression-glmnet.shared.js";

describe("cv.glmnet on covering arrays against R (fuzz1351-regression-glmnet, part cv3: the seeds after the first)", () => {
  it("agrees with R except the known differences", () => {
    expect(checkPart("cv3")["cv.glmnet"] ?? 0).toBeGreaterThan(0);
  });
});
