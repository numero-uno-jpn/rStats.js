// S4 to S7 of experiments/review4/round2/survmixed.md. Expected values: the same model in another unit or at another
// origin of the covariate, the likelihood of a refit, or the definition.
import { describe, expect, it } from "vitest";
import { confintLmer, coxZph, coxph, lmer, setWarningHandler } from "../src/api-reference.js";

setWarningHandler(() => undefined);

describe("S4: lmer finds the lower of two minima in every unit of x", () => {
  // 12 rows, 4 fixed effects and 6 variance parameters. In units of x / 1000 the lower minimum was found, else 27.4314
  const d = {
    y: [2.4476, -0.408005, -0.853736, 1.74055, 2.66879, -2.13648, 0.876007, 0.779151, -0.0107011, -2.98389, -1.78307, -0.838166],
    x: [0.125, -0.3125, -0.4375, 0.4375, 0.0625, 0.125, 0.125, 0.25, 0.0625, -1.0625, -0.375, -0.25],
    z: [-0.969622, 0.952461, -0.081674, -0.03325, 2.07899, -0.413753, 0.716528, 0.970379, -0.583753, -0.516227, 0.154301, -0.190839],
    o: [-0.0528991, -1.20419, 0.164048, -0.422516, 0.451723, -1.16781, -0.0741407, -1.00753, 0.14928, -1.46335, -0.464541, 0.128684],
    g: ["g0", "g1", "g2", "g3", "g0", "g1", "g2", "g3", "g0", "g1", "g2", "g3"],
    h: ["h0", "h0", "h0", "h1", "h0", "h2", "h2", "h0", "h0", "h1", "h0", "h2"],
  };
  for (const unit of [1, 1000, 1e-3, 1.4]) {
    it(`x times ${unit}`, () => {
      const fit = lmer("y ~ offset(o) + x * z + (x | g) + (x | h)", { ...d, x: d.x.map((v) => v * unit) });
      // (the REML criterion moves with the unit of x and x:z)
      expect(fit.REMLcrit! - 4 * Math.log(unit)).toBeCloseTo(15.947594, 4);
    });
  }
});

describe("S5: confintLmer where a standard deviation goes to 0 along the profile", () => {
  it("the upper limit is where the deviance has risen by 3.8415", () => {
    const x = [1.625, 1.3125, 0.6875, 1.25, -0.9375, 0.5625, -1.1875, 0.5625, -1.1875, -2, 1.75, 1.6875, 0.75, 0.6875, -0.125, 0.3125, -2.25, 2.125, -1.6875, 2.1875, -2.6875, 0.25, -0.4375, 2.0625, 4.8125, 2.125, -0.4375, 1, 0.3125, -1.3125];
    const d = { y: [1.98443, 1.30423, 0.961079, 0.733842, 0.762674, 0.644552, 1.73916, 0.642885, 0.712983, 1.23902, 1.05293, 0.927466, 2.20275, 0.961327, 1.62106, 2.45951, 0.365303, 1.80142, 2.82676, 2.49843, 1.74197, 1.47066, 1.83472, 0.917766, 3.57598, 1.8355, 0.572028, 2.88376, 1.6778, 0.869091], x, g: x.map((_, i) => `g${i % 6}`) };
    const fit = lmer("y ~ x + (x | g)", d, { REML: false });
    const ci = confintLmer(fit, { method: "profile", parm: ["x"] });
    expect(ci.warnings).toEqual([]);
    for (const limit of [ci.lower[0]!, ci.upper[0]!]) {
      const held = lmer("y ~ 1 + offset(o) + (x | g)", { ...d, o: x.map((v) => v * limit) }, { REML: false });
      expect(held.deviance - fit.deviance).toBeCloseTo(3.841459, 5);
    }
    expect(ci.upper[0]!).toBeCloseTo(0.332899, 5);
  }, 120000);
});

describe("S6: coxph warns of separated data at every origin", () => {
  const d = {
    t: [1.83333, 0.166667, 0.333333, 1.16667, 0.333333, 1.66667, 0.166667, 1, 1.66667, 3, 0.166667, 1, 0.166667, 2, 0.333333, 0.333333, 0.333333, 1, 0.666667, 1.5, 0.166667, 0.833333, 1.5, 2.66667, 2, 2.5, 0.333333, 3.16667, 0.166667, 0.333333, 1.33333, 1.5, 1, 1.83333, 0.333333, 0.166667, 1.5, 1.33333, 5.16667, 0.166667],
    st: [0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0],
    f: ["c", "c", "b", "b", "a", "b", "b", "c", "a", "a", "b", "c", "c", "a", "c", "c", "b", "c", "b", "c", "a", "b", "c", "c", "c", "c", "c", "a", "c", "b", "a", "a", "c", "b", "a", "a", "b", "b", "c", "c"],
  };
  const x = [0.5, -0.5, 0, -0.5, 0, 1, 0, 0, 0.5, -0.5, 0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 0.5, -1, 0, 0, -0.5, 0, -0.5, 0, 0.5, -0.5, 0, 1, 1, 1, 0.5, -1, -0.5, 0, -0.5, -0.5, -0.5, 0];
  for (const origin of [0, 60, 2000, 45000]) {
    it(`x + ${origin}`, () => {
      // (level a of f has no event)
      const fit = coxph("Surv(t, st) ~ (x + I(x^2)) * f", { ...d, x: x.map((v) => v + origin) }, { ties: "breslow" });
      expect(fit.loglik[1]).toBeCloseTo(-53.83276, 3);
      expect(fit.warnings.join()).toMatch(/^Loglik converged before variable {2}[\d,]+ ; coefficient may be infinite\. $/);
    });
  }
});

describe("S7: coxZph with a transform constant at the events that count", () => {
  // the first event has one subject at risk: the Kaplan-Meier curve is 0 after it
  const d = {
    start: [0, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5],
    stop: [0.3, 2.1, 3.5, 1.9, 4.2, 5.1, 2.7, 3.9, 6, 4.8, 5.6, 7.2],
    event: [1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1],
    z: [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0],
  };
  const x = [0.5, 1.25, -0.75, 2, 0.125, -1.5, 1.75, 0.375, -0.25, 0.625, -2, 1.125];
  for (const origin of [0, 60, 2000, 45000]) {
    it(`x + ${origin}`, () => {
      for (const rhs of ["x", "x + z", "x + I(x^2)"]) {
        const fit = coxph(`Surv(start, stop, event) ~ ${rhs}`, { ...d, x: x.map((v) => v + origin) });
        expect(() => coxZph(fit)).toThrow("the transform is constant at the event times with different covariates at risk");
      }
      // R: experiments/fix1492/Q7/01-coxzph-km-truncation.txt
      const other = coxZph(coxph("Surv(start, stop, event) ~ x + z", { ...d, x: x.map((v) => v + origin) }), { transform: "identity" });
      [4.13780526887, 0.09581830502, 5.98083999131].forEach((v, i) => expect(other.chisq[i]!).toBeCloseTo(v, 7));
    });
  }
});
