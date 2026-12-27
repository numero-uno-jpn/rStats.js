// Faults found by the continuous comparison with R (experiments/fuzz-watch150/log.ja.md)
import { describe, expect, it } from "vitest";
import { lda } from "../src/multivariate/lda.js";
import { multinom } from "../src/models/multinom.js";
import { holtWinters } from "../src/timeseries/holtWinters.js";

const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v / b[i]! - 1), `${i}: ${v} ${b[i]}`).toBeLessThan(tol));
};

describe("found by the continuous comparison with R", () => {
  it("lda keeps a combination of variables down to R's edge, tol^2 (n - g) / (n - 1)", () => {
    const fit = lda("g ~ x1 + x2 + x3", {
      g: ["A", "B", "B", "C", "A", "A"], x1: [20000, 20000, 30000, 20000, 30000, 30000], x2: [129, 145, 143, 149, 149, 163],
      x3: [20129.41, 20145.52, 30143.18, 20149.59, 30147.88, 30164.01],
    });
    expect(fit.warnings).toEqual([]);
    close(fit.svd, [1.001161759667823, 0.2958540394166342], 1e-7); // 60 digits
  });

  it("multinom reaches the maximum with a far outlier and its square", () => {
    const x1 = [1000, 0.86, 1.01, 0.57, 0.56, 0.64, 0.83, 0.9, 0.77, 0.81, 1.02, 0.54, 0.92, 0.49, 0.63, 1.05, 0.5, 1.06, 0.52, 1.13, 0.52, 1.12, 0.91, 0.58, 1.05];
    const fit = multinom("y ~ x1 + I(x1^2)", { x1, y: [..."BACCCABAACBBBCCACBBBCBBAC"] });
    expect(fit.converged).toBe(true);
    expect(fit.warnings).toEqual([]);
    // 60 digits
    close(fit.coefficients.flat(), [16.896361, -46.928791, 30.893014, 20.09564, -50.854288, 30.728701], 5e-8);
    close(fit.se.flat(), [12.0062899, 31.6744017, 20.0189958, 11.9914856, 32.1010324, 20.4828419], 5e-9);
    expect(fit.deviance).toBeCloseTo(43.9871603371115, 5);
    fit.se.flat().forEach((v, i) => expect(Math.sqrt(fit.vcov[i]![i]!) / v).toBeCloseTo(1, 9));
  });

  it("holtWinters goes on where the search meets a level of 0", () => {
    const y = [1, 3, 10, 6, 6, 8, 10, 1, 1, 10, 5, 4, 6, 8, 4, 2, 10, 6, 3, 6, 10, 2, 2, 10, 6, 5, 9, 9, 1, 3, 10, 3, 6, 6, 10, 1, 2, 9, 5, 7, 4, 10, 1, 1, 10, 5, 8, 6, 10, 2];
    const fit = holtWinters(y, { frequency: 7, seasonal: "multiplicative" });
    expect(fit.SSE).toBeLessThan(70.469731); // R 70.469730401727
    close([fit.alpha as number, fit.beta as number, fit.gamma as number], [0.034023692, 0.187231025, 0.257867868], 2e-3);
  });
});
