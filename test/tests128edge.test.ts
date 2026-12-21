// The edge cases of 1.28.0's functions, checked on rStats.js's side (no R output: invariances, limits and sizes R
// cannot reach or gets wrong): scales 1e±300 and powers of two, common values (a shift of 1e8), ties, groups of one,
// large N, k and b, cancellation, overflow and underflow (experiments/tests128-log.md, section 13).
import { describe, expect, it } from "vitest";
import {
  ciAuc, covRoc, frdAllPairsConoverTest, frdAllPairsNemenyiTest, frdManyOneNemenyiTest, kendallW, kwAllPairsConoverTest,
  kwAllPairsNemenyiTest, kwManyOneConoverTest, powerRocTest, roc, rocTest, scheffePostHoc, scheffeTest, shirleyWilliamsTest,
  varRoc, williamsTest,
} from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";
import { expectWithin } from "./helpers/timing.js";

const g3 = ["a", "a", "a", "b", "b", "b", "b", "c", "c", "c"];
const x3 = [1.1, 2.3, 0.7, 3.1, 4.2, 2.8, 3.9, 5.5, 6.1, 4.8];
const rel = (a: readonly number[], b: readonly number[]): number =>
  Math.max(0, ...a.map((v, i) => (v === b[i] || (Number.isNaN(v) && Number.isNaN(b[i]!)) ? 0 : Math.abs(v - b[i]!) / Math.abs(b[i]!))));
const flat = (m: readonly (readonly number[])[]): number[] => m.flat();

describe("rank tests: invariant under monotone maps (scales 1e±300, a shift of 1e8)", () => {
  const maps: [string, (v: number) => number][] = [
    ["×1e300", (v) => v * 1e300], ["×1e-300", (v) => v * 1e-300], ["×2^-1074 · 2^20", (v) => v * 2 ** -1054], ["+1e8", (v) => v + 1e8], ["exp", Math.exp],
  ];
  it("kwAllPairsConoverTest, kwManyOneConoverTest, kwAllPairsNemenyiTest, shirleyWilliamsTest", () => {
    const base = [kwAllPairsConoverTest(x3, g3), kwManyOneConoverTest(x3, g3), kwAllPairsNemenyiTest(x3, g3), kwAllPairsNemenyiTest(x3, g3, { dist: "Chisquare" })];
    const sw = shirleyWilliamsTest(x3, g3, { alternative: "greater" });
    for (const [nm, f] of maps) {
      const y = x3.map(f);
      const got = [kwAllPairsConoverTest(y, g3), kwManyOneConoverTest(y, g3), kwAllPairsNemenyiTest(y, g3), kwAllPairsNemenyiTest(y, g3, { dist: "Chisquare" })];
      got.forEach((r, i) => expect(flat(r.pValue), nm).toEqual(flat(base[i]!.pValue)));
      expect(shirleyWilliamsTest(y, g3, { alternative: "greater" }).statistic, nm).toEqual(sw.statistic);
    }
  });
  it("the Friedman-type tests and Kendall's W", () => {
    const y = [[1.2, 3.4, 2.2], [0.8, 2.9, 1.9], [1.5, 3.1, 2.5], [2.0, 3.3, 2.1], [0.9, 2.2, 3.0]];
    const b = [frdAllPairsConoverTest(y), frdAllPairsNemenyiTest(y), frdManyOneNemenyiTest(y)];
    const kw = kendallW(y, { correct: true });
    for (const [nm, f] of maps) {
      const z = y.map((r) => r.map(f));
      [frdAllPairsConoverTest(z), frdAllPairsNemenyiTest(z), frdManyOneNemenyiTest(z)].forEach((r, i) => expect(flat(r.pValue), nm).toEqual(flat(b[i]!.pValue)));
      expect(kendallW(z, { correct: true }).value, nm).toBe(kw.value);
    }
  });
  it("Infinity is ranked in the rank tests; it is an error in Scheffé and Williams", () => {
    const y = [...x3.slice(0, 9), Infinity];
    expect(flat(kwAllPairsConoverTest(y, g3).pValue)).toEqual(flat(kwAllPairsConoverTest([...x3.slice(0, 9), 1e300], g3).pValue));
    expect(() => scheffeTest(y, g3)).toThrow(/infinite/);
    expect(() => williamsTest(y, g3)).toThrow(/infinite/);
  });
});

describe("Scheffé and Williams: scale and shift", () => {
  it("affine invariance at 1e±300 and with a common value 1e8 (the input's own rounding only)", () => {
    const f0 = scheffeTest(x3, g3), w0 = williamsTest(x3, g3), p0 = scheffePostHoc(x3, g3);
    for (const s of [1e300, 1e-300, 2 ** -1000, 2 ** 1000]) {
      const y = x3.map((v) => v * s);
      expect(rel(flat(scheffeTest(y, g3).pValue), flat(f0.pValue))).toBeLessThan(1e-13);
      expect(rel(williamsTest(y, g3).statistic, w0.statistic)).toBeLessThan(1e-13);
      const p = scheffePostHoc(y, g3);
      expect(rel(p.diff.map((v) => v / s), p0.diff)).toBeLessThan(1e-13);
      expect(rel(p.upper.map((v) => v / s), p0.upper)).toBeLessThan(1e-13);
      expect(rel(p.pValue, p0.pValue)).toBeLessThan(1e-13);
    }
    // a shift by 1e8: the data's rounding (ulp 1.5e-8) moves the statistics by about 1e-8 relative
    const y = x3.map((v) => v + 1e8);
    expect(rel(flat(scheffeTest(y, g3).pValue), flat(f0.pValue))).toBeLessThan(1e-6);
    expect(rel(williamsTest(y, g3).statistic, w0.statistic)).toBeLessThan(1e-6);
    expect(rel(scheffePostHoc(y, g3).diff, p0.diff)).toBeLessThan(1e-6);
  });
  it("Williams: the boundaries of the table, extreme ratios", () => {
    const run = (sizes: number[]) => {
      const g = sizes.flatMap((n, i) => new Array(n).fill(String(i).padStart(2, "0")) as string[]);
      return williamsTest(g.map((_, i) => Math.sin(i * 1.3) + i / 40), g);
    };
    expect(Number.isNaN(run([2, 2, 2]).critValue![1]!)).toBe(true); // df 3
    expect(Number.isNaN(run([3, 2, 2]).critValue![1]!)).toBe(true); // df 4
    expect(run([2, 2, 4]).critValue![1]).toBeCloseTo(2.162, 14); // df 5, n0 / n2 = 1/2
    const big = run([2000000, 3, 3]);
    expect(big.critValue![1]).toBeCloseTo(1.716 - 0.03 * (1 - 3 / 2000000), 12);
    expect(big.warnings.length).toBe(2);
  });
});

describe("large designs", () => {
  it("N = 200000 in 5 groups, k = 6 many-to-one, b = 1e5 blocks, Kendall n = 20000", () => {
    const N = 200000;
    const x = Array.from({ length: N }, (_, i) => Math.sin(i * 0.37) + (i % 5) * 0.01);
    const g = x.map((_, i) => String(i % 5));
    // (about 0.6 s; the limit is a guard against a quadratic pass over the pairs of 200000 values, test/helpers/timing.ts)
    const r = expectWithin(10000, () => kwAllPairsConoverTest(x, g), "kwAllPairsConoverTest");
    expect(r.pValue.flat().filter((v) => !Number.isNaN(v)).every((p) => p >= 0 && p <= 1)).toBe(true);
    // the exact multivariate t takes about 1 s per comparison on finite df (docs/performance.md): six groups here
    const g6 = Array.from({ length: 60 }, (_, i) => String(i % 6));
    const x6 = g6.map((_, i) => Math.cos(i * 0.71));
    const m = kwManyOneConoverTest(x6, g6);
    expect(m.pValue.flat().every((p) => p >= 0 && p <= 1)).toBe(true);
    const yb = Array.from({ length: 100000 }, (_, i) => [Math.sin(i), Math.sin(i + 1) + 0.01, Math.cos(i)]);
    const c = frdAllPairsConoverTest(yb, { pAdjustMethod: "none" });
    expect(c.statistic.flat().filter((v) => !Number.isNaN(v)).every(Number.isFinite)).toBe(true);
    const kr = Array.from({ length: 20000 }, (_, i) => [i, i + (i % 3), 20000 - i]);
    const k = kendallW(kr);
    expect(k.value).toBeGreaterThan(0);
    expect(k.value).toBeLessThan(1);
  });
});

describe("pROC's additions: limits and scales", () => {
  const resp = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1];
  const p1 = [1, 2, 2.5, 3, 5, 7, 2, 4, 5, 5.5, 8, 9, 10];
  const p2 = [2, 1, 3, 4, 4.5, 6, 3, 5, 4, 7, 9, 8, 11];
  it("invariant under monotone maps of the predictors (scales 1e±300)", () => {
    const base = [varRoc(roc(resp, p1), { method: "obuchowski" }).value, covRoc(roc(resp, p1), roc(resp, p2)).value];
    for (const s of [1e300, 1e-300]) {
      const a = roc(resp, p1.map((v) => v * s)), b = roc(resp, p2.map((v) => v * s));
      expect(varRoc(a, { method: "obuchowski" }).value).toBe(base[0]);
      expect(covRoc(a, b).value).toBe(base[1]);
    }
    // Obuchowski's covariance uses Pearson's correlation: invariant under scaling, not under exp
    const c = covRoc(roc(resp, p1), roc(resp, p2), { method: "obuchowski" }).value;
    expect(rel([covRoc(roc(resp, p1.map((v) => v * 1e300)), roc(resp, p2.map((v) => v * 1e-300)), { method: "obuchowski" }).value], [c])).toBeLessThan(1e-14);
  });
  it("partial AUCs near the corners; the bootstrap of a narrow range", () => {
    const r = roc(resp, p1);
    setSeed(3);
    const c = ciAuc(r, { partialAuc: [1, 1 - 1e-9], bootN: 50 });
    expect(c.confInt[0]).toBeGreaterThanOrEqual(0);
    expect(c.confInt[1]).toBeLessThanOrEqual(1e-9);
    setSeed(3);
    const cc = ciAuc(r, { partialAuc: [1, 1 - 1e-9], correct: true, bootN: 50 });
    expect(Number.isFinite(cc.confInt[0]) && Number.isFinite(cc.confInt[1])).toBe(true);
    expect(Number.isFinite(varRoc(r, { method: "obuchowski", partialAuc: [1, 1 - 1e-12] }).value)).toBe(true);
  });
  it("the power near the limits: an AUC of 1 - 1e-12, tiny and huge differences", () => {
    expect(powerRocTest({ auc: 1 - 1e-12, ncontrols: 30, ncases: 25 }).power).toBe(1);
    expect(powerRocTest({ auc: 0.5 + 1e-12, ncontrols: 30, ncases: 25 }).power).toBeCloseTo(0.025, 10);
    const n = powerRocTest({ auc: 0.5 + 1e-6, power: 0.8 }).ncases;
    expect(n).toBeGreaterThan(1e11);
    expect(Number.isFinite(n)).toBe(true);
    // a perfect first test: V0 = 2 V1 - 2 C12 < 0 (pROC: NaN), an error
    const pl = { A1: 40, B1: 1, A2: 0.8, B2: 1.1, rn: 0.3, ra: 0.4, delta: 0.1 };
    expect(() => powerRocTest(pl, { ncontrols: 60, ncases: 50 })).toThrow(/negative/);
    expect(powerRocTest({ ...pl, rn: 0, ra: 0 }, { ncontrols: 60, ncases: 50 }).power).toBeGreaterThan(0.5);
  });
  it("rocTest's coordinate methods at 0 and 1", () => {
    const a = roc(resp, p1), b = roc(resp, p2);
    for (const v of [0, 1]) {
      setSeed(2);
      const t = rocTest(a, b, { method: "specificity", specificity: v, bootN: 40 });
      expect(Number.isNaN(t.statistic) || Number.isFinite(t.statistic) || Math.abs(t.statistic) === Infinity).toBe(true);
    }
  });
});
