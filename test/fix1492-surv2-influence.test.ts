import { describe, expect, it } from "vitest";
import { lm, lmCovratio, lmDfbetas, lmDffits, lmInfluence, lmInfluenceMeasures, lmRstudent } from "../src/index.js";

const x = [1, 2, 3, 4, 10], y = [1.1, 1.9, 3.2, 3.9, 7];

describe("lm influence measures at a tiny response", () => {
  const a = lm(x, y);
  for (const s of [1e-161, 1e-162, 1e-200]) {
    it(`the measures without units do not change (y times ${s})`, () => {
      const b = lm(x, y.map((v) => v * s));
      lmDffits(a).forEach((v, i) => expect(lmDffits(b)[i]! / v).toBeCloseTo(1, 9));
      lmCovratio(a).forEach((v, i) => expect(lmCovratio(b)[i]! / v).toBeCloseTo(1, 9));
      lmRstudent(a).forEach((v, i) => expect(lmRstudent(b)[i]! / v).toBeCloseTo(1, 9));
      lmDfbetas(a).flat().forEach((v, i) => expect(lmDfbetas(b).flat()[i]! / v).toBeCloseTo(1, 9));
      lmInfluence(a).sigma.forEach((v, i) => expect(lmInfluence(b).sigma[i]! / s / v).toBeCloseTo(1, 9));
    });
  }
  it("flags no dfbetas where it is NaN", () => {
    // two rows, two coefficients: no residual degrees of freedom
    const m = lmInfluenceMeasures(lm([1, 2], [1, 3]));
    expect(m.isInfluential.dfbetas.flat()).toEqual([null, null, null, null]);
  });
});
