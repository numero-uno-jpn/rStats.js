// A row alone in its factor level has leverage 1: its Cook's distance, rstandard, rstudent and dffits are NaN (D0893),
// also where the leverage comes out as 1 - 4e-15 by rounding (1.52.1, influence#2400000993).
import { expect, it } from "vitest";
import { lm, lmCooksDistance, lmHatvalues, lmInfluenceMeasures, lmRstandard, lmRstudent } from "../src/entries/tests.js";

it("leverage 1 in samples of every size", () => {
  for (let n = 8; n <= 400; n = Math.ceil(n * 1.2)) {
    const g = Array.from({ length: n }, (_, i) => (i === 0 ? "a" : i === 1 ? "b" : i % 3 === 0 ? "d" : "c"));
    const fit = lm("y ~ g", { g, y: g.map((_, i) => ((i * 7) % 5) + (i % 3)) });
    const im = lmInfluenceMeasures(fit);
    for (const i of [0, 1]) {
      expect(lmHatvalues(fit)[i], `n = ${n}`).toBe(1);
      for (const v of [lmCooksDistance(fit)[i], lmRstandard(fit)[i], lmRstudent(fit)[i], im.cookD[i], im.dffit[i]]) expect(v, `n = ${n}`).toBeNaN();
    }
    expect(lmCooksDistance(fit).slice(2).every(Number.isFinite)).toBe(true);
  }
});

it("a leverage close to 1 that is not 1 keeps its values", () => {
  // the far point does not lie on the line of the others: its deletion residual is not small
  const x = [1, 2, 3, 4, 5, 6, 3e7], y = [1.1, 1.8, 3.2, 3.9, 5.1, 5.8, 9];
  const fit = lm(x, y);
  expect(1 - lmHatvalues(fit)[6]!).toBeGreaterThan(0);
  expect(lmCooksDistance(fit)[6]).toBeGreaterThan(1);
});
