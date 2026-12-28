// holtWinters: the lowest of several minima of the SSE (D1715; experiments/multimodal-survey/holtwinters.R: R's SSE at the same
// parameters is the same)
import { describe, expect, it } from "vitest";
import { holtWinters } from "../src/entries/timeseries.js";

// a random walk with a season of 4: the search from 0.3, 0.1, 0.1 stops at the SSE 109.25
const y = [71.214, 55.511, 54.754, 52.886, 60.609, 55.674, 56.241, 59.994, 69.045, 59.399, 52.732, 52.154];

describe("holtWinters with several minima", () => {
  it("finds the lower one, which is also that of its parameters given", () => {
    const fit = holtWinters(y, { frequency: 4 });
    expect(fit.SSE).toBeLessThan(71.75);
    const given = holtWinters(y, { frequency: 4, alpha: fit.alpha, beta: fit.beta, gamma: fit.gamma });
    expect(given.SSE).toBeCloseTo(fit.SSE, 9);
  });
  it("does not depend on the unit of the series", () => {
    const a = holtWinters(y, { frequency: 4 }), b = holtWinters(y.map((v) => v / 1024), { frequency: 4 });
    expect(b.SSE * 1024 ** 2).toBeCloseTo(a.SSE, 4);
  });
  it("keeps the parameters given and those left out", () => {
    const fit = holtWinters(y, { frequency: 4, beta: 0.2, gamma: false });
    expect([fit.beta, fit.gamma]).toEqual([0.2, false]);
  });
  it("leaves an exact fit as it is", () => {
    expect(holtWinters([1, 2, 3, 4, 5, 6, 7, 8], { gamma: false }).SSE).toBeLessThan(1e-20);
  });
});
