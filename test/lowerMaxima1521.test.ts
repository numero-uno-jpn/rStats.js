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
