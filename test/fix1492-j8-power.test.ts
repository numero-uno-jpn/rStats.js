// 1.49.2, review 3 htest4: pilot life tables, solving in small units, whole group sizes, the entry period of the
// stratified log-rank test, a true difference on the margin
import { describe, expect, it } from "vitest";
import {
  epiSsequb, epiSssupb, epiSssupc, epiSsninfb, integrate, pnorm, powerAnovaTest, powerCT, powerStratify, powerTTest, pwrT2nTest, pwr2p2nTest, qnorm, ssizeCT, ssizeStratify,
} from "../src/index.js";

describe("powerCT and ssizeCT with a pilot data set (H1, H2)", () => {
  it("every control has the event: pC 1", () => {
    for (let n = 2; n <= 30; n++) {
      const pilot = { time: Array.from({ length: n }, (_, i) => i + 1), status: new Array<number>(n).fill(1), group: new Array<string>(n).fill("C") } as never;
      for (const RR of [0.7, 1.5]) {
        const r = powerCT(pilot, 200, 200, RR);
        expect(r.pC).toBeLessThanOrEqual(1);
        expect(r.pC).toBeCloseTo(1, 13);
        expect(r.pE).toBeLessThanOrEqual(1);
        expect(ssizeCT(pilot, 0.8, 1, RR).nE).toBeGreaterThan(0);
      }
    }
  });
  it("RR above 1: no more failures than subjects left", () => {
    const pilot = { time: [1, 2, 2, 3, 4], status: [1, 1, 0, 1, 1], group: ["C", "C", "C", "C", "C"] } as never;
    const r = powerCT(pilot, 200, 200, 1.5);
    // survival of the group: each time's subjects left (B C) lose min(1, 1.5 lambda)
    const [l, d] = [[1 / 5, 1 / 4, 1 / 2, 1], [0, 1 / 3, 0, 0]];
    let [B, C, pE] = [1, 1, 0];
    l.forEach((v, i) => {
      const e = Math.min(1, 1.5 * v);
      pE += e * B * C;
      B *= 1 - e;
      C *= 1 - d[i]!;
    });
    expect(r.pE).toBeCloseTo(pE, 14);
    expect(r.pE).toBeCloseTo(0.854167, 6);
    expect(ssizeCT(pilot, 0.8, 1, 1.5).nE).toBe(119);
  });
});

describe("solving for a variance or a difference in small units (H3)", () => {
  it("has the power asked for in every unit", () => {
    for (const L of [1, 0.1, 1e-2, 1e-3, 1e-6, 1e3]) {
      const b = powerAnovaTest({ groups: 4, n: 20, withinVar: 9 * L * L, power: 0.8 }).betweenVar;
      expect(b / (L * L)).toBeCloseTo(1.722, 2);
      expect(powerAnovaTest({ groups: 4, n: 20, withinVar: 9 * L * L, betweenVar: b }).power).toBeCloseTo(0.8, 2);
      const w = powerAnovaTest({ groups: 4, n: 20, betweenVar: 1.5 * L * L, power: 0.8 }).withinVar;
      expect(Math.abs(w / (L * L) / 7.84 - 1)).toBeLessThan(2e-2);
      const d = powerTTest({ n: 20, sd: 0.2 * L, power: 0.8 }).delta;
      expect(powerTTest({ n: 20, sd: 0.2 * L, delta: d }).power).toBeCloseTo(0.8, 2);
      const s = powerTTest({ n: 20, delta: 0.2 * L, sd: null, power: 0.8 }).sd;
      expect(powerTTest({ n: 20, sd: s, delta: 0.2 * L }).power).toBeCloseTo(0.8, 2);
    }
  });
});

describe("epi functions (H4, H7)", () => {
  it("a whole group size stays", () => {
    const pick = (r: ReturnType<typeof epiSssupc>): number[] => [r.nTreat, r.nControl];
    expect(pick(epiSssupc(30, 20, 10, 5, { n: 21, r: 0.4 }))).toEqual([6, 15]);
    expect(pick(epiSssupc(30, 20, 10, 5, { n: 350, r: 0.4 }))).toEqual([100, 250]);
    expect(epiSssupc(30, 20, 10, 5, { n: 21, r: 0.4 }).power).toBeCloseTo(pnorm(5 / (10 * Math.sqrt(1 / 6 + 1 / 15)) - (qnorm(0.95) as number)) as number, 12);
    // totals c (1 + h / 10) with the control group c a whole number
    for (let c = 10; c <= 300; c += 10) for (let h = 1; h <= 30; h++) {
      const n = c + (c * h) / 10;
      expect(pick(epiSssupc(30, 20, 10, 5, { n, r: h / 10 }))).toEqual([n - c, c]);
    }
  });
  it("a true difference on the margin: the size is infinite", () => {
    for (const [a, b, d] of [[0.3, 0.2, 0.1], [0.35, 0.3, 0.05], [0.5, 0.4, 0.1], [0.4, 0.3, 0.1]] as const) {
      expect(epiSssupb(a, b, d, { power: 0.8 }).nTotal).toBe(Infinity);
      expect(epiSsequb(a, b, d, { power: 0.8 }).nTotal).toBe(Infinity);
      expect(epiSsninfb(b, a, d, { power: 0.8 }).nTotal).toBe(Infinity);
    }
    expect(epiSssupc(2.5, 2, 1, 0.5, { power: 0.8 }).nTotal).toBe(Infinity);
    expect(() => epiSssupb(0.3, 0.2, 0.1001, { power: 0.8 })).toThrow("not reachable");
    expect(epiSssupb(0.3, 0.2, 0.0999, { power: 0.8 }).nTotal).toBeLessThan(1e9);
  });
});

describe("powerStratify and ssizeStratify (H5, H6)", () => {
  it("the size of a trial with entry over the first unit of time", () => {
    const [T, h, HR, P] = [5, 0.1, 0.5, 0.5];
    const events = (l: number): number => integrate((u: number) => 1 - Math.exp(-l * (T - u)), 0, 1).value;
    const mu2 = Math.log(HR) ** 2 * P * (1 - P) * (P * events(h * HR) + (1 - P) * events(h));
    const n = ((qnorm(0.95) as number) + (qnorm(0.9) as number)) ** 2 / mu2;
    expect(ssizeStratify(0.9, T, [1], [P], HR, [h])).toBe(Math.ceil(n));
    // the example of the text: entry over 4 years, 1 more year, a hazard of 0.1 per year
    const years = (l: number): number => integrate((u: number) => 1 - Math.exp(-l * (5 - u)), 0, 4).value / 4;
    const m2 = Math.log(HR) ** 2 * P * (1 - P) * (P * years(h * HR) + (1 - P) * years(h));
    expect(ssizeStratify(0.9, 5 / 4, [1], [P], HR, [0.4])).toBe(Math.ceil(((qnorm(0.95) as number) + (qnorm(0.9) as number)) ** 2 / m2));
  });
  it("a study that ends before the entry, and proportions that do not sum to 1, are errors", () => {
    expect(() => ssizeStratify(0.9, 0.9, [1], [0.5], 0.5, [0.1])).toThrow("'timeUnit' must be at least 1");
    for (const g of [[0.4, 0.4], [1, 1]]) {
      expect(() => powerStratify(146, 1.25, g, [0.5, 0.5], 1 / 1.91, [2.303, 1.139])).toThrow("'gVec' must sum to 1");
    }
    expect(powerStratify(146, 1.25, [0.333, 0.333, 0.333], [0.5, 0.5, 0.5], 0.6, [2, 1, 1])).toBeGreaterThan(0.5);
  });
});

describe("sizes as strings (H9)", () => {
  it("are an error, not joined", () => {
    expect(() => pwrT2nTest({ n1: "20", n2: "30", d: 0.5 } as never)).toThrow(TypeError);
    expect(() => pwr2p2nTest({ n1: "20", n2: "30", h: 0.5 } as never)).toThrow(TypeError);
  });
});
