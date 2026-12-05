// The Shirley-Williams test of fuzz1351-tests-htestAmc (1.35.1 P3n): its permutations (R's default 10000, on R's stream
// from each case's rseed) kept apart from the other multiple comparisons for the time; calls and known differences in
// test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: the Shirley-Williams test on covering arrays", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("swt"))).toEqual(["shirleyWilliamsTest"]);
  });
});
