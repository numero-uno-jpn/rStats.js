// Regression tests of the fixes of 1.35.1 P3t (the tests area: free1way and its methods, rfree1way), each against R's
// values recorded in experiments/check1351-p3t-*.txt.
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, free1waySummary, powerAnovaTest, pwr2p2nTest, pwr2pTest, pwrNormTest, pwrPTest, pwrRTest, pwrT2nTest, pwrTTest, rfree1way } from "../src/entries/tests.js";
import { omega, setSeed, setWarningHandler } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const rel = (a: number, b: number): number => Math.abs(a - b) / Math.abs(b);
const close = (a: readonly number[], b: readonly number[], tol: number): void => {
  expect(a).toHaveLength(b.length);
  a.forEach((v, i) => expect(rel(v, b[i]!), `${i}: ${v} vs ${b[i]}`).toBeLessThan(tol));
};

describe("rfree1way: sizes truncated towards 0 and the rows of classes block by block (experiments/check1351-p3t-fixes1.txt)", () => {
  it("n 5 with allocRatio 0.5: 2 rows of B (1.35.0: an error)", () => {
    setSeed(11);
    const z = rfree1way(5, { allocRatio: 0.5 });
    expect(z.groups).toEqual(["Control", "Control", "Control", "Control", "Control", "B", "B"]);
    close(z.y as number[], [0.27724979422055185, 0.00051831291057169437, 0.51060837297700346, 0.014047908363863826, 0.064689776627346873, 0.95484922546893358, 0.086495891213417053], 1e-14);
  });
  it("allocRatio 1.5 and strataRatio 0.5 over two blocks", () => {
    setSeed(12);
    const z = rfree1way(3, { allocRatio: 1.5, blocks: 2, strataRatio: 0.5 });
    expect(z.groups).toEqual(["Control", "Control", "Control", "Control", "B", "B", "B", "B", "B", "B"]);
    expect(z.blocks).toEqual(["block1", "block1", "block1", "block2", "block1", "block1", "block1", "block1", "block2", "block2"]);
    close(z.y as number[], [0.069360915804281831, 0.81777519872412086, 0.94262173236347735, 0.26938187633641064, 0.16934812325052917, 0.033895622473210096, 0.17878500418737531, 0.64166536554694176, 0.02287774346768856, 0.0083248266018927097], 1e-14);
  });
  it("classes (prob) over two blocks come block by block (1.35.0: group by group)", () => {
    setSeed(13);
    const z = rfree1way(2, { delta: 1, blocks: 2, prob: [0.2, 0.3, 0.5] });
    expect(z.y).toEqual(["Y3", "Y2", "Y3", "Y1", "Y2", "Y1", "Y3", "Y3"]);
    expect(z.groups).toEqual(["Control", "Control", "B", "B", "Control", "Control", "B", "B"]);
    expect(z.blocks).toEqual(["block1", "block1", "block1", "block1", "block2", "block2", "block2", "block2"]);
  });
  it("a negative size is an error (R: \"invalid 'times' argument\")", () => {
    expect(() => rfree1way(5, { allocRatio: -1 })).toThrow(/negative/);
  });
  it("allocRatio and strataRatio: one value or one per group, block after the first (experiments/check1351-p3t-rflen1.txt; 1.35.0 recycled)", () => {
    expect(() => rfree1way(4, { allocRatio: [2, 3] })).toThrow(/alloc_ratio/);
    expect(() => rfree1way(4, { delta: [0.5, 1], allocRatio: [2, 3, 4] })).toThrow(/alloc_ratio/);
    expect(rfree1way(4, { delta: [0.5, 1], allocRatio: [2, 3] }).groups.filter((v) => v === "C")).toHaveLength(12);
    expect(() => rfree1way(4, { strataRatio: [2, 3] })).toThrow(/strata_ratio/);
    expect(() => rfree1way(4, { blocks: 2, strataRatio: [2, 3] })).toThrow(/strata_ratio/);
    expect(rfree1way(4, { blocks: 3, strataRatio: [2, 3] }).blocks!.filter((v) => v === "block3")).toHaveLength(24);
    expect(rfree1way(4, { strataRatio: 2 }).y).toHaveLength(8);
  });
});

describe("free1way: nbins, B, and a weight of 1e8 with mu (experiments/check1351-p3t-fixes1.txt, -nbins1.txt)", () => {
  const y = [3.1, 2.2, 5.9, 4.4, 1.7, 6.3, 7.5, 2.8, 4.9, 8.1, 3.6, 6.8];
  const g = [..."AAAAAABBBBBB"];
  it("nbins: the quantiles of every response, also of weight 0 (1.35.0: of the weighted ones only)", () => {
    const f = free1way(y, g, { weights: [2, 0, 1, 3, 0, 2, 1, 1, 0, 2, 3, 1], nbins: 2 });
    expect(rel(f.coefficients[0]!, 1.0172447504021263)).toBeLessThan(1e-8);
    expect(rel(f.logLik, -16.128169256278888)).toBeLessThan(1e-10);
  });
  it("nbins 0 and fractions (the next integer), and nbins with event (not coarsened); 1.35.0: errors", () => {
    // the 24 values of experiments/check1351-p3t-nbins1.txt
    const v = [8.121, 10.551, 7.493, 14.786, 10.989, 7.539, 11.462, 12.215, 11.727, 9.084, 14.535, 11.17, 11.136, 6.356, 16.375, 12.865, 12.951, 15.832, 15.464, 14.782, 15.757, 15.346, 13.224, 7.032];
    const gg = [...Array(12).fill("A"), ...Array(12).fill("B")] as string[];
    const at = (nbins: number): number => free1way(v, gg, { nbins }).coefficients[0]!;
    expect(rel(at(0), 1.72915338012123)).toBeLessThan(1e-9);
    for (const nb of [0.2, 0.5, 1]) expect(rel(at(nb), 2.19722457733622)).toBeLessThan(1e-9);
    for (const nb of [1.2, 1.5, 1.7, 2]) expect(rel(at(nb), 1.6094379124341)).toBeLessThan(1e-9);
    for (const nb of [2.5, 3]) expect(rel(at(nb), 1.79789335210644)).toBeLessThan(1e-9);
    const event = v.map((_, i) => ![2, 14, 19].includes(i));
    expect(rel(free1way(v, gg, { nbins: 2, event }).coefficients[0]!, 1.67502584567079)).toBeLessThan(1e-9);
    expect(rel(free1way(v, gg, { nbins: 2, event: v.map(() => true) }).coefficients[0]!, 1.72915338012123)).toBeLessThan(1e-9);
  });
  it("a negative B is an error (R: \"invalid argument 'n'\")", () => {
    expect(() => free1way(y, g, { B: -1 })).toThrow(/non-negative/);
  });
  it("a weight of 1e8 with mu -1 and the cloglog link: the fit of mu 0 shifted (1.35.0: log-likelihood -Infinity)", () => {
    // R stops at its start (coefficients 0, log-likelihood -460.46, "step size ... has reduced below minstepsize");
    // the maximum does not depend on mu, so the fit is that of mu = 0 with the coefficients less mu
    const y123 = [7.62939453125e-6, 0.00039150238037109373, 1.1444091796875e-5, 9.5367431640625e-6, 1.33514404296875e-5, 1.33514404296875e-5, 9.5367431640625e-6, 1.52587890625e-5, 1.52587890625e-5, 1.33514404296875e-5, 1.1444091796875e-5, 1.33514404296875e-5, 1.33514404296875e-5];
    const g123 = [..."AAAABBBCCCCCC"];
    const w123 = [5, 1, 1, 4, 2, 4, 2, 1, 2, 2, 4, 1e8, 3];
    const f0 = free1way(y123, g123, { weights: w123, link: "cloglog" });
    const f1 = free1way(y123, g123, { weights: w123, link: "cloglog", mu: -1 });
    expect(Number.isFinite(f1.logLik)).toBe(true);
    expect(rel(f1.logLik, f0.logLik)).toBeLessThan(1e-9);
    f1.coefficients.forEach((v, i) => expect(Math.abs(v - (f0.coefficients[i]! + 1))).toBeLessThan(1e-6));
  });
  it("10000 distinct values: the steps' tridiagonal Hessian (1.35.0: dense, 35 s and 800 MB per Hessian)", () => {
    const n = 10000;
    const v = Array.from({ length: n }, (_, i) => ((i * 7919) % n) + (i < n / 2 ? 0 : 0.5));
    const t0 = performance.now();
    const f = free1way(v, v.map((_, i) => (i < n / 2 ? "A" : "B")));
    expect(Number.isFinite(f.coefficients[0]!)).toBe(true);
    noteTime(performance.now() - t0, 10000);
  });
});

describe("free1way with MPL_Jeffreys: optim stalled below the maximum (experiments/check1351-p3t-fixes1.txt)", () => {
  it("\"j46\" (a case of fuzz1351-tests-htestA2fw): R's estimate (1.35.0: 25.65 with a separation warning)", () => {
    const f = free1way([100000012, 100000012, 100000006, 100000012, 100000014, 100000008, 100000016, 100000016], [..."AAABBBBB"], { weights: [1, 2, 4, 5, 2, 0, 1, 3], link: "cloglog", MPL_Jeffreys: true });
    expect(rel(f.coefficients[0]!, 2.1418790858879166)).toBeLessThan(1e-6);
    expect(rel(f.logLik, -13.954440919905538)).toBeLessThan(1e-9);
    expect(rel(f.vcov[0]![0]!, 0.87671332715640482)).toBeLessThan(1e-5);
    expect(f.warnings).toEqual([]);
  });
});

describe("free1waySummary and free1wayConfint (experiments/check1351-p3t-fixes1.txt)", () => {
  const y = [3.1, 2.2, 5.9, 4.4, 1.7, 6.3, 7.5, 2.8, 4.9, 8.1, 3.6, 6.8];
  const f = free1way(y, [..."AAAAAABBBBBB"]);
  it("one-sided Rao: the signed root of the statistic (1.35.0: the chi-squared and its two-sided p-value)", () => {
    const l = free1waySummary(f, { test: "Rao", alternative: "less" }).test!;
    expect(rel(l.statistic, 1.5267400733722376)).toBeLessThan(1e-9);
    expect(rel(l.pValue, 0.93658717080502274)).toBeLessThan(1e-9);
    expect(l.df).toBeUndefined();
    const g = free1waySummary(f, { test: "Rao", alternative: "greater" }).test!;
    expect(rel(g.pValue, 0.063412829194977274)).toBeLessThan(1e-8);
  });
  it("a one-sided likelihood ratio test is an error, as R's", () => {
    expect(() => free1waySummary(f, { test: "LRT", alternative: "greater" })).toThrow(/one-sided/);
  });
  it("an interval that cannot be inverted: NaN with R's warning (1.35.0: uniroot's error)", () => {
    const seen: string[] = [];
    const prev = setWarningHandler((m) => void seen.push(m));
    try {
      const fit = free1way([6.7634582519531247e-6, 6.0377120971679691e-6], ["A", "B"]);
      const ci = free1wayConfint(fit, { test: "LRT" });
      expect(ci[0]!.every(Number.isNaN)).toBe(true);
    } finally {
      setWarningHandler(prev);
    }
    expect(seen).toContain("failed to compute confidence interval in confint.free1way");
  });
  it("PI of a huge shift is 1 (1.35.0: NaN)", () => {
    const fit = free1way([1, 2, 3, 10, 11, 12], [..."AAABBB"]);
    const ci = free1wayConfint(fit, { test: "Wald", what: "PI" });
    expect(fit.coefficients[0]!).toBeGreaterThan(30);
    expect(ci[0]![1]).toBe(1);
  });
});

describe("omega: the smc notes with R's final newline (experiments/fuzz1351-tests-omega.json)", () => {
  it("a singular correlation matrix: \"In smc, smcs < 0 were set to .0\\n\"", () => {
    // four observations of six items: the correlation matrix has rank 3
    const x = [[1, 2, 3, 1, 2, 4], [2, 1, 4, 3, 3, 1], [3, 3, 1, 2, 5, 2], [4, 5, 2, 4, 1, 3]];
    const m = omega(x, { nfactors: 2 }).messages;
    expect(m.filter((v) => v.startsWith("In smc")).every((v) => v.endsWith(".0\n"))).toBe(true);
    expect(m.some((v) => v.startsWith("In smc"))).toBe(true);
  });
});

describe("pwr: a sample size with an effect size of 0 (experiments/fuzz1351-tests-Bpwr.json)", () => {
  // the power is the level at every size: an error, as powerTTest's and powerPropTest's (#311); with the power exactly
  // the level 1.35.0 returned the lower end of the search (pwr: that end or "f() values at end points not of opposite
  // sign", as the rounding goes)
  it("pwrPTest, pwr2pTest, pwrNormTest, pwrTTest, pwrT2nTest, pwr2p2nTest, pwrRTest", () => {
    expect(() => pwrPTest({ h: 0, sigLevel: 0.5, power: 0.5 })).toThrow(/does not depend/);
    expect(() => pwr2pTest({ h: 0, sigLevel: 0.5, power: 0.5 })).toThrow(/does not depend/);
    expect(() => pwrNormTest({ d: 0, sigLevel: 0.5, power: 0.5 })).toThrow(/does not depend/);
    expect(() => pwrTTest({ d: 0, power: 0.8 })).toThrow(/does not depend/);
    expect(() => pwrT2nTest({ d: 0, n1: 15, sigLevel: 0.5, power: 0.5 })).toThrow(/does not depend/);
    expect(() => pwr2p2nTest({ h: 0, n2: 25, sigLevel: 0.5, power: 0.5, alternative: "greater" })).toThrow(/does not depend/);
    expect(() => pwrRTest({ r: 0, power: 0.8 })).toThrow(/does not depend/);
    expect(pwrPTest({ h: 0.2, power: 0.8 }).n).toBeGreaterThan(100);
  });
});

describe("powerAnovaTest: the groups with betweenVar 0 (experiments/fuzz1351-tests-Bpower.json)", () => {
  // as n (#311): the power is the level whatever the groups; 1.35.0 returned the lower end of the search where the
  // power was exactly the level (R: "f() values at end points not of opposite sign")
  it("an error saying the power does not depend on it", () => {
    expect(() => powerAnovaTest({ n: 20, betweenVar: 0, withinVar: 0.5, sigLevel: 0.5, power: 0.5 })).toThrow(/does not depend/);
    expect(powerAnovaTest({ n: 20, betweenVar: 1, withinVar: 3, power: 0.8 }).groups).toBeGreaterThan(2);
  });
});
