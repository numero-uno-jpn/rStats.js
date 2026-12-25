// Mistakes found by the random comparison with R 4.6.2 (rstats-fuzz, 2026-12-25), fixed in 1.49.3: crr and predictArima.
import { describe, expect, it } from "vitest";
import { crr } from "../src/index.js";
import { arima, predictArima } from "../src/entries/timeseries.js";

describe("crr with an outlying covariate value of a subject outside the risk sets", () => {
  // (the first subject is censored before the first failure: it is in no risk set)
  const time = [1, 2, 3, 4, 5, 6];
  const status = [0, 1, 1, 0, 1, 1];
  const x = [1000, 1, 3, 2, 1, 2];
  const loglik = (beta: number, from: number): number =>
    crr(time.slice(from), status.slice(from), x.slice(from).map((v) => [v]), { init: [beta], maxiter: 0 }).loglik;
  // (from 0.71 on an error, "empty Fine-Gray risk set", before)
  it.each([0.5, 0.72, 0.8, 5])("has the likelihood of the data without the subject (beta %d)", (beta) => {
    expect(loglik(beta, 0)).toBeCloseTo(loglik(beta, 1), 12);
  });
});

describe("predictArima after CSS with an AR part that is not stationary", () => {
  const fit = arima([260, 180, 280, 340, 250, 300, 230], { order: [2, 0, 1], method: "CSS", includeMean: false });
  it("gives R's forecasts (NaN before)", () => {
    expect(fit.coef[0]! + fit.coef[1]!).toBeGreaterThan(1);
    const { pred, se } = predictArima(fit, 5);
    // (R's estimates differ in the sixth digit)
    [276.0582261850785, 260.1835107649445, 275.5604032800354, 275.37296163727615, 283.1453320475655].forEach((v, i) =>
      expect(Math.abs(pred[i]! - v)).toBeLessThan(2e-3));
    expect(Math.abs(se[0]! - 64.88384201559728)).toBeLessThan(2e-3);
  });
  it("gives standard errors where the starting variances would be negative (NaN before)", () => {
    const y = [100007.6, 100007.4, 100006.2, 100208.1, 100004.7, 100005.5, 100005.3, 100006.2, 100005.2, 100006.4, 100008.3, 100005.3, 100007.6, 100006.4, 100007.7, NaN, 100007.6, NaN, 100006.1, 100007.1, 100006.3, 100008.5, 100008.2, 100007.1, 100008.6, 100006.7, 100008.1, 100009.2, NaN, NaN, 100008.1, NaN, NaN, NaN, 100009.8, 100010.2, 100008.1, 100010.3, 100013.5, 100010.7, 100011.8, 100012.4, 100014.2, 100014.3, 100014.6, 100013.6, 100012, 100013, 100008.9, 100011.2];
    const { se } = predictArima(arima(y, { order: [2, 1, 2], method: "CSS" }), 4);
    // (R's are 84.9, 106.0, 141.7, 193.9, from a starting matrix that is no covariance: not a reference here)
    expect(se.every((v) => v > 0 && Number.isFinite(v))).toBe(true);
  });
});
