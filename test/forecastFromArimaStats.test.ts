import { describe, expect, it } from "vitest";
import { arima, forecast, forecastFromArima } from "../src/entries/timeseries.js";

describe("forecastFromArima with stats arima fits", () => {
  const y = [112, 118, 121, 119, 125, 130, 128, 134, 137, 135, 141, 145, 143, 149, 152, 150, 156, 160, 158, 164, 167, 165, 171, 175];

  it("uses the stats fit directly and agrees with forecast()", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const direct = forecastFromArima(fit, { h: 3, level: [80, 95] });
    const dispatched = forecast(fit, { h: 3, level: [80, 95] });
    expect(direct.mean).toHaveLength(3);
    expect(direct.mean.every(Number.isFinite)).toBe(true);
    expect(direct.lower.flat().every(Number.isFinite)).toBe(true);
    expect(direct.upper.flat().every(Number.isFinite)).toBe(true);
    expect(direct.mean).toEqual(dispatched.mean);
    expect(direct.lower).toEqual(dispatched.lower);
    expect(direct.upper).toEqual(dispatched.upper);
    expect(direct.level).toEqual(dispatched.level);
    expect(direct.method).toBe(dispatched.method);
    expect(direct.warnings).toEqual(fit.warnings);
  });

  it("requires future regressors with the fitted column count and horizon", () => {
    const xreg = [y.map((_, i) => i + 1)];
    const fit = arima(y, { order: [1, 0, 0], xreg, xregNames: ["trend"] });
    expect(() => forecastFromArima(fit, { h: 3 })).toThrow(RangeError);
    expect(() => forecastFromArima(fit, { h: 3, xreg: [[1, 2]] })).toThrow(RangeError);
    expect(() => forecastFromArima(fit, { h: 3, xreg: [[1, 2, 3], [4, 5, 6]] })).toThrow(RangeError);
    const result = forecastFromArima(fit, { h: 3, xreg: [[25, 26, 27]] });
    expect(result.mean).toHaveLength(3);
    expect(result.mean.every(Number.isFinite)).toBe(true);
  });

  it("rejects malformed state-space dimensions instead of returning NaNs", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const malformed = { ...fit, model: { ...fit.model, P: [] } };
    expect(() => forecastFromArima(malformed, { h: 2 })).toThrow(TypeError);
  });

  it("does not mutate the fitted stats result", () => {
    const fit = arima(y, { order: [1, 0, 0] });
    const before = { x: fit.x.slice(), warnings: fit.warnings.slice(), sigma2: fit.sigma2 };
    forecastFromArima(fit, { h: 2 });
    expect(fit.x).toEqual(before.x);
    expect(fit.warnings).toEqual(before.warnings);
    expect(fit.sigma2).toBe(before.sigma2);
  });
});
