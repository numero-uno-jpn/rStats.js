// lmer's search over theta along rays of every size, the profiles of confintLmer where a standard deviation is 0, and the time of
// confintGlmer's profiles beside a covariate far from 0 (review 8, M1 to M3; 1.49.2, R3). The expected criteria are from an
// independent dense likelihood with its own search (experiments/fix1492/R3/dense.mjs).
import { describe, expect, it } from "vitest";
import { confintGlmer, confintLmer, glmer, lmer } from "../src/entries/mixed.js";
import cases from "./fixtures/fix1492-r3-mixed.json" with { type: "json" };
import { noteTime } from "./helpers/timing.js";

type Data = Record<string, (number | string)[]>;

describe("lmer: the lowest minimum at large variances (M1)", () => {
  for (const c of cases.lmer) {
    it(`${c.formula}, ${c.REML ? "REML" : "ML"}, n = ${c.data.y.length}`, () => {
      const data = c.data as unknown as Data;
      const options = { REML: c.REML, ...("weights" in c ? { weights: c.weights as number[] } : {}) };
      const f = lmer(c.formula, data, options);
      expect(f.REML ? f.REMLcrit! : f.deviance).toBeCloseTo(c.criterion, 4);
      // the same in the reverse order of the rows
      const back = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, [...v].reverse()]));
      const g = lmer(c.formula, back, { ...options, ...("weights" in c ? { weights: [...(c.weights as number[])].reverse() } : {}) });
      expect(g.logLik).toBeCloseTo(f.logLik, 5);
    });
  }
});

describe("confintLmer: a term of three columns (M2)", () => {
  const data = cases.confint as unknown as Data;
  const fit = lmer("y ~ x + z + (x + z | g)", data, { REML: false });
  const level = fit.deviance + 3.841458820694124;

  it("limits 0 and -1, 1 where the model without the effect is below the level", () => {
    const without = (term: string): number => lmer(`y ~ x + z + ${term}`, data, { REML: false }).deviance;
    expect(without("(0 + x + z | g)")).toBeLessThan(level);
    expect(without("(z | g)")).toBeLessThan(level);
    const c = confintLmer(fit, { parm: [1, 2, 4, 5, 6] });
    expect(c.lower).toEqual([0, 0, -1, -1, -1]);
    expect(c.upper.slice(2)).toEqual([1, 1, 1]);
    expect(c.warnings).toEqual([]);
  });

  it("a lower limit above 0 where it is not", () => {
    expect(lmer("y ~ x + z + (x | g)", data, { REML: false }).deviance).toBeGreaterThan(level);
    expect(confintLmer(fit, { parm: 3 }).lower[0]).toBeCloseTo(0.17293, 4);
  });
});

it("confintGlmer: a slope on x + 2000 has the limits of x, in as short a time (M3)", () => {
  const { formula, options, data } = cases.glmer as unknown as { formula: string; options: Parameters<typeof glmer>[2]; data: Data };
  const limits = [0, -2000].map((shift) => {
    const f = glmer(formula, { ...data, x: data.x!.map((v) => (v as number) + shift) }, options);
    const start = performance.now();
    const c = confintGlmer(f, { parm: 2 });
    return { lower: c.lower[0]!, upper: c.upper[0]!, time: performance.now() - start };
  });
  expect(limits[0]!.lower).toBe(0);
  expect(limits[0]!.upper).toBeCloseTo(0.517117, 5);
  expect(limits[1]!.upper).toBeCloseTo(0.517117, 5);
  // (39 s before, 1 s now)
  noteTime(limits[0]!.time, 12000);
}, 60000);

it("lmer: the error of an ML criterion without a minimum names REML where that has one", () => {
  const { y, x, g } = { y: [1.2, 3.1, 0.4, 2.2, 5.0, 4.1], x: [1, 2, 4, 3, 7, 5], g: ["a", "b", "c", "d", "e", "a"] };
  const d = { y, x, g };
  const text = (REML: boolean): string => {
    try {
      lmer("y ~ x + (1 | g)", d, { REML });
      return "";
    } catch (e) {
      return (e as Error).message;
    }
  };
  expect(text(true)).toBe("");
  expect(text(false)).toContain("decreases without bound");
  expect(text(false)).toContain("REML: true gives an estimate");
});
