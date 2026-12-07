// The errors of rStats.js that the covering arrays of 1.35.1 P1 found (briefs/check-1.35.1/p1-done.ja.md), each as the
// smallest call that showed it; the cases themselves are compared with R in test/fuzz1351-tests-power.test.ts and
// test/fuzz1351-tests-toster.test.ts.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ciCoords, escalc, vcalc, gsdesignNormal, logTOST, numDEpi, powerCT, powerEpi, powerPaired2x2, powerStratify, rma, rmaGlmm, rmaMv, roc, ssizeStratify, wilcoxTest, wilcoxTOST } from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";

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
  it("wilcoxTest: two constant samples have no normal-approximation interval at any scale (R's error)", () => {
    // fuzz1351-tests-toster case 141 (experiments/check1351-toster-eqb1.R): times 1e-300 the samples shifted by the one
    // difference did not round back to ties, and the interval was the degenerate [-6e-300, -6e-300]; R: "lower < upper
    // is not fulfilled", at scale 1 "cannot compute confidence interval when all observations are tied"
    for (const s of [1, 1e-300]) {
      const x = Array<number>(8).fill(-4 * s);
      const y = Array<number>(8).fill(2 * s);
      expect(() => wilcoxTest(x, y, { confInt: true, exact: false, correct: true, confLevel: 0.8 })).toThrow("all observations are tied");
      expect(() => wilcoxTOST(x, y, { eqb: [-1, 0.5], mu: 0.5 })).toThrow("all observations are tied");
    }
  });
  it("powerPaired2x2: strict two-sided power uses the tsmethod's p-value (minlike, blaker)", () => {
    // experiments/check1351-pilot-paired1.R and -paired2.R (exact2x2 1.6.9, errbound 1e-10): minlike took the central
    // p-value and blaker the non-strict rule
    const o = { sigLevel: 0.01, strict: true, errbound: 1e-10 };
    expect(powerPaired2x2(0.14, 0.33, 25, { ...o, nullOddsRatio: 0.5, tsmethod: "minlike" }).power).toBeCloseTo(0.0047413884, 9);
    expect(powerPaired2x2(0.14, 0.33, 25, { ...o, nullOddsRatio: 2, tsmethod: "blaker" }).power).toBeCloseTo(0.486159759, 9);
    expect(powerPaired2x2(0.14, 0.33, 25, { ...o, nullOddsRatio: 1, tsmethod: "blaker" }).power).toBeCloseTo(0.0576719005, 9);
  });
  it("powerEpi with pilot data: X2 of about 1e300 or 1e8 + 1e-6, and a missing X2 left out of rho2 only (as R)", () => {
    const x1 = [0, 0, 1, 1, 0, 1, 0, 1];
    const x2 = [3, 12, 21, 17, 4, 29, 11, 8];
    const ff = [1, 0, 1, 1, 0, 1, 0, 0];
    const base = powerEpi({ x1, x2, failureFlag: ff }, 100, 2);
    expect(powerEpi({ x1, x2: x2.map((v) => v * 1e300), failureFlag: ff }, 100, 2).rho2).toBeCloseTo(base.rho2, 12);
    expect(numDEpi({ x1, x2: x2.map((v) => v * 1e-300) }, 0.8, 2).rho2).toBeCloseTo(base.rho2, 12);
    // 1e8 + x2 2^-20 is exact (the spacing of doubles at 1e8 is 2^-26)
    expect(powerEpi({ x1, x2: x2.map((v) => 1e8 + v * 2 ** -20), failureFlag: ff }, 100, 2).rho2).toBeCloseTo(base.rho2, 12);
    // a missing X2: rho2 of the other seven pairs, p and psi of all eight
    const na = powerEpi({ x1, x2: [NaN, ...x2.slice(1)], failureFlag: ff }, 100, 2);
    expect(na.p).toBe(0.5);
    expect(na.rho2).toBeCloseTo(numDEpi({ x1: x1.slice(1), x2: x2.slice(1) }, 0.8, 2).rho2, 14);
  });
  it("powerCT with pilot data: times equal up to rounding are one time (survival's timefix), as R's survfit", () => {
    const status = [1, 0, 1, 1, 1, 1, 1, 1];
    const group = ["C", "C", "C", "C", "E", "E", "E", "E"];
    const r = powerCT({ time: [1, 2, 3, 4, 1, 2, 3, 4].map((t) => 1e8 + t * 1e-3), status, group }, 100, 100, 0.7);
    expect(r.matEvent.length).toBe(2); // time 0 and the one merged time
  });
});

describe("1.35.1 P1 fixes (third part)", () => {
  const bcg = (JSON.parse(readFileSync(new URL("./fixtures/metafor135.json", import.meta.url), "utf8")) as { glmm2: { bcg: Record<string, number[]> } }).glmm2.bcg;
  const rr = escalc("RR", { ai: bcg.ai!, bi: bcg.bi!, ci: bcg.ci!, di: bcg.di! });
  it("metafor's level: a proportion or an alpha is the same level as the percentage (misc-options)", () => {
    const f95 = rma(rr.yi, rr.vi);
    for (const level of [0.95, 0.05]) {
      const f = rma(rr.yi, rr.vi, { level });
      expect(f["ci.lb"]).toEqual(f95["ci.lb"]);
      expect(f.level).toBe(95);
    }
  });
  it("intercept: false without moderators fits the intercept with metafor's warning (rma, rma.glmm, rma.mv)", () => {
    // experiments/check1351-meta-intercept1.R (dat.bcg): rma.uni beta -0.714532348365101, tau2 0.313243325980895;
    // rma.glmm OR EE beta -0.477255427907878
    const coerced = "Must either include an intercept and/or moderators in the model.\nCoerced an intercept into the model.";
    const f = rma(rr.yi, rr.vi, { intercept: false });
    expect(f.beta.rows[0]![0]).toBeCloseTo(-0.714532348365101, 9);
    expect(f.tau2).toBeCloseTo(0.313243325980895, 9);
    expect(f.warnings).toContain(coerced);
    const g = rmaGlmm({ measure: "OR", ai: bcg.ai!, bi: bcg.bi!, ci: bcg.ci!, di: bcg.di!, intercept: false, method: "EE" });
    expect(g.beta[0]).toBeCloseTo(-0.477255427907878, 7);
    expect(rmaMv(rr.yi, rr.vi, { intercept: false }).beta.length).toBe(1);
  });
  it("rmaMv: one number in dfs is used for every coefficient (as metafor)", () => {
    const x = rr.yi.map((_, i) => i);
    expect(rmaMv(rr.yi, rr.vi, { mods: x, dfs: [4] }).ddf).toEqual([4, 4]);
  });
  it("vcalc: a condition shared by two rows counts 1 / sqrt(w_i w_j) (V symmetric, as metafor)", () => {
    // fuzz1351-tests-metamv (seed 1351001, design grptime with subgroups and sizes): R's V[3][4] = V[4][3]
    const V = vcalc([0.0291, 0.0343, 0.1825, 0.0522, 0.0539], {
      cluster: [1, 1, 2, 2, 2], subgroup: [1, 2, 1, 2, 2], grp1: [2, 2, 3, 3, 3], grp2: [1, 1, 1, 1, 1],
      w1: [19, 30, 19, 26, 20], w2: [35, 12, 23, 40, 24], time1: [2, 3, 2, 3, 4], phi: 0.8,
    }).V;
    expect(V[3]![4]).toBeCloseTo(0.042354705569562737, 15);
    expect(V[4]![3]).toBeCloseTo(0.042354705569562744, 15);
  });
  it("rmaMv: metafor's count in the warning of the rows dropped, and one rho of a structure without it ignored", () => {
    const y = rr.yi.slice();
    y[2] = NaN;
    expect(rmaMv(y, rr.vi).warnings).toContain("1 row with NAs omitted from model fitting.");
    const g = rr.yi.map((_, i) => `s${i % 4}`), inner = rr.yi.map((_, i) => `i${i % 3}`);
    expect(rmaMv(rr.yi, rr.vi, { random: "~ inner | g", struct: "ID", rho: 0.5, data: { g, inner } }).rho).toEqual([]);
    expect(() => rmaMv(rr.yi, rr.vi, { random: "~ inner | g", struct: "ID", rho: 2, data: { g, inner } })).toThrow("Specified value(s) of rho must be in [-1,1].");
  });
  it("ciCoords: pROC's warning on a perfect curve", () => {
    setSeed(1);
    const r = ciCoords(roc({ controls: [1, 2, 3], cases: [4, 5, 6] }), [3.5], { bootN: 10 });
    expect(r.warnings).toContain("ci.coords() of a ROC curve with AUC == 1 is always a null interval and can be misleading.");
  });
});
