// arima: the higher of several maxima of the likelihood (src/timeseries/arimaStarts.ts, experiments/arima-starts/log.ja.md).
// R's own likelihood at these estimates (every coefficient fixed) is the same to 1e-9 on 275 series (r-at.R there).
import { describe, expect, it } from "vitest";
import { arima, autoArima, forecastArima } from "../src/entries/timeseries.js";

const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0,
  2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
const y = [-0.1842, -1.776, -0.4616, -1.2159, -1.3532, -1.035, -0.4849, 0.043, 0.1986, 0.0504, -0.5723, 0.5615, 1.8878, 1.0682, 1.4325, 0.8779, -0.4342, 1.9226, 1.5675, 0.9997, 1.5839, -0.0127, -2.1545, -0.4321, -0.4252, 1.2376, -0.714, -1.486, 1.3448, -1.0764, -1.099, 0.9748, 1.3527, -0.2029, -1.2095, 0.1287, -0.0996, -0.8515, 1.6749, 2.6626, 1.1007, -0.2055, -0.3606, -0.888, 0.011, 2.4612, 2.3984, -0.3694, 1.2907, 0.3595, -1.2957, 0.3571, 0.7009, 1.3324, 1.4104, -0.3876, 0.1261, -2.1278, -1.6208, -0.112, -1.7956, -0.5591, -0.7639, 0.4968, 0.1002, -0.9957, -0.2418, -0.8772, -1.0897, 1.1479, -1.762, -0.5267, -0.3625, -0.6428, -1.0102, -0.1769, -2.7144, -1.7867, 0.7663, 0.7665, 1.0483, 0.3963, -0.7213, 1.3938, 0.454, 0.1097, -0.675, 0.2878, -1.3931, -0.9378, 0.4284, 0.232, 0.3492, 1.5154, 1.554, -0.5561, -2.4798, -1.4677, 0.4025, 0.0455];

describe("arima with several maxima", () => {
  it("lh, MA(2) without a mean: the maximum on the unit circle", () => {
    // R 4.6.2: -68.65664 by default, -68.53367 from init = c(1.19, 0.99) with coefficients 1.192482, 0.9999934
    const fit = arima(lh, { order: [0, 0, 2], includeMean: false });
    expect(fit.loglik).toBeCloseTo(-68.53367, 4);
    expect(fit.coef[0]).toBeCloseTo(1.19248, 3);
  });
  it("an inner maximum of ARMA(2, 2)", () => {
    // the maximum beside the CSS estimates: -146.990
    const fit = arima(y, { order: [2, 0, 2] });
    expect(fit.loglik).toBeGreaterThan(-145.591);
    // a start given by the caller asks for the maximum beside it
    expect(arima(y, { order: [2, 0, 2], init: [0.9, -0.2, -1.2, 0.3, 0] }).loglik).toBeLessThanOrEqual(fit.loglik + 1e-6);
  });
  it("does not depend on the unit of the series", () => {
    const a = arima(y, { order: [2, 0, 2] }), b = arima(y.map((v) => v * 1024), { order: [2, 0, 2] });
    expect(b.loglik + y.length * Math.log(1024)).toBeCloseTo(a.loglik, 5);
  });
  it("autoArima keeps the maximum beside the start, as R", () => {
    const fit = autoArima(lh, { stepwise: false, approximation: false });
    expect(fit.trace.find((t) => t.order.join() === "0,0,2" && !t.constant)?.ic).toBeCloseTo(2 * 68.65664 + 6 + 24 / 44, 3);
    // and leaves arima's own search on
    expect(forecastArima(lh, { order: [0, 0, 2], includeMean: false }).loglik).toBeCloseTo(-68.53367, 4);
  });
});

// quarterly series of experiments/arima-starts/seasonal-again.ts: `below` is the maximum beside the start; R's likelihood at the
// estimates of rStats.js is the same (seasonal-r.R)
const SEASONAL: { order: [number, number, number]; seasonal: [number, number, number]; below: number; loglik: number; y: number[] }[] = [
  {"order": [1, 1, 1], "seasonal": [0, 0, 0], "below": -73.776, "loglik": -70.52, "y": [62.415, 69.183, 61.441, 63.384, 58.465, 69.581, 59.331, 63.073, 59.778, 71.267, 64.939, 62.465, 61.49, 82.361, 71.773, 78.75, 75.566, 80.494, 71.529, 74.758, 72.371, 82.272, 73.309, 78.842]},
  {"order": [1, 0, 1], "seasonal": [0, 0, 1], "below": -115.092, "loglik": -113.53, "y": [51.573, 68.93, 57.905, 55.803, 53.504, 68.628, 61.267, 55.887, 52.371, 68.3, 62.146, 57.263, 55.278, 68.721, 63.683, 56.211, 53.333, 67.105, 63.349, 57.996, 57.89, 68.883, 60.331, 54.651, 55.638, 69.598, 61.24, 58.627, 56.627, 71.751, 63.282, 58.169, 58.087, 69.147, 63.179, 59.616, 54.12, 71.334, 66.229, 56.845]}
];

describe("arima with a seasonal part or differencing and several maxima", () => {
  for (const { order, seasonal, below, loglik, y } of SEASONAL) {
    const options = { order, seasonal: { order: seasonal, period: 4 }, frequency: 4 };
    it(`(${order.join()})(${seasonal.join()})`, () => {
      const fit = arima(y, options);
      expect(fit.loglik).toBeGreaterThan(loglik - 0.005);
      expect(fit.loglik).toBeGreaterThan(below + 0.25);
      // its likelihood is that of the estimates given
      expect(arima(y, { ...options, method: "ML", fixed: fit.coef, transformPars: false }).loglik).toBeCloseTo(fit.loglik, 2);
    });
  }
});
