// PMCMRplus' Dunnett test and the many-to-one Conover test of fuzz1351-tests-htestAmc (1.35.1 P3n):
// their exact multivariate t and normal probabilities kept apart from the other multiple comparisons for the time;
// calls and known differences in test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: Dunnett's test and the many-to-one Conover test on covering arrays", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("exact")).sort()).toEqual(["dunnettTest", "kwManyOneConoverTest"]);
  });
});
