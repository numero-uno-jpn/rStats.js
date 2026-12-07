// Regression tests of the rStats.js errors found in 1.35.1 P3a (distributions and descriptive statistics on covering
// arrays; experiments/check1351-p3a-log.md). Each expected value is R's output or, where R is off, the mathematical
// value (mpmath), with the file it comes from.
import { describe, expect, it } from "vitest";
import { df, dinvgamma, pinvgamma, plnorm, pmvnorm, pmvt, psmirnov, qmvt, qsmirnov, qtriang } from "../src/entries/distributions.js";
import { medpolish, xtabs } from "../src/entries/descriptive.js";
import { RNGkind, rgamma, rinvgamma, rmultinom, setSeed, setWarningHandler } from "../src/index.js";
import { cusum, ewma, qcc, shewhartRules } from "../src/descriptive/qcc.js";
import { mqcc, ocCurves, paretoChart, processCapability } from "../src/descriptive/qccTools.js";

describe("1.35.1 P3a fixes", () => {
  it("plnorm with sdlog 0 puts q on the side of exp(meanlog) that log q - meanlog says, not the rounded log", () => {
    // experiments/fuzz1351-distributions-dpq.json case 942: R 0; log q - meanlog = -3.7638e-17 (mpmath,
    // experiments/check1351-p3a-log.md section 2). rStats.js was 1 (V8's Math.log(q) rounds to 0.482)
    expect(plnorm(1.6193097853019272, { meanlog: 0.482, sdlog: 0 })).toBe(0);
    expect(plnorm(1.6193097853019272, { meanlog: 0.482, sdlog: 0, lowerTail: false })).toBe(1);
    expect(plnorm(1.6193097853019272, { meanlog: 0.482, sdlog: 0, logP: true })).toBe(-Infinity);
    // case 938: R 1 (its log rounds up to meanlog), log q - meanlog = -1.5735e-17 (mpmath): 0
    expect(plnorm(922.41939924003941, { meanlog: 6.827, sdlog: 0 })).toBe(0);
    // at the point mass and above it: 1 (exp(0) is 1 exactly)
    expect(plnorm(1, { meanlog: 0, sdlog: 0 })).toBe(1);
    expect(plnorm(1.0000000000000002, { meanlog: 0, sdlog: 0 })).toBe(1);
    expect(plnorm(0.9999999999999999, { meanlog: 0, sdlog: 0 })).toBe(0);
  });

  // ---- p3c (experiments/check1351-p3a-log.md sections 3 to 8) ----
  it("qtriang decides the side of the mode on the smaller part (a part's share below the rounding of 1)", () => {
    // mpmath experiments/check1351-p3c-extra-mpmath1.txt (#1172): b - sqrt(pu (b - a)(b - c)); rStats.js was b / 2 and c
    const b = 3.3713783075377822e-35;
    expect(qtriang(-370.68816354894494, { b, c: 0, lowerTail: false, logP: true })).toBeCloseTo(3.3713783075377822e-35, 50);
    expect(Math.abs(qtriang(-80, { b, c: 0, lowerTail: false, logP: true }) / 9.0463210711271756e-36 - 1)).toBeLessThan(1e-14);
    expect(Math.abs(qtriang(-33.240293008210621, { b, c: 0, lowerTail: false, logP: true }) / -1.8318679906315104e-15 - 1)).toBeLessThan(1e-14);
  });
  it("rinvgamma of a tiny alpha is +Inf, not -Inf (ddExp gave -0 below e^-746)", () => {
    // experiments/fuzz1351-distributions-extra.json: R Inf (1 / rgamma(1.1e-85) = 1 / 0)
    setSeed(521583729);
    expect(rinvgamma(50, 1.1116510922423949e-85, { beta: 0.325 }).every((v) => v === Infinity)).toBe(true);
    setSeed(1);
    expect(rgamma(5, 1.1e-85, { scale: 3 }).every((v) => Object.is(v, 0))).toBe(true);
  });
  it("dinvgamma and pinvgamma for alpha above 1e15 from the deviation of beta / x in double-double", () => {
    // mpmath experiments/check1351-p3c-extra-mpmath1.txt: #22 log density -6.0519911123694127e173 (was Infinity),
    // #177 beta / x is 3.2e85 sd above alpha so P[X <= x] = 0 (was 0.5), #138 1.765456058876596e-244
    expect(dinvgamma(1.5166389291220248e-207, 4.7143719330342535e206, { beta: 0.71499999999999997, log: true }) / -6.0519911123694127e173).toBeCloseTo(1, 14);
    expect(pinvgamma(2.6445805929501322e-204, 2.8057379002856183e203, { beta: 0.74199999999999999 })).toBe(0);
    expect(Math.abs(pinvgamma(5.0577820892055301e-26, 1.9771512144161465e25) / 1.765456058876596e-244 - 1)).toBeLessThan(1e-13);
  });
  it("df of a tiny df2 and a huge df1: log p from q where q is below 1e-20", () => {
    // mpmath experiments/check1351-p3c-dpq-mpmath1.txt: -49.844503741695551 (rStats.js was 3.99)
    expect(df(2.1459955977858654e-218, 6.5799959297905676e121, 2.3103934966600895e-216, { log: true })).toBeCloseTo(-49.844503741695551, 12);
  });
  it("rmultinom divides by the remaining probability kept in double-double, as R's extended precision", () => {
    // experiments/check1351-p3c-random-probe1.txt: R 21393 21213 20814 (rStats.js was 21393 21212 20815)
    RNGkind({ kind: "L'Ecuyer-CMRG" });
    try {
      setSeed(570449950);
      expect(rmultinom(1, 63420, [1, 1, 1])[0]).toEqual([21393, 21213, 20814]);
    } finally {
      RNGkind({ kind: "default" });
    }
    setSeed(1123711586);
    expect(rmultinom(1, 9006, [1, 1, 1])[0]).toEqual([3017, 3033, 2956]);
  });
  it("xtabs with dropUnusedLevels keeps a level that only a row with a missing value elsewhere has", () => {
    // experiments/check1351-p3c-tables-probe1.txt: dim 1 x 2, levels a; p q
    const t = xtabs("~ g + h", { g: ["a", null], h: ["p", "q"] }, { levels: { g: ["a", "z"], h: ["p", "q", "r"] }, dropUnusedLevels: true });
    expect(t.dim).toEqual([1, 2]);
    expect(t.levels).toEqual([["a"], ["p", "q"]]);
    expect(xtabs("~ g + h", { g: [null], h: ["q"], w: [2] }, { weights: "w", dropUnusedLevels: true }).dim).toEqual([0, 1]);
  });
  it("medpolish's medians do not overflow near the largest double", () => {
    // experiments/fuzz1351-descriptive-basic.json case 2331: R overall 1.00000003809e308, effects 0
    const v = 1.00000003809e308;
    const p = medpolish([[v, v], [v, v]]);
    expect(p.overall).toBe(v);
    expect([...p.row, ...p.col]).toEqual([0, 0, 0, 0]);
  });
  it("pmvnorm with both corr and sigma uses corr and warns, as mvtnorm", () => {
    // experiments/check1351-p3c-errors-probe1.txt: 0.32581347004278877 with the warning (it was an error)
    const warnings: string[] = [];
    const prev = setWarningHandler((m) => warnings.push(m));
    try {
      const p = pmvnorm([-1, 0], [1, 2], { corr: [[1, 0], [0, 1]], sigma: [[4, 0], [0, 4]] });
      expect(p.value).toBeCloseTo(0.32581347004278877, 12);
    } finally {
      setWarningHandler(prev);
    }
    expect(warnings).toEqual(["both 'corr' and 'sigma' specified: ignoring 'sigma'"]);
  });
  // ---- p3e (experiments/check1351-p3a-log.md sections 11 and 12) ----
  it("qcc: np's UCL at most n, g's limits from the center, the sizes of missing values, one pair of limits", () => {
    // experiments/check1351-p3e-qcc-probe1.txt
    expect(qcc([20, 5], { type: "np", sizes: 50, nsigmas: 40 }).limits).toEqual({ lcl: [0], ucl: [50] });
    const g = qcc([50, 15, 15, 15], { type: "g", stdDev: 0.211 });
    expect(g.limits.ucl[0]).toBeCloseTo(93.483869102466983, 12);
    expect(qcc([50, 15, 15, 15], { type: "g", center: 30 }).limits.ucl[0]).toBeCloseTo(118.48728722251575, 12);
    expect(qcc([1, NaN, 3, 4], { type: "xbar.one" }).sizes).toEqual([1, 0, 1, 1]);
    expect(qcc([1, NaN, 3, 4], { type: "g" }).sizes).toEqual([1, 0, 1, 1]);
    const one = qcc([1, 4, 2, 3], { type: "xbar.one", sizes: [42, 48, 60, 50] }).limits;
    expect(one.lcl).toHaveLength(1);
    expect(one.lcl[0]).toBeCloseTo(-2.8191489361702136, 12);
    expect(qcc([1, 2, 3, 4], { type: "c", sizes: 2, newdata: [2, 3], newsizes: 3 }).limits.ucl).toHaveLength(1);
    expect(() => qcc([1, 2, 3, 4], { type: "c", newdata: [2, 3], newsizes: [5, 6] })).toThrow("all sizes must be be equal");
  });
  it("qcc: the default chart is xbar with qcc's warning; nsigmas, runLength and k are checked", () => {
    // experiments/check1351-p3e-qcc-probe1.txt: "no type, a matrix" -2.602010 9.935344; nsigmas 0 or -1 "invalid conf
    // argument" (not with limits given); run.length 2.5 gives the points 2.5, 3.5, ... in qcc (rStats.js: an error)
    const q = qcc([[1, 4], [2, 5], [3, 7]]);
    expect(q.type).toBe("xbar");
    expect(q.warnings).toContain("chart 'type' not specified, assuming \"xbar\"");
    expect(q.limits.lcl[0]).toBeCloseTo(-2.6020104715119472, 12);
    const x = [1, 3, 2, 5, 4, 6, 2, 3];
    expect(() => qcc(x, { type: "xbar.one", nsigmas: 0 })).toThrow("nsigmas must be positive");
    expect(qcc(x, { type: "xbar.one", nsigmas: 0, limits: [0, 9] }).limits).toEqual({ lcl: [0], ucl: [9] });
    expect(() => qcc(x, { type: "xbar.one", runLength: 2.5 })).toThrow("runLength must be a positive integer");
    expect(() => shewhartRules([1, 2, 3], 0, { lcl: [-1], ucl: [5] }, { runLength: 0 })).toThrow("positive integer");
    expect(() => qcc(x, { type: "xbar.one", k: 0.5 })).toThrow("k must be an integer of at least 2");
    expect(qcc(x, { type: "xbar.one", k: 0.5, stdDev: "SD" }).stdDevMethod).toBe("SD");
  });
  it("cusum and ewma leave newsizes without newdata unused", () => {
    // experiments/fuzz1351-descriptive-qcc.json case 3494 (seed 1351014): qcc gives the chart
    expect(ewma([4, 0, 0, 4, 6], { center: 0, stdDev: 1, newsizes: [3, 4, 3, 4, 2] }).statistics).toEqual([4, 0, 0, 4, 6]);
    expect(cusum([4, 0, 0, 4, 6], { center: 0, stdDev: 1, newsizes: [3, 4] }).pos).toHaveLength(5);
  });
  it("processCapability: the confidence level and the specification limits are checked; nu does not overflow", () => {
    const q = qcc([1, 3, 2, 5, 4, 6, 2, 3], { type: "xbar.one" });
    expect(() => processCapability(q, [0, 8], { confidenceLevel: 1.5 })).toThrow("between 0 and 1");
    expect(() => processCapability(q, [NaN, NaN])).toThrow("invalid specification limits");
    // experiments/fuzz1351-descriptive-qcc.json case 2910: the Cpm limits 0 for Cpm 0 (they were NaN: d^2 overflowed)
    const z = [[0, 0, 2e300], [0, 0, 0], [0, 0, 4e300]];
    const p = processCapability(qcc(z, { type: "xbar" }), [6.666666666666667e299, 6.666666666666667e299], { target: 6.66666666666667e299, stdDev: 23.92, nsigmas: 28.18 });
    expect([p.indices.lower[4], p.indices.upper[4]]).toEqual([0, 0]);
  });
  it("mqcc scales the variables by a covariance given and takes the covariance about a center given", () => {
    // experiments/fuzz1351-descriptive-qcc.json case 2967: data near 1e-306 with a diagonal covariance (was "singular")
    const tiny = [[5.4e-307, 5.39e-306], [-6.78e-307, 7.6e-309], [-1.68e-306, 1.29e-306], [-6.55e-307, 1.28e-306]];
    const m = mqcc(tiny, { type: "T2.single", center: [9.021, 10.64], cov: [[1.92, 0], [0, 1.781]] });
    expect(m.statistics[0]).toBeCloseTo(9.021 ** 2 / 1.92 + 10.64 ** 2 / 1.781, 10);
    // case 4007 (seed 1351014): R's covariance about the center given 86.907648 -180.2028 2717.6008333333339
    const c = mqcc([[6, 0], [0, 0], [0, 0], [0, 100]], { type: "T2.single", center: [9.144, 12.225] }).cov;
    expect(c[0]![0]).toBeCloseTo(86.907648, 9);
    expect(c[0]![1]).toBeCloseTo(-180.2028, 9);
    expect(c[1]![1]).toBeCloseTo(2717.6008333333339, 9);
    expect(() => mqcc([[1, 2], [2, 1], [3, 5], [4, 3]], { confidenceLevel: 1.5 })).toThrow("range (0,1)");
  });
  it("paretoChart puts missing frequencies last and leaves them out of the sums", () => {
    // experiments/fuzz1351-descriptive-qcc.json case 3077: R c1 c3 c4 c5 c2, percentages 25 each, NA last
    const p = paretoChart({ c1: 1e8, c2: NaN, c3: 1e8, c4: 1e8, c5: 1e8 });
    expect(p.names).toEqual(["c1", "c3", "c4", "c5", "c2"]);
    expect(p.cumPercentage.slice(0, 4)).toEqual([25, 50, 75, 100]);
    expect(Number.isNaN(p.frequency[4]!) && Number.isNaN(p.cumFrequency[4]!)).toBe(true);
  });
  it("ocCurves of a u chart (unchanged: rStats.js counts ceiling(LCL) to floor(UCL), qcc floor(LCL); NEW-qcc-17)", () => {
    // experiments/fuzz1351-descriptive-qcc.json case 2794: the LCL times n is 125.58; qcc's beta at 81 is
    // 3.5089588753534073e-6 = ppois(202, 81) - ppois(124, 81), rStats.js's ppois(202, 81) - ppois(125, 81)
    const b = ocCurves(qcc([164], { type: "u", sizes: 20 })).beta as number[];
    expect(b[81]).toBeCloseTo(0.000002226632816682006, 18);
  });
  it("pmvnorm and pmvt: the identity without corr or sigma, df 0 the normal, at least 64 points per shift", () => {
    // experiments/check1351-p3e-misc-probe1.txt
    expect(Math.abs(pmvnorm([0, 0], [1, 1]).value - 0.11651623566859806)).toBeLessThan(1e-12);
    expect(Math.abs(pmvt([-1, -1], [1, 2], 0, { corr: [[1, 0], [0, 1]] }).value - 0.55884594137998489)).toBeLessThan(1e-12);
    expect(Math.abs(qmvt(0.9, 0, { corr: [[1, 0], [0, 1]], tail: "lower.tail" }) - 1.6321894135599337)).toBeLessThan(1e-4);
    const R3 = [[1, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]];
    for (const maxpts of [0, 0.5, -1]) {
      const p = pmvnorm([-1, -1, -1], [1, 1, 1], { corr: R3, maxpts });
      expect(Math.abs(p.value - 0.37566205215311632)).toBeLessThan(4 * p.error + 1e-4);
    }
  });
  it("pmvnorm's sums keep their digits: constant integrands, upper tails", () => {
    // mpmath experiments/check1351-p3e-misc-mpmath1.txt: #428 0.46804340784674999686 (was 0.46804340784676673),
    // #11 0.47596325291809383961 (was ...29206), #402 2.4113062042124452863e-40 (was 2.536e-40)
    expect(Math.abs(pmvnorm([-Infinity, -Infinity], [1.32, 0.857], { sigma: [[4.112784, 0], [0, 6.625476]], abseps: -1 }).value - 0.46804340784674999686)).toBeLessThan(1e-15);
    const ones = [[1, 1, 1], [1, 1, 1], [1, 1, 1]];
    expect(Math.abs(pmvnorm([-1.29, -1.101, -1.132], [1.239, 0.862, 0.283], { corr: ones, abseps: 0 }).value - 0.47596325291809383961)).toBeLessThan(1e-15);
    expect(Math.abs(pmvnorm([6.423, 7.979, 7.742], [Infinity, Infinity, Infinity]).value / 2.4113062042124452863e-40 - 1)).toBeLessThan(1e-12);
  });
  it("psmirnov's larger tail is 1 - the smaller; qsmirnov outside [0, 1] is NaN", () => {
    // experiments/check1351-p3e-misc-probe1.txt: P(D < 0.055) = 0 for sizes 60 and 1, so P(D >= 0.055) = 1 (was 1 - 3.3e-16)
    expect(psmirnov(0.055, [60, 1], { lowerTail: false })).toBe(1);
    expect(psmirnov(0.055, [60, 1], { lowerTail: false, logP: true }) === 0).toBe(true);
    expect(qsmirnov([-0.1, 1.5, NaN], [5, 7]).every(Number.isNaN)).toBe(true);
  });
});
