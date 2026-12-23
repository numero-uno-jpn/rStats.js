import { describe, expect, it } from "vitest";
import { ckmeans } from "../src/entries/multivariate.js";

// The clusters of whole numbers are those of the same data in any unit and origin
const random = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
const normal = (u: () => number): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());

describe("ckmeans does not depend on the unit (O2)", () => {
  it("equal decimals have a variance of 0", () => {
    const x = [15, 8, 16, 23, 10, 29, 27, 22, 26, 27, 21, 15, 12, 18, 27, 12, 12, 21, 23, 30, 22, 15, 21, 15, 29];
    const whole = ckmeans(x), tenths = ckmeans(x.map((v) => v / 10));
    expect(whole.centers.length).toBe(1);
    expect(tenths.centers.length).toBe(1); // 6 before
    // a density in tenths is 10 times the one in whole numbers
    whole.bic.forEach(({ bic }, i) => expect(tenths.bic[i]!.bic - 2 * x.length * Math.log(10)).toBeCloseTo(bic, 8));
  });

  for (const estimateK of ["BIC", "BIC 3.4.12"] as const) {
    for (const weights of ["none", "whole", "with 0", "decimal"] as const) {
      it(`${estimateK}, weights: ${weights}`, () => {
        const u = random(3);
        for (let r = 0; r < 120; r++) {
          const n = 6 + Math.floor(u() * 25), sd = [1, 3, 8][r % 3]!, origin = [0, 20, 45000][Math.floor(u() * 3)]!;
          const x = Array.from({ length: n }, () => Math.round(origin + sd * normal(u)));
          const y = weights === "none" ? 1 : x.map((_, i) => (weights === "whole" ? 1 + (i % 4) : weights === "with 0" ? (i + r) % 3 : (1 + (i % 7)) / 10));
          for (const k of [[1, 9], [2, 5], Math.min(3, new Set(x).size)] as (number | [number, number])[]) {
            const method = (["linear", "loglinear", "quadratic"] as const)[r % 3]!;
            const whole = ckmeans(x, k, { y, estimateK, method });
            for (const [unit, shift] of [[0.1, 0], [1 / 3, 0], [1e-6, 0], [7, 0], [1, 1000], [0.1, 20]] as const) {
              expect(ckmeans(x.map((v) => v * unit + shift), k, { y, estimateK, method }).cluster, JSON.stringify({ x, y, k, unit, shift })).toEqual(whole.cluster);
            }
          }
        }
      });
    }
  }

  it("0.3 and 0.1 * 3 are one value", () => {
    expect(ckmeans([0.3, 0.1 * 3, 0.5, 0.6, 0.7], [1, 5]).cluster).toEqual(ckmeans([3, 3, 5, 6, 7], [1, 5]).cluster);
  });
});
