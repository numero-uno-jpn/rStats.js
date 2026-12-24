// lmer's minima where the variances of two terms with slopes are large, the correlations and standard deviations of three-column
// terms beside a covariate far from 0, and the error of a profile that needs an ML fit there is none of (review 9, M1 to M4; 1.49.2,
// R8). The expected values are from the reviewer's independent dense likelihood (experiments/fix1492/R8/log.md).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/entries/mixed.js";
import cases from "./fixtures/fix1492-r8-mixed.json" with { type: "json" };

type Data = Record<string, (number | string)[]>;

describe("lmer: (x | g) + (x | h) with large variances of both terms (M1)", () => {
  for (const c of cases.lmer) {
    it(`seed ${c.seed}, ${c.REML ? "REML" : "ML"}, n = ${c.data.y.length}`, () => {
      const f = lmer(c.formula, c.data as unknown as Data, { REML: c.REML, ...("weights" in c ? { weights: c.weights as number[] } : {}) });
      expect(f.REML ? f.REMLcrit! : f.deviance).toBeCloseTo(c.criterion, 4);
    });
  }
});
