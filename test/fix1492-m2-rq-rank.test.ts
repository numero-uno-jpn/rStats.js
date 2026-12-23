import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/entries/regression.js";

// se = "rank" on tied data with a covariate far from 0: the slopes' limits are those at the origin (the check loss
// and the restricted problems of a slope do not depend on it), and the intercept has an interval.
let u = 9;
const R = (): number => (u = (u * 16807) % 2147483647) / 2147483647,
  N = (): number => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const sets = Array.from({ length: 160 }, (_, set) => {
  const len = [14, 20, 40, 100][set % 4]!,
    tau = [0.25, 0.5, 0.75][set % 3]!;
  const x = Array.from({ length: len }, () => Math.round((30 + 8 * N()) * 10) / 10),
    w = x.map(() => 1 + Math.floor(R() * 4));
  const y = x.map((v, i) => Math.round((20 + 0.4 * v + w[i]! + 3 * N()) * 10) / 10);
  return { x, w, y, tau };
});
const limits = (set: number, c: number) => {
  const { x, w, y, tau } = sets[set]!;
  return rqSummary(rq("y ~ x + w", { y, x: x.map((v) => v + c), w }, { tau }), { se: "rank" }).coefficients as unknown as { lower: number; upper: number }[];
};

describe("rqSummary se = rank: tied data, a covariate far from 0", () => {
  it.each([25, 113, 130, 136])("set %d: no error at any origin, slopes and intercept as at the origin", (set) => {
    const base = limits(set, 0);
    for (const c of [45000, 2.46e6]) {
      const far = limits(set, c);
      for (const j of [1, 2]) {
        expect(far[j]!.lower).toBeCloseTo(base[j]!.lower, 6);
        expect(far[j]!.upper).toBeCloseTo(base[j]!.upper, 6);
      }
      // the intercept is the fit at x = 0, that is at x = -c from the origin: it moves against the slope
      expect(far[0]!.lower).toBeLessThan(far[0]!.upper);
      expect(far[0]!.upper).toBeLessThan(0);
    }
  });
  // (sets whose limits are not unique: several restricted paths pass the critical value, and rounding picks one)
  it.each([123, 157])("set %d: no error at any origin", (set) => {
    for (const c of [45000, 2.46e6]) expect(() => limits(set, c)).not.toThrow();
  });
});
