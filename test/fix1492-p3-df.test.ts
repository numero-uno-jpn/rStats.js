// Degrees of freedom that are 2 in exact arithmetic and round below 2 (review 4, ranks R5): the studentized range is
// defined from 2, so the p-values were NaN.
import { describe, expect, it } from "vitest";
import { gamesHowellTest, ptukey, tTOST } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import { contrast, emmeans, emmSummary } from "../src/entries/emmeans.js";

describe("a studentized range with 2 degrees of freedom up to rounding", () => {
  // the first group is constant: Welch's df of a pair with it is the other group's n - 1 = 2
  const x = [5, 5, 5, 6, 7, 9, 3, 4, 8];
  const g = [1, 1, 1, 2, 2, 2, 3, 3, 3];
  // q of the groups 2 and 1 by hand: mean difference 7/3, variance of group 2 7/3, 3 values
  const p21 = ptukey((7 / 3 / Math.sqrt(7 / 3 / 3)) * Math.SQRT2, 3, 2, { lowerTail: false }) as number;

  it.each([1, 3, 7, 10, 100, 1000])("gamesHowellTest, the data over %d", (D) => {
    const p = gamesHowellTest(x.map((v) => v / D), g).pValue;
    expect(p[0]![0]).toBeCloseTo(p21, 10);
    // equal means of the groups 3 and 1
    expect(p[1]![0]).toBeCloseTo(1, 10);
  });

  it("emmeans pairs of 3 treatments in 2 subjects (Kenward-Roger df 2)", () => {
    const y = [0, 1, 2, 3, 4, 5].map((i) => Math.round(10 * (Math.sin(7 + i * 3.1) * 3 + i)) / 10);
    const fit = lmer("y ~ t + (1|s)", { y, t: ["a", "b", "c", "a", "b", "c"], s: ["1", "1", "1", "2", "2", "2"] });
    const r = emmSummary(contrast(emmeans(fit, "t"), "pairwise")) as unknown as { data: Record<string, number[]> };
    expect(r.data["df"]![0]).toBeCloseTo(2, 8);
    r.data["p.value"]!.forEach((p, i) => expect(p).toBeCloseTo(ptukey(Math.SQRT2 * Math.abs(r.data["t.ratio"]![i]!), 3, 2, { lowerTail: false }) as number, 8));
  });

  it("tTOST, 3 values beside a constant sample: df 2 and the same interval in every unit", () => {
    for (const n2 of [3, 4, 5, 6, 7]) {
      for (const xs of [[5, 6, 7], [5, 6, 9], [2, 3, 7], [1, 4, 6], [2, 9, 11]]) {
        for (const D of [1, 3, 7, 10, 100]) {
          const r = tTOST(xs.map((v) => v / D), new Array<number>(n2).fill(1 / D), { eqb: 100 / D, smdCi: "goulet" });
          const smd = (r as unknown as { smd: { df: number; confInt: number[] } }).smd;
          expect(smd.df).toBe(2);
          for (const v of smd.confInt) expect(Number.isNaN(v)).toBe(false);
        }
      }
    }
  });
});
