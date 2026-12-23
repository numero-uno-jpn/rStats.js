import { describe, expect, it } from "vitest";
import { pf, powerPropTest, qf, setSeed, tTest, wilcoxTest } from "../src/index.js";
import { rq, rqSummary } from "../src/entries/regression.js";
import { bartlettTest, pageTest } from "../src/entries/tests.js";

const relative = (a: number, b: number): number => Math.abs(a - b) / Math.abs(b);

describe("pf and qf of two huge degrees of freedom far from 1 (O10)", () => {
  it("a small quantile keeps its digits", () => {
    // near 0 the lower tail is q^(df1/2) times a constant
    const [m, n] = [1e19, 1e12];
    const at = (q: number): number => pf(q, m, n, { logP: true });
    for (const q of [1e-16, 1e-17, 1e-40, 1e-200]) expect(relative(at(q) - at(q * 10), -(m / 2) * Math.LN10)).toBeLessThan(1e-6);
    expect(relative(at(1e-17), -115129246091154440000)).toBeLessThan(1e-12);
  });
  it("no gap where the normal density underflows by far (r beyond 1e8)", () => {
    let last = -Infinity;
    for (let t = -14; t < 14; t += 0.05) {
      const p = pf(Math.exp(t), 1e20, 1e15, { logP: true });
      expect(p, String(t)).toBeGreaterThanOrEqual(last);
      last = p;
    }
  });
  it("qf takes log probabilities back, both tails", () => {
    for (const [m, n] of [[1e19, 1e12], [1e20, 1e15], [3e19, 1e19]] as const) {
      for (const q of [1e-250, 1e-20, 1e-14, 1e-5, 0.045, 0.3, 0.9, 1.1, 40, 1e8]) {
        const lowerTail = q < 1;
        expect(relative(qf(pf(q, m, n, { logP: true, lowerTail }), m, n, { logP: true, lowerTail }), q), `${m} ${n} ${q}`).toBeLessThan(1e-9);
      }
    }
  });
});

describe("rqSummary with se = boot on a line far from the origin (O12)", () => {
  it("a standard error within the rounding of the origin is 0", () => {
    const x = [1, 5, 7, 4, 6, 7, 1, 3, 0, 2, 7, 6, 6, 2], g = [0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1];
    for (const origin of [0, 2000, 45000]) {
      for (const u of [1, 0.1, 1 / 3, 7]) {
        setSeed(1);
        const c = rqSummary(rq("y ~ x + g", { x: x.map((v) => (v + origin) * u), y: x.map((v) => 3 * v * u), g }), { se: "boot" }).coefficients;
        expect(c.map((r) => r.stdError), `${origin} ${u}`).toEqual([0, 0, 0]);
        expect(c.map((r) => r.statistic), `${origin} ${u}`).toEqual([origin === 0 ? NaN : -Infinity, Infinity, NaN]);
      }
    }
  });
});

describe("callbacks of a Map's forEach (O13)", () => {
  it("the key is no argument", () => {
    const x = [1, 2, 3, 4, 7], groups = [[1, 2, 3], [2, 3, 5], [4, 4, 1], [3, 1, 2]];
    const p = (f: (...all: never[]) => { pValue: number }, value: unknown, key: string | number): number => {
      let out = NaN;
      new Map([[key, value]]).forEach((...all) => { out = f(...(all as unknown as never[])).pValue; });
      return out;
    };
    for (const key of ["a", 1]) {
      expect(p(tTest as never, x, key)).toBe(tTest(x).pValue);
      expect(p(wilcoxTest as never, x, key)).toBe(wilcoxTest(x).pValue);
      expect(p(bartlettTest as never, groups, key)).toBe(bartlettTest(groups).pValue);
      expect(p(pageTest as never, groups, key)).toBe(pageTest(groups).pValue);
    }
    expect(() => tTest(x, "a" as never)).toThrow("'y' must be a numeric sample, not a string");
    expect(() => wilcoxTest(x, "a" as never)).toThrow("'y' must be a numeric sample, not a string");
  });
});

describe("powerPropTest gives proportions in [0, 1] (O14)", () => {
  const power = (o: object): number => powerPropTest({ ...o, power: null }).power;
  it("the root inside where the search left the interval", () => {
    const o = { n: 3.24, p2: 0.9506, sigLevel: 3.57e-4 };
    const r = powerPropTest({ ...o, power: 0.00123 });
    expect(r.p1).toBeCloseTo(0.77905, 4); // R: 1.0154
    expect(power({ ...o, p1: r.p1 })).toBeCloseTo(0.00123, 10);
    expect(r.warnings).toEqual([]);
    // mirrored: 1 - p1 for p2 and 1 - p2 for p1
    expect(powerPropTest({ n: 3.24, p1: 1 - 0.9506, sigLevel: 3.57e-4, power: 0.00123 }).p2).toBeGreaterThan(0.2);
  });
  it("the other side of the known proportion, with R's warning", () => {
    const r = powerPropTest({ n: 10, p1: 0.8, power: 0.9 }); // R: 1.0937
    expect(r.p2).toBeCloseTo(0.14611, 4);
    expect(r.warnings).toEqual(["No p2 in [p1, 1] can be found to achieve the desired power"]);
    expect(power({ n: 10, p1: 0.8, p2: r.p2 })).toBeCloseTo(0.9, 10);
  });
  it("an error where no proportion has the power", () => {
    expect(() => powerPropTest({ n: 5, p2: 0.5, power: 0.99 })).toThrow("No p1 in [0, 1] can be found"); // R: 1.1753
    expect(() => powerPropTest({ n: 5, p1: 0.5, power: 0.99 })).toThrow("No p2 in [0, 1] can be found");
  });
});
