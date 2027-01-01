// 1.52.2: rlm rejects a column that is a combination of the others but for the rounding of its own computation
import { describe, expect, it } from "vitest";
import { rlm } from "../src/entries/regression.js";

const data = [
  {"x1": [100000, 100000, 100000, 99999, 100000, 100000, 100000, 100000, 100000, 100001, 100000, 100000, 99999], "x2": [100000, 100000, 100000, 100001, 100000, 100001, 100000, 100000, 100000, 100000, 100000, 100000, 100000], "y": [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]},
  {"x1": [10000000000, 10000000001, 10000000000, 10000000000, 10000000000, 10000000000, 10000000000, 10000000001, 10000000000, 10000000001, 10000000000], "x2": [10000000000, 10000000000, 10000000000, 10000000000, 10000000000, 10000000000, 10000000000, 10000000001, 10000000000, 10000000000, 10000000000], "y": [3, 4, 4, 2, 3, 3, 3, 4, 3, 4, 3]},
];

describe("rlm: a combination computed with rounding", () => {
  it.each(data)("x3 = x1 - x2 is singular", ({ x1, x2, y }) => {
    const x3 = x1.map((v, i) => v - x2[i]!);
    expect(() => rlm("y ~ x1 + x2 + x3", { x1, x2, x3, y })).toThrow("singular");
    expect(rlm("y ~ x1 + x2", { x1, x2, y }).coefficients).toBeDefined();
  });
  it("a difference with information of its own is kept: y ~ x2 + x3 with x3 = x2 + x1 (rstats-fuzz rlm#170004882)", () => {
    const x1 = [6.1, 7.8, 6.1, 5.5, 9.8, 9.2, 6.1, 7.9, 9.3, 8.8, 4, 8.4];
    const x2 = [403, 442, 492, 362, 608, 548, 309, 510, 684, 449, 371, 561].map((v) => v * 1e9);
    const y = [36.7, 36.6, 36.8, 38.7, 36.7, 37, 36, 36.2, 35.6, 37.3, 36.9, 36.2];
    const fit = rlm("y ~ x2 + x3", { y, x2, x3: x2.map((v, i) => v + x1[i]!) });
    expect(fit.coefficients.x3).toBeCloseTo(0.081205, 4); // the slope of x3 - x2 with x2 centred
  });
});
