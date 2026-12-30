// Fits that ended in an error where R 4.6.2 has a result (1.52.1, found by fuzzing). The expected values are R's
// (experiments/failed-fits-1521).
import { expect, it } from "vitest";
import { geeglm, geeQIC, glmNb, nls } from "../src/entries/regression.js";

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

it("geeglm: steps that pass far beyond the solution (singular working information matrix)", () => {
  // geeglm#2400039855: a covariate value far from the others; geepack converges to this too
  const d = {
    x2: [0.91, 1, 0.82, 0.92, 0.8, 0.73, 0.82, 0.85, 0.66, 0.6, 0.32, 0.85, 0.72, 0.64, 0.75, 0.85, 0.74, 0.7, 0.81, 0.88, 0.88, 0.83, 0.69, 0.82, 1.25, 0.83, 0.71, 0.66, 0.61, 0.9, 0.98, 0.9, 0.97, 0.7, 0.72, 0.89, 0.57, 0.87, 0.69, 0.65, 1.09, 0.75, 0.74, 0.84, 1.05, 0.74, 0.81],
    g: "mid control control control mid high mid low low mid mid high control control control mid high mid high control control high control mid control control control mid high control mid control control control control high control high mid control high control high mid mid mid high".split(" "),
    x3: [-7.49, -6.3, -7.18, -9.28, -7.2, -6.369999999999999, -10.98, -6.050000000000001, -4.4399999999999995, -6.800000000000001, -5.58, -3.5500000000000003, -7.180000000000001, -5.0600000000000005, -7.65, -5.15, -10.86, -6.8999999999999995, -4.1899999999999995, -10005.12, -7.62, -9.17, -4.51, -9.68, -6.65, -7.369999999999999, -7.69, -6.4399999999999995, -4.39, -8.5, -5.619999999999999, -7.699999999999999, -4.83, -5.7, -6.38, -8.61, -9.23, -4.53, -6.01, -7.25, -8.51, -4.65, -5.06, -6.76, -9.45, -7.459999999999999, -6.99],
    id: Array.from({ length: 47 }, (_, i) => Math.floor(i / 5) + 1),
    y: [1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0],
  };
  const fit = geeglm("y ~ x2 + g + x3", d, { id: "id", family: "binomial", corstr: "ar1", epsilon: 1e-10, maxit: 200 });
  expect(fit.converged).toBe(true);
  [1.13946, -1.01544, -0.547928, -1.25706, -0.667539, -0.00018901].forEach((v, i) => expect(Math.abs(fit.coefficients[i]! / v - 1)).toBeLessThan(1e-5));
  [1.637, 1.941, 0.725, 0.4607, 0.6328, 5.338e-5].forEach((v, i) => expect(Math.abs(Math.sqrt(fit.covariance[i]![i]!) / v - 1)).toBeLessThan(5e-4));
  expect(fit.alpha[0]).toBeCloseTo(0.3047558, 6);
});

it("geeglm: the fit with independence, for QIC, has no solution, that with the correlation has", () => {
  // geeglm#2400027609: a group of one observation, a count of 0
  const d = {
    x1: [61.1, 64.5, 44, 45.6, 39.8, 38.3, 50.8, 40.6, 60.3, 32.5, 51.1, 62.2, 54.7, 49.5, 56.3, 54.9, 40.1, 50.7, 48.8, 37.2, 58.9, 51, 51.1, 60.7, 42.1, 58, 58.1, 44.8, 35.5, 43.5],
    g: ["drug", ...new Array<string>(4).fill("drug3"), ...new Array<string>(17).fill("drug2"), ...new Array<string>(8).fill("placebo")],
    id: Array.from({ length: 30 }, (_, i) => Math.floor(i / 5) + 1),
    y: [0, 3, 3, 2, 3, 2, 4, 5, 0, 1, 3, 4, 1, 1, 1, 4, 2, 4, 4, 2, 1, 4, 1, 1, 0, 1, 1, 0, 1, 3],
  };
  const fit = geeglm("y ~ x1 + g", d, { id: "id", family: "poisson", corstr: "exchangeable", epsilon: 1e-10, maxit: 200 });
  [-9.54166, -0.0106022, 10.9786, 11.066, 10.1078].forEach((v, i) => expect(Math.abs(fit.coefficients[i]! / v - 1)).toBeLessThan(1e-5));
  expect(fit.alpha[0]).toBeCloseTo(-0.1676746, 6);
  const qic = geeQIC(fit);
  expect(qic.QIC).toBeNaN();
  expect(qic.warnings.at(-1)).toMatch(/independence/);
});

it("geeglm: a constant response is still the error it was", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8], id: [1, 1, 2, 2, 3, 3, 4, 4], y: new Array<number>(8).fill(1) };
  expect(() => geeglm("y ~ x", d, { id: "id", family: "binomial", corstr: "exchangeable" })).toThrow(/singular/);
});
