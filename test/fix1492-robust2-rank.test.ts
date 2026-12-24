import { describe, expect, it } from "vitest";
import { rq, rqSummary } from "../src/models/rq.js";

let s = 17;
const u = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
const x = Array.from({ length: 30 }, () => Math.round(u() * 1000) / 100);
const y = x.map((v) => Math.round((2 + 1.1 * v + 3 * u()) * 1000) / 1000);
const limits = (kx: number, ky: number) => {
  const r = rqSummary(rq("y ~ x", { x: x.map((v) => v * kx), y: y.map((v) => v * ky) }, { tau: 0.25 }), { se: "rank" });
  // back to the original units: the intercept in y's, the slope in y's per x's
  return r.coefficients.flatMap((c, j) => [c.lower!, c.upper!].map((v) => (v / ky) * (j === 0 ? 1 : kx)));
};

describe("rq rank intervals under a change of units", () => {
  const base = limits(1, 1);
  it("are finite and contain a width", () => {
    expect(base.every(Number.isFinite)).toBe(true);
    expect(base[3]! - base[2]!).toBeGreaterThan(0.01);
  });
  for (const [kx, ky] of [[1, 1e-8], [1, 1e-9], [1, 1e-10], [1, 1e-12], [1, 1e12], [1e12, 1], [1e-12, 1], [1e9, 1e-9], [1, 1e200], [1e-200, 1]] as const) {
    it(`x times ${kx}, y times ${ky}`, () => {
      limits(kx, ky).forEach((v, i) => expect(v / base[i]!).toBeCloseTo(1, 7));
    });
  }
});
