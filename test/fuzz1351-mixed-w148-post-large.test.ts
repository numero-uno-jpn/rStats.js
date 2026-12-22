// fuzz1351-mixed-w148 (test/fuzz1351-mixed-w148.test.ts): what follows the fits on n = 10000 (Kenward-Roger takes some seconds a case).
import { describe, expect, it } from "vitest";
import { PARTS, checkPart } from "./helpers/fuzzMixedW148.js";

describe("fuzz1351-mixed-w148, part post-large", () => {
  it("agrees with R on every case of the part but the known differences", () => {
    const counts = checkPart("post-large");
    expect(Object.keys(counts).length).toBeGreaterThan(0);
    for (const fn of Object.keys(counts)) expect(PARTS.find((x) => x.name === "post-large")!.fns).toContain(fn);
  }, 400_000); // about 70 s alone, over the default 120 s under a full run (the runs after B4 to B1)
});
