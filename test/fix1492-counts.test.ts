// 1.49.2 (review r3 F7): a number of steps that is negative, fractional, NaN, a string or an object is an error
// where it gave an empty result or another number of values.
import { describe, expect, it } from "vitest";
import { ar, arima, forecast, holtWinters, kalmanForecast, predictAr, predictArima, predictHoltWinters } from "../src/entries/timeseries.js";

const y = Array.from({ length: 48 }, (_, i) => 20 + 0.3 * i + 3 * Math.sin((2 * Math.PI * i) / 12) + ((i * 37) % 11) / 7);
const model = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
const bad: unknown[] = [-1, 1.5, NaN, { nAhead: 3 }, "3"];

describe("horizons that are not a number of steps", () => {
  const fit = arima(y, { order: [1, 0, 0] });
  const arFit = ar(y);
  const hw = holtWinters(y, { frequency: 12 });
  const calls: [string, (h: never) => unknown][] = [
    ["predictArima", (h) => predictArima(fit, h)],
    ["predictAr", (h) => predictAr(arFit, h)],
    ["predictHoltWinters", (h) => predictHoltWinters(hw, { nAhead: h })],
    ["kalmanForecast", (h) => kalmanForecast(h, model)],
  ];
  it.each(calls)("%s", (_, f) => {
    for (const v of bad) expect(() => f(v as never), String(v)).toThrow(/nAhead|n\.ahead/);
  });
  it("forecast of an ar fit", () => {
    for (const v of bad) expect(() => forecast(arFit, { h: v as number }), String(v)).toThrow(/nAhead|'h'/);
  });
  it("the values of a whole number are as before", () => {
    expect(predictArima(fit, 3).pred).toHaveLength(3);
    expect(kalmanForecast(0, model).pred).toEqual([]);
    expect(kalmanForecast(3, model).pred).toEqual([1.2, 1.2, 1.2]);
  });
});
