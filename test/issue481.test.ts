// Issue #481: poissonTest with two samples, the expected count (n r T1 / (r T1 + T2) since 1.49.2) underflowed to 0 in the direct
// expression and the 0 was returned instead of going to the scaled fallback (review_fix_log_issue481.md).
import { describe, expect, it } from "vitest";
import { poissonTest } from "../src/index.js";

const M = Number.MAX_VALUE;
const m = Number.MIN_VALUE;

describe("issue #481", () => {
  it("gives the subnormal expected count, not 0", () => {
    // n = T2 = MAX_VALUE, T1 = 1: the value is r / (1 + r / M) = r. The products n r T1 and T2 / T1 are in range, r not
    expect(poissonTest([0, M], { T: [1, M], r: m }).parameter).toBe(m);
    expect(poissonTest([0, M], { T: [1, M], r: 3 * m }).parameter).toBe(3 * m);
    // T1 the smallest double: r T1 T2 / T2, with r = 1 and 5
    expect(poissonTest([0, M], { T: [m, M] }).parameter).toBe(m);
    expect(poissonTest([0, M], { T: [m, M], r: 5 }).parameter).toBe(5 * m);
  });

  it("is 0 where the expected count lies below the smallest double", () => {
    // r T1 = 2^-2148 and 3 2^-2148 (1.49.2: before, by R's formula n r T1 / (T1 + r T2), T1 itself)
    expect(poissonTest([0, M], { T: [m, M], r: m }).parameter).toBe(0);
    expect(poissonTest([0, M], { T: [3 * m, M], r: m }).parameter).toBe(0);
  });

  it("keeps an exact 0 for r = 0 and ordinary input", () => {
    expect(poissonTest([0, 5], { T: [1, 1], r: 0 }).parameter).toBe(0);
    expect(poissonTest([11, 23], { T: [800, 3011] }).parameter).toBe(7.137234321700341);
  });
});
