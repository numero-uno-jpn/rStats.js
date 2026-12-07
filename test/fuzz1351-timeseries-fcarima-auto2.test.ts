// auto.arima of the array seeds 1351003 and 1351004 on the covering arrays of experiments/fuzz1351-timeseries-fcarima.R
// against R: a part of that experiment's comparison (test/fuzz1351-timeseries-fcarima.test.ts), in a file of its own to
// stay under 40 s (1.35.1 P2k). The calls and the known differences: test/fuzz1351-timeseries-fcarima.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-timeseries-fcarima.shared.js";

describe("auto.arima of the array seeds 1351003 and 1351004 on covering arrays against R (fuzz1351-timeseries-fcarima, part auto2)", () => {
  it("agrees with R except the known differences", () => {
    expect(checkPart("auto2")["auto.arima"] ?? 0).toBeGreaterThan(0);
  });
});
