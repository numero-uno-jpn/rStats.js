// 1.30.0: runmed and smoothEnds against R (experiments/smooth130-runmed*.json, smooth130-log.md 1)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runmed, smoothEnds, type RunmedOptions } from "../src/smoothing/runmed.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const R = read("smooth130-runmed");
const R2 = read("smooth130-runmed2");
const num = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : (v as number));
const same = (got: number[], want: unknown): void => {
  const w = (Array.isArray(want) ? want : [want]).map(num);
  expect(got.length).toBe(w.length);
  got.forEach((v, i) => (Number.isNaN(w[i]!) ? expect(v, `#${i}`).toBeNaN() : expect(v, `#${i}`).toBe(w[i]!)));
};
const y = [5, 3, 8, 1, 9, 2, 7, 4, 6, 10, 0, 12, 11];
const yn = y.map((v, i) => (i === 1 || i === 6 ? NaN : v));

describe("runmed", () => {
  it("every k and end rule (both of R's algorithms give these)", () => {
    for (const k of [1, 3, 5, 7, 9, 11, 13]) for (const e of ["median", "keep", "constant"] as const) {
      const r = R[`y_k${k}_${e}_Turlach`];
      same(runmed(y, k, { endrule: e }).y, r.value);
    }
  });
  it("k made odd, k larger than n, short vectors, ties, scale", () => {
    const a = runmed(y, 4);
    same(a.y, R.even_k.value);
    expect(a.k).toBe(R.even_k.k);
    expect(a.warnings).toEqual(["'k' must be odd!  Changing 'k' to 5"]);
    same(runmed(y, 6, { endrule: "keep" }).y, R.even_k6_keep.value);
    for (const [k, key] of [[15, "k_gt_n"], [17, "k_gt_n_17"], [14, "k_eq_n_plus1"], [0, "k_0"], [3.7, "k_frac"], [4.2, "k_frac2"]] as const) {
      const r = runmed(y, k);
      same(r.y, R[key].value);
      expect(r.warnings).toEqual([R[key].warnings].flat());
    }
    expect(() => runmed(y, -3)).toThrow("'k' must be positive");
    expect(runmed([], 3).y).toEqual([]);
    same(runmed([5], 3).y, R.n1.value);
    same(runmed([5, 1], 3).y, R.n2.value);
    same(runmed([5, 1, 9], 3).y, R.n3.value);
    same(runmed([5, 1, 9], 3, { endrule: "constant" }).y, R.n3_const.value);
    same(runmed([5, 1, 9], 3, { endrule: "keep" }).y, R.n3_keep.value);
    same(runmed([5, 1, 9, 2], 3).y, R.n4_k3.value);
    same(runmed([5, 1, 9, 2, 7], 5).y, R.n5_k5.value);
    same(runmed([5, 1, 9, 2, 7], 5, { endrule: "constant" }).y, R.n5_k5_const.value);
    same(runmed([5, 1, 9, 2, 7, 3], 5).y, R.n6_k5.value);
    same(runmed([1, 1, 1, 2, 2, 2, 3, 3, 3, 1, 1], 5).y, R.ties.value);
    same(runmed([4, 4, 4, 4, 4, 4, 4, 4, 4], 5).y, R.constant.value);
    same(runmed(y.map((v) => v * 1e-300), 5).y, R.tiny.value);
    same(runmed(y.map((v) => v * 1e300), 5).y, R.huge.value);
    // (jsonlite wrote these with 15 significant digits: compared to 1e-14 relative)
    runmed(y.map((v) => v + 1e15), 5).y.forEach((v, i) => expect(Math.abs(v - R.shift.value[i]) / 1e15).toBeLessThanOrEqual(1e-14));
  });
  it("missing values and infinities", () => {
    for (const na of ["+Big_alternate", "-Big_alternate"] as const) for (const e of ["median", "keep", "constant"] as const) {
      same(runmed(yn, 5, { endrule: e, naAction: na }).y, R[`na_${na}_${e}_Turlach`].value);
    }
    expect(() => runmed(yn, 5, { naAction: "fail" })).toThrow('runmed(x, .., na.action="na.fail"): have NAs starting at x[2]');
    const yn2 = y.map((v, i) => (i === 0 || i === y.length - 1 ? NaN : v));
    for (const na of ["+Big_alternate", "-Big_alternate"] as const) same(runmed(yn2, 3, { naAction: na }).y, R[`naends_${na}`].value);
    const yi = y.map((v, i) => (i === 3 ? Infinity : i === 8 ? -Infinity : v));
    same(runmed(yi, 5).y, R.inf_Turlach.value);
    same(runmed([NaN, NaN, NaN, NaN, NaN, NaN], 3).y, R.allna.value);
    const x15 = [NaN, NaN, NaN, NaN, 9, 9, 4, 22, 6, 1, 7, 5, 2, 8, 3];
    for (const k of [3, 7, 9, 11]) same(runmed(x15, k).y, R[`x15_k${k}_Turlach`].value);
  });
  it("na.omit: the documented value (Choice 5; R 4.6.2 returns uninitialised values)", () => {
    for (const k of [3, 5, 7]) for (const e of ["median", "keep", "constant"] as RunmedOptions["endrule"][]) {
      const key = `k${k}_${e}`;
      if (!R2[key]) continue;
      const got = runmed(yn, k, { endrule: e!, naAction: "na.omit" }).y;
      same(got.filter((v, i) => !Number.isNaN(yn[i]!)), R2[key].expected_omit);
    }
  });
});

describe("smoothEnds", () => {
  it("as R, and smoothEnds(runmed(keep)) = runmed", () => {
    for (const k of [3, 5, 7, 9]) same(smoothEnds(y, k), R[`se_k${k}`].value);
    same(smoothEnds(y, 1), R.se_k1.value);
    expect(() => smoothEnds(y, 4)).toThrow("bandwidth 'k' must be >= 1 and odd!");
    same(smoothEnds([5, 1, 9], 3), R.se_short3.value);
    same(smoothEnds(yn, 5), R.se_na.value);
    same(smoothEnds(y), R.se_default_k.value);
    same(smoothEnds(runmed(y, 7, { endrule: "keep" }).y, 7), R.se_after_keep.b);
    // R's accidents for n < 3 (Choice 7): the data unchanged
    expect(smoothEnds([5, 1], 3)).toEqual([5, 1]);
  });
});
