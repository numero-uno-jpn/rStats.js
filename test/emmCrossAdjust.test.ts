// crossAdjust of the summaries of estimated marginal means (1.49.3): it adjusts p values only, and an unknown method is
// an error also where nothing is adjusted. R (emmeans 2.0.4, R 4.6.2) gives the same intervals, one-group p values and
// joint tests with cross.adjust = "bonferroni" as without it, and takes an unknown method as none.
import { describe, expect, it } from "vitest";
import { emmConfint, emmSummary, emmTest, emmeans } from "../src/models/emmeans.js";
import { lm } from "../src/index.js";

const d = {
  y: [4.1, 5.2, 6.3, 5.1, 6.4, 7.2, 5.9, 7.1, 8.4, 4.6, 5.0, 6.9],
  g: [..."aaabbbcccabc"],
  h: [..."xyxyxyxyxyxy"],
};
const fit = lm("y ~ g + h", d);
const byH = emmeans(fit, "g", { by: "h" });
const one = emmeans(fit, "g");

describe("crossAdjust", () => {
  it("adjusts the p values across the by groups, and nothing else", () => {
    // R: test(by), test(by, cross.adjust = "bonferroni")
    expect(emmTest(byH).data["p.value"]![0]).toBeCloseTo(3.864950614e-5, 13);
    expect(emmTest(byH, { crossAdjust: "bonferroni" }).data["p.value"]![0]).toBeCloseTo(7.729901227e-5, 13);
    expect(emmConfint(byH, { crossAdjust: "bonferroni" }).data).toEqual(emmConfint(byH).data);
    expect(emmTest(one, { crossAdjust: "bonferroni" }).data).toEqual(emmTest(one).data);
    expect(emmTest(byH, { joint: true, crossAdjust: "bonferroni" }).data).toEqual(emmTest(byH, { joint: true }).data);
  });

  it("takes the methods of pAdjust, their abbreviations and sidak everywhere", () => {
    for (const crossAdjust of ["none", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr", "bonf"]) {
      for (const grid of [byH, one]) {
        expect(() => emmConfint(grid, { crossAdjust })).not.toThrow();
        expect(() => emmSummary(grid, { crossAdjust })).not.toThrow();
        expect(() => emmTest(grid, { crossAdjust })).not.toThrow();
        expect(() => emmTest(grid, { joint: true, crossAdjust })).not.toThrow();
      }
    }
  });

  it("stops on an unknown method also where no p value is adjusted", () => {
    for (const crossAdjust of ["nonsense", "tukey", "ho", ""]) {
      for (const grid of [byH, one]) {
        expect(() => emmConfint(grid, { crossAdjust })).toThrow(`emmConfint: unknown cross-group adjustment '${crossAdjust}'`);
        expect(() => emmSummary(grid, { crossAdjust })).toThrow(RangeError);
        expect(() => emmTest(grid, { crossAdjust })).toThrow(RangeError);
        expect(() => emmTest(grid, { joint: true, crossAdjust })).toThrow(RangeError);
      }
    }
    expect(() => emmConfint(byH, { crossAdjust: 5 as unknown as string })).toThrow(TypeError);
  });
});
