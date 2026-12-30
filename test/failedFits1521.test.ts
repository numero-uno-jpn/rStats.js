// Fits that ended in an error where R 4.6.2 has a result (1.52.1, found by fuzzing). The expected values are R's
// (experiments/failed-fits-1521).
import { expect, it } from "vitest";
import { glmNb, nls } from "../src/entries/regression.js";

it("nls: a start from which the longest steps lead nowhere (step factor, singular gradient)", () => {
  const x = [3.4, 4.2, 1.1, 1.7, 0.9, 4.5, 1.1, 2.9], y = [2.936, 1.957, 1.124, 0.3423, 0.7082, 2.176, 0.2718, 0.2927];
  const fit = nls("y ~ a / (1 + exp((b - x) / c))", { x, y }, { start: { a: 8, b: 7, c: 0.84 } });
  expect(fit.converged).toBe(true);
  expect(fit.sigma ** 2 * fit.dfResidual).toBeCloseTo(3.45983683, 7);
  expect(fit.coefficients.a).toBeCloseTo(3.26551, 4);
  // (with a maxiter below the default the first error stands)
  expect(() => nls("y ~ a / (1 + exp((b - x) / c))", { x, y }, { start: { a: 8, b: 7, c: 0.84 }, control: { maxiter: 50 } })).toThrow();
});

it("glmNb with the sqrt link: a fitted mean of 0", () => {
  const data = {
    x1: [120, 289, 240, 341, 343, 300, 201, 274, 248, 62, 321, 249, 243, 273, 241, 374, 331],
    g: ["placebo", "drug2", "drug", "placebo", "placebo", "drug", "drug2", "drug2", "drug3", "drug2", "drug2", "drug3", "drug3", "placebo", "drug3", "drug2", "placebo"],
    y: [4, 12, 2, 4, 5, 0, 4, 2, 1, 9, 2, 1, 0, 0, 3, 1, 1],
  };
  const fit = glmNb("y ~ x1 + g + g:x1", data, { link: "sqrt" });
  expect(fit.converged).toBe(true);
  expect(fit.twoLogLik).toBeCloseTo(-64.9163621, 6);
  expect(fit.theta).toBeCloseTo(4.377893, 5);
  expect(fit.fittedValues[5]).toBeLessThan(1e-6);
});
