// arima: the higher of several maxima of the likelihood (src/timeseries/arimaStarts.ts, experiments/arima-starts/log.ja.md).
// R's own likelihood at these estimates (every coefficient fixed) is the same to 1e-9 on 275 series (r-at.R there).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { arima, autoArima, forecastArima } from "../src/entries/timeseries.js";

const experimentLake = (): number[] => JSON.parse(readFileSync(new URL("./fixtures/arima.json", import.meta.url), "utf8")).lakehuron_111_drift.x.map(Number);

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

// regressors, missing values and more than 3 MA terms (experiments/multimodal-survey/more.ts; R's likelihood at the estimates of
// rStats.js is the same: experiments/arima-starts/more.R)
const MORE: { what: string; order: [number, number, number]; below: number; loglik: number; y: (number | null)[]; x?: number[] }[] = [
  {"what": "xreg", "order": [2, 0, 1], "below": -61.505, "loglik": -60.859, "y": [3.783, 4.768, 1.77, 2.933, 5.759, 4.903, 1.472, 3.199, -0.295, 0.555, 2.091, 3.373, 1.313, 3.925, 0.817, 3.506, 4.594, 2.635, 4.617, 3.421, 3.436, -0.263, 5.967, 2.333, 5.707, 2.72, 4.362, 2.852, 4.647, 0.458, -0.305, 7.049, 3.762, 3.329, 3.335, 1.969, 3.839, 1.495, 2.421, 1.551], "x": [0.1, 0.97, -0.38, 0.36, 1.29, 0.74, 0.3, -0.69, -1.31, -0.61, -1, -0.14, -1.48, -0.1, -0.64, 0.68, 1.26, 0.44, 0.61, -0.54, -0.18, -0.7, 0.66, -0.73, 0.01, 0.89, 0.19, -0.5, 0.08, -0.86, -1.44, 1.84, 1.19, 0.57, 0.5, 0.06, -0.4, -0.04, -0.52, 0.07]},
  {"what": "missing", "order": [2, 0, 1], "below": -59.195, "loglik": -58.749, "y": [1.072, null, -0.746, 5.489, 0.162, 3.252, 4.061, 3.301, 3.718, 2.5, 3.704, 3.435, 2.309, 1.705, 5.92, 0.832, 4.512, 1.14, 4.689, 2.143, 4.131, null, 3.927, 2.185, 3.086, 4.041, 1.248, 5.209, 0.822, 4.341, 2.123, null, 7.469, null, 7.654, -1.362, 6.686, -2.065, 5.412, -0.743]},
  {"what": "q4", "order": [1, 0, 4], "below": -56.042, "loglik": -52.427, "y": [2.671, 3.329, 2.603, 4.579, 2.77, 2.202, 2.395, 3.907, 3.84, 2.509, 3.951, 0.206, 3.831, 5.096, 2.094, 1.299, 2.793, 4.176, 3.571, 3.354, 1.284, 3.994, 3.436, 4.857, 3.051, 1.17, 2.845, 3.809, 3.94, 2.399, 2.146, 0.868, 6.273, 3.824, 0.043, 3.383, 3.828, 2.825, 1.493, 5.049]},
];

describe("arima with regressors, missing values or q > 3 and several maxima", () => {
  for (const { what, order, below, loglik, y, x } of MORE) {
    it(`${what} (${order.join()})`, () => {
      const fit = arima(y.map((v) => v ?? NaN), { order, ...(x ? { xreg: [x] } : {}) });
      expect(fit.loglik).toBeGreaterThan(loglik - 0.005);
      expect(fit.loglik).toBeGreaterThan(below + 0.25);
    });
  }
  it("LakeHuron, (1,1,1) with a drift: stationary about a line", () => {
    // R 4.6.2: -107.40 by default, -105.41 with coefficients 0.8029, -1.0000, -0.0200 from init = c(0.7, -0.98, -0.02)
    const c = experimentLake();
    const fit = arima(c, { order: [1, 1, 1], xreg: [c.map((_, i) => i + 1)] });
    expect(fit.loglik).toBeCloseTo(-105.41, 2);
    expect(fit.coef[0]).toBeCloseTo(0.8029, 3);
    expect(fit.coef[2]).toBeCloseTo(-0.02, 3);
  });
});
