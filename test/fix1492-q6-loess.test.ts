// 1.49.2, block Q6 (experiments/review4/round3/loessarima.md, L2, L4, L7): loess where the neighbours hardly determine
// the polynomial. The data lie on a plane but for a noise of 0.4 at most, which is the expected value everywhere.
import { describe, expect, it } from "vitest";
import { loess, predictLoess } from "../src/smoothing/loess.js";

const noise = [0.3, -0.2, 0.1, -0.4, 0.25, -0.05, 0.2, -0.3, 0.15, -0.1, 0.35];
const off = (i: number): number => ((i * 37) % 23) / 11 - 1; // -1 to 1

describe("loess: values of a predictor that differ by rounding are one value (L2)", () => {
  const doses = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], other = [0.1, 0.2, 0.1 + 0.2, 0.4, 0.5, 0.2 * 3, 0.1 * 7];
  const exact: number[] = [], mixed: number[] = [], y: number[] = [];
  doses.forEach((a, j) => { for (let i = 0; i < 6; i++) { exact.push(a); mixed.push(i % 2 ? other[j]! : a); y.push(20 + 30 * a + noise[(i + j) % 11]!); } });
  for (const surface of ["interpolate", "direct"] as const) for (const degree of [1, 2] as const) for (const span of [0.3, 0.4, 0.75]) {
    it(`${surface}, degree ${degree}, span ${span}`, () => {
      const at = [0.1, 0.15, 0.25, 0.29, 0.32, 0.35, 0.65, 0.7];
      const [p, q] = [exact, mixed].map((x) => predictLoess(loess(x, y, { surface, degree, span }), at).fit) as [number[], number[]];
      q.forEach((v, i) => {
        if (Number.isNaN(p[i]!)) expect(v).toBeNaN();
        else { expect(v).toBeCloseTo(p[i]!, 8); expect(Math.abs(v - 20 - 30 * at[i]!)).toBeLessThan(2); }
      });
    });
  }
  it("the largest value stays in the range", () => {
    const x = [0.1, 0.2, 0.4, 0.5, 0.6, 0.7, 0.7, 0.1 * 7], fit = loess(x, x.map((v) => 3 * v), { span: 1 });
    expect(predictLoess(fit, [0.1, 0.1 * 7]).fit[1]).toBeCloseTo(2.1, 8);
  });
  it("values far from 0 that differ by 1 are different values", () => {
    const x = Array.from({ length: 12 }, (_, i) => 1e15 + i), z = x.map((_, i) => i ** 2);
    loess(x, z, { span: 0.8 }).fitted.forEach((v, i) => expect(v).toBeCloseTo(i ** 2, 6));
  });
});

describe("loess: no value runs off along a direction the neighbours barely determine (L4, L7)", () => {
  for (const jitter of [1e-9, 1e-7, 1e-6, 1e-5, 1e-4]) for (const degree of [1, 2] as const) {
    it(`two predictors, doses off by ${jitter}, degree ${degree}`, () => {
      const X: number[][] = [], y: number[] = [];
      for (const d of [1, 2, 3]) for (let i = 0; i < 12; i++) { const k = X.length, a = ((k * 29) % 101) / 10; X.push([a, d + jitter * off(k)]); y.push(20 + a + 3 * d + noise[k % 11]!); }
      const at = [1.02, 1.1, 1.3, 1.5, 2.4].flatMap((d) => [2, 5, 8].map((a) => [a, d]));
      for (const span of [0.25, 0.4]) predictLoess(loess(X, y, { span, degree }), at).fit.forEach((v, i) => expect(Math.abs(v - 20 - at[i]![0]! - 3 * at[i]![1]!)).toBeLessThan(25));
    });
    it(`one predictor, doses off by ${jitter}, degree ${degree}`, () => {
      const x: number[] = [], y: number[] = [];
      for (const d of [1, 2, 3]) for (let i = 0; i < 12; i++) { x.push(d + jitter * off(x.length)); y.push(20 + 3 * d + noise[y.length % 11]!); }
      const at = [1.05, 1.3, 1.5, 1.8, 2.4, 2.9];
      for (const surface of ["interpolate", "direct"] as const) for (const span of [0.4, 0.75]) {
        predictLoess(loess(x, y, { span, degree, surface }), at).fit.forEach((v, i) => expect(Math.abs(v - 20 - 3 * at[i]!)).toBeLessThan(4));
      }
    });
  }
  it("a neighbour of weight 1e-16 at another dose does not count", () => {
    const X = [6.781, 6.016, 7.898, 6.399, 7.976, 9.216, 8.415].map((a, i) => [a, 1 + 1e-9 * off(i)]).concat([[8.002, 2], [4, 1], [4.5, 1], [2, 2], [1, 2], [3, 2], [12, 2], [13, 2], [12.5, 1]]);
    const y = X.map(([a, d], i) => 20 + a! + 3 * Math.round(d!) + noise[i % 8]!);
    const at = Array.from({ length: 900 }, (_, i) => [1 + (i % 30) * 0.35, 1.02 + Math.floor(i / 30) * 0.03]);
    for (const degree of [1, 2] as const) predictLoess(loess(X, y, { span: 0.5, degree }), at).fit.forEach((v, i) => expect(Math.abs(v - 20 - at[i]![0]! - 3 * at[i]![1]!)).toBeLessThan(25));
  });
  it("a point outside the range of the data is extrapolated as before", () => {
    const x = Array.from({ length: 20 }, (_, i) => i), y = x.map((v) => 1 + 2 * v + 0.5 * v * v);
    expect(predictLoess(loess(x, y, { span: 0.5, surface: "direct" }), [-100, 300]).fit.map((v) => v / 1000)).toEqual([expect.closeTo(4.801, 6), expect.closeTo(45.601, 6)]);
  });
});
