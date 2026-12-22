// Missing values (NaN or null) in cumulRmaMh's order, ciSe's specificities and ciSp's sensitivities. metafor 5.2-1's
// cumul() leaves out the studies whose order is NA: experiments/usage-na/01 and 02 (the values below).
import { describe, expect, it } from "vitest";
import { ciSe, ciSp, cumulRmaMh, rmaMh, rmaPeto, roc } from "../src/entries/tests.js";

const D = { ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] };
const f = rmaMh({ measure: "OR", ...D, slab: ["s1", "s2", "s3"] });
const nulls = (x: (number | null)[]): number[] => x as number[];

describe("cumulRmaMh: a missing key of order", () => {
  it.each([["NaN", NaN], ["null", null]])("%s: the study is left out, as in metafor", (_, na) => {
    const r = cumulRmaMh(f, { order: nulls([3, na, 2]) });
    expect(r.slab).toEqual(["s3", "s1"]);
    expect(r.k).toEqual([1, 2]);
    expect(r.order).toEqual([2, 0]);
    [-1.386294361, -1.149504215].forEach((v, i) => expect(r.estimate[i]).toBeCloseTo(v, 9));
    expect(r.dataUsage).toEqual({ unit: "study", nInput: 3, nUsed: 2, dropped: [{ reason: "missing", variable: "order", count: 1, rows: [1] }] });
    const s = cumulRmaMh(f, { order: nulls([na, 3, 1]) });
    expect(s.slab).toEqual(["s3", "s2"]);
    expect(s.estimate[1]).toBeCloseTo(-1.5795531, 7);
  });
  it("one key, no key, and Peto's fit", () => {
    expect(cumulRmaMh(f, { order: [NaN, 2, NaN] }).estimate[0]).toBeCloseTo(-1.666190729, 9);
    expect(cumulRmaMh(f, { order: [NaN, NaN, NaN] })).toMatchObject({ slab: [], estimate: [], k: [], dataUsage: { nUsed: 0 } });
    expect(cumulRmaMh(rmaPeto(D), { order: [3, NaN, 2] }).slab).toEqual(["3", "1"]);
  });
  it("nothing changes without a missing key", () => {
    const r = cumulRmaMh(f, { order: [3, 1, 2] });
    expect(r.slab).toEqual(["s2", "s3", "s1"]);
    expect("dataUsage" in r).toBe(false);
    expect(() => cumulRmaMh(f, { order: [3, 1] })).toThrow(/order/);
  });
});

describe("ciSe and ciSp: a missing point", () => {
  const r = roc([0, 0, 0, 1, 1, 1], [1, 2, 4, 3, 5, 6]);
  it.each([["null", null], ["NaN", NaN], ["[null]", [0.5, null]]])("%s is a RangeError that names the values", (_, v) => {
    expect(() => ciSe(r, v as never)).toThrow(/must be numbers/);
    expect(() => ciSp(r, v as never)).toThrow(/must be numbers/);
  });
});
