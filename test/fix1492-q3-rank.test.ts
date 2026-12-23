import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/entries/regression.js";

// Review 4, round 2, robustord R2 and R3: rank limits of tied data are those of the path without ties
const limits = (d: Record<string, number[]>, formula: string, tau: number, level = 0.9): number[] =>
  rqSummary(rq(formula, d, { tau }), { se: "rank", level }).coefficients.flatMap((c) => [c.lower!, c.upper!]);
const mix = (n: number, k: number): number[] => { let s = k; const at = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1); [at[i], at[j]] = [at[j]!, at[i]!]; } return at; };
const same = (a: readonly number[], b: readonly number[]): void => a.forEach((v, i) => (Number.isFinite(v) ? expect(Math.abs(v - b[i]!)).toBeLessThan(1e-6 * (1 + Math.abs(v))) : expect(b[i]).toBe(v)));

const small = { x: [7, 5, 5, 5, 6, 4, 4, 5, 7, 6, 1, 8, 2, 6, 3, 8, 6, 2, 5, 6], y: [4, 2, 2, 2, 3, 0, 4, 4, 5, 6, 1, 7, 1, 1, 0, 3, 2, 3, 2, 4] };
const years = { x: [2015, 2018, 2011, 2012, 2017, 2016, 2017, 2015, 2018, 2011, 2013, 2012], y: [1, 3, 2, 4, 6, -1, 5, 2, 5, 0, -1, 3] };
const stopped = { x: [2017, 2011, 2010, 2011, 2013, 2011, 2016, 2017, 2012, 2016, 2011, 2013], y: [4, 3, -1, 0, 2, 0, 5, 6, 1, 5, 0, 3] };

describe("rqSummary, rank limits of tied data (1.49.2, R2 and R3)", () => {
  it.each([["integers", small, "y ~ x", 0.5], ["years", years, "y ~ x + I(x^2)", 0.4], ["years 2", stopped, "y ~ x + I(x^2)", 0.5]] as const)("%s: the order of the rows does not matter", (_, d, f, tau) => {
    const want = limits(d, f, tau);
    for (let k = 1; k <= 20; k++) { const p = mix(d.x.length, k); same(want, limits({ x: p.map((i) => d.x[i]!), y: p.map((i) => d.y[i]!) }, f, tau)); }
  });

  it("the limits are among those of the data with a noise of 1e-6, the lower one the only one there is", () => {
    const want = limits(small, "y ~ x", 0.5), seen = [new Set<number>(), new Set<number>()];
    let s = 7;
    for (let k = 0; k < 60; k++) {
      const y = small.y.map((v) => { s = (s * 48271) % 2147483647; return v + 1e-6 * (s / 2147483647 - 0.5); });
      const got = limits({ x: small.x, y }, "y ~ x", 0.5);
      [2, 3].forEach((i, m) => seen[m]!.add(Math.round(got[i]! * 1e4) / 1e4));
    }
    expect([...seen[0]!]).toEqual([0.2939]);
    expect(want[2]).toBeCloseTo(0.29386, 4);
    expect([...seen[1]!]).toContain(Math.round(want[3]! * 1e4) / 1e4);
  });

  it("where every small noise gives one limit, that is the limit (quantreg 300 times: experiments/fix1492/Q3/01-rank-noise.R)", () => {
    // (the second: quantreg itself gives 2.2832832 for the data without the noise)
    const one = { x: [4, 4, 1, 3, 3, 1, 3, 1], y: [4, 6, 1, 7, 4, 3, 6, 2], z: [1, 0, 1, 1, 1, 0, 0, 0] };
    expect(limits(one, "y ~ x + z", 0.75)[3]).toBeCloseTo(2.97946616, 7);
    const two = { x: [3, 0, 0, 1, 1, 2, 0, 3, 0], y: [6, 2, 1, 3, 1, 3, 2, 4, 0], z: [0, 1, 0, 2, 1, 1, 1, 3, 1] };
    expect(Math.abs(limits(two, "y ~ x + z", 0.5123, 0.8)[1]! - 2.667)).toBeLessThan(5.1e-4);
  });

  it.each([years, stopped])("the limits of x^2 do not depend on the origin of the years", (d) => {
    const tau = d === years ? 0.4 : 0.5, near = { x: d.x.map((v) => v - 2010), y: d.y };
    same(limits(near, "y ~ x + I(x^2)", tau).slice(4), limits(d, "y ~ x + I(x^2)", tau).slice(4));
  });

  it("the unit of a covariate does not matter", () => {
    const x = Array.from({ length: 41 }, (_, i) => (i * 37) % 41), y = x.map((v, i) => 0.3 * v + ((i * 29) % 13) / 3);
    const one = limits({ x, y }, "y ~ x", 0.5), thousand = limits({ x: x.map((v) => 1000 * v), y }, "y ~ x", 0.5);
    same(one.slice(2), thousand.slice(2).map((v) => 1000 * v));
  });
});
