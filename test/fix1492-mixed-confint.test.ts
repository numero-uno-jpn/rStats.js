// Fault of review2 (models-mixed-2 F1): the profile limits of a fit with a correlation of +-1 were too narrow, the
// minimisation starting at atanh(+-(1 - 1e-12)), where the criterion is flat in the correlation. Expected: the limits
// the report checked against an explicit ML likelihood and by refits with the fixed effect in the offset.
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { confintLmer } from "../src/models/mixedConfint.js";

const y = [0.75, 2.22, 2.58, 2.48, 3.35, 0.8, -0.06, 4.18, 3.29, 2.67, 2.77, 1.74, 3.43, 5.46, 4.62, 2.77, 3.63, 3.29, 3.7, 1.13, 1.1, 0.39, 2.13, 0.74, 3.37, 6.31, 3.63, 4.6, 4.98, 5.74, 0.77, 1.73, 1.23, 0.84, 3.76, 1.77, 3.04, 2.1, 1.02, 2.81];
const x = y.map((_, i) => i % 5);
const g = y.map((_, i) => `g${Math.floor(i / 5)}`);

describe("confintLmer of a fit with correlation -1", () => {
  it("the limits are where the likelihood ratio reaches the quantile", () => {
    const fit = lmer("y ~ x + (x|g)", { y, x, g });
    const ci = confintLmer(fit);
    const at = (name: string) => [ci.lower[ci.names.indexOf(name)]!, ci.upper[ci.names.indexOf(name)]!];
    expect(at(".sig02")[1]).toBeCloseTo(0.5516, 3);
    expect(at(".sigma")[0]).toBeCloseTo(0.8412, 3);
    expect(at("x")[0]).toBeCloseTo(0.0543, 3);
    expect(at("x")[1]).toBeCloseTo(0.621, 3);
    // the deviance of the ML refit with x's coefficient at the limit is the ML deviance plus qchisq(0.95, 1)
    const ml = lmer("y ~ x + (x|g)", { y, x, g }, { REML: false });
    for (const b of at("x")) {
      const refit = lmer("y ~ 1 + (x|g)", { y, x, g }, { REML: false, offset: x.map((v) => b! * v) });
      expect(refit.deviance - ml.deviance).toBeCloseTo(3.841458820694124, 4);
    }
  }, 120000);
});
