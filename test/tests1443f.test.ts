// The equivalence, method comparison and agreement fixes of 1.44.3, sixth part (Y1-Y7 of
// experiments/review1443-tests6.md) against R 4.6.2 (psych, polycor, TOSTER): experiments/review1443-tests6-fix1.R with
// its output (.txt).
import { describe, expect, it } from "vitest";
import {
  binomDiffEquivalenceTest, blandAltman, blandAltmanRegression, blandAltmanRepeated, cronbachAlpha, icc, ICC,
  kappamFleiss, logTOST, mcreg, polychor, polyserial, tost, tTOST, wilcoxTOST,
} from "../src/entries/tests.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const nul = null as any;
const NO_VARIANCE = "Item =  had no variance and was deleted but still is counted in the score";

describe("1.44.3 Y1 cronbachAlpha with a constant item", () => {
  it("Y1 the constant item is deleted before every quantity (psych: 0.9189, 0.9424, 0.8910, 0.8910)", () => {
    const r = cronbachAlpha([[1, 2, 3], [2, 2, 4], [3, 2, 4], [4, 2, 5], [2, 2, 3]]);
    expect(r.rawAlpha).toBeCloseTo(0.9189189, 6);
    expect(r.stdAlpha).toBeCloseTo(0.9423821, 6);
    expect(r.G6).toBeCloseTo(0.8910421, 6);
    expect(r.averageR).toBeCloseTo(0.8910421, 6);
    // two items remain: alpha of one item is not defined (Y7; psych 1.2143, 0.6538)
    expect(r.alphaDrop).toEqual([NaN, NaN]);
    expect(r.warnings).toEqual([NO_VARIANCE]);
  });
  it("Y1 alphaDrop has the remaining items only (psych: 0.7407, 0.9302, 0.9189)", () => {
    const x = [1, 2, 3, 4, 2].map((v, i) => [v, 2, [3, 4, 4, 5, 3][i]!, [2, 2, 4, 4, 3][i]!]);
    const r = cronbachAlpha(x);
    expect(r.rawAlpha).toBeCloseTo(0.9155844, 6);
    expect(r.stdAlpha).toBeCloseTo(0.9179601, 6);
    expect(r.G6).toBeCloseTo(0.9809145, 6);
    expect(r.averageR).toBeCloseTo(0.7885715, 6);
    expect(r.alphaDrop.length).toBe(3);
    [0.7407407, 0.9302326, 0.9189189].forEach((v, i) => expect(r.alphaDrop[i]).toBeCloseTo(v, 6));
  });
  it("Y1 fewer than two items with variance is an error (psych stops too)", () => {
    expect(() => cronbachAlpha([[1, 2, 5], [2, 2, 5], [3, 2, 5], [4, 2, 5], [2, 2, 5]])).toThrow(/two items that are not constant/);
    expect(() => cronbachAlpha([[2, 5], [2, 5], [2, 5]])).toThrow(/two items that are not constant/);
  });
});

describe("1.44.3 Y7 cronbachAlpha's alphaDrop with two items", () => {
  it("Y7 alpha of the one item left is NaN (psych 0.8333, 0.9615: cov/var, not alpha; D1469)", () => {
    const r = cronbachAlpha([[1, 2], [2, 3], [3, 3], [4, 5], [2, 2]]);
    expect(r.rawAlpha).toBeCloseTo(0.9433962, 6);
    expect(r.alphaDrop).toEqual([NaN, NaN]);
  });
});

describe("1.44.3 Y2 polyserial with a constant or infinite x", () => {
  const x = [0.3, 1.2, -0.5, 2.2, 0.8, 1.9, -1.1, 0.1, 1.4, 0.6];
  const y = [1, 2, 1, 3, 2, 3, 1, 1, 2, 2];
  it("Y2 a constant x is an error (polycor: the standard deviation is zero, then an error)", () => {
    for (const o of [{}, { ML: true }, { stdErr: true }]) {
      expect(() => polyserial(x.map(() => 1), y, o)).toThrow(/standard deviation of 'x' is zero/);
    }
  });
  it("Y2 an infinite x is an error (polycor: missing value where TRUE/FALSE needed)", () => {
    expect(() => polyserial(x.map((v, i) => (i === 3 ? Infinity : v)), y)).toThrow(/infinite/);
    expect(() => polyserial(x.map((v, i) => (i === 3 ? -Infinity : v)), y, { stdErr: true })).toThrow(/infinite/);
    // a missing x is still dropped
    expect(Number.isFinite(polyserial(x.map((v, i) => (i === 3 ? NaN : v)), y).rho)).toBe(true);
  });
});

describe("1.44.3 Y3 paired tTOST with a constant sample", () => {
  const x = [1.1, 1.3, 1.2, 0.9, 1.5, 1.4, 1.0];
  const y = [1, 1, 1, 1, 1, 1, 1];
  it("Y3 the repeated-measures correction is an error naming the cause (TOSTER stops)", () => {
    expect(() => tTOST(x, y, { paired: true, eqb: 0.5, rmCorrection: true })).toThrow(/correlation of the pairs is undefined/);
    expect(() => tTOST(x, y, { paired: true, eqb: 0.5, rmCorrection: true, eqboundType: "SMD" })).toThrow(/correlation of the pairs is undefined/);
  });
  it("Y3 the warning of TOSTER (cor's) and one where the SMD's SE and interval are NaN", () => {
    const r = tTOST(x, y, { paired: true, eqb: 0.5, smdCi: "goulet" });
    // TOSTER's TOST rows (its SMD row is NA)
    expect(r.tTest.pValue).toBeCloseTo(0.04982526, 7);
    expect(r.lower.pValue).toBeCloseTo(6.916143e-05, 9);
    expect(r.upper.pValue).toBeCloseTo(5.20086e-03, 8);
    expect(r.smd.se).toBeNaN();
    expect(r.warnings[0]).toBe("the standard deviation is zero");
    expect(r.warnings.some((w) => /standard error and interval of the standardised difference are NaN/.test(w))).toBe(true);
    // the default interval (nct) is finite: only the first warning
    expect(tTOST(x, y, { paired: true, eqb: 0.5 }).warnings).toEqual(["the standard deviation is zero"]);
    expect(tTOST(y, x, { paired: true, eqb: 0.5 }).warnings).toEqual(["the standard deviation is zero"]);
    // logTOST has the warning once
    expect(logTOST(x, y, { paired: true }).warnings.filter((w) => w === "the standard deviation is zero").length).toBe(1);
  });
});

describe("1.44.3 Y4 options given as null", () => {
  const x = [1.1, 1.3, 1.2, 0.9, 1.5, 1.4, 1.0, 1.6];
  const y = [1.0, 1.2, 1.25, 1.0, 1.3, 1.35, 1.1, 1.5];
  const m = [[1, 2], [3, 3], [4, 6], [2, 2]];
  it("Y4 null numbers are missing values, null logicals and strings errors, not the defaults", () => {
    expect(() => kappamFleiss([[1, 2], [2, 2], [1, 1]], { exact: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => icc(m, { r0: nul })).toThrow(/'r0'/);
    expect(() => icc(m, { confLevel: nul })).toThrow(/conf.level/);
    expect(() => ICC(m, { confLevel: nul })).toThrow(/conf.level/);
    expect(() => ICC(m, { lmer: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    for (const f of [blandAltman, blandAltmanRegression]) {
      expect(() => f(x, y, { two: nul })).toThrow(/'two'/);
      expect(() => f(x, y, { mode: nul })).toThrow(/'mode'/);
    }
    expect(() => blandAltman(x, y, { confLevel: nul })).toThrow(/confLevel/);
    const subj = [1, 1, 2, 2, 3, 3, 4, 4];
    expect(() => blandAltmanRepeated(x, y, subj, { two: nul })).toThrow(/'two'/);
    expect(() => blandAltmanRepeated(x, y, subj, { confLevel: nul })).toThrow(/confLevel/);
    expect(() => mcreg(x, y, { methodCi: nul })).toThrow(/'methodCi' is null/);
    for (const k of ["confLevel", "errorRatio", "nsamples", "nnested", "iterMax", "threshold", "nBins"]) {
      expect(() => mcreg(x, y, { methodReg: "Deming", [k]: nul })).toThrow(new RegExp(`'${k}'`));
    }
    expect(() => tost(x, y, { epsilon: nul })).toThrow(/'epsilon'/);
    expect(() => tost(x, y, { confLevel: nul })).toThrow(/conf.level/);
    expect(() => tost(x, y, { paired: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => tost(x, y, { varEqual: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => binomDiffEquivalenceTest(5, 10, 6, 10, { margin: 0.2, alpha: nul })).toThrow(/'alpha'/);
    for (const f of [tTOST, logTOST, wilcoxTOST]) {
      expect(() => f(x, y, { eqb: 1.2, alpha: nul })).toThrow(/'alpha'/);
    }
    expect(() => tTOST(x, y, { eqb: 0.2, mu: nul })).toThrow(/'mu'/);
    expect(() => wilcoxTOST(x, y, { eqb: 0.2, mu: nul })).toThrow(/'mu'/);
    expect(() => wilcoxTOST(x, y, { eqb: 0.2, paired: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => logTOST(x, y, { null: nul })).toThrow(/'null'/);
    expect(() => logTOST(x, y, { paired: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => polychor([[3, 2], [1, 4]], { ML: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => polychor([1, 2, 2, 1, 2], [1, 1, 2, 2, 2], { stdErr: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => polyserial(x, [1, 1, 2, 2, 1, 2, 1, 2], { ML: nul })).toThrow(/missing value where TRUE\/FALSE needed/);
    // undefined is still the default
    const und = undefined as any; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(tost(x, y, { epsilon: und, paired: und }).epsilon).toBe(1);
    expect(blandAltman(x, y, { two: und }).two).toBe(1.96);
  });
});

describe("1.44.3 Y5 logTOST with an abbreviated hypothesis", () => {
  it("Y5 hypothesis \"ME\" is MET with its note (TOSTER prints it; lower p 0.7736, upper p 0.6483)", () => {
    const x = [1.1, 1.3, 1.2, 0.9, 1.5, 1.4, 1.0];
    const y = [1.0, 1.2, 1.25, 1.0, 1.3, 1.35, 1.1];
    const r = logTOST(x, y, { hypothesis: "ME", eqb: 1.05 });
    expect(r.hypothesis).toBe("MET");
    expect(r.lower.pValue).toBeCloseTo(0.7735914, 6);
    expect(r.upper.pValue).toBeCloseTo(0.6482532, 6);
    expect(r.warnings).toContain("MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.");
  });
});

describe("1.44.3 Y6 polychor's table form with the options as the third argument", () => {
  it("Y6 the third argument is used (polycor ML 0.8565562), not ignored", () => {
    const tab = [[3, 1, 0], [1, 2, 1], [0, 1, 3]];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const call = polychor as any;
    // (polycor's optimiser stops about 1e-4 short of the maximum, 0.85648407: see polychor's documentation)
    expect(call(tab, undefined, { ML: true }).rho).toBe(polychor(tab, { ML: true }).rho);
    expect(polychor(tab, { ML: true }).rho).toBeCloseTo(0.8565562, 3);
    expect(polychor(tab).rho).toBeCloseTo(0.8587613, 6);
    expect(() => call(tab, { ML: true }, { ML: false })).toThrow(/options/);
  });
});
