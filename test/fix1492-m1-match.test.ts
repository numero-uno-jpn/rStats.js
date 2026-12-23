// 1.49.2 (K16): distances of decimals that are equal up to rounding are ties of match()
import { describe, expect, it } from "vitest";
import { match } from "../src/entries/causal.js";
import { setSeed } from "../src/entries/distributions.js";

const tr = [1, 0, 0, 0, 1, 0, 0, 1, 0], v = [3, 1, 5, 9, 12, 11, 13, 20, 19];

describe("ties of match", () => {
  it.each([["/ 10", (t: number) => (t + 370) / 10], ["/ 100", (t: number) => (t + 370) / 100], ["* 0.1", (t: number) => (t + 370) * 0.1],
    ["* 1e306", (t: number) => t * 1e306]])("the integers and the integers %s match alike", (_, f) => {
    for (const estimand of ["ATT", "ATE"] as const) for (const M of [1, 2]) {
      setSeed(3);
      const want = match(tr, v, { estimand, M });
      setSeed(3);
      const got = match(tr, v.map(f), { estimand, M });
      expect([got.indexTreated, got.indexControl, got.tieSizes]).toEqual([want.indexTreated, want.indexControl, want.tieSizes]);
    }
    expect(match(tr, v.map(f)).tieSizes).toEqual([2, 2]);
  });
  it("keeps distances apart that differ by more than rounding", () => {
    expect(match([1, 0, 0], [1, 0.9, 1.1000000000001]).tieSizes).toEqual([]);
  });
});
