// Regression tests of the rStats.js errors found in 1.35.1 P3a (distributions and descriptive statistics on covering
// arrays; experiments/check1351-p3a-log.md). Each expected value is R's output or, where R is off, the mathematical
// value (mpmath), with the file it comes from.
import { describe, expect, it } from "vitest";
import { df, dinvgamma, pinvgamma, plnorm, pmvnorm, qtriang } from "../src/entries/distributions.js";
import { medpolish, xtabs } from "../src/entries/descriptive.js";
import { RNGkind, rgamma, rinvgamma, rmultinom, setSeed, setWarningHandler } from "../src/index.js";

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
});
