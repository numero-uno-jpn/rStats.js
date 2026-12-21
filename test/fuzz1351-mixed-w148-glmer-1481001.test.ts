// fuzz1351-mixed-w148 (test/fuzz1351-mixed-w148.test.ts): glmer's cases of the array seed 1481001.
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./helpers/fuzzMixedW148.js";

describe("fuzz1351-mixed-w148, part glmer-1481001", () => {
  it("agrees with R on every case of the part but the known differences", () => {
    const counts = checkPart("glmer-1481001");
    expect(Object.keys(counts).length).toBeGreaterThan(0);
    for (const fn of Object.keys(counts)) expect(PARTS.find((x) => x.name === "glmer-1481001")!.fns).toContain(fn);
  });
});
