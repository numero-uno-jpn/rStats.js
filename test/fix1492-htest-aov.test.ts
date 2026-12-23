// 1.49.2, second reading of htest-2 H2: "" is a group label of aov(x, g), as of aov("y ~ g") (D1488)
import { describe, expect, it } from "vitest";
import { aov, aovSummary } from "../src/index.js";

describe('aov(x, g) with the label ""', () => {
  const y = [1, 2, 3, 5, 6, 8];
  const g = ["", "", "", "a", "a", "a"];
  it("fits as the formula does: F = 16.9", () => {
    // by hand: means 2 and 19/3, between SS 3 (13/6)^2 2 = 169/6, within 2 + 14/3 = 20/3 on 4 df: F = 16.9
    const t = aovSummary(aov(y, g));
    expect(t.table[0]![t.colNames.indexOf("F value")]).toBeCloseTo(16.9, 10);
    expect(aov(y, g).coefficients).toEqual(aov("y ~ g", { y, g }).coefficients);
  });
  it("with a missing label", () => {
    const r = aov([...y, 4], [...g, NaN as never]);
    expect(r.coefficients).toEqual(aov(y, g).coefficients);
    expect(r.inputRowCount).toBe(7);
    expect(r.rows).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
