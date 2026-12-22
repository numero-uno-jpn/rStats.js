// fuzz1351-mixed-w148 (test/fuzz1351-mixed-w148.test.ts): what follows the fits (lmerTest's tests, predict, bootMer, ranova, ls_means, step), without the cases of n = 10000.
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./helpers/fuzzMixedW148.js";

describe("fuzz1351-mixed-w148, part post", () => {
  it("agrees with R on every case of the part but the known differences", () => {
    const counts = checkPart("post");
    expect(Object.keys(counts).length).toBeGreaterThan(0);
    for (const fn of Object.keys(counts)) expect(PARTS.find((x) => x.name === "post")!.fns).toContain(fn);
  });
});
