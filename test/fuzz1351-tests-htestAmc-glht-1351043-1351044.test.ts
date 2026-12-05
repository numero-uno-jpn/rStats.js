// multcomp's Dunnett contrasts (glht.Dunnett) of fuzz1351-tests-htestAmc on the arrays of the seeds 1351043 and
// 1351044 (1.35.1 P3n): their exact multivariate t probabilities, in a file of their own to stay under 40 s alone
// (1.35.1 P3q); calls and known differences in test/fuzz1351-tests-htestAmc.shared.ts.
import { describe, expect, it } from "vitest";
import { checkPart } from "./fuzz1351-tests-htestAmc.shared.js";

describe("fuzz1351-tests-htestAmc: multcomp's Dunnett contrasts on covering arrays (seeds 1351043 and 1351044)", () => {
  it("matches R except the known differences", () => {
    expect(Object.keys(checkPart("glht-1351043-1351044"))).toEqual(["glht.Dunnett"]);
  });
});
