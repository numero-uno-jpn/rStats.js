// stlf on the covering arrays of experiments/fuzz1351-timeseries-fcstl.R against R, and the check of the split of that
// experiment's comparison over four test files to stay under 40 s each (1.35.1 P2k): this one, -stlm.test.ts (stlm and
// forecast.stlm), -forecast.test.ts (forecast of a series) and -tslm.test.ts (tslm). The calls and the known
// differences: test/fuzz1351-timeseries-fcstl.shared.ts.
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./fuzz1351-timeseries-fcstl.shared.js";

describe("stlf on covering arrays against R (fuzz1351-timeseries-fcstl, part stlf)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R except the known differences", () => {
    const counts = checkPart("stlf");
    for (const fn of PARTS.find((p) => p.name === "stlf")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
