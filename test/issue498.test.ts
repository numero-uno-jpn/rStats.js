// Issue #498: an analytic gradient was scaled as (v · parscale) / fnscale, which overflows where the scaled gradient is
// finite (1e200 · 1e200 / 1e300 = 1e100); optimHess then took Inf − Inf. R 4.5.2's optimHess gives NaN here as well.
import { describe, expect, it } from "vitest";
import { optimHess } from "../src/index.js";

describe("issue #498", () => {
  it("a constant gradient whose product with parscale overflows", () => {
    expect(optimHess([0], (x) => 1e200 * x[0]!, () => [1e200], { parscale: [1e200], fnscale: 1e300 })).toEqual([[0]]);
  });

  it("ordinary scales are unchanged", () => {
    const h = optimHess(
      [1, 2],
      (x) => x[0]! ** 2 + 3 * x[0]! * x[1]! + x[1]! ** 4,
      (x) => [2 * x[0]! + 3 * x[1]!, 3 * x[0]! + 4 * x[1]! ** 3],
      { parscale: [2, 3], fnscale: 5 },
    );
    // 1.35.1 P2e: the lower point of the differences formed as R forms it (experiments/check1351-p2e-optimhess2: R gives
    // these bits but 48.000004000009845, which rStats.js gives with x * x * x in place of x ** 3 as R's x^3)
    expect(h).toEqual([
      [1.9999999999997797, 2.9999999999998543],
      [2.9999999999998543, 48.00000400000689],
    ]);
  });
});
