// The third reading of 1.49.2, reports htest2 and htest6 (block J5; experiments/fix1492/J5). Expected values from the
// definitions, from the same data in whole units, or from simulation with the test's own generator.
import { describe, expect, it } from "vitest";
import {
  bartlettTest, bootTTOST, chisqTest, cohensD, dunnTest, frdAllPairsConoverTest, frdManyOneNemenyiTest, jonckheereTest, leveneTest, logTOST, pageTest,
  pairwisePropTest, pearsonTest, propTest, pt, setSeed, setWarningHandler, shapiroTest, shirleyWilliamsTest, tost, tsumTOST, tTest, tTOST, TukeyHSD,
} from "../src/index.js";

setWarningHandler(() => undefined);

const mean = (x: readonly number[]): number => x.reduce((s, v) => s + v, 0) / x.length;
const sd = (x: readonly number[]): number => Math.sqrt(x.reduce((s, v) => s + (v - mean(x)) ** 2, 0) / (x.length - 1));
const tenth = (x: readonly number[]): number[] => x.map((v) => v / 10);

describe("Glass's delta: the interval of tTOST and tsumTOST", () => {
  it("H2-1: lies around the estimate for unequal SDs, near the simulated 5% and 95% points", () => {
    const r = tsumTOST({ m1: 1, sd1: 1, n1: 1000, m2: 0, sd2: 3, n2: 1000 }, { eqb: 0.5, glass: "glass1" }).smd;
    // (4000 simulated (m1 - m2)/s1: 0.833 and 1.170; experiments/review3/htest2.md)
    expect(Math.abs(r.confInt[0] - 0.833)).toBeLessThan(0.01);
    expect(Math.abs(r.confInt[1] - 1.17)).toBeLessThan(0.01);
  });
  it("H2-1: the limits are the deltas at which the observed Welch t has the tail alpha", () => {
    const x = [10, 12, 9, 11, 13, 10, 12, 11, 14];
    const y = [2, 14, -3, 9, 20, 1, 7, -6];
    for (const [glass, a, b] of [["glass1", x, y], ["glass2", y, x]] as const) {
      const h = Math.sqrt(1 / a.length + (sd(b) / sd(a)) ** 2 / b.length);
      const t = (mean(a) - mean(b)) / sd(a) / h;
      const { confInt } = tTOST(x, y, { eqb: 0.5, glass, biasCorrection: false }).smd;
      const [lo, hi] = glass === "glass1" ? confInt : [-confInt[1], -confInt[0]];
      expect(pt(t, a.length - 1, { ncp: lo / h, lowerTail: false }) as number).toBeCloseTo(0.05, 9);
      expect(pt(t, a.length - 1, { ncp: hi / h }) as number).toBeCloseTo(0.05, 9);
    }
  });
  it("H2-2: paired, the limits use the SD of the differences", () => {
    const x = [10.2, 12.1, 9.4, 11.3, 13.8, 10.6, 12.9, 11.5];
    const y = [9.8, 11.2, 9.1, 10.1, 13.1, 9.9, 12.4, 10.2];
    const d = x.map((v, i) => v - y[i]!);
    const h = sd(d) / sd(x) / Math.sqrt(8);
    const { confInt } = tTOST(x, y, { paired: true, eqb: 0.5, glass: "glass1", biasCorrection: false }).smd;
    const t = mean(d) / sd(d) * Math.sqrt(8);
    expect(pt(t, 7, { ncp: confInt[0] / h, lowerTail: false }) as number).toBeCloseTo(0.05, 8);
    expect(pt(t, 7, { ncp: confInt[1] / h }) as number).toBeCloseTo(0.05, 8);
  });
  it("H2-1, H2-2: goulet and nct agree closely in large samples, for unequal SDs and correlated pairs", () => {
    const s = { m1: 1, sd1: 1, n1: 2000, m2: 0, sd2: 3, n2: 1500 };
    const p = { m1: 1, sd1: 1, n1: 2000, m2: 0, sd2: 1.5, n2: 2000, r12: 0.9 };
    for (const [stats, paired] of [[s, false], [p, true]] as const) {
      const ci = (smdCi: string): [number, number] => tsumTOST(stats, { eqb: 0.5, glass: "glass1", paired, smdCi }).smd.confInt;
      const z = ci("z");
      for (const how of ["nct", "goulet"]) ci(how).forEach((v, i) => expect(Math.abs(v - z[i]!), how).toBeLessThan(0.35 * (z[1] - z[0])));
    }
  });
});

describe("H2-4: paired differences equal up to rounding are constant data", () => {
  const T = [36.5, 36.8, 37.1, 36.4, 38.2, 37.7, 36.9, 39.1];
  const S = [36.7, 37, 37.3, 36.6, 38.4, 37.9, 37.1, 39.3];
  it("tTest, tost, tTOST and logTOST are errors, as in whole units", () => {
    const ten = (v: readonly number[]): number[] => v.map((u) => Math.round(u * 10));
    for (const [a, b] of [[S, T], [ten(S), ten(T)]] as const) {
      expect(() => tTest(a, b, { paired: true })).toThrow("essentially constant");
      expect(() => tTest(a, b, { paired: true, mu: 0.2 })).toThrow("essentially constant");
      expect(() => tost(a, b, { paired: true, epsilon: 0.2 })).toThrow("essentially constant");
      expect(() => tTOST(a, b, { paired: true, eqb: 0.2 })).toThrow("essentially constant");
    }
    expect(() => logTOST(T.map((v) => v * 1.1), T, { paired: true, eqb: 1.25 })).toThrow("essentially constant");
    expect(cohensD(S, T, { paired: true }).value).toBe(cohensD(ten(S), ten(T), { paired: true }).value);
  });
  it("a genuine difference in the last digits stays", () => {
    expect(tTest([1.00000000000012, 2.00000000000011, 3.0000000000001], [1, 2, 3], { paired: true }).pValue).toBeLessThan(0.01);
    expect(tTest([1e15 + 1, 1e15 + 3, 1e15 + 2], [1e15, 1e15, 1e15], { paired: true }).statistic).toBeCloseTo(2 * Math.sqrt(3), 12);
  });
});

describe("Values at the border of a class or of a count", () => {
  it("H2-5: pearsonTest puts values equal to the mean in the same class in every unit", () => {
    const x = [6, 2, 5, 4, 5, 11, 1, 5, 6, 11, 10];
    const P = pearsonTest(x).statistic;
    expect(P).toBeCloseTo(3.7272727272727, 10);
    for (const u of [10, 1000, 3, 7e12, 1e-9]) expect(pearsonTest(x.map((v) => v / u)).statistic).toBe(P);
    expect(pearsonTest(x.map((v) => v * 0.1)).statistic).toBe(P);
  });
  it("H2-6: bootTTOST counts resamples with the observed statistic alike in every unit", () => {
    const run = (x: number[], y: number[] | undefined, o: object, eqb: number, mu = 0): number[] => {
      setSeed(5);
      const r = bootTTOST(x, y, { R: 999, eqb, mu, ...o });
      return [r.tTest.pValue, r.lower.pValue, r.upper.pValue];
    };
    expect(run(tenth([3, 1, 5, 2, 4]), undefined, {}, 0.1, 0.3)).toEqual(run([3, 1, 5, 2, 4], undefined, {}, 1, 3));
    expect(run(tenth([1, 2, 3, 4, 5]), tenth([2, 3, 3, 3, 4]), {}, 0.1)).toEqual(run([1, 2, 3, 4, 5], [2, 3, 3, 3, 4], {}, 1));
    expect(run(tenth([1, 2, 3, 4, 5]), tenth([2, 3, 3, 3, 4]), { paired: true }, 0.1)).toEqual(run([1, 2, 3, 4, 5], [2, 3, 3, 3, 4], { paired: true }, 1));
  });
  it("H2-7: leveneTest of groups with equal deviations is the same in decimals", () => {
    const [x, y] = [[11, 13, 24, 26, 30, 32], [11, 13, 24, 28, 30, 32]];
    const g = [1, 1, 2, 2, 3, 3];
    const F = (v: number[]): number => leveneTest(v, g).table[0]![1]!;
    expect(F(x)).toBeNaN();
    expect(F(tenth(x))).toBeNaN();
    expect(F(y)).toBe(Infinity);
    expect(F(tenth(y))).toBe(Infinity);
  });
  it("H2-8: shapiroTest does not depend on the origin", () => {
    const x = [148, 154, 158, 160, 161, 162, 166, 170, 182, 195, 236, 201];
    const r = shapiroTest(x);
    for (const c of [1.7e12, 1e15, -1e15]) {
      const s = shapiroTest(x.map((v) => v + c));
      expect(Math.abs(s.statistic - r.statistic)).toBeLessThan(1e-14);
      expect(Math.abs(s.pValue / r.pValue - 1)).toBeLessThan(1e-12);
    }
  });
  it("H2-9: bartlettTest and TukeyHSD of constant groups give a warning", () => {
    for (const u of [1, 0.1]) {
      const b = bartlettTest([[u, u, u], [2 * u, 2 * u, 2 * u]]);
      expect(b.pValue).toBeNaN();
      expect(b.warnings.length).toBe(1);
      const t = TukeyHSD([[u, u, u], [u, u, u], [2 * u, 2 * u, 2 * u]]);
      expect(t.pAdj).toEqual([NaN, 0, 0]);
      expect(t.warnings.length).toBe(1);
    }
    expect(bartlettTest([[1, 1], [2, 3]]).warnings).toEqual([]);
  });
});

describe("shirleyWilliamsTest, two-sided", () => {
  /** P(T2 >= t2), T2 the larger of the upward and the downward statistic (H5), over all assignments of 9 values to three groups of 3, from the definition with exact comparison */
  const enumerate = (x: readonly number[]): number => {
    // ranks of all 9 (no ties): the mean ranks of dose 1 + 2 and of dose 2 against the control, times 6
    const t = (c: number, d1: number, d2: number): number => {
      return Math.max(Math.max(d1 + d2, 2 * d2) - 2 * c, 2 * c - Math.min(d1 + d2, 2 * d2));
    };
    const sum = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
    const obs = t(sum(x.slice(0, 3)), sum(x.slice(3, 6)), sum(x.slice(6)));
    let [hit, all] = [0, 0];
    for (let c = 0; c < 3 ** 9; c++) {
      const [s, n] = [[0, 0, 0], [0, 0, 0]];
      for (let i = 0, q = c; i < 9; i++, q = Math.floor(q / 3)) {
        s[q % 3]! += i + 1;
        n[q % 3]!++;
      }
      if (n[0] !== 3 || n[1] !== 3) continue;
      all++;
      if (t(s[0]!, s[1]!, s[2]!) >= obs) hit++;
    }
    return hit / all;
  };
  const g = [0, 0, 0, 1, 1, 1, 2, 2, 2];
  it("H4: equal statistics count (against the enumeration)", () => {
    for (const x of [[1, 2, 6, 4, 5, 7, 3, 8, 9], [2, 3, 5, 1, 6, 7, 4, 8, 9], [1, 4, 6, 2, 5, 8, 3, 7, 9]]) {
      setSeed(3);
      const p = shirleyWilliamsTest(x, g, { alternative: "two.sided", method: "boot", nperm: 20000 }).pValue![1]!;
      const e = enumerate(x);
      expect(Math.abs(p - e)).toBeLessThan(3.5 * Math.sqrt((e * (1 - e)) / 20000));
    }
  });
});

describe("htest6: labels, undefined comparisons", () => {
  it("H6: dunnTest leaves rows with the missing label out of chi2", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 20, 21, 22];
    const g = ["a", "a", "a", "b", "b", "b", "c", "c", "c", "", "", ""];
    expect(dunnTest(x, g, { levels: { g: ["a", "b", "c"] } }).chi2).toBeCloseTo(7.2, 12);
    expect(dunnTest(x, g).chi2).toBeCloseTo(10.384615384615385, 12);
  });
  it("H8: chisqTest with an undefined statistic has no simulated p-value", () => {
    setSeed(1);
    const r = chisqTest([10, 20, 0], { p: [0.5, 0.5, 0], simulatePValue: true });
    expect([r.statistic, r.pValue]).toEqual([NaN, NaN]);
  });
  it("H9: pairwisePropTest gives NaN for an undefined pair and tests the others (R's pairwise.prop.test)", () => {
    const r = pairwisePropTest([0, 0, 5], [10, 10, 10], { pAdjustMethod: "none" });
    expect(r.pValue[0]).toEqual([NaN, NaN]);
    for (const p of r.pValue[1]!) expect(p).toBeCloseTo(0.0388671038124172, 13);
    expect(r.warnings.some((w) => w.includes("not defined"))).toBe(true);
    expect(pairwisePropTest([10, 10, 5], [10, 10, 10], { pAdjustMethod: "none" }).pValue[0]![0]).toBeNaN();
  });
  it("H10: propTest with p for two groups: the continuity correction does not exceed the distance", () => {
    const r = propTest([5, 10], [10, 20], { p: [0.5, 0.5] });
    expect([r.statistic, r.pValue]).toEqual([0, 1]);
    // one group at 6 of 10: (1 - 0.5)^2 / 5 twice, the other at its expectation adds 0
    expect(propTest([6, 10], [10, 20], { p: [0.5, 0.5] }).statistic).toBeCloseTo(0.1, 14);
    // 0.2 from the expectation in the first group: 0; the second as before
    expect(propTest([3, 14], [10, 20], { p: [0.32, 0.5] }).statistic).toBeCloseTo((2 * 3.5 ** 2) / 10, 14);
  });
  it("H11: typed-array labels in the long form", () => {
    const y = [3, 5, 9, 2, 6, 7, 1, 4, 8, 3, 2, 6];
    const g = y.map((_, i) => i % 3);
    const b = y.map((_, i) => Math.floor(i / 3));
    const T = [Float64Array.from(y), Int32Array.from(g), Int32Array.from(b)] as unknown as [number[], number[], number[]];
    expect(frdAllPairsConoverTest(...T).pValue).toEqual(frdAllPairsConoverTest(y, g, b).pValue);
    expect(frdManyOneNemenyiTest(...T).pValue).toEqual(frdManyOneNemenyiTest(y, g, b).pValue);
    expect(pageTest(...T).pValue).toBe(pageTest(y, g, b).pValue);
    expect(pageTest(...T, { alternative: "less" }).pValue).toBe(pageTest(y, g, b, { alternative: "less" }).pValue);
  });
  it("H12: jonckheereTest beside levels: the empty string is a missing label", () => {
    const x = [1, 3, 2, 5, 4, 6, 9];
    const g = ["a", "a", "b", "b", "c", "c", ""];
    const levels = ["a", "b", "c"];
    expect(jonckheereTest(x, g, { levels }).pValue).toBe(jonckheereTest(x.slice(0, 6), g.slice(0, 6), { levels }).pValue);
    expect(() => jonckheereTest(x, g, { levels: ["a", "b"] })).toThrow("not among 'levels'");
  });
});
