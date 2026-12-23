// 1.49.2, round 4 O1: BCa intervals of data in which many pairs of points have the estimated slope
import { describe, expect, it } from "vitest";
import { mcreg, type McregMethod } from "../src/index.js";
import { mediate } from "../src/entries/causal.js";
import { lm, setSeed } from "../src/index.js";

const x = [5, 11, 3, 6, 3, 1, 9, 4, 5, 8, 8, 8, 5, 9, 1, 3, 1, 10, 4, 7, 9, 3, 4, 7, 3, 10, 2, 4, 6, 10];
const y = [5, 11, 3, 5, 3, 2, 9, 4, 5, 8, 8, 8, 5, 10, 1, 4, 1, 10, 4, 7, 9, 4, 4, 6, 3, 11, 2, 4, 5, 10];
const limits = (methodReg: McregMethod, u: number, rngSeed: number) => {
  const r = mcreg(x.map((v) => v * u), y.map((v) => v * u), { methodReg, methodCi: "bootstrap", methodBootstrapCi: "BCa", nsamples: 199, rngSeed });
  return [r.slope, r.intercept].map((c, i) => [c.estimate, ...c.confInt].map((v) => (i === 0 ? v : v / u)));
};

describe("BCa intervals where most replicates equal the estimate (O1)", () => {
  for (const methodReg of ["PaBa", "PaBaLarge", "TS", "PBequi"] as const) {
    it(`${methodReg}: hold the estimate, in every unit`, () => {
      for (let seed = 1; seed <= 6; seed++) {
        const whole = limits(methodReg, 1, seed);
        for (const [estimate, lower, upper] of whole) {
          expect(lower).toBeLessThanOrEqual(estimate!);
          expect(upper).toBeGreaterThanOrEqual(estimate!);
        }
        for (const u of [0.1, 1 / 3, 7]) {
          limits(methodReg, u, seed).forEach((c, i) => c.forEach((v, j) => expect(Math.abs(v - whole[i]![j]!)).toBeLessThan(1e-9)));
        }
      }
    });
  }
  it("is [1, 1] where 97 % of the replicates are 1", () => {
    const { slope } = mcreg(x, y, { methodCi: "bootstrap", methodBootstrapCi: "BCa", nsamples: 499, rngSeed: 3 });
    expect(slope.confInt).toEqual([slope.estimate, slope.estimate]);
  });
});

describe("BCa interval of mediate where all draws are equal", () => {
  it("is their value", () => {
    const X = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], C = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8], M = X.map((v, i) => 2 * v + C[i]!);
    const d = { X, C, M, Y: X.map((v, i) => v + 0.5 * M[i]! + 0.1 * C[i]!) };
    for (const seed of [1, 6]) {
      setSeed(seed);
      const r = mediate(lm("M ~ X + C", d), lm("Y ~ X + M", d), d, { treat: "X", mediator: "M", boot: true, bootCiType: "bca", sims: 50 });
      for (const e of [r.d0, r.z0, r.tau, r.n0]) e.ci.forEach((v) => expect(v).toBeCloseTo(e.estimate, 9));
    }
  });
});
