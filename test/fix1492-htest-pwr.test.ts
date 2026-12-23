// 1.49.2, review htest-4 F6: one-sided pwrRTest with a level above 0.5 (the critical correlation lost the sign of t)
import { describe, expect, it } from "vitest";
import { pwrRTest } from "../src/entries/tests.js";

describe("pwrRTest, one-sided, sigLevel > 0.5", () => {
  it.each([0.6, 0.9, 0.99])("the power at r = 0 is about the level %s", (sigLevel) => {
    for (const alternative of ["greater", "less"] as const) expect(Math.abs(pwrRTest({ n: 200, r: 0, sigLevel, alternative }).power - sigLevel)).toBeLessThan(0.005);
  });
  it("the power grows with the level through 0.5", () => {
    const p = [0.3, 0.45, 0.5, 0.55, 0.7, 0.95].map((sigLevel) => pwrRTest({ n: 40, r: 0.1, sigLevel, alternative: "greater" }).power);
    for (let i = 1; i < p.length; i++) expect(p[i]!).toBeGreaterThan(p[i - 1]!);
  });
  it("solving for the level gives it back", () => {
    const power = pwrRTest({ n: 40, r: 0.1, sigLevel: 0.8, alternative: "greater" }).power;
    expect(pwrRTest({ n: 40, r: 0.1, sigLevel: null, power, alternative: "greater" }).sigLevel).toBeCloseTo(0.8, 5);
  });
});
