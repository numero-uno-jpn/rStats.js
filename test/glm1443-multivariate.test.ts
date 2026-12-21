import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("multivariate fixes 1.44.3", () => {
  it("G4: dist treats the empty string as a missing value (R NA), not 0", () => {
    const d = T.dist(["", "1", "2"]);
    expect(Number.isNaN(d.values[0]!)).toBe(true);
    expect(Number.isNaN(d.values[1]!)).toBe(true);
    expect(d.values[2]!).toBeCloseTo(1);
    expect(d.warnings).toContain("NAs introduced by coercion");
  });

  it("H5: dist warns 'NAs introduced by coercion' only when a string does not coerce to a number", () => {
    const r = T.dist([["1"], ["2"], ["4"]]);
    expect(r.values[0]!).toBeCloseTo(1);
    expect(r.values[1]!).toBeCloseTo(3);
    expect(r.values[2]!).toBeCloseTo(2);
    expect(r.warnings).toEqual([]);
  });

  it("H4: lda(CV = true) with a singleton class returns R's NA prediction instead of erroring", () => {
    const cv = T.lda([[1], [2], [3], [4], [5]], ["a", "a", "b", "c", "c"], { CV: true });
    expect(cv.posterior.cols).toEqual(["a", "b", "c"]);
    expect(cv.class).toEqual(["a", "a", null, "c", "c"]);
    expect(cv.posterior.values[2]!.every((v) => Number.isNaN(v))).toBe(true);
    expect(cv.posterior.values[0]![0]).toBeCloseTo(0.9756987194);
    expect(cv.posterior.values[0]![1]).toBeCloseTo(0.02428859);
    expect(cv.posterior.values[0]![2]).toBeCloseTo(0.0000126912);
    expect(cv.posterior.values[1]![0]).toBeCloseTo(0.6643425668);
    expect(cv.posterior.values[1]![1]).toBeCloseTo(0.33217128);
    expect(cv.posterior.values[1]![2]).toBeCloseTo(0.0034861498);
    expect(cv.posterior.values[3]![0]).toBeCloseTo(0.0034861498);
    expect(cv.posterior.values[3]![1]).toBeCloseTo(0.33217128);
    expect(cv.posterior.values[4]![2]).toBeCloseTo(0.9756987194);
  });
});