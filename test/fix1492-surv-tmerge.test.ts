// Expected values: survival::tmerge (experiments/fix1492/C2/01-surv.txt)
import { describe, expect, it } from "vitest";
import { tmerge } from "../src/index.js";

describe("tmerge: cumevent with a value", () => {
  const t0 = tmerge({ id: [1], f: [20] }, { id: [1], f: [20] }, { id: "id", tstop: "f" });
  it("an interval ending in a record of value 0 is a censoring", () => {
    const r = tmerge(t0, { id: [1, 1, 1], day: [5, 10, 15], s: [1, 1, 0] }, { id: "id", ops: { c: { type: "cumevent", time: "day", value: "s" }, e: { type: "event", time: "day", value: "s" } } });
    expect(r.c).toEqual([1, 2, 0, 0]);
    expect(r.e).toEqual([1, 1, 0, 0]);
  });
  it("the sum goes on after it", () => {
    const r = tmerge(t0, { id: [1, 1, 1, 1], day: [5, 10, 15, 20], s: [2, 0, 3, 1] }, { id: "id", ops: { c: { type: "cumevent", time: "day", value: "s" } } });
    expect(r.c).toEqual([2, 0, 5, 6]);
  });
});

describe("tmerge: text values are carried", () => {
  const base = tmerge({ id: [1, 2], ft: [10, 12] }, { id: [1, 2], ft: [10, 12], st: ["pci", "cabg"] }, { id: "id", ops: { ev: { type: "event", time: "ft", value: "st" } } });
  const d = { id: [1, 1, 2], day: [0, 4, 5], drug: ["A", "B", "A"] };
  it("event and tdc", () => {
    expect(base.ev).toEqual(["pci", "cabg"]);
    const r = tmerge(base, d, { id: "id", ops: { drug: { type: "tdc", time: "day", value: "drug" } } });
    expect(r.tstart).toEqual([0, 4, 0, 5]);
    expect(r.tstop).toEqual([4, 10, 5, 12]);
    expect(r.ev).toEqual(["", "pci", "", "cabg"]);
    expect(r.drug).toEqual(["A", "B", null, "A"]);
  });
  it("cumtdc and cumevent of text are errors", () => {
    for (const type of ["cumtdc", "cumevent"] as const) expect(() => tmerge(base, d, { id: "id", ops: { n: { type, time: "day", value: "drug" } } })).toThrow("increment");
  });
});
