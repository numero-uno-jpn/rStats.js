// 1.49.2, review 4 agree A1, A5: a quantity solved for, put back, has the power asked for, in every unit of the data
import { describe, expect, it } from "vitest";
import * as R from "../src/index.js";

type Options = Record<string, number | string | null>;
type Power = (options: never) => { power: number } & Record<string, number>;
const F = R as unknown as Record<string, Power>;

/** The function, the quantities solved for, and a design for the unit L of the data (or, without a unit, the size of the effect) */
const TABLE: readonly (readonly [string, readonly string[], (L: number) => Options])[] = [
  ["powerTTest", ["n", "delta", "sd", "sigLevel"], (L) => ({ n: 20, delta: 0.9 * L, sd: L, sigLevel: 0.05 })],
  ["powerTTest", ["n", "delta", "sd", "sigLevel"], (L) => ({ n: 1000, delta: L, sd: 6.9 * L, sigLevel: 0.05 })],
  ["powerTTest", ["n", "delta", "sd", "sigLevel"], (L) => ({ n: 5000, delta: 0.05 * L, sd: L, sigLevel: 0.001, alternative: "one.sided" })],
  ["powerAnovaTest", ["groups", "n", "betweenVar", "withinVar", "sigLevel"], (L) => ({ groups: 3, n: 40, betweenVar: 4 * L * L, withinVar: 32 * L * L, sigLevel: 0.05 })],
  ["powerAnovaTest", ["groups", "n", "betweenVar", "withinVar", "sigLevel"], (L) => ({ groups: 5, n: 2000, betweenVar: L * L, withinVar: 700 * L * L, sigLevel: 0.001 })],
  ["powerPropTest", ["n", "p1", "p2", "sigLevel"], (L) => ({ n: 40 / Math.min(L, 1), p1: 0.1 * Math.min(L, 1), p2: 0.4 * Math.min(L, 1), sigLevel: 0.05 })],
  ...(["pwrTTest", "pwrNormTest"] as const).map((f) => [f, ["n", "d", "sigLevel"], (L: number) => ({ n: 30 / Math.min(L, 1), d: 0.6 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })] as const),
  ...(["pwr2pTest", "pwrPTest"] as const).map((f) => [f, ["n", "h", "sigLevel"], (L: number) => ({ n: 30 / Math.min(L, 1), h: 0.6 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })] as const),
  ["pwrT2nTest", ["n1", "n2", "d", "sigLevel"], (L) => ({ n1: 40 / Math.min(L, 1), n2: 60 / Math.min(L, 1), d: 0.6 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })],
  ["pwr2p2nTest", ["n1", "n2", "h", "sigLevel"], (L) => ({ n1: 40 / Math.min(L, 1), n2: 60 / Math.min(L, 1), h: 0.6 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })],
  ["pwrRTest", ["n", "r", "sigLevel"], (L) => ({ n: 40 / Math.min(L, 1), r: 0.4 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })],
  ["pwrChisqTest", ["w", "N", "sigLevel"], (L) => ({ w: 0.3 * Math.sqrt(Math.min(L, 1)), N: 100 / Math.min(L, 1), df: 2, sigLevel: 0.01 })],
  ["pwrAnovaTest", ["k", "n", "f", "sigLevel"], (L) => ({ k: 4, n: 20 / Math.min(L, 1), f: 0.35 * Math.sqrt(Math.min(L, 1)), sigLevel: 0.01 })],
  ["pwrF2Test", ["u", "v", "f2", "sigLevel"], (L) => ({ u: 3, v: 100 / Math.min(L, 1), f2: 0.12 * Math.min(L, 1), sigLevel: 0.01 })],
  // (WebPower searches n up to 1e7)
  ["wpCorrelation", ["n", "r"], (L) => ({ n: 40 / Math.min(Math.max(L, 1e-5), 1), r: 0.4 * Math.sqrt(Math.min(Math.max(L, 1e-5), 1)), alpha: 0.01 })],
  ["wpRmanova", ["n", "f"], (L) => ({ n: 40 / Math.min(Math.max(L, 1e-5), 1), ng: 3, nm: 4, f: 0.4 * Math.sqrt(Math.min(Math.max(L, 1e-5), 1)), alpha: 0.01 })],
];

describe("every quantity solved for has the power asked for (A1)", () => {
  it.each(TABLE)("%s: %s", (name, unknowns, design) => {
    for (let e = -6; e <= 6; e++) {
      const known = design(10 ** e);
      const power = F[name]!(known as never).power;
      expect(power).toBeGreaterThan(0.05);
      expect(power).toBeLessThan(0.999);
      for (const unknown of unknowns) {
        const solved = F[name]!({ ...known, [unknown]: null, power } as never)[unknown]!;
        const back = F[name]!({ ...known, [unknown]: solved } as never).power;
        expect(Math.abs(back - power) / Math.min(power, 1 - power), `${unknown} in units of 1e${e}`).toBeLessThan(0.0051);
      }
    }
  });
  it("the two calls of the review", () => {
    // the power depends on the ratio only: the values of the same design in other units, 32.36997 and 6.8949
    expect(R.powerAnovaTest({ groups: 3, n: 40, betweenVar: 4e-6, withinVar: null, power: 0.8 }).withinVar / 3.236997e-5).toBeCloseTo(1, 5);
    expect(R.powerTTest({ n: 1000, delta: 1e-5, sd: null, power: 0.9 }).sd / 6.8949e-5).toBeCloseTo(1, 4);
  });
  it("a small f2 and a level of 2.5e-4 (A5)", () => {
    const f2 = R.pwrF2Test({ u: 3, v: 1e5, power: 0.8 }).f2;
    expect(R.pwrF2Test({ u: 3, v: 1e5, f2 }).power).toBeCloseTo(0.8, 10);
    const power = R.pwrF2Test({ u: 3, v: 100, f2: 0.12, sigLevel: 2.5e-4 }).power;
    expect(R.pwrF2Test({ u: 3, v: 100, f2: 0.12, sigLevel: null, power }).sigLevel / 2.5e-4).toBeCloseTo(1, 2);
  });
  it("a tolerance given by the user is kept", () => {
    expect(R.powerTTest({ n: 5000, sd: 1, power: 0.8, tol: 0.01 }).delta).not.toBe(R.powerTTest({ n: 5000, sd: 1, power: 0.8 }).delta);
  });
});
