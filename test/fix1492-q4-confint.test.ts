import { describe, expect, it } from "vitest";
import { confintGlmer, glmer } from "../src/entries/mixed.js";

// 1.49.2, G1: the profile intervals of glmer with a covariate far from 0 (experiments/fix1492/P8/log.md, Left)

const x = [1, 3, 0, 4, 2, 2, 0, 4, 1, 3, 3, 1, 4, 0, 2, 1, 4, 2, 0, 3, 2, 4, 1, 3, 0, 4, 0, 2, 3, 1, 0, 1, 2, 3, 4, 4, 3, 2, 1, 0];
const y = [2, 5, 1, 9, 2, 1, 0, 3, 2, 2, 7, 3, 12, 2, 4, 0, 1, 1, 1, 0, 3, 4, 1, 4, 2, 6, 1, 1, 3, 1, 0, 2, 2, 6, 8, 1, 2, 0, 1, 1];
const g = x.map((_, i) => `g${Math.floor(i / 5)}`);
/** The limits by row, those of the intercept left out (they are those of the linear predictor at x = 0) */
const limits = (formula: string, shift: number, parm: string[]) => {
  const r = confintGlmer(glmer(formula, { y, x: x.map((v) => v + shift), g }, { family: "poisson" }), { parm, signames: false });
  expect(r.warnings).toEqual([]);
  return r.lower.concat(r.upper);
};

describe("confintGlmer, profile, does not depend on the origin of a covariate (G1)", () => {
  for (const [formula, parm] of [["y ~ x + (x | g)", ["sd_x|g", "x"]], ["y ~ x + (1 | g)", ["sd_(Intercept)|g", "x"]], ["y ~ x + I(x^2) + (1 | g)", ["I(x^2)"]]] as const) it(formula, () => {
    const at = limits(formula, 0, [...parm]);
    expect(at).toHaveLength(2 * parm.length);
    for (const shift of [300, 2000]) limits(formula, shift, [...parm]).forEach((v, i) => expect(Math.abs(v - at[i]!)).toBeLessThan(1e-6 * Math.max(1, Math.abs(at[i]!))));
  }, 60000);
  it("the intercept at a covariate's value is that of the centred covariate", () => {
    // the intercept of y ~ x - 300 and that of y ~ x + 300 - 300: the same model in the same coordinates but for rounding
    const lower = limits("y ~ x + (1 | g)", 300, ["(Intercept)"]), twice = limits("y ~ I(x / 2) + (1 | g)", 300, ["(Intercept)"]);
    lower.forEach((v, i) => expect(Math.abs(v / twice[i]! - 1)).toBeLessThan(1e-6));
  }, 60000);
});
