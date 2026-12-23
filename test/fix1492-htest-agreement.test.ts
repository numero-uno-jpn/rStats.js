// 1.49.2, review htest-5 H5-1, H5-4
import { describe, expect, it } from "vitest";
import { ICC } from "../src/htest/iccPsych.js";
import { mcreg } from "../src/htest/mcreg.js";

describe("ICC with missing ratings", () => {
  it("does not stop at a variance of 0 which is not the minimum", () => {
    const N = NaN;
    const x = [[42, 40, 42], [56, 54, 55], [33, 37, N], [49, 48, 49], [50, 52, 53], [56, 55, 56], [46, 48, 50], [59, 60, 63]];
    // REML of the dense-matrix criterion, computed independently (review htest-5): {65.98, 0.533, 1.864}
    const v = ICC(x).variances!;
    expect(v.subject).toBeCloseTo(65.98, 1);
    expect(v.rater).toBeCloseTo(0.533, 2);
    expect(v.residual).toBeCloseTo(1.864, 2);
  });
});

describe("mcreg jackknife", () => {
  it("warns where a leave-one-out fit is not defined", () => {
    const r = mcreg([1, 1, 1, 1, 2], [1, 2, 1.5, 1.2, 3], { methodReg: "Deming", methodCi: "jackknife" });
    expect(r.slope.se ?? NaN).toBeNaN();
    expect(r.warnings.join(" ")).toMatch(/jackknife/);
  });
});
