// 1.52.2: multinom on separated data with nearly collinear columns (x3 = x1 + x2 with x1 near 1e7) stopped short of the limit of the
// likelihood (multinom#2200029506 of the random comparison: a deviance of 54.62 for 54.01, that of the same model written with x2)
import { describe, expect, it } from "vitest";
import { multinom } from "../src/entries/regression.js";

describe("multinom with nearly collinear columns on separated data", () => {
  const x1 = [7300000,10500000,7100000,4600000,6100000,4500000,7700000,7800000,6700000,8200000,5500000,6700000,8100000,8100000,7200000,6000000,6800000,7500000,5500000,6500000,6500000,7800000,6400000,8300000,6600000,9300000,7900000,9100000,9300000,8800000,5100000,7600000,9900000,9000000,6500000,10300000];
  const x3 = [7300000.74,10500000.83,7100000.95,4600000.97,6100000.82,4500000.7,7700000.77,7800000.59,6700001.16,8200000.83,5500001.04,6700000.64,8100000.77,8100000.58,7200000.59,6000000.41,6800000.71,7500000.68,5500001.17,6500000.86,6500000.78,7800001.07,6400000.92,8300000.38,6600000.99,9300000.77,7900000.66,9100000.71,9300000.68,8800000.76,5100001.06,7600001,9900000.56,9000000.54,6500000.78,10300000.74];
  const d = { x1, x3, x2: x3.map((v, i) => v - x1[i]!), g: [..."ABAABBBADAADBCADADDDBBDDBAABDBDAABAA"], y: [..."BCBBADCDBDBDDCBBDBBBBDDCCBDCDCBBAADA"] };
  it("reaches the deviance of the same model without the collinearity, and warns", () => {
    const fit = multinom("y ~ x1 + x3 + g", d), same = multinom("y ~ x1 + x2 + g", d);
    expect(same.deviance).toBeCloseTo(54.00966, 5);
    expect(fit.deviance).toBeCloseTo(same.deviance, 5);
    expect(fit.converged).toBe(false);
    expect(fit.warnings.some((w) => w.includes("separated data"))).toBe(true);
  });
  // (multinom#3400003003p: coefficients of 5e15 that cancel gave a deviance of 26.0557, below the least there is, 26.289697353 by a
  // calculation with 50 digits)
  it("does not report a likelihood above the highest there is", () => {
    const e = {
      x1: [36.9, 36.2, 36, 36.5, 36.3, 36.9, 36.2, 36.6, 36.9, 37, 36.9, 36.9, 37.2, 36.3, 36.8, 37.2, 36.5, 37.3, 37.2, 36.1, 37, 38.2, 36.5, 37, 37.2],
      x2: [6.2, 5.1, 5.9, 8.7, 8.6, 7, 7.5, 5.8, 5.9, 8.9, 8.7, 5.9, 11.2, 6.6, 10.1, 9.1, 7.8, 6, 7.7, 8.6, 8, 10, 6.1, 7, 6.2],
      g: [..."BBCBAACBDBDCBCADBDCCABABA"], y: [..."DDDCDDBBCDCDBDBCDCDABCBBC"],
    };
    const fit = multinom("y ~ x1 + x2 + g + x1:g", e);
    expect(fit.deviance).toBeCloseTo(26.289697, 5);
    expect(Math.max(...fit.coefficients.flat().map(Math.abs))).toBeLessThan(1e6);
    expect(fit.warnings.some((w) => w.includes("separated data"))).toBe(true);
  });
});
