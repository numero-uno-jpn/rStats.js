// pairedPropDiffCI (1.52.3, claude-code-work #284) against PropCIs::scoreci.mp (five cases given with the request, R 4.5.2, and 240 random
// tables, R 4.6.2),
// against a maximum of the trinomial likelihood searched here, and against McNemar's test (experiments/tango-284).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { qnorm } from "../src/index.js";
import { mcnemarTest, pairedPropDiffCI } from "../src/entries/tests.js";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/pairedPropDiffCI.json", import.meta.url), "utf8")) as {
  cases: { b: number; c: number; n: number; level: number; lower: number; upper: number }[];
  random: { rows: [number, number, number, number, number, number][] };
};
const table = (b: number, c: number, n: number): number[][] => [[n - b - c, b], [c, 0]];

/** The score statistic with the restricted maximum found by a golden-section search of the trinomial likelihood */
function statistic(b: number, c: number, n: number, d: number): number {
  const part = (k: number, p: number): number => (k === 0 ? 0 : p <= 0 ? -Infinity : k * Math.log(p));
  const L = (q: number): number => part(b, q + d) + part(c, q) + part(n - b - c, 1 - 2 * q - d);
  let lo = Math.max(0, -d), hi = (1 - d) / 2;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 100; i++) { const u = hi - g * (hi - lo), v = lo + g * (hi - lo); if (L(u) > L(v)) hi = v; else lo = u; }
  return (b - c - n * d) / Math.sqrt(n * (lo + hi + d * (1 - d)));
}

describe("pairedPropDiffCI", () => {
  for (const { b, c, n, level, lower, upper } of fixture.cases) {
    it(`PropCIs, b ${b}, c ${c}, n ${n}, level ${level}`, () => {
      const r = pairedPropDiffCI(table(b, c, n), { confLevel: level });
      expect(Math.abs(r.confInt[0] + upper)).toBeLessThan(2e-7);
      expect(Math.abs(r.confInt[1] + lower)).toBeLessThan(2e-7);
      expect(r.estimate).toBeCloseTo((b - c) / n, 15);
      expect(r.confLevel).toBe(level);
    });
  }

  it("PropCIs on 240 random tables (n 2 to 1e6, levels 0.5 to 0.999): within the 1e-7 or so where its search stops", () => {
    expect(fixture.random.rows).toHaveLength(240);
    for (const [b, c, n, confLevel, lower, upper] of fixture.random.rows) {
      const [lo, hi] = pairedPropDiffCI(table(b, c, n), { confLevel }).confInt;
      expect(Math.max(Math.abs(lo + upper), Math.abs(hi + lower)), `b ${b}, c ${c}, n ${n}, level ${confLevel}`).toBeLessThan(5e-7);
    }
  });

  it("the limits are where the score statistic is z", () => {
    for (const [b, c, n] of [[53, 16, 300], [5, 5, 10], [2, 7, 31], [1, 0, 44], [12, 30, 45]] as const) {
      const [lo, hi] = pairedPropDiffCI(table(b, c, n), { confLevel: 0.9 }).confInt;
      expect(statistic(b, c, n, lo)).toBeCloseTo(qnorm(0.95) as number, 5);
      expect(statistic(b, c, n, hi)).toBeCloseTo(qnorm(0.05) as number, 5);
    }
  });

  it("leaves out 0 when McNemar's test without correction rejects, and turns with the table", () => {
    for (let b = 0; b <= 14; b++) for (let c = 0; c <= 14; c++) {
      if (b + c === 0) continue;
      const [lo, hi] = pairedPropDiffCI([[3, b], [c, 9]]).confInt, [lo2, hi2] = pairedPropDiffCI([[9, c], [b, 3]]).confInt;
      expect(lo > 0 || hi < 0).toBe(mcnemarTest([[3, b], [c, 9]], { correct: false }).pValue < 0.05);
      expect(lo2).toBeCloseTo(-hi, 14);
      expect(hi2).toBeCloseTo(-lo, 14);
    }
  });

  it("ends and tables without discordant pairs", () => {
    expect(pairedPropDiffCI([[0, 3], [0, 0]]).confInt[1]).toBe(1);
    expect(pairedPropDiffCI([[0, 0], [3, 0]]).confInt[0]).toBe(-1);
    const { estimate, confInt: [lo, hi] } = pairedPropDiffCI([[4, 0], [0, 6]]);
    expect(estimate).toBe(0);
    expect(hi).toBeCloseTo(0.27753279986288926, 12);
    expect(lo).toBeCloseTo(-hi, 14);
  });

  it("two samples: the proportion of the first category, or of the one the levels put first", () => {
    const x = [1, 1, 1, 0, 0, 1, null, 1], y = [1, 0, 0, 0, 1, 0, 1, NaN];
    const r = pairedPropDiffCI(x as number[], y, { levels: { x: [1, 0] } });
    expect(r).toMatchObject({ event: "1", n: 6, proportions: [4 / 6, 2 / 6] });
    expect(r.estimate).toBeCloseTo(2 / 6, 15);
    expect(r.confInt).toEqual(pairedPropDiffCI([[1, 3], [1, 1]]).confInt);
    expect(pairedPropDiffCI(x as number[], y)).toMatchObject({ event: "0", proportions: [2 / 6, 4 / 6] });
    expect(r.dataUsage).toMatchObject({ nInput: 8, nUsed: 6 });
    // one sample with one category only
    expect(pairedPropDiffCI(["yes", "yes", "yes"], ["no", "yes", "no"], { levels: { y: ["yes", "no"] } })).toMatchObject({ event: "yes", proportions: [1, 1 / 3] });
    expect(pairedPropDiffCI(["yes", "yes", "yes"], ["no", "yes", "no"]).proportions).toEqual([0, 2 / 3]);
  });

  it("input that has no answer is an error", () => {
    expect(() => pairedPropDiffCI([[0, 0], [0, 0]])).toThrow(/no pairs/);
    expect(() => pairedPropDiffCI([[1, 2, 3], [4, 5, 6], [7, 8, 9]])).toThrow(/2 x 2/);
    expect(() => pairedPropDiffCI([[1, -2], [3, 4]])).toThrow(/nonnegative/);
    expect(() => pairedPropDiffCI(["a", "b", "c"], ["a", "b", "b"])).toThrow(/two categories/);
    expect(() => pairedPropDiffCI(["a", "a"], ["a", "a"])).toThrow(/found 1/);
    expect(() => pairedPropDiffCI(["a", "b"], ["a"])).toThrow(/same length/);
    expect(() => pairedPropDiffCI(["a", "b"], ["b", "a"], { levels: { x: ["a", "b"], y: ["b", "a"] } })).toThrow(/same order/);
    expect(() => pairedPropDiffCI([[1, 2], [3, 4]], { confLevel: 1 })).toThrow(/confLevel/);
    expect(() => pairedPropDiffCI([[1, 2], [3, 4]], { levels: { x: ["a", "b"] } })).toThrow(/levels apply/);
  });
});
