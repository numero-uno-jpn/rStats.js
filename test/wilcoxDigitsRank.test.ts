// Values printed by R with 5 digits are compared to 1e-4.
// wilcoxTest's digitsRank (R's digits.rank, 1.48.0 B2) against R 4.6.2 (experiments/w148/b2/08-digits-rank.R/.txt).
import { describe, expect, it } from "vitest";
import { wilcoxTest } from "../src/index.js";

const x = [1.2345, 2.3456, 2.3461, 3.5, 4.123, 0.0004, 5.5551, 5.5559, 7.2, 2.3458];
const y = [1.2349, 2.8, 3.5003, 3.5, 4.6, 6.1, 5.5555, 0.0003, 8.8, 2.3452];
const close = (got: number, want: number, tol = 1e-12): void => expect(Math.abs(got - want)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want)));

describe("wilcoxTest digitsRank", () => {
  it("ranks the rounded values: statistic and p-value", () => {
    for (const [d, exact, W, p] of [
      [2, false, 45, 0.731881235719949], [2, true, 45, 0.722985992335837], [4, false, 45.5, 0.761585150962903], [4, true, 45.5, 0.753783368334452],
    ] as const) {
      const r = wilcoxTest(x, y, { digitsRank: d, exact });
      close(r.statistic, W);
      close(r.pValue, p);
    }
    close(wilcoxTest(x, { mu: 2.3, digitsRank: 3, exact: false }).pValue, 0.102694011608645);
    close(wilcoxTest(x, { mu: 2.3, digitsRank: 3 }).pValue, 0.1015625);
    close(wilcoxTest(x, y, { paired: true, digitsRank: 4 }).pValue, 0.16796875);
    close(wilcoxTest(x, y, { paired: true, digitsRank: 2, exact: false }).pValue, 0.192127168625119);
  });
  it("the asymptotic interval is searched with the rounded ranks at every shift", () => {
    const a = wilcoxTest(x, y, { digitsRank: 3, confInt: true, exact: false });
    close(a.confInt![0], -2.79465440548, 1e-8);
    close(a.confInt![1], 2.06005825360, 1e-8);
    close(a.estimate as number, -0.44927674424, 1e-8);
    // (R's exact interval of rounded ranks, one-sample 1.7903 .. 4.83945, paired -1.6 .. 1.9778, is not reproduced)
    expect(() => wilcoxTest(x, y, { digitsRank: 3, confInt: true, exact: true })).toThrow(/exact: false/);
    expect(() => wilcoxTest(x, { mu: 2.3, digitsRank: 3, confInt: true })).toThrow(/exact: false/);
    expect(() => wilcoxTest(x, y, { paired: true, digitsRank: 2, confInt: true })).toThrow(/exact: false/);
  });
  it("0 is 1, a fraction is rounded, Infinity does not round (NaN is refused as everywhere: R reads NA as Infinity)", () => {
    close(wilcoxTest(x, y, { digitsRank: 0 }).pValue, 0.7308342, 1e-6);
    close(wilcoxTest(x, y, { digitsRank: -1 }).pValue, 0.7308342, 1e-6);
    close(wilcoxTest(x, y, { digitsRank: 2.5 }).pValue, 0.722986, 1e-6);
    expect(() => wilcoxTest(x, y, { digitsRank: NaN })).toThrow(RangeError);
    close(wilcoxTest(x, y, { digitsRank: Infinity }).pValue, 0.754097295892961);
  });
});

describe("pairwiseWilcoxTest passes digitsRank on", () => {
  it("equals wilcoxTest", async () => {
    const { pairwiseWilcoxTest } = await import("../src/index.js");
    const g = [...x.map(() => "a"), ...y.map(() => "b")];
    const r = pairwiseWilcoxTest([...x, ...y], g, { digitsRank: 3, pAdjustMethod: "none" });
    expect(r.pValue[0]![0]).toBe(wilcoxTest(y, x, { digitsRank: 3 }).pValue);
  });
});
