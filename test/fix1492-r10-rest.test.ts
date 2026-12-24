import { expect, it } from "vitest";
import { cor, cov } from "../src/descriptive/cov.js";
import { pf } from "../src/distributions/f.js";
import { pt } from "../src/distributions/t.js";
import { classIntervals } from "../src/multivariate/classIntervals.js";
import { loess, predictLoess } from "../src/smoothing/loess.js";

it("classIntervals, maximum: gaps equal in decimals are equal, in any unit", () => {
  const x = [1.1, 1.4, 1.6, 1.9, 2, 2.9, 3.2];
  const whole = classIntervals(x.map((v) => Math.round(v * 10)), 3, { style: "maximum" }).brks;
  classIntervals(x, 3, { style: "maximum" }).brks.forEach((b, i) => expect(b).toBeCloseTo(whole[i]! / 10, 12));
  expect(classIntervals(x, 3, { style: "maximum" }).brks).toHaveLength(whole.length);
});
it("a distribution's parameters as an object are an error, not another distribution", () => {
  expect(() => pt(-1, { df: 5 } as never)).toThrow(/must be a number or a vector/);
  expect(() => pf(1, { df1: 1, df2: 5 } as never, undefined as never)).toThrow(/must be a number or a vector/);
  expect(pt(-1, 5)).toBeCloseTo(0.1816087, 6);
});
it("predictLoess reads numeric strings as the fit does", () => {
  const d = { x: ["1", "2", "3", "4", "5", "6", "7", "8"], y: [1, 3, 2, 5, 4, 6, 8, 7] }, fit = loess("y ~ x", d as never);
  expect(predictLoess(fit, ["4", "", "5.5"] as never).fit).toEqual(predictLoess(fit, [4, NaN, 5.5]).fit);
});
it("cor and cov: a vector of booleans counts 1 and 0, strings and dates are an error", () => {
  const x = [1, 2, 4, 3, 6], b = [true, false, true, true, false];
  expect(cor(x, b as never)).toBe(cor(x, b.map(Number)));
  expect(cov(b as never, x)).toBe(cov(b.map(Number), x));
  expect(() => cor(x, x.map(String) as never)).toThrow(/'y' must be numeric/);
  expect(() => cor(x.map((v) => new Date(v)) as never, x)).toThrow(/'x' must be numeric/);
});
