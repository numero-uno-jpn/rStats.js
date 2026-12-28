// nls of self-starting models: the smallest of several minima of the sum of squares (D1717; experiments/multimodal-survey/nls.R)
import { describe, expect, it } from "vitest";
import { rnorm, setSeed } from "../src/index.js";
import { nls } from "../src/entries/regression.js";

describe("nls of self-starting models", () => {
  it("SSweibull, rising: stays at R's minimum where a smaller one (9.5403043) has pwr of the other sign", () => {
    const x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0], y = [2.9071, -0.9513, 5.8906, 8.1375, 10.0972, 11.1376, 11.979, 12.1963, 12.1516, 12.0809];
    const fit = nls("y ~ SSweibull(x, Asym, Drop, lrc, pwr)", { x, y });
    expect(fit.converged).toBe(true);
    expect(fit.deviance).toBeCloseTo(14.87963, 4);
    expect(fit.coefficients.pwr!).toBeGreaterThan(0);
  });
  it("SSbiexp: fits data where the default start led nowhere (an error; R's own start fails too)", () => {
    const y = [4.289, 2.5075, 1.9745, 1.4503, 1.2255, 0.933, 0.7427, 0.6825, 0.4558, 0.2511], x = y.map((_, i) => i + 1);
    const fit = nls("y ~ SSbiexp(x, A1, lrc1, A2, lrc2)", { x, y });
    expect(fit.converged).toBe(true);
    expect(fit.deviance).toBeCloseTo(0.0292865, 6);
    expect(fit.coefficients.lrc1!).toBeGreaterThan(fit.coefficients.lrc2!);
  });
  it("SSweibull, rising: keeps the sign of pwr, with which Asym is the far end", () => {
    // the minimum with pwr < 0 can be a little lower, but Asym is then the value at x = 0
    const x = Array.from({ length: 12 }, (_, k) => 0.5 + 0.8 * k);
    setSeed(5);
    for (let i = 0; i < 40; i++) {
      const e = rnorm(12), y = x.map((v, k) => 5 - 4 * Math.exp(-Math.exp(-3) * v ** 2.2) + 0.15 * e[k]!);
      expect(nls("y ~ SSweibull(x, Asym, Drop, lrc, pwr)", { x, y }).coefficients.pwr!).toBeGreaterThan(0);
    }
  });
});
