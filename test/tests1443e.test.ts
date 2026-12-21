// The sample-size and power fixes of 1.44.3, fifth part (X1-X8 of experiments/review1443-tests5.md) against R 4.6.2 (pwr,
// WebPower, epiR, clinfun): experiments/review1443-tests5-fix1.R with its output (.txt).
import { describe, expect, it } from "vitest";
import {
  epiSsequb, epiSsninfb, epiSsninfc, epiSssimpleestb, epiSssupb, gsdesignBinomial, gsdesignNormal, numDEpi, ph2simon,
  ph2single, powerCT, powerEpi, powerPaired2x2, powerPropTest, powerTTest, pwrAnovaTest, pwrF2Test, selectionDesign,
  ssizeCT, ssizeEpi, ssizeStratify, wpRmanova,
} from "../src/entries/tests.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const nul = null as any;

describe("1.44.3 X1 pwrAnovaTest and pwrF2Test with no effect", () => {
  it("X1 solving n or k of pwrAnovaTest with f = 0 is an error (pwr: f() values at end points not of opposite sign)", () => {
    expect(() => pwrAnovaTest({ k: 3, f: 0, power: 0.05 })).toThrow(/cannot be determined when 'f' is 0/);
    expect(() => pwrAnovaTest({ n: 10, f: 0, power: 0.05 })).toThrow(/number of groups cannot be determined when 'f' is 0/);
  });
  it("X1 solving v or u of pwrF2Test with f2 = 0 is an error (pwr: an error for v, u 1.438 from the rounding: D1466)", () => {
    expect(() => pwrF2Test({ u: 3, f2: 0, power: 0.05 })).toThrow(/'v' cannot be determined when 'f2' is 0/);
    expect(() => pwrF2Test({ v: 50, f2: 0, power: 0.05 })).toThrow(/'u' cannot be determined when 'f2' is 0/);
    // a positive effect still solves
    expect(pwrF2Test({ u: 3, f2: 0.15, power: 0.8 }).v).toBeCloseTo(72.70582657950871, 8);
  });
});

describe("1.44.3 X2 wpRmanova's n for a power at or below alpha", () => {
  it("X2 no n gives a power at or below alpha (WebPower: f() values at end points not of opposite sign)", () => {
    expect(() => wpRmanova({ ng: 2, nm: 3, f: 0.3, power: 0.04 })).toThrow(/power at or below alpha/);
    expect(() => wpRmanova({ ng: 2, nm: 3, f: 0.3, power: 0.05 })).toThrow(/power at or below alpha/);
    expect(() => wpRmanova({ ng: 3, nm: 3, f: 0.2, power: 0.04, type: 1 })).toThrow(/power at or below alpha/);
  });
  it("X2 the jump of the power to 0 just above ng is not a root", () => {
    // the power is 0.050037 where the jump is (n 2.00837): a target between alpha and it has no root there
    expect(() => wpRmanova({ ng: 2, nm: 3, f: 0.3, power: 0.05002 })).toThrow(/no sample size above ng gives the power/);
    const n = wpRmanova({ ng: 2, nm: 3, f: 0.3, power: 0.0501 }).n;
    expect(wpRmanova({ n, ng: 2, nm: 3, f: 0.3 }).power).toBeCloseTo(0.0501, 12);
    expect(wpRmanova({ ng: 3, nm: 4, f: 0.36, nscor: 0.7, power: 0.8 }).n).toBeCloseTo(109.25, 1);
  });
});

describe("1.44.3 X3 the power of a non-inferiority design with the difference on the null side", () => {
  it("X3 epiSsninfb and epiSsninfc with n given return epiR's power", () => {
    const b = epiSsninfb(0.3, 0.5, 0.1, { n: 200, power: null });
    expect(b.nTotal).toBe(200);
    expect(b.power).toBeCloseTo(0.0009064889069, 12);
    const c = epiSsninfc(3, 5, 2, 1, { n: 100, power: null });
    expect(c.nTotal).toBe(100);
    expect(c.power / 1.700154203e-5 - 1).toBeLessThan(1e-9);
    // the sample size is still not reachable (epiR: "Target power is not reachable")
    expect(() => epiSsninfb(0.3, 0.5, 0.1, { power: 0.8 })).toThrow(/Target power is not reachable/);
  });
});

describe("1.44.3 X4 powerTTest's significance level outside [0, 1]", () => {
  it("X4 R's value with powerPropTest's warning (R: NaNs produced; D1467)", () => {
    const t = powerTTest({ n: 20, delta: 1, power: 0.99999, sigLevel: null });
    expect(t.sigLevel).toBeCloseTo(1.740967792, 8);
    expect(t.warnings).toEqual(["No significance level [0, 1] can be found to achieve the desired power"]);
    expect(powerTTest({ n: 20, delta: 1, power: 0.9, sigLevel: null }).warnings).toEqual([]);
  });
});

describe("1.44.3 X5 null options that are never solved for", () => {
  it("X5 power.* : strict null an error, tol null a missing value", () => {
    expect(() => powerTTest({ n: 20, delta: 1, strict: nul })).toThrow(/missing value where TRUE\/FALSE needed: 'strict'/);
    expect(() => powerTTest({ delta: 1, power: 0.9, tol: nul })).toThrow(/'tol' must be a positive finite number/);
    expect(() => powerPropTest({ n: 50, p1: 0.5, p2: 0.75, strict: nul })).toThrow(/'strict' is null/);
    expect(() => powerPropTest({ p1: 0.5, p2: 0.75, power: 0.8, tol: nul })).toThrow(/'tol'/);
    // undefined is still the default
    expect(powerTTest({ n: 20, delta: 1, strict: undefined as unknown as boolean }).power).toBeCloseTo(0.8689528016921269, 12);
  });
  it("X5 epiR: r, alpha, sidedTest null are missing values, nfractional null an error", () => {
    expect(() => epiSssupb(0.5, 0.3, 0.05, { power: 0.8, alpha: nul })).toThrow(/'alpha'/);
    expect(() => epiSssupb(0.5, 0.3, 0.05, { power: 0.8, r: nul })).toThrow(/'r'/);
    expect(() => epiSssupb(0.5, 0.3, 0.05, { power: 0.8, sidedTest: nul })).toThrow(/'sidedTest' must be 1 or 2/);
    expect(() => epiSssupb(0.5, 0.3, 0.05, { power: 0.8, nfractional: nul })).toThrow(/'nfractional' is null/);
    expect(() => epiSssimpleestb(0.3, 0.1, { nfractional: nul })).toThrow(/'nfractional' is null/);
    expect(epiSssupb(0.5, 0.3, 0.05, { power: 0.8 }).nTotal).toBe(254);
  });
  it("X5 powerPaired2x2: sigLevel, nullOddsRatio, errbound null are missing values, strict null an error", () => {
    expect(() => powerPaired2x2(0.3, 0.1, 50, { sigLevel: nul })).toThrow(/'alpha'/);
    expect(() => powerPaired2x2(0.3, 0.1, 50, { nullOddsRatio: nul })).toThrow(/'nullOddsRatio'/);
    expect(() => powerPaired2x2(0.3, 0.1, 50, { errbound: nul })).toThrow(/'errbound'/);
    expect(() => powerPaired2x2(0.3, 0.1, 50, { strict: nul })).toThrow(/'strict' is null/);
  });
  it("X5 powerSurvEpi and clinfun: alpha, nmax, nsoln null are missing values", () => {
    expect(() => powerCT(100, 100, 0.5, 0.5, 0.7, { alpha: nul })).toThrow(/'alpha'/);
    expect(() => ssizeCT(0.8, 1, 0.5, 0.5, 0.7, { alpha: nul })).toThrow(/'alpha'/);
    expect(() => powerEpi(100, 2, 0.4, 0.5, 0.1, { alpha: nul })).toThrow(/'alpha'/);
    expect(() => ssizeEpi(0.8, 2, 0.4, 0.5, 0.1, { alpha: nul })).toThrow(/'alpha'/);
    expect(() => numDEpi(0.8, 2, 0.4, 0.1, { alpha: nul })).toThrow(/'alpha'/);
    expect(() => ssizeStratify(0.8, 3, [0.5, 0.5], [0.5, 0.5], 2, [0.2, 0.3], { alpha: nul })).toThrow(/'alpha'/);
    expect(() => ph2simon(0.2, 0.4, 0.05, 0.1, { nmax: nul })).toThrow(/nmax/);
    expect(() => ph2single(0.2, 0.4, 0.05, 0.1, { nmax: nul })).toThrow(/'nmax'/);
    expect(() => ph2single(0.2, 0.4, 0.05, 0.1, { nsoln: nul })).toThrow(/'nsoln'/);
  });
  it("X5 gsdesign and selectionDesign: the numbers null are missing values, CPS and pooledVariance null errors", () => {
    for (const k of ["r", "sigLevel", "power", "deltaEb", "sd"]) {
      expect(() => gsdesignNormal([0.5, 1], 1, { [k]: nul })).toThrow(new RegExp(`'${k}'`));
    }
    expect(() => gsdesignBinomial([0.5, 1], 0.3, 0.5, { CPS: nul })).toThrow(/'CPS' is null/);
    expect(() => gsdesignBinomial([0.5, 1], 0.3, 0.5, { pooledVariance: nul })).toThrow(/'pooledVariance' is null/);
    expect(gsdesignBinomial([0.5, 1], 0.3, 0.5).sampleSize).toBeCloseTo(201.43339963489768, 8);
    expect(() => selectionDesign({ p: 0.2, D: 0.15, k: 2, probability: nul })).toThrow(/'probability'/);
  });
});

describe("1.44.3 X6 wpRmanova's alpha null", () => {
  it("X6 alpha is never solved for: null is the error of NaN", () => {
    expect(() => wpRmanova({ n: 30, ng: 2, nm: 3, f: 0.3, alpha: nul })).toThrow(/'alpha' must be strictly between 0 and 1/);
    expect(() => wpRmanova({ ng: 2, nm: 3, f: 0.3, alpha: nul, power: 0.8 })).toThrow(/'alpha' must be strictly between 0 and 1/);
  });
});

describe("1.44.3 X7 gsdesign with a power at or below the one-sided level", () => {
  it("X7 an error (clinfun: 0.548 at 0.01, an error at 0.025; D1468)", () => {
    expect(() => gsdesignNormal([0.5, 1], 1, { power: 0.01 })).toThrow(/'power' must exceed the one-sided significance level 0.025/);
    expect(() => gsdesignNormal([0.5, 1], 1, { power: 0.025 })).toThrow(/one-sided significance level/);
    expect(() => gsdesignNormal([0.5, 1], 1, { power: 0.02, alternative: "one.sided" })).toThrow(/level 0.05/);
    // just above the level: clinfun 0.02549469901
    expect(gsdesignNormal([0.5, 1], 1, { power: 0.03 }).sampleSize).toBeCloseTo(0.02549469901, 5);
  });
});

describe("1.44.3 X8 epiR's nfractional and sidedTest", () => {
  it("X8 sidedTest other than 1 or 2 is an error in every design (epiR: unused argument, or the sides error)", () => {
    expect(() => epiSsninfb(0.5, 0.5, 0.1, { power: 0.8, sidedTest: 7 as 1 })).toThrow(/'sidedTest' must be 1 or 2/);
    expect(() => epiSsequb(0.5, 0.5, 0.1, { power: 0.8, sidedTest: 7 as 1 })).toThrow(/'sidedTest' must be 1 or 2/);
    expect(() => epiSssupb(0.5, 0.3, 0.05, { power: 0.8, sidedTest: 7 as 1 })).toThrow(/'sidedTest' must be 1 or 2/);
    expect(epiSsninfb(0.5, 0.5, 0.1, { power: 0.8, sidedTest: 2 }).nTotal).toBe(620);
  });
  it("X8 nfractional true gives the unrounded sizes (as its TSDoc now says)", () => {
    const r = epiSssupb(0.5, 0.3, 0.05, { power: 0.8, nfractional: true });
    expect(Number.isInteger(r.nTotal)).toBe(false);
    expect(r.nTotal).toBe(r.nTotalUnrounded);
  });
});
