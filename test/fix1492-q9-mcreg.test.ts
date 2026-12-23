import { describe, expect, it } from "vitest";
import { mcreg, setSeed } from "../src/index.js";
import type { McregBootstrapCiMethod, McregMethod } from "../src/index.js";

// The limits of the same data in another unit, both coordinates times u: the slope's are the same, the intercept's scale
const units = [0.1, 1 / 3, 1e-6, 7];
const sets: [string, number[], number[]][] = [
  ["n = 20", [51, 55, 54, 52, 48, 63, 59, 54, 59, 76, 67, 60, 48, 63, 46, 63, 61, 52, 52, 65], [53, 58, 57, 53, 48, 63, 59, 56, 62, 74, 69, 64, 48, 61, 44, 65, 61, 55, 54, 68]],
  ["ties", [1, 2, 3, 1, 5, 3, 3, 3], [3, 2, 6, 3, 6, 5, 4, 4]],
  ["covariance 0 in resamples", [5, 4, 4, 5, 2, 5, 1], [5, 7, 7, 7, 2, 8, 1]],
  ["far origin", [45001, 45003, 45002, 45005, 45004, 45007, 45001], [45002, 45003, 45003, 45006, 45004, 45008, 45001]],
  ["a line", [1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7]],
];
const limits = (x: number[], y: number[], u: number, methodReg: McregMethod, methodCi: "bootstrap" | "nestedbootstrap", methodBootstrapCi: McregBootstrapCiMethod): number[] | string => {
  setSeed(2);
  try {
    // (weighted Deming stops at an absolute threshold, in the units of the data)
    const r = mcreg(x.map((v) => v * u), y.map((v) => v * u), { methodReg, methodCi, methodBootstrapCi, nsamples: 99, nnested: 10, threshold: 1e-10, iterMax: 300 });
    return [...r.slope.confInt, ...r.intercept.confInt.map((v) => v / u)];
  } catch (e) {
    return (e as Error).message;
  }
};

describe("bootstrap intervals of mcreg do not depend on the unit (O1, O6, O7)", () => {
  for (const methodReg of ["LinReg", "WLinReg", "Deming", "WDeming", "PaBa", "PaBaLarge", "TS", "PBequi"] as const) {
    it(methodReg, () => {
      for (const [name, x, y] of sets) {
        const scale = Math.max(...x, ...y);
        for (const methodCi of ["bootstrap", "nestedbootstrap"] as const) {
          for (const ci of ["quantile", "Student", "BCa", "tBoot"] as const) {
            const whole = limits(x, y, 1, methodReg, methodCi, ci);
            for (const u of units) {
              const r = limits(x, y, u, methodReg, methodCi, ci);
              const at = `${name}, ${methodCi}, ${ci}, ${u}: ${String(whole)} | ${String(r)}`;
              if (typeof whole === "string" || typeof r === "string") expect(r, at).toBe(whole);
              else whole.forEach((v, i) => expect(v === r[i] || Math.abs(v - r[i]!) <= 1e-7 * (Math.abs(v) + (i < 2 ? 1 : scale)), at).toBe(true));
            }
          }
        }
      }
    });
  }

  it("a resample of 0/0 is left out of the bootstrap-t quantiles", () => {
    const [, x, y] = sets[0]!;
    const options = { methodReg: "PaBa", methodCi: "nestedbootstrap", methodBootstrapCi: "tBoot", nsamples: 199, nnested: 25 } as const;
    setSeed(2);
    const r = mcreg(x.map((v) => v / 10), y.map((v) => v / 10), options);
    // 1.49.1: [0.744, 1.119], with one pivot of 1e-17/1e-17
    expect(r.slope.confInt[0]).toBeGreaterThan(0.7);
    expect(r.slope.confInt[1]).toBeLessThan(1.15);
    expect(r.intercept.confInt.every(Number.isFinite)).toBe(true);
  });

  it("points on a line have the estimate as both bootstrap-t limits", () => {
    const [, x, y] = sets[4]!;
    for (const u of [1, 0.1]) {
      const r = limits(x, y, u, "TS", "nestedbootstrap", "tBoot") as number[];
      [1, 1, 1, 1].forEach((v, i) => expect(r[i]).toBeCloseTo(v, 9));
    }
  });
});
