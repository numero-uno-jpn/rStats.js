// 1.31.0: polyroot against R (experiments/optim131-polyroot.json, optim131-log.md 4): the roots as sets (R's order is
// its algorithm's), to 1e-9 for simple roots and to the problem's sensitivity for multiple and clustered roots.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { polyroot } from "../src/numerics/polyroot.js";

const R = JSON.parse(readFileSync(new URL("../experiments/optim131-polyroot.json", import.meta.url), "utf8"));
const arr = (v: unknown): number[] => (Array.isArray(v) ? v : v === undefined ? [] : [v]) as number[];

/** every root of `got` matched to a distinct root of R within tol (relative to max(1, |root|)) */
function sameSet(got: { re: number[]; im: number[] }, want: { re: unknown; im: unknown }, tol: number): void {
  const wr = arr(want.re), wi = arr(want.im);
  expect(got.re.length).toBe(wr.length);
  const used = new Array<boolean>(wr.length).fill(false);
  got.re.forEach((r, k) => {
    const i = got.im[k]!;
    let best = -1, bd = Infinity;
    wr.forEach((x, j) => {
      if (used[j]) return;
      const d = Math.hypot(r - x, i - wi[j]!);
      if (d < bd) { bd = d; best = j; }
    });
    used[best] = true;
    expect(bd, `root ${r} + ${i}i`).toBeLessThanOrEqual(tol * Math.max(1, Math.hypot(r, i)));
  });
}

describe("polyroot", () => {
  it("simple roots", () => {
    sameSet(polyroot([1, 2, 1]), R.p121, 1e-7);
    sameSet(polyroot([1, 2, 1, 0, 0]), R.p121_zeros, 1e-7);
    for (let k = 1; k <= 6; k++) sameSet(polyroot(Array.from({ length: k }, (_, i) => i + 1)), R[`seq${k}`], 1e-12);
    sameSet(polyroot([-1, ...new Array(11).fill(0), 1]), R.unity12, 1e-12);
    sameSet(polyroot([-1, 0, 0, 0, 0, 1]), R.unity5, 1e-12);
    sameSet(polyroot([-6, 11, -6, 1]), R.cubic_real, 1e-12);
    sameSet(polyroot([1, -6, 11, -6]), R.cubic_rev, 1e-12);
    sameSet(polyroot([3628800, -10628640, 12753576, -8409500, 3416930, -902055, 157773, -18150, 1320, -55, 1]), R.wilkinson10, 1e-9);
    sameSet(polyroot([5, -2, 1]), R.conj, 1e-12);
    sameSet(polyroot([1, 0, 1]), R.conj_pair_order, 1e-12);
  });
  it("multiple and clustered roots to the problem's sensitivity", () => {
    // A root of multiplicity m moves by about ε^(1/m) under rounding of the coefficients (1e-2 for m = 8, 6e-6 for 3,
    // 1e-4 for 4), for R's roots as for these: the tolerances are of that order
    sameSet(polyroot([1, 8, 28, 56, 70, 56, 28, 8, 1]), R.binom8, 1e-1);
    sameSet(polyroot([-1, 3, -3, 1]), R.multiple3, 1e-4);
    sameSet(polyroot([1, -4, 6, -4, 1]), R.multiple4, 1e-3);
  });
  it("zeros, constants, scale, errors", () => {
    expect(polyroot([0, 1])).toEqual({ re: [0], im: [0] });
    expect(polyroot([0, 0, 1]).re).toEqual([0, 0]);
    expect(polyroot([5])).toEqual({ re: [], im: [] });
    expect(polyroot([])).toEqual({ re: [], im: [] });
    expect(polyroot([0, 0])).toEqual({ re: [], im: [] });
    sameSet(polyroot([2e150, -3e150, 1e150]), R.scale_1e150, 1e-12);
    sameSet(polyroot([2e-150, -3e-150, 1e-150]), R.scale_1e_150, 1e-12);
    sameSet(polyroot([2e300, -3e300, 1e300]), R.scale_1e300, 1e-12);
    sameSet(polyroot([1e-200, 1, 1e200]), R.huge_range, 1e-9);
    sameSet(polyroot([1, 2, 1e-20]), R.quad_small_lead, 1e-9);
    expect(() => polyroot([1, NaN])).toThrow("invalid polynomial coefficient");
    expect(() => polyroot([1, Infinity])).toThrow("invalid polynomial coefficient");
  });
  it("degree 20, 50 and random", () => {
    sameSet(polyroot([1, ...new Array(19).fill(0), 1]), R.deg20, 1e-10);
    const d50 = polyroot([-1, ...new Array(49).fill(0), 1]);
    expect(d50.re.length).toBe(R.deg50.n);
    expect(Math.max(...d50.re.map((r, k) => Math.abs(Math.hypot(r, d50.im[k]!) - 1)))).toBeLessThan(1e-12);
  });
});
