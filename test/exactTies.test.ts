// The two-sided p-values of the exact tests count the outcomes no more likely than the observed one, with a slack for
// rounding only (claude-code-work #260). The expected values are from whole numbers and fractions; R's slack of 1e-7
// takes in one more outcome in each of the first four (0.05246, 0.06251, 0.05166, 0.05228)
import { isHyperAtMost, sumWeights } from "../src/htest/core/exactTies.js";
import { describe, expect, it } from "vitest";
import { binomTest, boschlooTest, fisherTest, mantelhaenTest, poissonTest } from "../src/entries/tests.js";

const close = (actual: number, expected: number): void => expect(Math.abs(actual / expected - 1)).toBeLessThan(1e-12);

describe("outcomes slightly more likely than the observed one are left out", () => {
  it("fisherTest", () => close(fisherTest([[82, 83], [177, 260]]).pValue, 0.04304007443998108));
  it("mantelhaenTest", () => close(mantelhaenTest([[[15, 41], [20, 26]], [[10, 26], [9, 13]]], { exact: true }).pValue, 0.04502110205819155));
  it("binomTest", () => close(binomTest(1174, 3446, { p: 0.325 }).pValue, 0.049546402539194484));
  it("poissonTest", () => {
    close(poissonTest(96, { r: 117.3427 }).pValue, 0.04714530373576406);
    close(poissonTest([1174, 2272], { T: [13, 27] }).pValue, 0.049546402539194484);
  });
});

describe("outcomes exactly as likely are kept", () => {
  it("symmetric tables: twice the one-sided p-value", () => {
    for (const [a, b] of [[3, 9], [82, 120], [1450, 1620], [20793, 21172]] as const) {
      const t = [[a, b], [b, a]];
      close(fisherTest(t, { confInt: false }).pValue, 2 * fisherTest(t, { alternative: "less", confInt: false }).pValue);
      close(binomTest(a, a + b).pValue, 2 * binomTest(a, a + b, { alternative: "less" }).pValue);
      if (a < 1000) close(mantelhaenTest([t, t], { exact: true }).pValue, 2 * mantelhaenTest([t, t], { exact: true, alternative: "less" }).pValue);
    }
  });
  it("binomTest and poissonTest beside the mode", () => {
    // C(8, 2) 2^6 = C(8, 3) 2^5 (p = 1/3), and dpois(4, 5) = dpois(5, 5): every outcome is counted
    close(binomTest(2, 8, { p: 1 / 3 }).pValue, 1);
    close(poissonTest(4, { r: 5 }).pValue, 1);
  });
  it("boschlooTest: a table and the one with the groups exchanged", () => {
    const [p, q] = [boschlooTest([[700, 800], [760, 740]]).pValue, boschlooTest([[760, 740], [700, 800]]).pValue];
    close(p, q);
  });
  it("fisherTest of more columns: the likeliest table has p = 1", () => {
    expect(fisherTest([[2, 2, 2], [2, 2, 2]]).pValue).toBeCloseTo(1, 14);
    // 1/90 of the 90 tables with these margins each: all are as likely
    expect(fisherTest([[1, 0, 0, 1], [0, 1, 1, 0]]).pValue).toBeCloseTo(1, 14);
  });
});

describe("the comparison in whole numbers", () => {
  it("isHyperAtMost and sumWeights agree with the binomial coefficients", () => {
    const choose = (n: number, r: number): bigint => { let c = 1n; for (let i = 0; i < r; i++) c = (c * BigInt(n - i)) / BigInt(i + 1); return c; };
    const weights = (m: number, n: number, k: number): bigint[] => { const w: bigint[] = []; for (let x = Math.max(0, k - n); x <= Math.min(k, m); x++) w.push(choose(m, x) * choose(n, k - x)); return w; };
    const tables = [{ m: 7, n: 9, k: 6 }, { m: 12, n: 5, k: 9 }, { m: 8, n: 8, k: 5 }];
    let all = [1n];
    for (const { m, n, k } of tables) {
      const w = weights(m, n, k), lo = Math.max(0, k - n);
      for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) expect(isHyperAtMost(lo + i, lo + j, m, n, k)).toBe(w[i]! <= w[j]!);
      const next = new Array<bigint>(all.length + w.length - 1).fill(0n);
      all.forEach((a, i) => w.forEach((b, j) => { next[i + j]! += a * b; }));
      all = next;
    }
    const f = sumWeights(tables)!;
    for (let j = 0; j < all.length; j++) expect(f(j) * all[0]!).toBe(all[j]! * f(0));
  });
  it("a table far in the tail: the values that underflow are not compared one by one", { timeout: 20_000 }, () => {
    expect(fisherTest([[100000, 300000], [200000, 400000]], { confInt: false }).pValue).toBe(0);
  });
});
