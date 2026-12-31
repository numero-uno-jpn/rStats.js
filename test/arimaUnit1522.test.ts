// 1.52.2: arima of a series far from 0 without a mean, whose AR part comes near a unit root
import { describe, expect, it } from "vitest";
import { arima } from "../src/entries/timeseries.js";

describe("arima where the search goes over the edge of stationarity", () => {
  // arima#2000001874 of the random comparison: "non-finite finite-difference value [2]" until 1.52.1, but not of x * 2^20
  const x = [1000006.05, 1000005.32, 1000004.43, 1000004.76, 1000003.92, 1000003.34, 1000005.01, 1000006.25, 1000005.66, 1000005.89, 1000004.95, 1000005.34, 1000004.25, 1000004.67, 1000004.18, 1000005.56, 1000005.38, 1000006.1, 1000007.58, 1000006.16, 1000006.18, 1000007.47, 1000006.4, 1000006.02];
  it("gives a fit in any unit", () => {
    const options = { order: [2, 0, 1], includeMean: false, method: "ML" } as const;
    const fit = arima(x, options), other = arima(x.map((v) => v * 2 ** 20), options);
    expect(Number.isFinite(fit.loglik)).toBe(true);
    expect(fit.loglik).toBeCloseTo(other.loglik + x.length * 20 * Math.LN2, 5);
    expect(fit.coef[0]! + fit.coef[1]!).toBeCloseTo(1, 4);
    expect(fit.x[0]).toBe(x[0]);
  });
});
