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
