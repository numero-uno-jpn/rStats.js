// The options of the mixed models that 1.48.0 B3 added, on covering arrays (fuzz1351-mixed-w148; the calls and known
// differences in test/helpers/fuzzMixedW148.ts): this file checks the split into parts and compares lmer's cases;
// test/fuzz1351-mixed-w148-glmer-*.test.ts compare glmer's (by array seed, and those outside the arrays), -post and
// -post-large what follows the fits (lmerTest's tests, predict, bootMer, ranova, ls_means, step).
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./helpers/fuzzMixedW148.js";

describe("the mixed-model options of 1.48.0 B3 on covering arrays (fuzz1351-mixed-w148)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R on every case of lmer but the known differences", () => {
    expect(Object.keys(checkPart("lmer"))).toEqual(["lmer.w148"]);
  });
});
