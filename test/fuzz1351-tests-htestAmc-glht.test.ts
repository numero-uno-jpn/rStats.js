// multcomp's Dunnett contrasts (glht.Dunnett) of fuzz1351-tests-htestAmc (1.35.1 P3n): their exact multivariate t
// probabilities kept apart for the time (the arrays of the seeds 1351041 and 1351042 and the case outside them; the
// seeds 1351043 and 1351044 in -glht-1351043-1351044.test.ts since 1.35.1 P3q, each under 40 s alone); calls and
// known differences in test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: multcomp's Dunnett contrasts on covering arrays", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("glht"))).toEqual(["glht.Dunnett"]);
  });
});
