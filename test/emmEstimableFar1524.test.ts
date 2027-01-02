// 1.52.4: whether a cell is estimable, a covariate far from the data. The answers are those of exact arithmetic (the rank
// over the integers of the design with the row of the cell): experiments/fuzz-judge-1524/estimable-exact.mjs compares
// many more designs. R's emmeans 2.0.2 gives a number for the empty cell from x = 1e4 on in the first design (estimable-far.txt).
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/index.js";
import { contrast, emmeans, emmSummary, refGrid } from "../src/entries/emmeans.js";

const g = ["A", "A", "C", "A", "A", "C", "A", "C", "A", "C"];
const h = ["A", "A", "B", "B", "B", "B", "A", "B", "B", "B"];
const y = [3, 4, 6, 5, 7, 8, 4, 6, 6, 9];
const x0 = [3, 12, 7, 19, 1, 11, 8, 16, 5, 14];

const missing = (fit: Parameters<typeof refGrid>[0], x: number): string[] => {
  const t = emmSummary(refGrid(fit, { at: { x: [x] } })).data as unknown as { g: string[]; h: string[]; prediction: number[] };
  return t.prediction.flatMap((v, i) => (Number.isNaN(v) ? [t.g[i]! + t.h[i]!] : []));
};

describe("an empty cell, the covariate far from the data", () => {
  for (const [origin, unit] of [[0, 1], [0, 1e-9], [2000, 1], [1e6, 1], [0, 1e6]] as const) {
    const d = { g, h, y, x: x0.map((v) => origin + unit * v) };
    it(`origin ${origin}, unit ${unit}`, () => {
      for (const far of [1, 1e4, 1e8, 1e10, 1e12]) {
        expect(missing(lm("y ~ g * h + x", d), origin + unit * far)).toEqual(["CA"]);
        expect(missing(lm("y ~ g * h * x", d), origin + unit * far)).toEqual(["CA"]);
        expect(missing(glm("y ~ g * h + x", d, { family: "poisson" }), origin + unit * far)).toEqual(["CA"]);
      }
    });
  }

  it("a model without aliased columns has no such cell, and the differences keep theirs", () => {
    const d = { g, h, y, x: x0.map((v) => 2000 + v) };
    expect(missing(lm("y ~ g + h + x", d), 1e14)).toEqual([]);
    const p = emmSummary(contrast(emmeans(lm("y ~ g * h + x", d), "g"), "pairwise")).data as unknown as { estimate: number[] };
    expect(p.estimate).toEqual([NaN]);
  });

  it("a covariate that is part of the relation still counts", () => {
    // (within C, only x = 1 is seen: the cell C at another x is not estimable, near or far)
    const d = { g: ["A", "A", "A", "A", "C", "C", "C"], h: ["A", "B", "A", "B", "A", "B", "A"], y: [1, 2, 4, 3, 5, 7, 6], x: [1, 2, 3, 4, 1, 1, 1] };
    const at = (x: number): string[] => [...new Set(missing(lm("y ~ g * x + h", d), x).map((c) => c[0]!))];
    expect(at(1)).toEqual([]);
    for (const x of [2, 1e4, 1e10]) expect(at(x)).toEqual(["C"]);
  });
});
