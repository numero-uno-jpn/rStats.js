// fuzz1351-mixed-w148 (test/fuzz1351-mixed-w148.test.ts): glmer's cases (the arrays, each level alone, one row, n = 10000).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzMixedW148.js";

describe("fuzz1351-mixed-w148, part glmer", () => {
  it("agrees with R on every case of glmer but the known differences", () => {
    expect(Object.keys(checkPart("glmer"))).toEqual(["glmer.w148"]);
  });
});
