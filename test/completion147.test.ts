// The fixes of 1.47.0's completion (briefs/w147/completion-plan.ja.md, W1): known defects left from earlier versions.
import { describe, expect, it } from "vitest";
import { qccGroups } from "../src/index.js";

describe("qccGroups with every sample label missing (1.46.0's finding)", () => {
  it("is an error, as R's (before: an empty result)", () => {
    expect(() => qccGroups([10, 20, 30], [NaN, NaN, NaN])).toThrow(/every sample label is missing/);
    expect(() => qccGroups([10, 20], [null as unknown as number, null as unknown as number])).toThrow(RangeError);
  });
  it("one label left keeps working", () => {
    expect(qccGroups([10, 20, 30], [NaN, 1, NaN]).names).toEqual(["1"]);
  });
});
