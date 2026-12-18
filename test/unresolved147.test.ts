// The unexplained differences from R of the randomized comparisons (the UNRESOLVED-* of the fuzz tests' known lists),
// resolved in 1.47.0 (W3 of briefs/w147/completion-plan.ja.md; experiments/w147/w3/log.md): the behaviour changes.
import { describe, expect, it } from "vitest";
import { integrate, spline, splinefun } from "../src/entries/numerics.js";

describe("splines of knots about 1e+-300 apart (UNRESOLVED-num-2, D1504)", () => {
  it("builds a hyman spline of knots 1e300 apart in x / 2^k: its value at a knot is the knot's", () => {
    // fuzz1351-numerics-interp case 143: R and rStats.js before gave 2.947e300 at the knot 9.517e300 (y 9.67e299)
    const x = [9.517e300, 8.02e300, 9.817e300];
    const y = [9.67e299, 2.947e300, -9.55e299];
    const xout = [8.02e300, 9.0e300, 9.517e300, 9.7e300];
    const big = spline(x, y, { method: "hyman", xout }).y;
    const k = 2 ** -997;
    const small = spline(x.map((v) => v * k), y, { method: "hyman", xout: xout.map((v) => v * k) }).y;
    expect(big).toEqual(small);
    expect(Math.abs(big[2]! - 9.67e299) / 9.67e299).toBeLessThan(1e-14);
  });

  it("gives a natural spline of knots 2^-700 apart the values of the same spline at scale 1", () => {
    const u = [1, 2, 3.5, 5, 6];
    const y = u.map((v) => (v - 3) ** 2);
    const tiny = spline(u.map((v) => v * 2 ** -700), y, { method: "natural", xout: [1.5 * 2 ** -700, 4 * 2 ** -700] }).y;
    expect(tiny).toEqual(spline(u, y, { method: "natural", xout: [1.5, 4] }).y);
  });

  it("brings a derivative back by 2^(-d k) beyond ldexp's range: a third derivative 0, not NaN", () => {
    const u = [1, 2, 3, 5];
    const f = splinefun(u.map((v) => v * 2 ** -1000), u.map((v) => v * v));
    // fmm reproduces a quadratic: the third derivative is 0 (0 times 2^3000 was NaN); the second overflows (2 * 2^2000)
    expect(f([1.5 * 2 ** -1000, 4 * 2 ** -1000], 3)).toEqual([0, 0]);
    expect(f([1.5 * 2 ** -1000], 2)).toEqual([Infinity]);
    expect(splinefun(u, u.map((v) => v * v))([1.5], 2)).toEqual([2]);
  });

  it("keeps ranges inside [2^-100, 2^100] as before", () => {
    expect(spline([0, 1, 2, 3], [0, 1, 4, 9], { xout: [1.5] }).y).toEqual([2.25]);
  });
});

describe("integrate's QUADPACK codes (UNRESOLVED-num-1, D1505)", () => {
  it("reports a subinterval at the resolution of the doubles as QUADPACK's code 3 (R: one code higher)", () => {
    // experiments/w147/w3/02-integrate-codes.R: R has the same value, error and 25 subintervals, with "roundoff error is
    // detected in the extrapolation table"
    const r = integrate((x) => 1 / Math.sqrt(Math.abs(x - 1e8)), 1e8 - 1.762, 1e8 + 1.786, { stopOnError: false });
    expect(r.value).toBe(5.326697648325518);
    expect(r.absError).toBe(0.00108811919783669);
    expect(r.subdivisions).toBe(25);
    expect([r.ier, r.message]).toEqual([3, "extremely bad integrand behaviour"]);
  });
});
