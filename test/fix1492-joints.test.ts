// Findings of the reviews across functions (experiments/review2/cross), 1.49.2 block H.
import { describe, expect, it } from "vitest";
import * as M from "../src/index.js";
import * as E from "../src/entries/emmeans.js";
import * as G from "../src/entries/regression.js";

const R = { ...M, ...G, ...E };

const n = 24;
const idx = Array.from({ length: n }, (_, i) => i);
const d = {
  x: idx.map((i) => Math.sin(i * 1.7) * 3 + i / 10),
  g: idx.map((i) => "abc"[i % 3]!),
  z: idx.map((i) => Math.cos(i * 2.3)),
  w: idx.map((i) => 1 + (i % 4) / 2),
  y: idx.map((i) => 2 + Math.sin(i * 1.7) * 3 + i / 10 + (i % 3) + Math.sin(i * 5.1)),
};
const newd = { x: [1, 2], g: ["a", "c"], z: [0, 1] };

describe("R2-1: an aov fit is accepted where the lm fit of the same call is", () => {
  for (const [label, options] of [["plain", {}], ["weights", { weights: "w" }], ["contr.sum", { contrasts: { g: "contr.sum" as const } }]] as const) {
    const fits = () => [R.lm("y ~ x + g + z", d, options), R.aov("y ~ x + g + z", d, options) as M.LmFormulaResult] as const;
    it(`predict, emmeans, emtrends, jointTests, drop1, step, dummyCoef (${label})`, () => {
      const [l, a] = fits();
      expect(R.predict(a, newd)).toEqual(R.predict(l, newd));
      expect(R.emmSummary(R.emmeans(a, "~g")).data).toEqual(R.emmSummary(R.emmeans(l, "~g")).data);
      expect(R.emmSummary(R.emtrends(a, "~g", { var: "x" })).data).toEqual(R.emmSummary(R.emtrends(l, "~g", { var: "x" })).data);
      expect(R.jointTests(a).data).toEqual(R.jointTests(l).data);
      expect(R.drop1(a, d)).toEqual(R.drop1(l, d));
      expect(R.step(a, d).visits).toEqual(R.step(l, d).visits);
      expect(R.dummyCoef(a, d)).toEqual(R.dummyCoef(l, d));
    });
  }
  it("aov(x, g): the means of the groups", () => {
    const x = [1, 2, 3, 5, 6, 10];
    const fit = R.aov(x, ["a", "a", "a", "b", "b", "c"]);
    const em = R.emmSummary(R.emmeans(fit, "~g")).data as Record<string, number[]>;
    [2, 5.5, 10].forEach((v, i) => expect(em.emmean![i]).toBeCloseTo(v, 12));
  });
});
