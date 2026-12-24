// The fixes of 1.35.1 P3v (the tests area's group B: effect sizes and TOSTER's t tests), against R's values in
// experiments/check1351-p3v-fixes1.json (experiments/check1351-p3v-fixes1.R, x86_64 R by standard input; effectsize
// 1.0.3, TOSTER 0.8.6). See experiments/check1351-p3v-log.md.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { glmInfluence, lmInfluence } from "../src/models/influenceMeasures.js";
import { anova, cohensD, powerFree1wayTest, epiSsninfc, epiSssupc, etaSquared, hedgesG, lm, omegaSquared, tsumTOST } from "../src/entries/tests.js";
import { pnorm, qnorm } from "../src/entries/distributions.js";

describe("check1351 P3v fixes", () => {
  it("cohensD and hedgesG of constant samples give effectsize's infinite d and NA limits (the root search threw)", () => {
    // R: Inf, CI_low NA, CI_high NA (d_const_two); -Inf and NA for "less", NA and Inf for "greater"
    const two = cohensD([5, 5, 5], undefined, { mu: 4 });
    expect([two.value, two.ciLow, two.ciHigh]).toEqual([Infinity, NaN, NaN]);
    const less = cohensD([5, 5, 5], undefined, { mu: 4, alternative: "less" });
    expect([less.value, less.ciLow, less.ciHigh]).toEqual([Infinity, -Infinity, NaN]);
    const greater = cohensD([5, 5, 5], [3, 3, 3], { alternative: "greater" });
    expect([greater.value, greater.ciLow, greater.ciHigh]).toEqual([Infinity, NaN, Infinity]);
    const g = hedgesG([5, 5, 5, 5], [3, 3, 3, 3]);
    expect([g.value, g.ciLow, g.ciHigh]).toEqual([Infinity, NaN, NaN]);
  });

  it("etaSquared of a single-term table with generalized is named Eta2_generalized, as effectsize", () => {
    const d1 = { y: [2.1, 3.9, 6.2, 7.8, 10.1, 11.8, 4.4], g: ["a", "a", "b", "b", "c", "c", "a"] };
    for (const generalized of [true, ["g"]]) {
      const r = etaSquared(anova(lm("y ~ g", d1)), { generalized });
      expect(r.colNames).toEqual(["Eta2_generalized", "CI", "CI_low", "CI_high"]);
      // R: 0.922863697811054, [0.579745174980891, 1] (R's limit from optim, about 1e-8 off the root: D0126)
      expect(r.table[0]![0]).toBeCloseTo(0.922863697811054, 12);
      expect(r.table[0]![2]).toBeCloseTo(0.579745174980891, 7);
    }
  });

  it("the effect sizes of a fit carry summary.aov's warning, not summary.lm's and anova's", () => {
    // R: "essentially perfect fit for ‘1’: summary may be unreliable" (eta_fit_perfect; and effectsize's own warning on
    // the NA limit, NEW-Bes-3)
    expect(etaSquared(lm("y ~ x", { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 10] })).warnings).toEqual(["essentially perfect fit for ‘1’: summary may be unreliable"]);
    // a mean of 1e8: anova warns (anova_offset), effectsize does not (omega_fit_offset)
    const d3 = { y: [0.3, -0.1, 0.2, 1.1, 0.9, 1.3].map((v) => 1e8 + v), g: ["a", "a", "a", "b", "b", "b"] };
    const fit = lm("y ~ g", d3);
    expect(anova(fit).warnings).toEqual(["ANOVA F-tests on an essentially perfect fit are unreliable"]);
    const om = omegaSquared(fit);
    expect(om.warnings).toEqual([]);
    expect(om.table[0]![0]).toBeCloseTo(0.844720481323438, 6);
  });

  it("tsumTOST names its tests as TOSTER's tsum_TOST", () => {
    const eqb = 0.5;
    expect(tsumTOST({ m1: 1.5, sd1: 1, n1: 20 }, { eqb }).method).toBe("One-sample t-test");
    expect(tsumTOST({ m1: 1.5, sd1: 1, n1: 20, m2: 1, sd2: 1.2, n2: 15 }, { eqb, varEqual: true }).method).toBe("Two Sample t-test");
    expect(tsumTOST({ m1: 1.5, sd1: 1, n1: 20, m2: 1, sd2: 1.2, n2: 15 }, { eqb }).method).toBe("Welch Two Sample t-test");
    expect(tsumTOST({ m1: 1.5, sd1: 1, n1: 20, m2: 1, sd2: 1.2, n2: 20, r12: 0.4 }, { eqb, paired: true }).method).toBe("Paired t-test");
  });

  it("the epiR powers keep a given total n and take r times the rounded control group, as epiR", () => {
    // R (experiments/fuzz1351-tests-Bss.json, epi.sssupc(20, 21, sigma = 10, delta = 5, n = 20, r = 2, ...)): 20, 13, 7,
    // power 0.36529097549363854 (rStats.js gave 21, 14, 7 and 0.3593)
    const s = epiSssupc(20, 21, 10, 5, { n: 20, r: 2, sidedTest: 1 });
    expect([s.nTotal, s.nTreat, s.nControl]).toEqual([20, 13, 7]);
    // recorded difference (1.49.2, review htest-4 P3): D = -1 is below delta = 5, and epiR's 0.36529097549363854 is
    // mostly the rejection in the direction of inferiority; here Phi((D - delta) / se - z), se from r x 7 and 7
    expect(s.power).toBeCloseTo(pnorm(-6 / Math.sqrt(100 / 14 + 100 / 7) - (qnorm(0.95) as number)), 14);
    // epi.ssninfc(100, 90, sigma = 15, delta = 8, n = 20, r = 2): power 0.82829336720843605
    const f = epiSsninfc(100, 90, 15, 8, { n: 20, r: 2 });
    expect([f.nTotal, f.nTreat, f.nControl]).toEqual([20, 13, 7]);
    expect(f.power).toBeCloseTo(0.82829336720843605, 12);
    // a total too small for the allocation (R: a negative treatment group)
    expect(() => epiSssupc(20, 21, 10, 5, { n: 0.5, r: 1 })).toThrow("too small");
  });

  it("glmInfluence's sigma and weighted residuals have the response's units (a gaussian fit's scaled view)", () => {
    // R's lm.influence of a gaussian glm is lm's (the gaussian cases of experiments/fuzz1351-tests-Binf.json agree with
    // it now; rStats.js gave sigma 0.17017 for R's 1.36133, 2^-3 times, for a response of about 10)
    const data = { y: [9.1, 11.3, 10.2, 12.8, 8.7, 10.9, 13.4, 9.8], x1: [4.2, 5.1, 3.3, 6.8, 2.9, 5.5, 7.1, 4.4], x2: [1.2, 0.8, 2.3, 1.9, 1.1, 2.7, 1.5, 0.6] };
    const g = glmInfluence(glm("y ~ x1 + x2", data, { family: "gaussian" }));
    const l = lmInfluence(lm("y ~ x1 + x2", data));
    g.sigma.forEach((v, i) => expect(v).toBeCloseTo(l.sigma[i]!, 10));
    g.wtRes.forEach((v, i) => expect(v).toBeCloseTo(l.wtRes[i]!, 10));
  });

  it("powerFree1wayTest refuses a mu of another length and n, delta and power all given, as R", () => {
    // R (experiments/fuzz1351-tests-Bpf.json): "non-conformable arrays" for mu = c(0, 0.2) with one shift (rStats.js
    // used mu[0]); "exactly one of 'n', 'delta', 'power', and 'sig.level' must be NULL" (rStats.js ignored the power)
    expect(() => powerFree1wayTest(20, { delta: 0.5, mu: [0, 0.2] })).toThrow("'mu' must have one value or one per shift");
    expect(() => powerFree1wayTest(20, { delta: 0.5, power: 0.8 })).toThrow("exactly one of 'n', 'delta' and 'power' must be missing");
    expect(powerFree1wayTest(20, { delta: [0.5, 1], mu: [0, 0.2] }).mu).toEqual([0, 0.2]);
  });
});
