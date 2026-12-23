// 1.49.2, block F2: the counts of a meta-analysis.
import { describe, expect, it } from "vitest";
import { metagen } from "../src/meta/metagen.js";

describe("dataUsage of metagen with a standard error of 0", () => {
  it("says invalid value, not missing", () => {
    expect(metagen([0.2, 0.5, 0.9], [0, 0.2, 0.3]).dataUsage!.dropped).toEqual([{ reason: "invalidValue", variable: "seTE", count: 1, rows: [0] }]);
  });
});
