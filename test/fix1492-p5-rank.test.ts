// 1.49.2, block P5, R3, R4, R5: the rank limits of tied data. The expected limits are those of the definition,
// T(b) = -V'(b) / scale with V the least check loss for the coefficient held at b, computed by brute force
// (experiments/review4/robustreg/rank.mjs), and R's where the path of the inversion is determined
// (experiments/fix1492/P5/01-rank-limits.txt).
import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/models/rq.js";

const limits = (formula: string, data: Record<string, number[]>, tau: number, level = 0.9, weights?: number[]) =>
  rqSummary(rq(formula, data, { tau, ...(weights && { weights }) }), { se: "rank", level }).coefficients.map((c) => [c.lower!, c.upper!]);
const pick = (data: Record<string, number[]>, order: number[]) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, order.map((i) => v[i]!)]));

describe("rqSummary se = rank on tied data", () => {
  it.each([
    [45000, { x: [0, 2, 4, 3, 2, 3, 2, 2], y: [4, 3, 6, 3, 5, 3, 3, 2], z: [1, 0, 0, 0, 1, 0, 0, 1] }, 0.75],
    [2000, { x: [4, 1, 1, 0, 4, 1, 0, 2, 0, 3, 3, 1], y: [7, 2, 1, 1, 7, 5, 2, 5, 1, 6, 4, 3], z: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0] }, 0.25],
  ])("no error at x + %d, and the slopes' limits of x (R3)", (shift, data, tau) => {
    const near = limits("y~x+z", data, tau), far = limits("y~x+z", { ...data, x: data.x.map((v) => v + shift) }, tau);
    for (const j of [1, 2]) for (const k of [0, 1]) {
      if (Number.isFinite(near[j]![k]!)) expect(far[j]![k]).toBeCloseTo(near[j]![k]!, 6);
      else expect(far[j]![k]).toBe(near[j]![k]);
    }
  });
  it("the same limits in every order of the rows (R4)", () => {
    const data = { x: [4, 4, 1, 3, 3, 1, 3, 1], y: [4, 6, 1, 7, 4, 3, 6, 2], z: [1, 0, 1, 1, 1, 0, 0, 0] };
    const base = limits("y~x+z", data, 0.75);
    expect(base[1]![1]).toBeCloseTo(2.969199244575422, 8);
    let state = 5;
    for (let k = 0; k < 40; k++) {
      const order = data.x.map((_, i) => i).map((i) => [(state = (state * 48271) % 2147483647), i] as const).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
      limits("y~x+z", pick(data, order), 0.75).forEach((row, j) => row.forEach((v, i) => {
        if (Number.isFinite(base[j]![i]!)) expect(v).toBeCloseTo(base[j]![i]!, 8); else expect(v).toBe(base[j]![i]);
      }));
    }
  });
  it("the limit of the definition (R5)", () => {
    const got = limits("y~x+z", { x: [3, 0, 0, 1, 1, 2, 0, 3, 0], y: [6, 2, 1, 3, 1, 3, 2, 4, 0], z: [0, 1, 0, 2, 1, 1, 1, 3, 1] }, 0.5123, 0.8);
    expect(got[0]![1]).toBeCloseTo(1.9696058, 6);
  });
});
