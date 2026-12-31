// Searches that ended on a lower maximum (1.52.1, found by fuzzing). The expected values are those of R 4.6.2 and metafor
// 5.2, confirmed by the likelihood written out (experiments/lower-maxima-1521).
import { expect, it } from "vitest";
import { rmaMv } from "../src/entries/tests.js";
import { arima } from "../src/entries/timeseries.js";

it("arima: a regressor whose first value is far from the others, which CSS leaves out", () => {
  const x = [3710, 36.4, 36.4, 37.4, 37.2, 37.5, 36.6, 36.9, 37.4, 37.1, 37.5, 36.4, 36.7, 36.9, 36.6, 37.2, 37.1, 37.6, 37.6, 37.4, 36.5, 36.7, 37.4, 37.6, 36.1, 37, 37.6, 37.3, 35.7, 36.9, 36.7, 36.7, 37.4, 36.9, 37.1, 36.8, 36.8, 37.1, 36.9, 36.5, 36.4, 36.8, 36.7, 35.3, 37.2, 37.2, 37.7, 36.8, 37.1];
  const y = [28, 23.9, 21.3, 22.3, 28.9, 24.2, 23.6, 22.5, 21.8, 25.7, 24, 26.6, 25.6, 21.9, 31.5, 26.1, 23.3, 24.5, 21.5, 30, 23.2, 26.2, 25.9, 28, 25.6, 28.6, 23.9, 29.4, 32, 22.7, 24.2, 25.6, 25.1, 26.9, 28.2, 19, 20.2, 24.9, 26.9, 2540, 23.7, 26.6, 24.5, 30.6, 26.3, 28.2, 22, 25.3, 30.3];
  const scaled = x.map((v) => v / 100);
  for (const [xreg, unit] of [[x, 1], [scaled, 100]] as const) {
    const fit = arima(y, { order: [1, 0, 0], xreg: [xreg] });
    expect(fit.loglik).toBeCloseTo(-357.316537017, 7);
    expect(fit.coef[0]).toBeCloseTo(-0.02135097, 6);
    expect(fit.coef[2]! / unit).toBeCloseTo(-0.0139627747, 8);
    expect(fit.warnings).toEqual([]);
  }
});

it("rmaMv: a maximum close to a correlation of 1, with a lower one at 1 (AR)", () => {
  const y = [3.91, 4.27, 5.64, 7.09, 5.67, 6.44, 4.68, 5.18, 5.43, 5.38, 6.06, 7.07, 4.44, 4.84, 3.9, 4.44, 5.97, 4.31, 6.01, 5.99, 5.98, 3.68, 4.97, 5.36];
  const v = [0.0419, 0.7642, 0.3405, 0.337, 0.3207, 0.7017, 0.08327, 0.148, 0.04998, 0.08999, 0.04636, 0.187, 0.08097, 0.2033, 0.1519, 0.07349, 0.4006, 0.0119, 0.04633, 0.2325, 0.05926, 0.2077, 0.07054, 0.7832];
  const f = ["s1", "s1", "s4", "s2", "s4", "s3", "s1", "s3", "s4", "s4", "s3", "s2", "s1", "s1", "s1", "s1", "s3", "s1", "s2", "s4", "s4", "s1", "s4", "s3"];
  const time = [1, 2, 1, 1, 2, 1, 3, 2, 3, 4, 3, 2, 4, 5, 6, 7, 4, 8, 3, 5, 6, 9, 7, 5];
  const fit = rmaMv(y, v, { random: "~ time | f", struct: "AR", data: { f, time }, method: "REML" });
  expect(fit["fit.stats"].REML!.ll).toBeCloseTo(-21.11298309, 7);
  expect(fit.beta[0]).toBeCloseTo(5.408592, 5);
  expect(fit.tau2[0]).toBeCloseTo(0.96033, 5);
  expect(fit.rho[0]).toBeCloseTo(0.965827, 5);
});

it("arima: a higher maximum from the start of method \"ML\" (CSS-ML ended 7.4 below it)", () => {
  // (the likelihood of the differences written out, experiments/lower-maxima-1521/arima-ml-start.R: -260.377965)
  const level = [0.17, 0.74, 0.62, 0.45, -0.26, 0.9, 0.42, -1.65, 0.19, 0.12, 0.49, 0.61, -0.13, 1.14, 2.73, 4.42, 4.78, 4.94, 4.26, 3.22, 1.86, 1.2, 1.74, 0.64, 0.17, 1.01, 10000.85, -0.25, 0.37, 0.14];
  expect(arima(level.map((v) => 1e6 + v), { order: [2, 1, 2] }).loglik).toBeCloseTo(-260.37796, 4);
  const y = [4.57, 5.7, 1.25, 5.48, 6.27, 5.49, 4.39, 5.65, 6.53, 5.44, 4.11, 5.16, 5.83, 4.31, 1.99, 5.45, 6.25, 6.26, 4.31, 6.05, 6.64, 5.9, 2.82, 7.14, 5.91, 5.73, 2.41, 6.97, 3.96, 5.28, 3.98, 5.09, 6.06, 3.08, 1.62, 5.12, 6.2, 2.04, 2.56, 5.93, 3.09, 4.78, 2.7, 5.93, 6.4, 5.44, 2.11, 7.4, 6.19, 4.07, 2.45, 3.56, 4.95, 2.81, 4.01, 4.45, 5.69, 3.79, 2.91, 5.77, 5.84, 5.54, 3.72, 6.55, 4.17, 6.28, 1.92, 7.1, 6.21, 5.47, 1.79, 5.51, 5.89, 3.79, 3.67, 4.28, 5.66, 4.64, 3.67, 6.65, 7.2];
  const model = { order: [2, 0, 2], seasonal: { order: [0, 0, 1], period: 4 } } as const;
  const fit = arima(y, model);
  expect(fit.loglik).toBeCloseTo(-126.173057, 5);
  expect(fit.loglik).toBeCloseTo(arima(y, { ...model, method: "ML" }).loglik, 6);
});
