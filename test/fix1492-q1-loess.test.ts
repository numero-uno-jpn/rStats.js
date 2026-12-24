// 1.49.2, L1 and L2 of experiments/review4/round2/timeseries.md: loess with several predictors where the neighbours do
// not determine the local polynomial (experiments/fix1492/Q1/log.md)
import { describe, expect, it } from "vitest";
import { type LoessOptions, loess, predictLoess } from "../src/entries/smoothing.js";

const at = (x: readonly (readonly number[])[], y: readonly number[], o: LoessOptions, x0: readonly (readonly number[])[]): number[] =>
  predictLoess(loess(x as number[][], y as number[], o), x0 as number[][]).fit;

/** x1 = 1..m at two doses; y = 20 + x1 + 3 dose and at most 0.4 */
const doses = (m: number, a: number, b: number): { x: number[][]; y: number[] } => {
  const x: number[][] = [], y: number[] = [];
  for (let i = 1; i <= m; i++) for (const d of [a, b]) { x.push([i, d]); y.push(20 + i + 3 * d + (((i * 7 + (d === a ? 0 : 3)) % 5) - 2) / 5); }
  return { x, y };
};

describe("loess: neighbours that share the value of a predictor (L1)", () => {
  const { x, y } = doses(12, 0.2, 1.7);
  const grid = Array.from({ length: 111 }, (_, i) => [1 + i / 10, 0.5]);
  for (const o of [{}, { parametric: [1] }, { dropSquare: [1] }, { dropSquare: [0, 1] }, { normalize: false }, { degree: 1 as const }]) {
    it(`stays near the surface with ${JSON.stringify(o)}`, () => {
      // before: -1.00e15 at (1.5, 0.5), 46 of the 111 values beyond +-200
      at(x, y, { span: 0.3, ...o }, grid).forEach((v, i) => expect(Math.abs(v - (21.5 + grid[i]![0]!))).toBeLessThan(1.5));
    });
  }
  it("is the fit in the other predictor alone", () => {
    // the neighbours of (3, 0.2) at span 4.01 / 24 are at x1 = 2 to 4 of dose 0.2 (dose 1.7 is 2 sd away): 3 points,
    // whose polynomial of degree 2 in x1 passes through them; at another dose it stays the same
    const own = y.filter((_, i) => x[i]![1] === 0.2);
    const [v] = at(x, y, { span: 4.01 / 24 }, [[3, 0.2]]);
    expect(v).toBeCloseTo(own[2]!, 9);
  });
  it("follows a change of origin and unit of the predictors and the response", () => {
    const o = { span: 0.3, weights: x.map((_, i) => (i % 5 === 3 ? 0 : 1)) };
    const base = at(x, y, o, grid);
    const moved = at(x.map(([a, b]) => [1000 * a! + 45000, 7 - 0.01 * b!]), y.map((v) => 100 * v + 3e4), o, grid.map(([a, b]) => [1000 * a! + 45000, 7 - 0.01 * b!]));
    base.forEach((v, i) => expect((moved[i]! - 3e4) / 100).toBeCloseTo(v, 6));
  });
  it("a row of weight 0 at a dose of its own", () => {
    // before 8.24 (1.49.1); the points at dose 0.2 are 20 + x1 + (0 to 0.4)
    const x2 = [...Array.from({ length: 10 }, (_, i) => [i + 1, 0.2]), ...Array.from({ length: 10 }, (_, i) => [i + 1, 1.7]), [4.5, 0.4]];
    const y2 = [...Array.from({ length: 10 }, (_, i) => 21 + i + ((i + 1) % 3) / 5), ...Array.from({ length: 10 }, (_, i) => 26 + i + ((i + 1) % 4) / 5), 24];
    const f = loess(x2, y2, { span: 0.4, weights: x2.map((_, i) => (i < 20 ? 1 : 0)) }).fitted.at(-1)!;
    expect(Math.abs(f - 24.7)).toBeLessThan(0.3);
  });
});

describe("loess: two neighbours (L2)", () => {
  it("has the line through them, however near their weights are", () => {
    // neighbours (5, 0) and (6, 0) with y 24.6 and 26; before: 24.49, 23.59, 21.60, -177.6
    const { x, y } = doses(10, 0, 1);
    const x0 = [5.3, 5.4, 5.45, 5.499, 5.4999999].map((v) => [v, 0.1]);
    at(x, y, { span: 0.15 }, x0).forEach((v, i) => expect(v).toBeCloseTo(24.6 + 1.4 * (x0[i]![0]! - 5), 9));
  });
  it("does not climb along a predictor that hardly varies", () => {
    // neighbours 7 apart in x1 and 0.01 in x2, x0 2.4 away in x2: half of the slope in x2 gave -798 for y of 23 and 30
    const x = [[0.4, 2.77], [7.4, 2.78], [30, 9], [40, 1], [50, 9], [60, 2], [70, 6], [80, 4], [90, 8], [100, 3]];
    const v = at(x, [23, 30, 50, 60, 70, 80, 90, 100, 110, 120], { span: 0.35, degree: 1 }, [[4, 2.39]])[0]!;
    expect(v).toBeGreaterThan(20);
    expect(v).toBeLessThan(33);
  });
});

describe("loess: where the polynomial is determined it stays the least squares fit", () => {
  it("reproduces a quadratic in two predictors", () => {
    const x: number[][] = [];
    for (let i = 0; i < 6; i++) for (const d of [0, 10, 20, 40]) x.push([i, d]);
    const f = (a: number, b: number): number => 5 + 2 * a - 0.3 * b + 0.5 * a * a - 0.02 * a * b + 0.01 * b * b;
    const x0 = [[2.5, 15], [0.1, 33], [4, 20]];
    at(x, x.map(([a, b]) => f(a!, b!)), { span: 0.9 }, x0).forEach((v, i) => expect(v).toBeCloseTo(f(x0[i]![0]!, x0[i]![1]!), 8));
  });
});
