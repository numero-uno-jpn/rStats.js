// predict.polr and confint.polr on the covering arrays of experiments/fuzz1351-regression-ordinal.R against R: a
// part of that experiment's comparison (test/fuzz1351-regression-ordinal.test.ts), in a file of its own to stay under
// 40 s (1.35.1 P3, p3r). The calls and the known differences: test/fuzz1351-regression-ordinal.shared.ts.
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./fuzz1351-regression-ordinal.shared.js";

describe("predict.polr and confint.polr on covering arrays against R (fuzz1351-regression-ordinal, part polr2)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkPart("polr2");
    for (const fn of PARTS.find((p) => p.name === "polr2")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
