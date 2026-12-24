// emmeans of ordinal fits whose design has two columns of one name (the level 2 of a factor g and a variable g2): block
// J9 of the review of 2026-12-23. The expected values are the same fits with the columns under other names.
import { describe, expect, it } from "vitest";
import { clm, polr } from "../src/entries/regression.js";
import { clmm } from "../src/models/clmm.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import type { DataFrame } from "../src/models/modelFrame.js";

const n = 90;
const at = (i: number, k: number): number => ((i * k + 7) % 31) / 31 - 0.5;
const g = Array.from({ length: n }, (_, i) => String((i % 3) + 1));
const g2 = Array.from({ length: n }, (_, i) => 3 * at(i, 13));
const s = Array.from({ length: n }, (_, i) => `s${i % 10}`);
const y = g.map((v, i) => "abcd"[Math.max(0, Math.min(3, Math.round(1.5 + (v === "2" ? 0.8 : 0) + 0.5 * g2[i]! + 3 * at(i, 17))))]!);
const A: DataFrame = { y, s, g, g2, copy: g }, B: DataFrame = { y, s, h: g, x: g2, copy: g };
type Fit = Parameters<typeof emmeans>[0];
const numbers = (fit: Fit, by: string): unknown[] => {
  const t = emmSummary(emmeans(fit, by) as Parameters<typeof emmSummary>[0]);
  return ["emmean", "SE", "df", "asymp.LCL", "asymp.UCL"].map((k) => t.data[k]);
};

describe("emmeans with a factor's column and a variable of one name", () => {
  it("polr", () => expect(numbers(polr("y ~ g + g2", A), "g")).toEqual(numbers(polr("y ~ h + x", B), "h")));
  it("clm", () => expect(numbers(clm("y ~ g + g2", A), "g")).toEqual(numbers(clm("y ~ h + x", B), "h")));
  it("clmm", () => expect(numbers(clmm("y ~ g + g2 + (1 | s)", A), "g")).toEqual(numbers(clmm("y ~ h + x + (1 | s)", B), "h")));
  it("with an aliased factor before: the same rows are not estimable", () => {
    expect(numbers(polr("y ~ g2 + copy + g", A), "g")).toEqual(numbers(polr("y ~ x + copy + h", B), "h"));
    expect(numbers(clmm("y ~ g2 + copy + g + (1 | s)", A), "g")).toEqual(numbers(clmm("y ~ x + copy + h + (1 | s)", B), "h"));
  });
});
