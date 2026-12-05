// Regression tests of the fixes of 1.35.1 P3s (the rest of the tests area's group A, the BTm functions), each against
// R's values recorded in experiments/check1351-p3s-*.txt.
import { describe, expect, it } from "vitest";
import { free1way, lblTest, polychor, zTest } from "../src/entries/tests.js";
import { setWarningHandler } from "../src/index.js";
import { btAbilities, btm, qvcalc } from "../src/models/bradleyterry.js";

const rel = (a: number, b: number): number => Math.abs(a - b) / Math.abs(b);

describe("zTest: data far above the known standard deviations (experiments/check1351-p3s-fixes1.txt)", () => {
  // the common scale of the data made the standard error underflow: z was +-Infinity for BSDA's finite values
  it("one sample around 1e300 with sigmaX 0.5", () => {
    const t = zTest([1e300, 2e300, 4e300], { sigmaX: 0.5 });
    expect(rel(t.statistic, 8.0829037686547606e300)).toBeLessThan(1e-14);
    expect(t.pValue).toBe(0);
    expect(rel(t.confInt![0], 2.3333333333333338e300)).toBeLessThan(1e-14);
  });
  it("two samples with mu", () => {
    const t = zTest([-2.287e300, 7.49e299, 9.48e299], [4.906e300, 1.233e300, 1.3e299], { sigmaX: 0.5, sigmaY: 0.5, mu: 0.5 });
    expect(rel(t.statistic, -5.600350048583273e300)).toBeLessThan(1e-14);
  });
  it("x near the largest double", () => {
    const t = zTest([1.00000004e308, 1.00000004e308, 1.00000004e308], [-1.863e300, -1.6e298, 4.425e300], { sigmaX: 0.5, sigmaY: 2, alternative: "greater" });
    expect(rel(t.statistic, 8.401680768933017e307)).toBeLessThan(1e-14);
    expect(rel(t.confInt![0], 1.0000000315133334e308)).toBeLessThan(1e-14);
  });
});

describe("polychor: a table of fewer than 2 rows and columns warns of the rows only, as polycor", () => {
  it("[[0, 3], [0, 0]]", () => {
    setWarningHandler(() => undefined);
    try {
      const r = polychor([[0, 3], [0, 0]]);
      expect(r.rho).toBeNaN();
      expect(r.warnings).toEqual(["1 row with zero marginal removed", "1 column with zero marginal removed", "the table has fewer than 2 rows"]);
      expect(polychor([[4, 1]]).warnings).toEqual(["the table has fewer than 2 rows"]);
    } finally {
      setWarningHandler(null);
    }
  });
});

describe("lblTest: equal scores of the rows with counts are an error (experiments/check1351-p3s-fixes1.txt)", () => {
  // Suu was 1e-32 from rounding, and Z 1.1e-16 was returned; coin gives -Inf with "The conditional covariance matrix has
  // zero diagonal elements" (D0493: no test)
  it("one row with counts and a score 1.6", () => {
    const t = [[0, 0, 0, 0], [2, 0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    expect(() => lblTest(t, { alternative: "greater", rowScores: [0.5, 1.6, 8.2, 8.2, 9.9] })).toThrow(/scores must vary/);
  });
  it("one row and column scores given", () => {
    expect(() => lblTest([[0, 0, 1, 2]], { rowScores: [0.2], colScores: [0.6, 2, 0, 2.2] })).toThrow(/scores must vary/);
  });
});

describe("btm: covariates that saturate the abilities (experiments/check1351-p3s-fixes2.txt, -btmsat1.txt)", () => {
  // three players, all pairs: one covariate is not saturated, two are; BTm warns so (also with random effects, where it
  // reports sigma 0.1 for the glm's fit: rStats.js NaN)
  const contests = { player1: ["a", "a", "b"], player2: ["b", "c", "c"], win1: [2, 1, 3], win2: [1, 2, 0] };
  const base = { outcome: ["win1", "win2"] as [string, string], player1: "player1", player2: "player2", predictors: { x: [0.5, -1.2, 0.3], z: [1, 0.2, -0.7] } };
  it("~ x[..]: not saturated", () => {
    setWarningHandler(() => undefined);
    try {
      const f = btm(contests, { ...base, formula: "~ x[..]" });
      expect(rel(f.coefficients[0]!, -0.399283649282134)).toBeLessThan(1e-6);
      expect(f.warnings).toEqual(["Ability modelled by predictors but no random effects"]);
    } finally {
      setWarningHandler(null);
    }
  });
  it("~ x[..] + z[..] and with (1 | ..): saturated", () => {
    setWarningHandler(() => undefined);
    try {
      for (const formula of ["~ x[..] + z[..]", "~ x[..] + z[..] + (1 | ..)"]) {
        const f = btm(contests, { ...base, formula });
        expect(rel(f.coefficients[0]!, -0.428760004400521)).toBeLessThan(1e-6);
        expect(rel(f.coefficients[1]!, 0.325857603344395)).toBeLessThan(1e-6);
        expect(f.warnings).toEqual(["Player ability saturated - equivalent to fitting separate abilities."]);
        if (formula.includes("(1")) expect(f.sigma).toBeNaN();
      }
    } finally {
      setWarningHandler(null);
    }
  });
});

describe("qvcalc: the least squares solution where the log scale stalled (experiments/check1351-p3s-fixes2.txt)", () => {
  // case 73 of fuzz1351-regression-btm: on log q the first quasi variance went to 9e-12 (a sum of squares 0.0615);
  // qvcalc's 0.0994 has 0.0581
  it("four players, cauchit", () => {
    setWarningHandler(() => undefined);
    try {
      const f = btm({ player1: ["p04", "p01", "p02", "p01"], player2: ["p05", "p04", "p01", "p02"], win1: [7, 2, 3, NaN], win2: [1, 7, 1, NaN] },
        { outcome: ["win1", "win2"], player1: "player1", player2: "player2", link: "cauchit" });
      const q = qvcalc(btAbilities(f)).quasiVar;
      [0.0994368717093766, 1.843459371763, 0.998015864012955, 6.61645972212733].forEach((r, i) => expect(rel(q[i]!, r)).toBeLessThan(1e-5));
    } finally {
      setWarningHandler(null);
    }
  });
});

describe("free1way: no exact permutation distribution for a large total weight", () => {
  // a weight of 1e8 expanded the sample to 1e8 values and ran out of memory; R warns "cannot compute exact permutation
  // distribution in free1way" (experiments/fuzz1351-tests-htestA2fw.json, case 118)
  it("weights with 1e8", () => {
    setWarningHandler(() => undefined);
    try {
      const f = free1way([8.6, 7.8, 11.3, 15.0, 11.3, 12.9], ["A", "A", "B", "B", "B", "B"], { weights: [1, 5, 5, 3, 1, 1e8], exact: true });
      expect(f.perm.pValueExact).toBeUndefined();
      expect(f.warnings).toContain("cannot compute exact permutation distribution in free1way");
    } finally {
      setWarningHandler(null);
    }
  });
});
