import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";

// D1551 (1.48.0): with n − p = 1 the REML criterion profiled over sigma is the same for every theta, so theta, sigma and
// the fixed effects are not determined; lmer says so (lme4 warns "Hessian is numerically singular" on the same fit).
const NOT_DETERMINED = /^REML with one residual degree of freedom: /;

describe("lmer with one residual degree of freedom (D1551)", () => {
  const data = { y: [1.2, 0.4, 2.9, 2.1], x1: [0, 1, 0, 1], x2: [0.3, 0.1, 0.9, 0.2], g: ["a", "a", "b", "b"] };

  it("warns under REML, where the criterion is flat in theta", () => {
    const fit = lmer("y ~ x1 + x2 + (1 | g)", data);
    expect(fit.warnings.filter((w) => NOT_DETERMINED.test(w))).toHaveLength(1);
    expect(Number.isFinite(fit.REMLcrit)).toBe(true);
  });

  it("does not warn with more residual degrees of freedom", () => {
    const more = { y: [...data.y, 1.7, 0.8, 2.4, 3.3], x1: [...data.x1, 0, 1, 1, 0], x2: [...data.x2, 0.5, 0.7, 0.4, 0.6], g: [...data.g, "b", "a", "c", "c"] };
    expect(lmer("y ~ x1 + x2 + (1 | g)", more).warnings.some((w) => NOT_DETERMINED.test(w))).toBe(false);
  });
});
