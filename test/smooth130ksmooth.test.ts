// 1.30.0: ksmooth and isoreg against R (experiments/smooth130-ksmooth.json, smooth130-isoreg.json, log 3 to 5)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isoreg, ksmooth } from "../src/smoothing/ksmooth.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const K = read("smooth130-ksmooth"), I = read("smooth130-isoreg"), D = read("smooth130-data");
const num = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : (v as number));
const arr = (v: unknown): number[] => (Array.isArray(v) ? v : v === undefined || (typeof v === "object" && v !== null) ? [] : [v]).map(num);
const close = (got: number[], want: unknown, tol = 1e-13): void => {
  const w = arr(want);
  expect(got.length).toBe(w.length);
  got.forEach((v, i) => {
    const t = w[i]!;
    if (Number.isNaN(t)) expect(v, `#${i}`).toBeNaN();
    else if (!Number.isFinite(t)) expect(v, `#${i}`).toBe(t);
    else expect(Math.abs(v - t), `#${i}: ${v} vs ${t}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(t)));
  });
};
const check = (got: { x: number[]; y: number[] }, r: { value: { x: unknown; y: unknown } }): void => {
  close(got.x, r.value.x);
  close(got.y, r.value.y);
};

describe("ksmooth", () => {
  const x = [1, 2, 4, 7, 8, 11], y = [3, 1, 4, 1, 5, 9];
  it("the kernels' shapes and edges", () => {
    for (const key of Object.keys(K).filter((k) => k.startsWith("shape_"))) {
      const [, kern, bwText] = key.split("_");
      const bw = Number(bwText!.slice(2));
      const r = K[key];
      const fits = (r.d_over_bw as number[]).map((d) => ksmooth([0, d * bw], [0, 1], { kernel: kern as "box" | "normal", bandwidth: bw, xPoints: [0] }).y[0]!);
      close(fits, r.fit);
    }
  });
  it("cars, grids, ranges, given points, ties, gaps", () => {
    const sp = D.cars_speed, di = D.cars_dist;
    check(ksmooth(sp, di, { kernel: "box" }), K.cars_box);
    check(ksmooth(sp, di, { kernel: "normal", bandwidth: 2 }), K.cars_normal2);
    check(ksmooth(sp, di, { kernel: "normal", bandwidth: 5 }), K.cars_normal5);
    check(ksmooth(sp, di, { kernel: "box", bandwidth: 3 }), K.cars_box_bw3);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3 }), K.npoints_default);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, nPoints: 5 }), K.npoints_5);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, nPoints: 1 }), K.npoints_1);
    check(ksmooth(x, y, { kernel: "box", bandwidth: 3, nPoints: 2 }), K.npoints_2);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, nPoints: 5, rangeX: [0, 20] }), K.range);
    // R: NA everywhere for a decreasing range (an accident of its algorithm): an error
    expect(K.range_rev.value.y.every((v: unknown) => v === "NA")).toBe(true);
    expect(() => ksmooth(x, y, { kernel: "normal", bandwidth: 3, nPoints: 5, rangeX: [20, 0] })).toThrow("'rangeX' must be increasing");
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, xPoints: [9, 2, 5, 2] }), K.xpoints_unsorted);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, xPoints: [9, 2, 5], nPoints: 3, rangeX: [100, 200] }), K.xpoints_with_npoints);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, xPoints: [2, NaN] }), K.xpoints_na);
    check(ksmooth(x, y, { kernel: "box", bandwidth: 3, xPoints: [2, Infinity] }), K.xpoints_inf);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 3, xPoints: [] }), K.xpoints_empty);
    check(ksmooth([8, 1, 4, 2, 11, 7], [5, 3, 1, 1, 9, 4], { kernel: "normal", bandwidth: 3, nPoints: 6 }), K.unsorted);
    check(ksmooth([1, 1, 2, 2, 2, 5], [1, 3, 2, 4, 6, 8], { kernel: "normal", bandwidth: 2, nPoints: 6 }), K.ties);
    check(ksmooth([1, 1, 2, 2, 2, 5], [1, 3, 2, 4, 6, 8], { kernel: "box", bandwidth: 2, nPoints: 6 }), K.ties_box);
    check(ksmooth([0, 1, 10, 11], [1, 2, 3, 4], { kernel: "box", bandwidth: 2, xPoints: [0, 5, 10] }), K.gap_box);
    check(ksmooth([0, 1, 10, 11], [1, 2, 3, 4], { kernel: "normal", bandwidth: 0.5, xPoints: [0, 5, 10] }), K.gap_normal);
    check(ksmooth([0, 1, 10, 11], [1, 2, 3, 4], { kernel: "normal", bandwidth: 2, xPoints: [0, 5, 10, 50] }), K.gap_normal_wide);
  });
  it("bandwidths 0, negative, huge, tiny; missing and infinite values; scale", () => {
    check(ksmooth(x, y, { kernel: "box", bandwidth: 0, xPoints: x }), K.bw0);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 0, xPoints: x }), K.bw0n);
    check(ksmooth(x, y, { kernel: "box", bandwidth: -1, xPoints: x }), K.bw_neg);
    check(ksmooth(x, y, { kernel: "box", bandwidth: 1e9, xPoints: x }), K.bw_huge);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 1e9, xPoints: x }), K.bw_huge_n);
    check(ksmooth(x, y, { kernel: "normal", bandwidth: 1e-9, xPoints: x }), K.bw_tiny);
    check(ksmooth([2], [5], { kernel: "normal", bandwidth: 1, nPoints: 3 }), K.n1);
    // a missing y makes the points whose window holds its x NaN, as R's (1.47.0, D1429; from 1.43.0 the pair was left
    // out); a pair with a missing x is left out (R counts its y at the upper points): the values are those of the
    // pairs with an observed x on the same grid, which spans every x not missing (R's range(x))
    const complete = ksmooth([1, 3], [1, 3], { kernel: "normal", bandwidth: 2, xPoints: [1, 2, 3] });
    expect(complete.y.every(Number.isFinite)).toBe(true);
    expect(ksmooth([1, 2, 3], [1, NaN, 3], { kernel: "normal", bandwidth: 2, xPoints: [1, 2, 3] }).y).toEqual([NaN, NaN, NaN]);
    expect(ksmooth([1, 2, 3], [1, NaN, 3], { kernel: "box", bandwidth: 1, xPoints: [1, 2, 3] }).y).toEqual([1, NaN, 3]);
    expect(ksmooth([1, NaN, 3], [1, 2, 3], { kernel: "normal", bandwidth: 2, xPoints: [1, 2, 3] })).toEqual(complete);
    expect(ksmooth([1, NaN, 3, 7], [1, 2, 3, NaN], { kernel: "box", bandwidth: 2, nPoints: 5 }))
      .toEqual(ksmooth([1, 3], [1, 3], { kernel: "box", bandwidth: 2, xPoints: [1, 2.5, 4, 5.5, 7] })); // the x 7 of a missing y spans the grid
    expect(ksmooth([NaN, 2, 5, 3], [4, 1, 3, 2], { kernel: "normal", bandwidth: 1, nPoints: 4 }).x).toEqual([2, 3, 4, 5]);
    check(ksmooth([1, 2, 3], [1, Infinity, 3], { kernel: "normal", bandwidth: 2, xPoints: [1, 2, 3] }), K.inf_y);
    expect(() => ksmooth([1, 2, 3], [1, 2], { kernel: "normal" })).toThrow("'x' and 'y' lengths differ");
    check(ksmooth(x.map((v) => v * 1e-8), y.map((v) => v * 1e-8), { kernel: "normal", bandwidth: 3e-8, xPoints: x.map((v) => v * 1e-8) }), K.scale_tiny);
  });
  it("the normal kernel's cutoff at 4 sd (inclusive)", () => {
    const cut = 4 * 0.3706506;
    close((I.ks_cut.offsets as number[]).map((e) => ksmooth([0], [7], { kernel: "normal", bandwidth: 1, xPoints: [cut + e] }).y[0]!), I.ks_cut.fit);
    close((I.ks_cut2.offsets as number[]).map((e) => ksmooth([0, 0.01], [7, 1], { kernel: "normal", bandwidth: 2, xPoints: [4 * 0.3706506 * 2 + e] }).y[0]!), I.ks_cut2.fit);
  });
});

describe("isoreg", () => {
  const same = (got: ReturnType<typeof isoreg>, r: any): void => {
    close(got.x, r.x); close(got.y, r.y); close(got.yf, r.yf); close(got.yc, r.yc);
    expect(got.iKnots).toEqual(arr(r.iKnots));
    expect(got.isOrd).toBe(r.isOrd);
    expect(got.ord ?? []).toEqual(arr(r.ord));
    close(got.fitted, r.fitted);
  };
  it("as R", () => {
    same(isoreg([1, 0, 4, 3, 3, 5, 4, 2, 0]), I.help1);
    same(isoreg([1, 0, 4, 3, 3, 5, 4, 2, 3]), I.help3);
    same(isoreg([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [5, 9, 1, 2, 5, 6, 7, 8, 3, 8]), I.help4);
    same(isoreg([1, 2, 3, 4, 5], [5, 1, 3, 2, 8]), I.sorted_x_y);
    same(isoreg([3, 1, 5, 2, 4], [3, 5, 8, 1, 2]), I.unsorted);
    same(isoreg([5, 4, 3, 2, 1], [1, 2, 3, 4, 5]), I.decreasing);
    same(isoreg([1, 2, 3, 4, 5, 6], [1, 2, 2, 3, 5, 9]), I.already_monotone);
    same(isoreg([1, 2, 3, 4, 5, 6], [9, 7, 5, 4, 2, 1]), I.decreasing_y);
    same(isoreg([1, 2, 3, 4, 5], [2, 2, 2, 2, 2]), I.constant);
    same(isoreg([1, 2, 2, 3, 3, 3, 4], [2, 5, 1, 4, 3, 2, 6]), I.ties_a);
    same(isoreg([1, 2, 2, 3, 3, 3, 4], [2, 1, 5, 2, 3, 4, 6]), I.ties_b);
    same(isoreg([3, 2, 1, 3, 2, 3, 4], [4, 5, 2, 3, 1, 2, 6]), I.ties_unsorted);
    same(isoreg([3, 1, 2, 5, 4, 6]), I.y_only);
    same(isoreg([1], [5]), I.n1);
    same(isoreg([1, 2], [1, 2]), I.n2_up);
    same(isoreg([1, 2], [2, 1]), I.n2_down);
    same(isoreg([1, 2, 3, 4, 5, 6], [5, 1, 4, 2, 8, 6].map((v) => v * 1e-300)), I.scale_tiny);
    same(isoreg([1, 2, 3, 4, 5, 6], [5, 1, 4, 2, 8, 6].map((v) => v * 1e300)), I.scale_huge);
    expect(() => isoreg([1, 2, 3, 4], [1, NaN, 3, 2])).toThrow("missing values not allowed");
    expect(() => isoreg([1, 2, 3, 4], [1, Infinity, 3, 2])).toThrow("non-finite sum(y) == inf is not allowed");
    expect(() => isoreg([1, 2, 3, 4], [1e308, 1e308, 1, 1])).toThrow("non-finite sum(y) == inf is not allowed");
    expect(() => isoreg([1, 2, 3, 4], [1, 2, 3])).toThrow("'x' and 'y' lengths differ");
  });
});
