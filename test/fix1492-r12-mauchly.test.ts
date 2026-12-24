import { expect, it } from "vitest";
import { mauchlyTest } from "../src/models/mauchly.js";

const subjects = [5.1, 0.3, 7.7, 2.2, 9.4], units = [1, 0.1, 3, 1 / 3, 1e-5];
it("mauchlyTest: contrasts constant over the subjects but for rounding are an error in every unit (p was 0, NaN or 0.89)", () => {
  for (const u of units) expect(() => mauchlyTest(subjects.map((a) => [0.3, 1.9, 2.4].map((b) => (a + b) * u)), { X: "~1" })).toThrow("constant within the groups");
});
it("mauchlyTest: a singular covariance matrix has W = 0 and p = 0 in every unit", () => {
  for (const u of units) {
    const additive = mauchlyTest(subjects.map((a) => [0.3, 1.9, 2.4].map((b) => (a + b) * u)));
    // (the third measurement is the mean of the others)
    const collinear = mauchlyTest(subjects.map((a, i) => [a * u, (0.7 * i * i + 0.1) * u, ((a + 0.7 * i * i + 0.1) / 2) * u]), { X: "~1" });
    expect([additive.statistic, additive.pValue, collinear.statistic, collinear.pValue]).toEqual([0, 0, 0, 0]);
  }
});
