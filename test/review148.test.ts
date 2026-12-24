// 1.48.0's independent review (experiments/w148-log.md): the findings fixed before the release
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { bootMerLmer } from "../src/models/mixedBoot.js";
import { stlm } from "../src/entries/timeseries.js";
import { wilcoxTest } from "../src/index.js";

const d = { y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2], x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d"] };

describe("1.48.0's review", () => {
  it("F1: bootMerLmer refuses a misspelt type (R's match.arg)", () => {
    const fit = lmer("y ~ x + (1 | g)", d);
    expect(() => bootMerLmer(fit, (f) => f.fixef, { nsim: 2, seed: 1, type: "semi" as never })).toThrow(/'type' should be one of/);
  });
  it("F3: subset: undefined is the default", () => {
    expect(lmer("y ~ x + (1 | g)", d, { subset: undefined } as never).fixef).toEqual(lmer("y ~ x + (1 | g)", d).fixef);
  });
  it("F4: stlm's lower-case non-seasonal etsModel gives no warning", () => {
    const y = [160.1, 129.7, 84.8, 120.1, 160.1, 124.9, 84.8, 116.9, 169.7, 140.9, 89.7, 123.3, 187.3, 144.1, 92.9, 120.1, 176.1, 147.3, 89.7, 123.3];
    const lower = stlm(y, { frequency: 4, etsModel: "aan" });
    expect(lower.warnings ?? []).not.toContain("The ETS model must be non-seasonal, ignoring the specified seasonal component.");
  });
  it("S1: digitsRank rounds half to even, as R's signif (R: experiments/w148/p9/01-review-s1-s3.txt)", () => {
    const w = wilcoxTest([2.5, 3, 5.1, 8.2, 9.3], [1.1, 4.4, 2.2, 6.6, 7.7, 0.4], { digitsRank: 1, exact: false });
    expect(w.statistic).toBe(21);
    expect(Math.abs(w.pValue - 0.31309275413298598)).toBeLessThan(1e-12);
  });
  it("S2: the exact interval is the inverse of the test, whatever mu (1.49.2; R-devel r91121: [0.5, 5], 0.9545)", () => {
    const x = [-0.5, 1.5, 2, 3, 4, 6];
    for (const mu of [0, 0.5, 1]) expect(wilcoxTest(x, { mu, confInt: true, exact: true }).confInt).toEqual([-0.5, 6]);
    // (6 has p = 0.0625: R-devel's upper end 5 leaves it out)
    expect(wilcoxTest(x, { mu: 5.9, exact: true }).pValue).toBe(0.0625);
    const y = [0.5, 1, 1, 2.5, 3], [a, b] = [0, 0.5].map((mu) => wilcoxTest(x, y, { mu, confInt: true, exact: true }));
    expect([a!.confInt, a!.confLevel]).toEqual([b!.confInt, b!.confLevel]);
  });
});
