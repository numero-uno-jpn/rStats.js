// fuzz1351-mixed-w148 (test/fuzz1351-mixed-w148.test.ts): glmer's cases outside the arrays (each level alone, one row, n = 10000).
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./helpers/fuzzMixedW148.js";

describe("fuzz1351-mixed-w148, part glmer-rest", () => {
  it("agrees with R on every case of the part but the known differences", () => {
    const counts = checkPart("glmer-rest");
    expect(Object.keys(counts).length).toBeGreaterThan(0);
    for (const fn of Object.keys(counts)) expect(PARTS.find((x) => x.name === "glmer-rest")!.fns).toContain(fn);
  });
});
