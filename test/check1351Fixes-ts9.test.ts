// The fix of 1.35.1 (the small remnants of session 55, UNRESOLVED-ts-9) in stlf's missing values, against R's values in
// experiments/check1351-ts9-probe1.txt (the .R file beside it, x86_64 R by standard input) on the series
// of case 91 of experiments/fuzz1351-timeseries-fcstl.json. See experiments/check1351-ts9-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stlf } from "../src/entries/timeseries.js";
import { nums } from "./helpers/fuzz.js";

const c = JSON.parse(readFileSync("experiments/fuzz1351-timeseries-fcstl.json", "utf8")).cases[91];
const x = nums(c.input.x);

describe("check1351 stlf with a missing value", () => {
  it("fits the model to the seasonally adjusted series interpolated as R's (na.interp of that frequency)", () => {
    expect(x.filter(Number.isNaN)).toHaveLength(1);
    const f = stlf(x, { frequency: 12 });
    // R: "STL +  ETS(M,N,N)", alpha 0.38268951, l 100000013.18, loglik -323.43105093840722 (rStats.js chose ETS(A,N,N)
    // at -323.80 before, fitting the series with the value missing)
    expect(f.method).toBe("STL +  ETS(M,N,N)");
    expect(f.model!.loglik).toBeCloseTo(-323.43105093840722, 5);
    // R's model$x at the missing value: 100000015.24009155 (the residuals of multiplicative errors are relative)
    const adj = f.model!.fitted[6]! * (1 + f.model!.residuals[6]!);
    expect(Math.abs(adj - 100000015.24009155)).toBeLessThan(1e-6);
    // the fitted value and the residual of the series stay missing there
    expect(f.fitted[6]).toBeNaN();
    expect(f.residuals[6]).toBeNaN();
  });
});
