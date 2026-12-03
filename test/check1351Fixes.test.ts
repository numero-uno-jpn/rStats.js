// The errors of rStats.js that the covering arrays of 1.35.1 P1 found (briefs/check-1.35.1/p1-done.ja.md), each as the
// smallest call that showed it; the cases themselves are compared with R in test/fuzz1351-tests-power.test.ts and
// test/fuzz1351-tests-toster.test.ts.
import { describe, expect, it } from "vitest";
import { gsdesignNormal, logTOST, powerStratify, ssizeStratify, wilcoxTOST } from "../src/entries/tests.js";

describe("1.35.1 P1 fixes", () => {
  it("gsdesign: a two-sided futility bound above 0 stops the paths below it, also below 0 (as clinfun)", () => {
    // experiments/check1351-power-gsd2.R: with the bound on |z| the design of ifrac (0.2, 1) needed 158 subjects for a
    // power that clinfun's rule gives only 0.749; with the rule on z the size grows (R: 177.48)
    const d = gsdesignNormal([0.2, 1], 1.35, { sd: 3, r: 0.5, sigLevel: 0.1, deltaEb: 0.5, deltaFb: 0 });
    expect(d.sampleSize!).toBeGreaterThan(177);
    expect(d.sampleSize!).toBeLessThan(178);
    // a bound at or below 0 does not stop and is shown as -Inf (oracle/gsdesign.R's 1:4 / 4 case, which clinfun matches)
    expect(gsdesignNormal([0.25, 0.5, 0.75, 1], 0.25, { deltaFb: 0.5 }).futilityBoundary![0]).toBe(-Infinity);
  });
  it("powerStratify and ssizeStratify: a timeUnit whose fraction of events is negative is an error (R: NaN)", () => {
    expect(() => ssizeStratify(0.62, 0.59, [1], [0.41], 1.94, [1.846], { alpha: 0.01 })).toThrow(RangeError);
    expect(() => powerStratify(100, 0.59, [1], [0.41], 1.94, [1.846])).toThrow(RangeError);
  });
  it("logTOST: the MET note compares with the test of null, and paired constant data warn as R's cor()", () => {
    const x = [1.521, 1.859, 2.424, 2.246];
    const y = [1.496, 6.135, 4.824, 2.2];
    const met = "MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.";
    expect(logTOST(x, y, { hypothesis: "MET", varEqual: true, alpha: 0.01, null: 1.1, eqb: [0.9, 1.2] }).warnings).not.toContain(met);
    expect(logTOST([2.01, 2.01], [4.01, 2.01], { paired: true, hypothesis: "MET", alpha: 0.01, null: 0.9 }).warnings).toContain("the standard deviation is zero");
  });
  it("wilcoxTOST: the warnings of the location's interval are given (as TOSTER's wilcox.test)", () => {
    const r = wilcoxTOST([6, 8], undefined, { hypothesis: "MET", ses: "odds", alpha: 0.1, eqb: [-0.4, 0.6] });
    expect(r.warnings).toContain("requested conf.level not achievable");
  });
});
