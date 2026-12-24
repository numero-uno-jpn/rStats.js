// Ties of decimals of the size of 1e12 (review 4, ranks R7): there the double of a decimal is a multiple of 1/1024, and
// its rounding error was taken as 0, so that equal differences did not tie. The values are those of the same data times
// 10 as whole numbers.
import { describe, expect, it } from "vitest";
import { wilcoxTest } from "../src/index.js";
import { dataError } from "../src/internal/roundingTies.js";

const a = [0.3, 1.2, 2.1, 0.4, 0.9, 1.6, 2.8, 1.1];
const b = [0.1, 1.7, 1.9, 1.4, 0.2, 1.5, 2.2, 0.8];

describe("decimals near 1e12", () => {
  it.each([1.1e12, 2e12, 5e12, 8e12])("paired wilcoxTest at %d", (offset) => {
    const at = (s: number) => wilcoxTest(a.map((v) => (Math.round((offset + v) * 10) / 10) * s), b.map((v) => (Math.round((offset + v) * 10) / 10) * s), { paired: true });
    const whole = wilcoxTest(a.map((v) => Math.round(v * 10)), b.map((v) => Math.round(v * 10)), { paired: true });
    expect(at(10).pValue).toBe(whole.pValue);
    expect(at(1).statistic).toBe(whole.statistic);
    expect(at(1).pValue).toBe(whole.pValue);
  });

  it("the error of a binary fraction and of an integer is 0, of a large non-integer one unit in the last place", () => {
    for (const v of [0, 0.5, -0.25, 3, 2 ** 31 + 0.5, 5e12]) expect(dataError(v)).toBe(0);
    expect(dataError(5000000000000.3)).toBe(2 ** -10);
    expect(dataError(0.1)).toBeGreaterThan(0);
  });
});
