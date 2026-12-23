// 1.49.2, block M3: K8 (a seasonal fit ended in "non-finite value supplied by optim" at a level of some thousands) and
// K13 (forecastArima's sigma2 and intervals at a level far from 0). Oracles: R 4.6.2 for the airline model
// (experiments/fix1492/M3/k8.R), and for K13 the same series at its own origin, since a differenced model has none.
import { describe, expect, it } from "vitest";
import { arima, autoArima, forecast, forecastArima } from "../src/entries/timeseries.js";

const AIR = [102, 109, 113, 112, 110, 105, 102, 96, 90, 88, 89, 93, 103, 108, 112, 120, 118, 115, 110, 105, 99, 97, 100, 100, 108,
  110, 121, 126, 125, 120, 112, 106, 101, 98, 100, 106, 116, 117, 128, 136, 133, 123, 120, 113, 108, 101, 103, 108, 119, 126, 128,
  128, 131, 130, 119, 114, 107, 106, 111, 116, 122, 130, 133, 134, 136, 136, 129, 120, 117, 115, 114, 123];
const add = (k: number): number[] => AIR.map((v) => v + k);

describe("a seasonal arima next to the edge of invertibility (K8)", () => {
  // shift: R's ar-free ma1, sma1, log-likelihood, sigma2
  const R = {
    2000: [-0.551724262, -0.99937486, -152.960982112, 7.245330732],
    3000: [-0.552045476, -0.998815943, -152.959291103, 7.248897313],
    5000: [-0.552692335, -0.997797757, -152.956040812, 7.255337200],
  };
  for (const [k, [ma, sma, loglik, sigma2]] of Object.entries(R)) {
    it(`airline model of the series + ${k}`, () => {
      const f = arima(add(Number(k)), { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 12 });
      expect(f.coef[0]).toBeCloseTo(ma!, 4);
      expect(Math.abs(f.coef[1]! - sma!)).toBeLessThan(2e-3);
      expect(f.loglik).toBeCloseTo(loglik!, 4);
      expect(f.sigma2 / sigma2!).toBeCloseTo(1, 2);
    });
  }
});

describe("forecastArima of a differenced model does not depend on the level (K13)", () => {
  const cases: [string, Parameters<typeof forecastArima>[1], (number | null)[]][] = [
    ["(1,1,1)", { order: [1, 1, 1] }, AIR],
    ["(0,2,2)", { order: [0, 2, 2] }, AIR],
    ["(1,1,0) with drift", { order: [1, 1, 0], includeDrift: true }, AIR],
    ["(0,0,1)(0,1,1)12", { order: [0, 0, 1], seasonal: [0, 1, 1], frequency: 12 }, AIR],
    ["(0,1,1) with the first values missing", { order: [0, 1, 1] }, [null, null, ...AIR.slice(2)]],
  ];
  for (const [name, options, series] of cases) {
    it(name, () => {
      const shift = (k: number): number[] => series.map((v) => (v === null ? NaN : v + k));
      const at = forecastArima(shift(0), options);
      for (const k of [6000, 45000, 2460000]) {
        const f = forecastArima(shift(k), options);
        expect(f.sigma2 / at.sigma2).toBeCloseTo(1, 2);
        const [p, q] = [forecast(f, { h: 3 }), forecast(at, { h: 3 })];
        p.mean.forEach((v, i) => expect(Math.abs(v - k - q.mean[i]!)).toBeLessThan(0.05));
        p.upper.forEach((row, i) => expect((row[1]! - p.mean[i]!) / (q.upper[i]![1]! - q.mean[i]!)).toBeCloseTo(1, 2));
      }
    });
  }
  it("autoArima", () => {
    const at = autoArima(AIR, { frequency: 12 });
    for (const k of [5000, 45000]) expect(autoArima(add(k), { frequency: 12 }).sigma2 / at.sigma2).toBeCloseTo(1, 1);
  });
});
