// polr, its summary, vcov and anova on the covering arrays of experiments/fuzz1351-regression-ordinal.R against R, and
// the check of the split of that experiment's comparison over four test files to stay under 40 s each (1.35.1 P3,
// p3r): this one, -polr2.test.ts (predict.polr and confint.polr), -clm.test.ts (clm and its follow-up functions) and
// -multinom.test.ts (multinom and its). The calls and the known differences: test/fuzz1351-regression-ordinal.shared.ts.
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./fuzz1351-regression-ordinal.shared.js";

describe("polr, its summary, vcov and anova on covering arrays against R (fuzz1351-regression-ordinal, part polr)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("agrees with R except the known differences", () => {
    const counts = checkPart("polr");
    for (const fn of PARTS.find((p) => p.name === "polr")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
