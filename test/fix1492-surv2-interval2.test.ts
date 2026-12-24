import { describe, expect, it } from "vitest";
import { survreg } from "../src/index.js";

// (0, u] is an interval, not left censoring, where the distribution has mass below 0
describe("survreg interval2 with a lower bound of 0, location-scale distributions", () => {
  const lo = [0, 2, 3, 4, 0, 6], hi = [2, 3, 5, 6, 3, 8];
  it("gaussian: R 4.6.2's fit (experiments/fix1492/D2/02-int2.txt)", () => {
    const f = survreg(lo, undefined, [], { type: "interval2", time2: hi, dist: "gaussian" });
    expect(f.coefficients[0]!).toBeCloseTo(3.5231241, 6);
    expect([f.scale].flat()[0] as number).toBeCloseTo(1.9749832, 6);
    expect((f.loglik as unknown as number[])[1]).toBeCloseTo(-9.0187754, 6);
  });
  it("is the fit of the same rows as type interval", () => {
    for (const dist of ["logistic", "extreme", "t"] as const) {
      const a = survreg(lo, undefined, [], { type: "interval2", time2: hi, dist });
      const b = survreg(lo, lo.map(() => 3), [], { type: "interval", time2: hi, dist });
      expect(a.coefficients[0]!).toBeCloseTo(b.coefficients[0]!, 10);
    }
  });
});
