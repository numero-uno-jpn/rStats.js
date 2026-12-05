// ar(method = "mle") on R's data sets (sunspot.year, nhtemp, LakeHuron and lynx) against R: a part of the comparison of
// experiments/fuzz135-realdata.R (test/fuzz135-realdata.test.ts; the calls and the known differences
// test/helpers/fuzzRealdata.ts), in a file of its own to stay under 40 s alone (1.35.1 P3q).
import { describe, expect, it } from "vitest";
import { checkPart } from "./helpers/fuzzRealdata.js";

describe("ar(method = \"mle\") on R's data sets against R (fuzz135-realdata, part ar-mle-a)", () => {
  it("agrees with R except the known differences", () => {
    expect(checkPart("ar-mle-a").ar ?? 0).toBeGreaterThan(0);
  });
});
