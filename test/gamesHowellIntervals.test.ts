// gamesHowellIntervals (1.52.2, claude-code-work #272) against the formula in R 4.6.2 and PMCMRplus's p-values
// (experiments/games-howell-1522/games-howell.R). R's ptukey and qtukey are right to about 6 and 4 digits here (D0005), so the p-values and limits are
// compared to that; the limits are also checked against ptukey, whose upper tail at them is 1 - confLevel.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ptukey } from "../src/index.js";
import { gamesHowellIntervals, gamesHowellTest, TukeyHSD } from "../src/entries/tests.js";

interface Level { level: number; diff: number[]; lwr: number[]; upr: number[]; df: number[] }
interface Case { name: string; x: number[]; g: string[]; pmcmr: number[]; levels: Level[] }
const text = JSON.parse(readFileSync(new URL("./fixtures/gamesHowellIntervals.json", import.meta.url), "utf8")) as {
  cases: { name: string; x: string[]; g: string[]; pmcmr: string[]; levels: { level: string; diff: string[]; lwr: string[]; upr: string[]; df: string[] }[] }[];
};
const nums = (v: string[]): number[] => v.map(Number);
const cases: Case[] = text.cases.map((c) => ({
  ...c, x: nums(c.x), pmcmr: nums(c.pmcmr),
  levels: c.levels.map((l) => ({ level: Number(l.level), diff: nums(l.diff), lwr: nums(l.lwr), upr: nums(l.upr), df: nums(l.df) })),
}));
const gap = (a: readonly number[], b: readonly number[]): number => (a.length === b.length ? Math.max(...a.map((v, i) => Math.abs(v - b[i]!) / Math.max(1, Math.abs(b[i]!)))) : Infinity);

describe("gamesHowellIntervals", () => {
  it("reads four cases at three levels", () => expect(cases.map((c) => c.levels.length)).toEqual([3, 3, 3, 3]));
  for (const c of cases) for (const l of c.levels) {
    it(`${c.name}, level ${l.level}: R's formula and PMCMRplus's p-values`, () => {
      const r = gamesHowellIntervals(c.x, c.g, { confLevel: l.level });
      const k = new Set(c.g).size;
      expect(gap(r.diff, l.diff)).toBeLessThan(1e-12);
      expect(gap(r.df, l.df)).toBeLessThan(1e-10);
      expect(gap(r.pAdj, c.pmcmr)).toBeLessThan(1e-6);
      expect(gap(r.lwr, l.lwr)).toBeLessThan(1e-3);
      expect(gap(r.upr, l.upr)).toBeLessThan(1e-3);
      expect(r.confLevel).toBe(l.level);
      r.diff.forEach((d, i) => {
        const p = r.pAdj[i]!;
        expect(r.lwr[i]! > 0 || r.upr[i]! < 0).toBe(p < 1 - l.level);
        expect(r.upr[i]! - d).toBeCloseTo(d - r.lwr[i]!, 10);
        const test = gamesHowellTest(c.x, c.g);
        const q = test.statistic[r.i[i]! - 2]![r.j[i]! - 1]!;
        expect(p).toBe(test.pValue[r.i[i]! - 2]![r.j[i]! - 1]!);
        const quantile = ((r.upr[i]! - d) / d) * q;
        expect(ptukey(quantile, k, r.df[i]!)).toBeCloseTo(l.level, 9);
      });
    });
  }
  const c = cases[1]!;
  it("has the pairs, names and forms of TukeyHSD", () => {
    const a = gamesHowellIntervals(c.x, c.g), t = TukeyHSD(c.x, c.g);
    expect([a.names, a.i, a.j]).toEqual([t.names, t.i, t.j]);
    expect(gap(a.diff, t.diff)).toBeLessThan(1e-13);
    const samples = ["a", "b", "c", "d"].map((v) => c.x.filter((_, i) => c.g[i] === v));
    const s = gamesHowellIntervals(samples, { confLevel: 0.9 });
    expect(s.names).toEqual(["2-1", "3-1", "4-1", "3-2", "4-2", "4-3"]);
    expect(s.lwr).toEqual(gamesHowellIntervals(c.x, c.g, { confLevel: 0.9 }).lwr);
    expect(gamesHowellIntervals(c.x, c.g, { levels: { g: ["d", "c", "b", "a"] } }).names[0]).toBe("c-d");
  });
  it("is NaN where the pair has no test, and an error for an impossible level", () => {
    const r = gamesHowellIntervals([[1, 2, 3], [5], [4, 6, 9]]);
    expect(r.diff[0]).toBe(3);
    expect([r.lwr[0], r.upr[0], r.pAdj[0]]).toEqual([NaN, NaN, NaN]);
    expect(Number.isFinite(r.lwr[1]!)).toBe(true);
    const flat = gamesHowellIntervals([[1, 1, 1], [5, 5]]);
    expect([flat.lwr[0], flat.pAdj[0]]).toEqual([NaN, NaN]);
    expect(() => gamesHowellIntervals(c.x, c.g, { confLevel: 95 })).toThrow(RangeError);
    expect(() => gamesHowellIntervals([[1, 2, 3]])).toThrow(RangeError);
  });
  it("keeps the units of the data and leaves out missing values", () => {
    const r = gamesHowellIntervals(c.x, c.g), big = gamesHowellIntervals(c.x.map((v) => v * 2 ** 600), c.g);
    expect(big.upr.map((v) => v / 2 ** 600)).toEqual(r.upr);
    const m = gamesHowellIntervals([...c.x, NaN], [...c.g, "a"]);
    expect(m.lwr).toEqual(r.lwr);
  });
});
