// stlm and forecast.stlm on the covering arrays of experiments/fuzz1351-timeseries-fcstl.R against R: a part of that experiment's
// comparison (test/fuzz1351-timeseries-fcstl.test.ts), in a file of its own to stay under 40 s (1.35.1 P2k). The calls
// and the known differences: test/fuzz1351-timeseries-fcstl.shared.ts.
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./fuzz1351-timeseries-fcstl.shared.js";

describe("stlm and forecast.stlm on covering arrays against R (fuzz1351-timeseries-fcstl, part stlm)", () => {
  it("agrees with R except the known differences", () => {
    const counts = checkPart("stlm");
    for (const fn of PARTS.find((p) => p.name === "stlm")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
