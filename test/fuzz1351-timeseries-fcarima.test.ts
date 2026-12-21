// Arima and forecast.Arima on the covering arrays of experiments/fuzz1351-timeseries-fcarima.R against R, and the check
// of the split of that experiment's comparison over four test files to stay under 40 s each (1.35.1 P2k): this one,
// -auto1.test.ts, -auto2.test.ts and -auto3.test.ts (auto.arima). The calls and the known differences:
// test/fuzz1351-timeseries-fcarima.shared.ts.
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./fuzz1351-timeseries-fcarima.shared.js";

describe("Arima and forecast.Arima on covering arrays against R (fuzz1351-timeseries-fcarima, part arima)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R except the known differences", () => {
    const counts = checkPart("arima");
    for (const fn of PARTS.find((p) => p.name === "arima")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
