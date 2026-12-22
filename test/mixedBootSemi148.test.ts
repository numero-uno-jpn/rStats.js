// lme4's bootMer(type = "semiparametric", use.u = TRUE) for lmer fits (1.48.0 B3, item 7; src/models/mixedBoot.ts)
// against lme4 2.0.6 (experiments/w148/b3/15-bootmer-semiparametric.R: R's values printed to 12 digits). The resampled
// responses are the fitted values plus residuals at R's sample(n, replace = TRUE) of the seed: R's to 1e-9 relative
// (lme4's fitted values are 1e-9 from the exact optimum's), the refits' fixed effects at lme4's accuracy (1e-6).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { glmer } from "../src/models/glmer.js";
import { bootMerLmer, bootMerGlmer } from "../src/models/mixedBoot.js";

const d = { y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2], x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"] };
const near = (got: readonly number[], want: readonly number[], tol: number): void => {
  expect(got).toHaveLength(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(tol * Math.abs(want[i]!)));
};
// (the refit's response: its fitted values plus its residuals)
const response = (m: { fitted: number[]; residuals: number[] }): number[] => m.fitted.map((v, k) => v + m.residuals[k]!);

describe("bootMerLmer type semiparametric", () => {
  const fit = lmer("y ~ x + (1 | g)", d);
  it("R's replicates for the same seed", () => {
    const b = bootMerLmer(fit, response, { nsim: 2, seed: 7, type: "semiparametric", useU: true });
    near(b.t[0]!, [10.1891373358, 10.1625, 9.38913733575, 12.3489203607, 12.6379809533, 12.3021182891, 7.87607963933, 7.6, 7.5375, 11.0358626642, 10.4218020716, 10.3593020716], 1e-9);
    near(b.t[1]!, [9.88701904667, 9.61093940734, 10.7266373358, 12.4271182891, 11.6896182891, 12.3379809533, 8.05107963933, 7.6, 8.32656059266, 10.6978817109, 10.6353817109, 11.5375], 1e-9);
    const f = bootMerLmer(fit, (m) => m.fixef, { nsim: 3, seed: 7, type: "semiparametric", useU: true });
    near(f.t.map((r) => r[0]!), [10.6205139693, 9.82758136566, 10.581030417], 1e-6);
    near(f.t.map((r) => r[1]!), [-0.232742787948, 0.233197524467, -0.0905552879479], 1e-5);
  });
  it("R's errors: use.u FALSE (the default) and glmer", () => {
    expect(() => bootMerLmer(fit, (m) => m.fixef, { nsim: 1, type: "semiparametric" })).toThrow("semiparametric bootstrapping with use.u=FALSE not yet implemented");
    expect(() => bootMerLmer(fit, (m) => m.fixef, { nsim: 1, type: "semiparametric", useU: true, reForm: null })).toThrow(RangeError);
    const g = glmer("k ~ x + (1 | g)", { ...d, k: [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1] }, { family: "binomial" });
    expect(() => bootMerGlmer(g, (m) => m.fixef, { nsim: 1, type: "semiparametric", useU: true })).toThrow(RangeError);
  });
  it("a weighted fit draws the Pearson residuals (D1573); a row of weight 0 is NaN", () => {
    const w = [1, 2, 0.5, 1, 2, 0.5, 1, 2, 0.5, 1, 2, 0];
    const fw = lmer("y ~ x + (1 | g)", { ...d, w }, { weights: "w" });
    // (the refit drops the NaN row: its response at the data's rows, NaN where it has none)
    const atRows = (m: { fitted: number[]; residuals: number[]; rows: number[] }): number[] => {
      const out = new Array<number>(12).fill(NaN);
      m.rows.forEach((r, k) => (out[r] = m.fitted[k]! + m.residuals[k]!));
      return out;
    };
    const b = bootMerLmer(fw, atRows, { nsim: 1, seed: 7, type: "semiparametric", useU: true });
    expect(b.failures).toBe(0);
    expect(b.t[0]![11]).toBeNaN();
    const pool = fw.residuals.flatMap((r, i) => (w[i]! > 0 ? [r * Math.sqrt(w[i]!)] : []));
    b.t[0]!.slice(0, 11).forEach((v, i) => {
      const e = (v - fw.fitted[i]!) * Math.sqrt(w[i]!);
      expect(pool.some((p) => Math.abs(p - e) < 1e-9)).toBe(true);
    });
  });
});
