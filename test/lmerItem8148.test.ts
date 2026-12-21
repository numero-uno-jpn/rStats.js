// lmer: two fixed-effect directions that cannot be estimated (the columns kept, lmerTest's df) and the unbounded ML
// criterion of 4 rows (1.48.0 B3, item 8; experiments/w148/b3/13-ml-four-rows.R, 14-rank-deficient.R against lme4
// 2.0.6 and lmerTest 3.2.1: their values printed to 10 digits, lme4's optimum 1e-6 to 1e-4 off, D0542).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { lmerSummary } from "../src/models/lmerTest.js";

const base = {"g": ["g1", "g1", "g1", "g1", "g1", "g2", "g2", "g2", "g2", "g2", "g3", "g3", "g3", "g3", "g3", "g4", "g4", "g4", "g4", "g4", "g5", "g5", "g5", "g5", "g5", "g6", "g6", "g6", "g6", "g6"], "a": [-0.74, -1.75, -0.48, 0.53, -0.19, -0.01, -1.79, -1.05, 0.44, 0.82, 1.6, 0.36, -0.93, 0.47, -0.13, -1.18, -0.23, 0.08, -0.61, 1.57, 1.85, 1.99, 1.35, 1.48, 0.21, -0.24, 1.72, 0.18, -1.53, -1.13], "b": [1.67, 0.5, 3.06, -0.36, 1.37, -1.06, -0.39, -0.93, -0.39, -0.26, -1.65, -0.57, 0.34, 2.44, 0.6, -1.76, -1.01, -0.87, 0.14, -0.27, -2.33, -1.97, 0.69, 1.43, 1.96, -0.48, 0.17, -0.08, 0.29, 0.97], "y": [-1.72, -1.55, -0.62, 1.74, -0.48, 1.39, -0.85, 0.36, 1.01, 0.99, 3.56, 1.44, -1.02, -0.16, 0.08, -2.29, -1.58, -1.22, -1.99, 0.4, 3.94, 3.65, 1.88, 0.43, 0.14, 1.13, 1.68, 0.22, -1.22, -0.44]};
const d = { ...base, c: base.a.map((v, i) => v + base.b[i]!), e: base.a.map((v) => 2 * v) };
const c1000 = d.c.map((v) => 1000 * v);
const near = (got: readonly number[], want: readonly number[], tol = 1e-4): void => {
  expect(got).toHaveLength(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(tol * Math.abs(want[i]!)));
};

describe("lmer with two non-estimable directions (experiments/w148/b3/14-rank-deficient.txt)", () => {
  // lme4 keeps the first columns in the pivoted QR's order (the outside reader's account, experiments/w148/c/answer-b.md B3,
  // holds); lmerTest's df are those of the kept coefficients (those of the model without the aliased columns)
  const cases: [string, string[], number[], number[]][] = [
    ["y ~ a + b + c + e + (1 | g)", ["(Intercept)", "a", "b"], [0.2311584898, 0.9881288279, -0.5305419], [4.926408132, 23.21290575, 22.91120425]],
    ["y ~ c + e + a + b + (1 | g)", ["(Intercept)", "c", "e"], [0.2311584898, -0.5305419, 0.7593353639], [4.92640813, 22.91120425, 23.03880001]],
    ["y ~ e + c + b + a + (1 | g)", ["(Intercept)", "e", "c"], [0.2311584898, 0.7593353639, -0.5305419], [4.926408128, 23.03880001, 22.91120425]],
    ["y ~ a + b + c1000 + e + (1 | g)", ["(Intercept)", "a", "b"], [0.2311584898, 0.9881288279, -0.5305419], [4.926408132, 23.21290575, 22.91120425]],
  ];
  for (const [formula, kept, fixef, df] of cases) {
    it(formula, () => {
      const fit = lmer(formula, { ...d, c1000 });
      expect(fit.fixefNames).toEqual(kept);
      expect(fit.messages).toEqual(["fixed-effect model matrix is rank deficient so dropping 2 columns / coefficients"]);
      near(fit.fixef, fixef);
      near(lmerSummary(fit).df!, df);
    });
  }
});

describe("lmer under ML on 4 rows fitted exactly by the fixed effects and the groups", () => {
  it("is the unbounded criterion's error (lme4 ends at theta 94953, sigma 6e-6, with convergence warnings)", () => {
    const d4 = { y: [1.2, 0.4, 2.9, 2.1], x1: [0, 1, 0, 1], x2: [0.3, 0.1, 0.9, 0.2], g: ["a", "a", "b", "b"] };
    expect(() => lmer("y ~ x1 + x2 + (1 | g)", d4, { REML: false })).toThrow("lmer: the criterion decreases without bound as theta grows");
    // REML: one residual degree of freedom, the criterion flat (D1551): a fit with its warning
    expect(lmer("y ~ x1 + x2 + (1 | g)", d4).warnings[0]).toMatch(/^REML with one residual degree of freedom/);
  });
});
