import { describe, expect, it } from "vitest";
import { powerPropTest } from "../src/index.js";

// #312: solving for p1 with p2 = 0 (or p2 with p1 = 1) passed a single-point interval to uniroot (R the same)
describe("powerPropTest solving for a probability at an endpoint (#312)", () => {
  it("p2 = 0 and p1 = 1: the proportion on the other side, with a warning (1.49.2)", () => {
    expect(powerPropTest({ n: 50, p2: 0, power: 0.8 }).warnings).toEqual(["No p1 in [0, p2] can be found to achieve the desired power"]);
    expect(powerPropTest({ n: 50, p1: 1, power: 0.8 }).warnings).toEqual(["No p2 in [p1, 1] can be found to achieve the desired power"]);
  });

  it("interior probabilities are unchanged (R 0.23316995582343609 and 0.76683004417656395)", () => {
    expect(powerPropTest({ n: 50, p2: 0.5, power: 0.8 }).p1).toBeCloseTo(0.23316995582343609, 6);
    expect(powerPropTest({ n: 50, p1: 0.5, power: 0.8 }).p2).toBeCloseTo(0.76683004417656395, 6);
  });
});
