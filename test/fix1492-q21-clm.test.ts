// 1.49.2, round 6 F8 to F11, F13: each side of a profile crosses the level, jumps over it, stays below it for ever, or
// cannot be decided. Expected: the statistic from fits with the coefficient held by an offset, and the fit without the term
import { describe, expect, it } from "vitest";
import { pAdjust, setWarningHandler, type DataFrame } from "../src/index.js";
import { clm, clmConfint, type ClmOptions } from "../src/entries/regression.js";

const LEVEL = 3.841458820694124;
const F8 = { x: [0.12, 1.36, 0.61, 0.43, 0.34, -0.68, 0.95, 0.3, -0.92, -0.47, -1.22, -1.27, 0.84, 0.94, 0.84, -0.4, 0.65, 1.09, -0.37, -0.97], g: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], y: ["L2", "L2", "L2", "L2", "L0", "L1", "L2", "L2", "L2", "L2", "L1", "L1", "L2", "L2", "L0", "L1", "L1", "L2", "L0", "L1"] };
const F9 = { x: [1.23, -0.25, -0.09, -0.98, -1.07, -1.01, -0.47, -1.02, 1.28, 1.16, 1.4, 1.18, 2.49, 1.4, 0.09, 2.58, 1.09, 0.57, -1.51, -0.65, 0.5, 1.08, -1.27, 0.07, -0.21, -0.48, 0.27, -0.35, 0.13, 0.63], g: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], y: ["L2", "L2", "L2", "L1", "L1", "L2", "L2", "L2", "L1", "L1", "L0", "L1", "L0", "L1", "L1", "L1", "L1", "L2", "L2", "L2", "L0", "L2", "L2", "L2", "L1", "L2", "L2", "L2", "L0", "L1"] };
const F10 = { x: [-0.26, -1.18, -1.23, 1.18, 1.84, -0.38, 0.32, 0.57, 1.21, -1.74, 1.95, 0.06, 0.16, -0.22, -1.33, 1.36, -0.91, -0.49, 0.65, -0.59, 0.5, -0.31, -0.67, -0.57], w: [-1.41, 1.46, 0.59, -0.57, -0.14, -1.66, -0.24, 0.27, -0.82, 0.53, 0.29, 0.7, 1.68, -0.33, -0.07, 0.22, 0.19, -0.72, 0.1, 1.27, 0.71, -1, 1.03, -0.84], g: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], y: ["L3", "L0", "L0", "L3", "L2", "L2", "L0", "L2", "L3", "L0", "L3", "L0", "L1", "L3", "L1", "L0", "L1", "L3", "L3", "L2", "L0", "L2", "L0", "L0"] };

const quietly = <T,>(f: () => T): T => {
  setWarningHandler(() => {});
  try {
    return f();
  } finally {
    setWarningHandler(null);
  }
};
const fitted = (formula: string, d: object, o: ClmOptions) => quietly(() => {
  const fit = clm(formula, d as DataFrame, o);
  return { logLik: fit.logLik, ci: clmConfint(fit) };
});
/** The likelihood-ratio statistic of y ~ (rest) + (name) with the slope of `name` held at b (one search: at least the true one) */
const statistic = (d: object, rest: string, name: string, b: number, o: ClmOptions, logLik: number): number => {
  const held = (d as Record<string, number[]>)[name]!.map((v) => b * v);
  return 2 * (logLik - quietly(() => clm(`y ~ ${rest} + offset(held)`, { ...d, held } as unknown as DataFrame, o)).logLik);
};

describe("clmConfint: what the profile does on each side", () => {
  const byGroup: ClmOptions = { link: "logit", scale: "~ g" };
  it("a jump at 0 is a limit, not an infinite side (F8)", () => {
    const { logLik, ci } = fitted("y ~ x + g", F8, byGroup);
    expect(statistic(F8, "g", "x", 0.001, byGroup, logLik)).toBeLessThan(0.07);
    expect(statistic(F8, "g", "x", 0, byGroup, logLik)).toBeGreaterThan(9.8);
    expect(ci.values[0]![0]).toBe(0);
    expect(ci.warnings).toContain("the profile of x jumps at the lower limit");
    expect(statistic(F8, "g", "x", ci.values[0]![1]!, byGroup, logLik)).toBeCloseTo(LEVEL, 3);
  });
  it("a jump at 0, and a scale coefficient whose profile levels off (F9)", () => {
    const { ci } = fitted("y ~ x + g", F9, byGroup);
    expect(ci.values[0]![1]).toBeCloseTo(0, 12);
    expect(ci.values[2]![0]).toBe(-Infinity);
    expect(ci.warnings).toEqual(["the profile of x jumps at the upper limit", "the profile of sca.g does not reach the lower limit"]);
  });
  it("a group without a category has the limits of the slopes (F10)", () => {
    const o: ClmOptions = { link: "probit", nominal: "~ g" }, { logLik, ci } = fitted("y ~ x + w", F10, o);
    expect(ci.rows).toEqual(["x", "w"]);
    expect(ci.warnings).toEqual([]);
    ["x", "w"].forEach((name, i) => ci.values[i]!.forEach((b) => expect(statistic(F10, i === 0 ? "w" : "x", name, b, o, logLik), `${name} ${b}`).toBeCloseTo(LEVEL, 4)));
  });
  it("a larger sample with a scale model: the limits have the statistic of the level (F13)", () => {
    let s = 5;
    const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647, n = 160;
    const x = Array.from({ length: n }, () => 2 * u() - 1), g = x.map((_, i) => i % 2);
    const y = x.map((v, i) => `L${[-1, 0.5, 1.8].filter((c) => 0.5 * v + 0.4 * g[i]! + Math.exp(0.3 * g[i]!) * Math.log(1 / u() - 1) > c).length}`);
    const d = { x, g, y }, { logLik, ci } = fitted("y ~ x + g", d, byGroup);
    ["x", "g"].forEach((name, i) => ci.values[i]!.forEach((b) => expect(statistic(d, i === 0 ? "g" : "x", name, b, byGroup, logLik)).toBeCloseTo(LEVEL, 5)));
  });
});

it("null in the place of pAdjust's options is no options (F11)", () => {
  const p = [0.01, 0.02, 0.03, 0.04, 0.05];
  expect(pAdjust(p, null as never)).toEqual(pAdjust(p));
  expect(() => pAdjust(p, { method: null as never })).toThrow("null");
});
