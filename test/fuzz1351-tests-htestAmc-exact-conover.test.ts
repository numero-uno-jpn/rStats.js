// PMCMRplus' many-to-one Conover test of fuzz1351-tests-htestAmc (1.35.1 P3n): its exact multivariate t and normal
// probabilities kept apart from the other multiple comparisons, in a file of its own to stay under 40 s alone
// (1.35.1 P3q); calls and known differences in test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: the many-to-one Conover test on covering arrays", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("exact-conover"))).toEqual(["kwManyOneConoverTest"]);
  });
});
