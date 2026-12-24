// lmer's minima where the variances of two terms with slopes are large, the correlations and standard deviations of three-column
// terms beside a covariate far from 0, and the error of a profile that needs an ML fit there is none of (review 9, M1 to M4; 1.49.2,
// R8). The expected values are from the reviewer's independent dense likelihood (experiments/fix1492/R8/log.md).
import { describe, expect, it } from "vitest";
import { confintGlmer, confintLmer, glmer, lmer, lmerAnova } from "../src/entries/mixed.js";
import cases from "./fixtures/fix1492-r8-mixed.json" with { type: "json" };
import { noteTime } from "./helpers/timing.js";

type Data = Record<string, (number | string)[]>;

describe("lmer: (x | g) + (x | h) with large variances of both terms (M1)", () => {
  for (const c of cases.lmer) {
    it(`seed ${c.seed}, ${c.REML ? "REML" : "ML"}, n = ${c.data.y.length}`, () => {
      const f = lmer(c.formula, c.data as unknown as Data, { REML: c.REML, ...("weights" in c ? { weights: c.weights as number[] } : {}) });
      expect(f.REML ? f.REMLcrit! : f.deviance).toBeCloseTo(c.criterion, 4);
    });
  }
});

describe("profiles of three-column terms beside a covariate far from 0 (M2, M3)", () => {
  const formula = "y ~ x + z + (x + z | g)";
  const shifted = (d: Data, by: number): Data => ({ ...d, x: d.x!.map((v) => (v as number) + by) });

  for (const by of [0, 2000, 45000]) {
    it(`the correlation of the slopes at x + ${by}`, () => {
      const f = lmer(formula, shifted(cases.slopes.data, by), { REML: false });
      const c = confintLmer(f, { signames: false, parm: "cor_z.x|g" });
      expect(c.lower[0]).toBeCloseTo(cases.slopes.limits[0]!, 6);
      expect(c.upper[0]).toBeCloseTo(cases.slopes.limits[1]!, 6);
    }, 20000);
  }

  it("the correlation of an intercept and a slope, whose lowest minimum is away from the estimate's other effects", () => {
    const c = confintLmer(lmer(formula, cases.intercept.data as unknown as Data, { REML: false }), { signames: false, parm: "cor_z.(Intercept)|g" });
    expect(c.lower[0]).toBe(-1);
    expect(c.upper[0]).toBeCloseTo(cases.intercept.limits[1]!, 6);
  }, 20000);

  it("a correlation with the intercept far from the data: the same in either order of the columns", () => {
    const data = shifted(cases.slopes.data, 2000);
    const [a, b] = ["(x + z | g)", "(z + x | g)"].map((term) => confintLmer(lmer(`y ~ x + z + ${term}`, data, { REML: false }), { signames: false, parm: "cor_z.(Intercept)|g" }));
    expect(a!.lower[0]).toBeCloseTo(b!.lower[0]!, 7);
    expect(a!.upper[0]).toBeCloseTo(b!.upper[0]!, 7);
  }, 20000);

  it("confintGlmer beside a year, in the time that the centred year takes", () => {
    const f = glmer("b ~ year + z + (year + z | g)", cases.years as unknown as Data, { family: "binomial" });
    const start = performance.now();
    const c = confintGlmer(f, { signames: false, parm: "sd_year|g" });
    // (165 s before, 2 s now)
    noteTime(performance.now() - start, 25000);
    expect(c.lower[0]).toBe(0);
    // (the limit with the year less 2004.5, from the version before)
    expect(c.upper[0]).toBeCloseTo(1.0124936, 5);
  }, 60000);
});

it("a REML fit whose ML criterion has no minimum: the error does not advise REML (M4)", () => {
  const d = { y: [-2.11, 9.33, 2.6, 6.51], x: [0.96, 1.73, 0.14, 0.65], g: ["a", "b", "c", "c"] };
  const fit = lmer("y ~ x + (1 | g)", d);
  const text = (call: () => unknown): string => {
    try {
      call();
      return "";
    } catch (e) {
      return (e as Error).message;
    }
  };
  expect(text(() => lmer("y ~ x + (1 | g)", d, { REML: false }))).toContain("REML: true gives an estimate");
  for (const message of [text(() => confintLmer(fit)), text(() => lmerAnova([fit, lmer("y ~ 1 + (1 | g)", d)]))]) {
    expect(message).toContain("needs the fit by maximum likelihood, and there is none for these data");
    expect(message).toContain("decreases without bound");
    expect(message).not.toContain("REML: true");
  }
});
