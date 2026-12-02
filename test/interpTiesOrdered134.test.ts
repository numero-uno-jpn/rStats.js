// ties = "ordered" in approx, spline and splinefun against R (1.34.0, final; experiments/check134-final-ties.R,
// experiments/check134-final-log.md). approx keeps tied x and takes R's values at and around them; x out of order is
// an error (R assumes the order and returns what its search finds), and so are the tied x of a spline (R: NaN).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { approx, spline, splinefun } from "../src/entries/numerics.js";
import { rNumber } from "./helpers/degenerate.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = JSON.parse(readFileSync(new URL("../experiments/check134-final-ties.json", import.meta.url), "utf8")) as Record<string, any>;
const NA = NaN;
const D: Record<string, { x: number[]; y: number[] }> = {
  unique: { x: [1, 2, 4, 5], y: [1, 3, 2, 6] },
  ties_inside: { x: [1, 2, 2, 3, 4], y: [1, 5, 3, 4, 6] },
  ties_three: { x: [1, 2, 2, 2, 3], y: [1, 5, 3, 9, 4] },
  ties_left: { x: [1, 1, 2, 3], y: [1, 5, 3, 4] },
  ties_right: { x: [1, 2, 3, 3], y: [1, 5, 3, 4] },
  unsorted: { x: [3, 1, 2, 5], y: [30, 10, 20, 50] },
  unsorted_ties: { x: [2, 1, 2, 3], y: [5, 1, 3, 4] },
  na: { x: [1, 2, NA, 3, 4], y: [1, 5, 7, NA, 6] },
};
const XO = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
const same = (got: number[], r: { value: { y: string[] } }, tol = 1e-12): void => {
  const want = r.value.y.map(rNumber);
  expect(got.length).toBe(want.length);
  got.forEach((g, i) => {
    if (Number.isNaN(want[i]!)) expect(g).toBeNaN();
    else expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want[i]!)));
  });
};
const UNSORTED = /must be sorted/;
const TIED = /not defined at a repeated knot/;

describe("approx with ties = \"ordered\"", () => {
  for (const [nm, d] of Object.entries(D)) {
    it(nm, () => {
      const r = R.approx[nm];
      const calls: Record<string, () => number[]> = {
        ordered: () => approx(d.x, d.y, { xout: XO, ties: "ordered" }).y,
        ordered_rule2: () => approx(d.x, d.y, { xout: XO, ties: "ordered", rule: 2 }).y,
        ordered_const: () => approx(d.x, d.y, { xout: XO, ties: "ordered", method: "constant" }).y,
        ordered_const_f: () => approx(d.x, d.y, { xout: XO, ties: "ordered", method: "constant", f: 0.5, rule: 2 }).y,
        ordered_n: () => approx(d.x, d.y, { n: 5, ties: "ordered" }).y,
        mean: () => approx(d.x, d.y, { xout: XO, ties: mean }).y,
      };
      for (const [k, call] of Object.entries(calls)) {
        // R's unsorted x: what its search finds; an error here
        if (nm.startsWith("unsorted") && k !== "mean") expect(call, k).toThrow(UNSORTED);
        else same(call(), r[k]);
      }
      // R's list("ordered", mean) (sorted x, ties merged) agrees with the default where x is sorted
      if (!nm.startsWith("unsorted")) same(approx(d.x, d.y, { xout: XO }).y, r.list_mean);
    });
  }
});

describe("spline and splinefun with ties = \"ordered\"", () => {
  for (const [nm, d] of Object.entries(D)) {
    it(nm, () => {
      const r = R.spline[nm];
      const f = R.splinefun[nm];
      const err = nm.startsWith("unsorted") ? UNSORTED : nm.startsWith("ties") ? TIED : undefined;
      const calls: [() => number[], unknown][] = [
        [() => spline(d.x, d.y, { xout: XO, ties: "ordered" }).y, r.ordered],
        [() => spline(d.x, d.y, { xout: XO, ties: "ordered", method: "natural" }).y, r.ordered_natural],
        [() => spline(d.x, d.y, { n: 5, ties: "ordered" }).y, r.ordered_n],
        [() => splinefun(d.x, d.y, { ties: "ordered" })(XO), f.fmm],
        [() => splinefun(d.x, d.y, { ties: "ordered" })(XO, 1), f.fmm_d1],
        [() => splinefun(d.x, d.y, { ties: "ordered", method: "natural" })(XO), f.natural],
        [() => splinefun(d.x, d.y, { ties: "ordered", method: "periodic" })(XO), f.periodic],
        [() => splinefun(d.x, d.y, { ties: "ordered", method: "monoH.FC" })(XO), f["monoH.FC"]],
      ];
      for (const [call, rv] of calls) {
        if (err !== undefined) expect(call).toThrow(err);
        else same(call(), rv as { value: { y: string[] } }, 1e-10);
      }
      same(spline(d.x, d.y, { xout: XO, ties: mean }).y, r.mean, 1e-10);
      // hyman: R's error where y is not monotone (all but the "na" data); x out of order is refused first here
      if (f.hyman.error !== undefined) expect(() => splinefun(d.x, d.y, { ties: "ordered", method: "hyman" })).toThrow();
      else same(splinefun(d.x, d.y, { ties: "ordered", method: "hyman" })(XO), f.hyman, 1e-10);
    });
  }
  it("periodic, hyman and monoH.FC on fitting data", () => {
    const e = R.splinefun_extra;
    same(splinefun([1, 2, 4, 5], [1, 3, 2, 1], { method: "periodic", ties: "ordered" })(XO), e.periodic_unique, 1e-10);
    same(splinefun([1, 2, 4, 5], [1, 2, 3, 6], { method: "hyman", ties: "ordered" })(XO), e.hyman_unique, 1e-10);
    expect(() => splinefun([1, 2, 2, 3, 5], [1, 3, 2, 4, 1], { method: "periodic", ties: "ordered" })).toThrow(TIED);
    expect(() => splinefun([1, 2, 2, 3, 5], [1, 2, 3, 4, 6], { method: "hyman", ties: "ordered" })).toThrow(TIED);
    expect(() => splinefun([1, 2, 2, 3, 5], [1, 2, 3, 4, 6], { method: "monoH.FC", ties: "ordered" })).toThrow(TIED);
  });
});
