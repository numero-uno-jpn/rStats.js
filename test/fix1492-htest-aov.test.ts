// 1.49.2, second reading of htest-2 H2: "" is a group label of aov(x, g), as of aov("y ~ g") (D1488)
import { describe, expect, it } from "vitest";
import { aov, aovSummary, type LmFormulaResult } from "../src/index.js";

describe('aov(x, g) with the label ""', () => {
  const y = [1, 2, 3, 5, 6, 8];
  const g = ["", "", "", "a", "a", "a"];
  it("fits as the formula does: F = 16.9", () => {
    // by hand: means 2 and 19/3, between SS 3 (13/6)^2 2 = 169/6, within 2 + 14/3 = 20/3 on 4 df: F = 16.9
    const t = aovSummary(aov(y, g));
    expect(t.table[0]![t.colNames.indexOf("F value")]).toBeCloseTo(16.9, 10);
    expect((aov(y, g) as { coefficients: number[] }).coefficients).toEqual((aov("y ~ g", { y, g }) as { coefficients: number[] }).coefficients);
  });
  it("with a missing label", () => {
    const r = aov([...y, 4], [...g, NaN as never]) as LmFormulaResult;
    expect(r.coefficients).toEqual((aov(y, g) as LmFormulaResult).coefficients);
    expect(r.inputRowCount).toBe(7);
    expect(r.rows).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

// review htest-2 F3: the strata fit does not subtract an offset
describe("aov with Error() and offset()", () => {
  const data = {
    id: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2].map((v) => `s${v}`), B: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3].map((v) => `b${v}`),
    y: [3, 5, 4, 8, 2, 6, 7, 9, 4, 4, 6, 11], o: [0, 9, 1, 7, 3, 3, 8, 2, 5, 1, 0, 4],
  };
  it("is an error (the offset was ignored without a word)", () => {
    expect(() => aov("y ~ B + offset(o) + Error(id)", data)).toThrow(/offset/);
    expect(() => aov("y ~ B + Error(id)", data)).not.toThrow();
  });
});
