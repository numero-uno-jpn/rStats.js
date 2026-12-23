// 1.49.2, round 5 O9, O10
import { expect, it } from "vitest";
import { ksTest, lm, mean, pnorm, quantile, tTest } from "../src/index.js";

it("ksTest says that a function is given itself, not by its name (O9)", () => {
  expect(() => ksTest([1, 2, 3], "pnorm" as never)).toThrow("not its name");
});

it("options given as null are no options (O10)", () => {
  const x = [3.1, 4.2, 5.9, 1.3, 2.2], none = null as never;
  expect(quantile(x, [0.5], none)).toEqual(quantile(x, [0.5]));
  expect(mean(x, none)).toBe(mean(x));
  expect(pnorm(1, none)).toBe(pnorm(1));
  expect(tTest(x, [1, 2, 3], none)).toEqual(tTest(x, [1, 2, 3]));
  expect(lm("y ~ x", { x, y: [1, 3, 2, 5, 4] }, none).coefficients).toEqual(lm("y ~ x", { x, y: [1, 3, 2, 5, 4] }).coefficients);
});
