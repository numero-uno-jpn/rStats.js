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

describe("dnbinom with mu when size + x loses x (the glm.nb review's candidate)", () => {
  it("is the Poisson's to O(1/size): -116.04819318290696 (R: +5e-101, not a log probability)", async () => {
    const { dnbinom, dpois } = await import("../src/index.js");
    const v = dnbinom(1e100, 1e300, { mu: 1e100, log: true }) as number;
    expect(v).toBeCloseTo(-116.04819318290696, 10);
    expect(v).toBe(dpois(1e100, 1e100, { log: true }) as number);
    expect(dnbinom(1e100, 1e300, { mu: 1e100 })).toBe(Math.exp(v));
  });
});
