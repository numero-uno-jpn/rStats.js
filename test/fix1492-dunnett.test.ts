// 1.49.2 (review r3 F1): the two-sided p-value of dunnettTest is the probability P(max |T_i| >= |t|), not
// min(1, 2 P(max T_i >= |t|)) as PMCMRplus::dunnettTest.
import { describe, expect, it } from "vitest";
import { dunnettTest, glhtDunnett } from "../src/entries/tests.js";

const x = [0.9, 1.4, 0.2, 1.8, 1.1, 0.4, 2.0, 1.3, 0.7, 1.0, 1.6, 0.5, 1.2, 0.8];
const g = x.map((_, i) => "abc"[i % 3]!);

describe("dunnettTest, two-sided", () => {
  // multcomp's glht (a randomised integration, about 1e-3): 0.7772029 and 0.0055866; PMCMRplus 0.8386533 and
  // 0.0055885 (experiments/fix1492/I/dunnett.R, dunnett.out)
  it("is the exact two-sided probability, as multcomp", () => {
    const p = dunnettTest(x, g).pValue.map((r) => r[0]!);
    expect(p[0]).toBeCloseTo(0.7772, 3);
    expect(p[1]).toBeCloseTo(0.00559, 4);
    expect(p).toEqual(glhtDunnett(x, g).pValue);
  });

  // one comparison: the two-sided t test
  it("is the t test's p-value for two groups", () => {
    const y = [1, 2, 3, 4, 2.5, 3.5, 4.5, 6];
    const h = ["a", "a", "a", "a", "b", "b", "b", "b"];
    const t = (4.125 - 2.5) / Math.sqrt(((5 + 6.6875) / 6) * (1 / 4 + 1 / 4));
    // t with 6 degrees of freedom: P(|T| >= t) = I(6 / (6 + t^2); 3, 1/2), by the closed form for even df
    const s = t / Math.sqrt(6 + t * t);
    const c2 = 6 / (6 + t * t);
    expect(dunnettTest(y, h).pValue[0]![0]).toBeCloseTo(1 - s * (1 + c2 / 2 + (3 * c2 * c2) / 8), 10);
  });
});
