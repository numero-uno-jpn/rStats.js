// modelTables and proj on designs in random row order: the table of means against the means counted by hand. The
// projections of some orders used effects with the signs of another decomposition, and gave a group another group's mean.
import { describe, expect, it } from "vitest";
import { aov } from "../src/htest/aov.js";
import { modelTables, proj } from "../src/models/aovTables.js";
import { lm, type LmFormulaResult } from "../src/models/lm.js";

let state = 5;
const uniform = (): number => {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return (state + 0.5) / 2 ** 32;
};
const shuffle = <T>(v: T[]): T[] => {
  for (let a = v.length - 1; a > 0; a--) {
    const b = Math.floor(uniform() * (a + 1));
    [v[a], v[b]] = [v[b]!, v[a]!];
  }
  return v;
};
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

describe("the projections of a fit whose decompositions differ in sign", () => {
  it("the reviewer's example: the means belong to their groups", () => {
    const d = { g: ["b", "b", "b", "a", "c", "a", "a", "c", "c"], y: [12, 11, 10, 2, 100, 3, 1, 102, 101] };
    const t = modelTables(aov("y ~ g", d) as LmFormulaResult, d, { type: "means" }).tables.g!.values;
    [2, 11, 101].forEach((v, i) => expect(t[i]).toBeCloseTo(v, 10));
  });

  it.each([[3, 3], [4, 5], [3, 10], [6, 4]])("one-way, %i groups of %i in 300 random orders", (k, r) => {
    for (let i = 0; i < 300; i++) {
      const g = shuffle(Array.from({ length: k * r }, (_, j) => "abcdef"[j % k]!));
      const y = g.map((v) => "abcdef".indexOf(v) * 3 + uniform());
      const t = modelTables(aov("y ~ g", { g, y }) as LmFormulaResult, { g, y }, { type: "means" }).tables.g!.values;
      [..."abcdef"].slice(0, k).forEach((l, j) => expect(t[j]).toBeCloseTo(mean(y.filter((_, m) => g[m] === l)), 9));
    }
  });

  it("two-way with an offset, and weighted: the columns add up, and each equals the difference of the nested fits", () => {
    for (let i = 0; i < 150; i++) {
      const cells = shuffle(Array.from({ length: 24 }, (_, j) => j));
      const d = { a: cells.map((c) => "pqr"[c % 3]!), b: cells.map((c) => "uv"[Math.floor(c / 3) % 2]!), o: cells.map(() => uniform()), w: cells.map(() => 1 + Math.floor(uniform() * 3)), y: cells.map((c) => (c % 3) * 2 + uniform()) };
      for (const [suffix, options] of [["", {}], [" + offset(o)", {}], ["", { weights: "w" }]] as const) {
        const fits = ["1", "a", "a + b", "a * b"].map((rhs) => lm(`y ~ ${rhs}${suffix}`, d, options) as LmFormulaResult);
        const p = proj(fits[3]!, { unweightedScale: true });
        expect(p.colNames).toEqual(["(Intercept)", "a", "b", "a:b", "Residuals"]);
        p.values.forEach((row, m) => {
          for (let c = 1; c < 4; c++) expect(row[c]).toBeCloseTo(fits[c]!.fittedValues[m]! - fits[c - 1]!.fittedValues[m]!, 9);
          expect(row[4]).toBeCloseTo(fits[3]!.residuals[m]!, 9);
        });
      }
    }
  });

  it("with an Error() stratum", () => {
    for (let i = 0; i < 100; i++) {
      const cells = shuffle(Array.from({ length: 24 }, (_, j) => j));
      const d = { t: cells.map((c) => "xyz"[c % 3]!), s: cells.map((c) => `s${Math.floor(c / 3)}`), y: cells.map((c) => (c % 3) * 2 + uniform()) };
      const t = modelTables(aov("y ~ t + Error(s)", d), d, { type: "means" }).tables.t!.values;
      [..."xyz"].forEach((l, j) => expect(t[j]).toBeCloseTo(mean(d.y.filter((_, m) => d.t[m] === l)), 9));
    }
  });
});
