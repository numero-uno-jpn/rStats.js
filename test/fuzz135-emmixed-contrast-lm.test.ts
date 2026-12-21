// contrast of lm fits on random data with random formulas and options (1.35.0; experiments/fuzz135-emmixed.R) against
// R: a part of that experiment's comparison (test/fuzz135-emmixed.test.ts; the calls and the known differences
// test/helpers/fuzzEmmixed.ts), in a file of its own to stay under 40 s alone (1.35.1 P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzEmmixed.js";

describe("contrast of lm fits on random data against R (fuzz135-emmixed, part contrast-lm)", () => {
  it("agrees with R on every case but the known differences", () => {
    expect(checkPart("contrast-lm")["contrast.lm"] ?? 0).toBeGreaterThan(0);
  });
});
