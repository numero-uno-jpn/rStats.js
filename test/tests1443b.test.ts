// The hypothesis-test fixes of 1.44.3, second part (U1-U5 of experiments/review1443-tests2.md) against R 4.6.2:
// experiments/review1443-tests2-fix1.R and -fix2.R with their outputs (.txt).
import { describe, expect, it } from "vitest";
import {
  binomCI, binomDiffCI, binomTest, chisqTest, fisherTest, goodmanKruskalGamma, jonckheereTest, mantelhaenTest, oddsRatio,
  poissonTest, propTest, propTrendTest,
} from "../src/entries/tests.js";
import { expectWithin } from "./helpers/timing.js";

// (a JavaScript caller passes what the types do not allow: null options, strings read from a file)
const any = (v: unknown): never => v as never;

describe("U1 fisherTest r x c: a limit on the work of the network algorithm", () => {
  it("U1 a 5 x 5 table of n = 250 is an error at once, not a crash of the process (R: FEXACT error 6)", () => {
    const t = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => 8 + ((i + j) % 5)));
    // about 17 s here (the work limit 2e8, about 2.5 GB); before 1.44.3 about 90 s and then "JavaScript heap out of memory"
    const err = expectWithin(80_000, () => {
      try {
        fisherTest(t);
      } catch (e) {
        return e as Error;
      }
      return undefined;
    }, "5 x 5", { tries: 1 });
    expect(err).toBeInstanceOf(RangeError);
    expect(err!.message).toMatch(/simulatePValue/);
  }, 120_000);
  it("U1 a table under the limit keeps its value (the limit guards against a crash, not slowness; the user's decision)", () => {
    // 4 x 4 of equal counts 9 (n = 144): 6.6e7 steps, about 5 s here; R: fisher.test gives 1
    expect(fisherTest(Array.from({ length: 4 }, () => [9, 9, 9, 9])).pValue).toBe(1);
  }, 120_000);
  it("U1 small tables are unchanged", () => {
    expect(fisherTest([[3, 1, 2], [1, 3, 2], [2, 2, 3]]).pValue).toBeCloseTo(0.86603953322219, 12);
  });
});

describe("U2 a number option given as null is a missing value (R's NA), not the default", () => {
  it("U2 binomTest p and confLevel", () => {
    expect(() => binomTest(7, 10, { p: any(null) })).toThrow("'p' must be a single number between 0 and 1");
    expect(() => binomTest(7, 10, { confLevel: any(null) })).toThrow("'conf.level' must be a single number between 0 and 1");
    expect(binomTest(7, 10, { p: any(undefined) }).nullValue).toBe(0.5);
  });
  it("U2 propTest confLevel", () => {
    expect(() => propTest(7, 10, { confLevel: any(null) })).toThrow("'conf.level' must be a single number between 0 and 1");
  });
  it("U2 poissonTest r, T and confLevel", () => {
    expect(() => poissonTest(7, { r: any(null) })).toThrow("'r' must be a single positive number");
    expect(() => poissonTest(7, { T: any(null) })).toThrow("'T' must be positive");
    expect(() => poissonTest([7, 3], { confLevel: any(null) })).toThrow("'conf.level' must be a single number between 0 and 1");
    // R gives an interval of NA for one count (D1463); an error here, as for NaN
    expect(() => poissonTest(7, { confLevel: any(null) })).toThrow(RangeError);
  });
  it("U2 fisherTest or and confLevel", () => {
    expect(() => fisherTest([[3, 1], [1, 3]], { or: any(null) })).toThrow("'or' must be a single number between 0 and Inf");
    expect(() => fisherTest([[3, 1], [1, 3]], { confLevel: any(null) })).toThrow(/confLevel must be a single number between 0 and 1/);
  });
  it("U2 mantelhaenTest confLevel", () => {
    const x = [[[1, 2], [3, 4]], [[2, 3], [4, 5]]];
    expect(() => mantelhaenTest(x, { confLevel: any(null) })).toThrow("'conf.level' must be a single number between 0 and 1");
  });
  it("U2 goodmanKruskalGamma and the intervals of binomCI, binomDiffCI and oddsRatio", () => {
    expect(() => goodmanKruskalGamma([[1, 2], [3, 4]], { confLevel: any(null) })).toThrow(/confLevel/);
    expect(() => binomCI(3, 10, { confLevel: any(null) })).toThrow(/confLevel/);
    expect(() => binomDiffCI(3, 10, 5, 10, { confLevel: any(null) })).toThrow(/confLevel/);
    expect(() => oddsRatio([[3, 1], [1, 3]], { confLevel: any(null) })).toThrow(/confLevel/);
  });
});

describe("U3 jonckheereTest with a repeated level", () => {
  it("U3 is an error, as R's factor()", () => {
    expect(() => jonckheereTest([1, 2, 3, 4, 5, 6], [1, 1, 2, 2, 3, 3], { levels: [1, 2, 3, 1] })).toThrow(
      "factor level [4] is duplicated",
    );
    expect(jonckheereTest([1, 2, 3, 4, 5, 6], [1, 1, 2, 2, 3, 3], { levels: [1, 2, 3] }).statistic).toBe(12);
  });
});

describe("U4 counts given as strings", () => {
  it("U4 chisqTest: R's \"invalid 'type' (character) of argument\"", () => {
    expect(() => chisqTest(any([["12", "5"], ["7", "9"]]))).toThrow("invalid 'type' (character) of argument");
    expect(() => chisqTest(any(["10", "20", "30"]))).toThrow("invalid 'type' (character) of argument");
    // R: 1.45599637881468 with numbers
    expect(chisqTest([[12, 5], [7, 9]]).statistic).toBeCloseTo(1.45599637881468, 12);
  });
  it("U4 fisherTest: R's \"all entries of 'x' must be nonnegative and finite\"", () => {
    expect(() => fisherTest(any([["12", "5"], ["7", "9"]]))).toThrow(/all entries of 'x' must be non-?negative and finite/);
  });
  it("U4 binomTest: R's \"non-numeric argument to mathematical function\"", () => {
    expect(() => binomTest(any("7"), any("10"))).toThrow("non-numeric argument to mathematical function");
    expect(() => binomTest(any("7"), 10)).toThrow("non-numeric argument to mathematical function");
    expect(() => binomTest(7, any("10"))).toThrow("non-numeric argument to mathematical function");
    expect(() => binomTest(any(["7", "3"]))).toThrow("non-numeric argument to mathematical function");
  });
  it("U4 propTest and propTrendTest", () => {
    expect(() => propTest(any(["7", "3"]), [10, 10])).toThrow("invalid 'type' (character) of argument");
    expect(() => propTest([7, 3], any(["10", "10"]))).toThrow("invalid 'type' (character) of argument");
    expect(() => propTest(any([["7", "3"], ["3", "7"]]))).toThrow("invalid 'type' (character) of argument");
    expect(() => propTrendTest(any(["1", "2", "3"]), [10, 10, 10])).toThrow("invalid 'type' (character) of argument");
    expect(() => propTrendTest([1, 2, 3], any(["10", "10", "10"]))).toThrow("invalid 'type' (character) of argument");
    // R: 1.8 with numbers
    expect(propTest([7, 3], [10, 10]).statistic).toBeCloseTo(1.8, 12);
  });
});

describe("U5 fisherTest of a vector", () => {
  it("U5 is R's \"if 'x' is not a matrix, 'y' must be given\"", () => {
    expect(() => fisherTest(any([1, 2, 3, 4]))).toThrow("if 'x' is not a matrix, 'y' must be given");
  });
});
