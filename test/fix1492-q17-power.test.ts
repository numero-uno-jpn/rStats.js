// 1.49.2, round 5 O7
import { describe, expect, it } from "vitest";
import { powerPropTest } from "../src/index.js";

describe("powerPropTest with a known proportion at its end (O7)", () => {
  it("p1 = 1 and p2 = 0: the proportion on the other side, as for every other known one", () => {
    // (the power is symmetric in p1 and p2, and in p and 1 - p: all four are one problem)
    const ref = powerPropTest({ n: 20, p2: 1, power: 0.8 }).p1;
    for (const options of [{}, { strict: true }, { alternative: "one.sided" as const }]) {
      const a = powerPropTest({ n: 20, p1: 1, power: 0.8, ...options }), b = powerPropTest({ n: 20, p2: 0, power: 0.8, ...options });
      if (Object.keys(options).length === 0) expect(a.p2).toBeCloseTo(ref, 4);
      expect(a.p2 + b.p1).toBeCloseTo(1, 8);
      expect(powerPropTest({ n: 20, p1: 1, p2: a.p2, ...options }).power).toBeCloseTo(0.8, 8);
      expect(a.warnings).toEqual(["No p2 in [p1, 1] can be found to achieve the desired power"]);
      expect(b.warnings).toEqual(["No p1 in [0, p2] can be found to achieve the desired power"]);
    }
  });
  it("an error where no proportion has the power", () => {
    expect(() => powerPropTest({ n: 0.1, p1: 1, power: 0.99 })).toThrow("No p2 in [0, 1]");
  });
});
