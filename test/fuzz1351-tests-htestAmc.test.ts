// The multiple comparisons on covering arrays (1.35.1 P3n; the calls and known differences in
// test/fuzz1351-tests-htestAmc.shared.ts): every function but the Shirley-Williams test (test/fuzz1351-tests-htestAmc-swt.test.ts) and the exact multivariate
// probabilities (test/fuzz1351-tests-htestAmc-exact.test.ts, -exact-conover.test.ts, -glht.test.ts and
// -glht-1351043-1351044.test.ts).
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: multiple comparisons on covering arrays", () => {
  it("splits the experiment into its parts", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  it("matches R except the known differences", () => {
    const counts = checkPart("main");
    expect(Object.keys(counts).sort()).toEqual([...PARTS.find((p) => p.name === "main")!.fns].sort());
  });
});
