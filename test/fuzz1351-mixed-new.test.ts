// The mixed-model options of 1.35.0 on covering arrays of their options, the fit and input axes (1.35.1 P1,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-mixed-new.R, the arrays briefs/check-1.35.1/arrays/
// fuzz1351-mixed-new.json). The calls, the known differences and how the comparison is made:
// test/helpers/fuzzMixedNew.ts. The comparison is split over five test files, each under 40 s alone (1.35.1 P3j,
// P3q): this one (bootMer, confintLmer and simulate on the arrays, and the check of the split),
// test/fuzz1351-mixed-new-glmer.test.ts and -glmer-profile-1351002.test.ts (confintGlmer on the arrays),
// -heavy.test.ts (the cases outside the arrays) and -heavy-agq.test.ts (the glmer profiles with nAGQ > 1 where R
// stops).
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./helpers/fuzzMixedNew.js";

describe("the mixed-model options of 1.35.0 on covering arrays (fuzz1351-mixed-new)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R on every case but the known differences (bootMer, confintLmer and simulate on the arrays)", () => {
    const counts = checkPart("main");
    expect(Object.keys(counts).sort()).toEqual([...PARTS.find((p) => p.name === "main")!.fns].sort());
  });
});
