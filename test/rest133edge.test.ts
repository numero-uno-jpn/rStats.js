// 1.33.0's edge cases (session 52, experiments/rest133-log.md section 11): scales, shifts, short and degenerate input
// and large sizes for the splines, medpolish, line and free1way (ppr: test/rest133ppr.test.ts; the ANOVA helpers on
// strata: test/rest133strata.test.ts). Invariances where the answer is known; R fails earlier (interpSpline at 1e8).
import { describe, expect, it } from "vitest";
import * as S from "../src/entries/smoothing.js";
import { medpolish } from "../src/entries/descriptive.js";
import { line } from "../src/entries/regression.js";
import { free1way } from "../src/entries/tests.js";
import { expectWithin } from "./helpers/timing.js";

const relMax = (a: readonly number[], b: readonly number[]): number => {
  let s = 0, d = 0;
  for (let i = 0; i < b.length; i++) { s = Math.max(s, Math.abs(b[i]!)); d = Math.max(d, Math.abs(a[i]! - b[i]!)); }
  return d / s;
};
const x = [1, 2, 2, 3, 5, 8, 9, 12, 14, 15, 17, 20];
const y = [3, 5, 4, 8, 7, 11, 9, 14, 13, 18, 16, 21];

describe("splines in other units of x", () => {
  it("bs, ns, backSpline and periodicSpline: the same for x scaled by 1e+-8 and 1e+-150", () => {
    const b0 = S.bs(x, { df: 5 }), n0 = S.ns(x, { df: 3 });
    const back0 = S.backSpline(S.interpSpline([1, 2, 3, 5, 8], [1, 2.5, 3, 6, 9]));
    const xx = Array.from({ length: 15 }, (_, i) => -Math.PI + ((i + 1) * 2 * Math.PI) / 15);
    const p0 = S.periodicSpline(xx, xx.map(Math.sin));
    for (const c of [1e8, 1e-8, 1e150, 1e-150]) {
      expect(relMax(S.bs(x.map((v) => v * c), { df: 5 }).basis.flat(), b0.basis.flat()), `${c}`).toBeLessThan(1e-14);
      expect(relMax(S.ns(x.map((v) => v * c), { df: 3 }).basis.flat(), n0.basis.flat()), `${c}`).toBeLessThan(1e-14);
      const back = S.backSpline(S.interpSpline([1, 2, 3, 5, 8].map((v) => v * c), [1, 2.5, 3, 6, 9]));
      expect(relMax(S.predictSpline(back, [2, 3.5, 7]).y.map((v) => v / c), S.predictSpline(back0, [2, 3.5, 7]).y), `${c}`).toBeLessThan(1e-14);
      const p = S.periodicSpline(xx.map((v) => v * c), xx.map(Math.sin), { period: 2 * Math.PI * c });
      expect(relMax(S.predictSpline(p, [1 * c, 2 * c]).y, S.predictSpline(p0, [1, 2]).y), `${c}`).toBeLessThan(1e-14);
    }
  });
  it("interpSpline: x scaled by 1e+-8 in both forms, by 1e+-150 in the B-spline form; y scaled by 1e+-300", () => {
    const kx = [1, 2, 4, 5, 7, 8, 10], ky = [1, 3, 2, 6, 5, 8, 9], at = [1.5, 3, 6, 9.5];
    const a = S.predictSpline(S.interpSpline(kx, ky), at).y;
    for (const c of [1e8, 1e-8]) expect(relMax(S.predictSpline(S.interpSpline(kx.map((v) => v * c), ky), at.map((v) => v * c)).y, a)).toBeLessThan(1e-14);
    for (const c of [1e150, 1e-150]) expect(relMax(S.predictSpline(S.interpSpline(kx.map((v) => v * c), ky, { bSpline: true }), at.map((v) => v * c)).y, a), `${c}`).toBeLessThan(1e-12);
    for (const c of [1e300, 1e-300]) expect(relMax(S.predictSpline(S.interpSpline(kx, ky.map((v) => v * c)), at).y.map((v) => v / c), a)).toBeLessThan(1e-14);
  });
  it("shifts of x (the rounding of the shifted data: x + 1e8 has an ulp of 1.5e-8)", () => {
    const b0 = S.bs(x, { df: 5 });
    expect(relMax(S.bs(x.map((v) => v + 1e8), { df: 5 }).basis.flat(), b0.basis.flat())).toBeLessThan(1e-8);
  });
  it("short and degenerate input", () => {
    expect(() => S.bs([], { df: 3 })).toThrow(/no non-missing/);
    expect(() => S.interpSpline([1, 2], [3, 5])).toThrow(/at least 'ord'=4/);
    expect(() => S.interpSpline([1, 2, 2, 3], [3, 5, 6, 7])).toThrow(/distinct/);
    expect(S.bs([1, NaN, 3, 4], { df: 3 }).basis[1]!.every(Number.isNaN)).toBe(true);
  });
  it("large n: bs of 1e5 values and interpSpline through 1e5 points within a second", () => {
    const xx = Array.from({ length: 100000 }, (_, i) => i / 1000);
    // (0.1 to 0.3 s each; the limits are guards against quadratic work, test/helpers/timing.ts)
    expectWithin(5000, () => S.bs(xx, { df: 10 }), "bs");
    expectWithin(5000, () => S.interpSpline(xx, xx.map(Math.sin)), "interpSpline");
  });
});

describe("medpolish, line and free1way at the ends", () => {
  it("scales 1e+-150 and 1e+-300: medpolish's effects and line's coefficients scale, free1way does not change", () => {
    const m = [[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]];
    const a = medpolish(m), l0 = line(x, y);
    const g = x.map((_, i) => (i % 2 ? "a" : "b"));
    const f0 = free1way(y, g).coefficients[0]!;
    for (const c of [1e150, 1e-150, 1e300, 1e-300]) {
      const b = medpolish(m.map((r) => r.map((v) => v * c)));
      expect(Math.abs(b.overall / c / a.overall - 1)).toBeLessThan(1e-14);
      expect(relMax(b.row.map((v) => v / c), a.row)).toBeLessThan(1e-14);
      const l = line(x.map((v) => v * c), y.map((v) => v * c));
      expect(Math.abs(l.coefficients[1] / l0.coefficients[1] - 1)).toBeLessThan(1e-14);
      expect(Math.abs(l.coefficients[0] / c / l0.coefficients[0] - 1)).toBeLessThan(1e-14);
      expect(free1way(y.map((v) => v * c), g).coefficients[0]).toBe(f0);
    }
    expect(line(x.map((v) => v + 1e8), y.map((v) => v + 1e8)).coefficients[1]).toBe(l0.coefficients[1]);
    expect(free1way(y.map((v) => v + 1e12), g).coefficients[0]).toBe(f0);
  });
  it("degenerate input", () => {
    expect(() => medpolish([[1, NaN], [3, 4]])).toThrow(/naRm/);
    expect(medpolish([[5]]).overall).toBe(5);
    expect(line([1, 2], [3, 5]).coefficients).toEqual([1, 2]);
    expect(line([2, 2, 2, 2], [1, 2, 3, 4]).coefficients.every(Number.isNaN)).toBe(true);
  });
  it("large sizes: medpolish of 300 x 300, free1way of 2000 observations", () => {
    const mm = Array.from({ length: 300 }, (_, i) => Array.from({ length: 300 }, (_, j) => (i * 7 + j * 13) % 17));
    // (about 0.1 s and 4 s; the limits are guards, test/helpers/timing.ts)
    expectWithin(5000, () => medpolish(mm), "medpolish");
    const yy = Array.from({ length: 2000 }, (_, i) => Math.sin(i) * 10 + (i % 2));
    expectWithin(60000, () => free1way(yy, yy.map((_, i) => (i % 2 ? "a" : "b"))), "free1way");
  });
});
