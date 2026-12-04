// dmultinom, the birthday problem, the two-sample Smirnov distribution and the multivariate normal and t probabilities
// and quantiles on covering arrays of their options and of the classes of their arguments (1.35.1 P3,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-distributions-misc.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-distributions-misc.json). The calls, the known differences and how the
// comparison is made: test/helpers/fuzzDistributionsMisc.ts. The comparison is split over test files, each under the
// test timeout (1.35.1 P3j): this one (the univariate functions, pbvnorm, pmvnorm and pmvt on the arrays, and the
// check of the split), test/fuzz1351-distributions-misc-qmvnorm-<seeds>.test.ts and -qmvt-<seed>.test.ts (the
// quantiles on the arrays of those seeds) and -heavy-<part>.test.ts (the heavy budgets outside the arrays).
import { describe, expect, it } from "vitest";
import { checkFuzzParts } from "./helpers/fuzz.js";
import { CALLS, EXP, KNOWN, PARTS, checkPart, ownerOf } from "./helpers/fuzzDistributionsMisc.js";

describe("dmultinom, birthday, Smirnov and multivariate probabilities on covering arrays against R (fuzz1351-distributions-misc)", () => {
  it("splits the comparison into parts that take every case once and check every known difference once", () => {
    checkFuzzParts(EXP, CALLS, KNOWN, PARTS, ownerOf);
  });
  // (sorted in 1.35.1 P3e, briefs/check-1.35.1/p3a-done.ja.md section 3: most of the differences are the arrays'
  // invalid levels, known with their reasons)
  it("agrees with R except the known differences (the univariate functions, pbvnorm, pmvnorm and pmvt on the arrays)", () => {
    const counts = checkPart("arrays");
    for (const fn of PARTS.find((p) => p.name === "arrays")!.fns) expect(counts[fn] ?? 0, fn).toBeGreaterThan(0);
  });
});
