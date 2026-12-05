// multcomp's Dunnett contrasts (glht.Dunnett) of fuzz1351-tests-htestAmc (1.35.1 P3n): their exact multivariate t
// probabilities kept apart for the time; calls and known differences in test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: multcomp's Dunnett contrasts on covering arrays", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("glht"))).toEqual(["glht.Dunnett"]);
  });
});
