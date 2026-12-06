// Proportions and tables on covering arrays of their options and the input axes (1.35.1 P3n, the tests area's group A,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestAprop.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestAprop.json): binomCI, binomDiffCI, binomRatioCI, cochranQTest,
// stuartMaxwellTest, gTest, jonckheereTest (DescTools and clinfun), boschlooTest and propTrendTest. See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  binomCI, binomDiffCI, binomRatioCI, boschlooTest, cochranQTest, gTest, jonckheereTest, propTrendTest, stuartMaxwellTest,
} from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestAprop";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const mat = (v: unknown): number[][] => (v as unknown[]).map((r) => nums(r));
const one = (v: unknown): number => nums(v)[0]!;
const ht = (t: Any) => ({
  statistic: t.statistic, p: t.pValue, ...(t.parameter === undefined ? {} : { parameter: t.parameter }),
  ...(t.estimate === undefined ? {} : { estimate: t.estimate }), warnings: t.warnings ?? [],
});

const CALLS: Record<string, FuzzCall> = {
  BinomCI: { call: (i, o) => { const t = binomCI(one(i.x), one(i.n), o as Any); return { ci: [t.estimate, ...t.confInt] }; } },
  BinomDiffCI: { call: (i, o) => { const t = binomDiffCI(one(i.x1), one(i.n1), one(i.x2), one(i.n2), o as Any); return { ci: [t.estimate, ...t.confInt] }; } },
  BinomRatioCI: { call: (i, o) => { const t = binomRatioCI(one(i.x1), one(i.n1), one(i.x2), one(i.n2), o as Any); return { ci: [t.estimate, ...t.confInt] }; } },
  CochranQTest: { call: (i) => ht(cochranQTest(mat(i.y))) },
  StuartMaxwellTest: { call: (i) => ht(stuartMaxwellTest(mat(i.table))) },
  GTest: {
    call: (i, o) => {
      const opts: Any = { ...o };
      if (o.p !== undefined) opts.p = nums(o.p);
      return ht(gTest(i.table !== undefined ? mat(i.table) : nums(i.x), opts));
    },
  },
  JonckheereTerpstraTest: {
    call: (i, o) => {
      const opts: Any = { ...o };
      if (o.levels !== undefined) opts.levels = [o.levels].flat();
      return ht(jonckheereTest(nums(i.x), [i.g].flat() as string[], opts));
    },
    keepStrings: true,
  },
  "exact.test": {
    call: (i, o) => {
      const t = boschlooTest(mat(i.table), o as Any);
      return { statistic: t.statistic, p: t.pValue, nuisance: t.nuisanceParameter, warnings: t.warnings };
    },
  },
  "prop.trend.test": {
    call: (i, o) => ht(o.score === undefined ? propTrendTest(nums(i.x), nums(i.n)) : propTrendTest(nums(i.x), nums(i.n), nums(o.score))),
  },
};

const rErr = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rWarned = (c: FuzzCase, re: RegExp): boolean => (c.r.warnings ?? []).some((w) => re.test(w));
/** Values of x (not missing) that occur more than once */
const dupes = (c: FuzzCase): boolean => {
  const v = nums(c.input.x).filter((x) => !Number.isNaN(x));
  return new Set(v).size < v.length;
};
const method = (c: FuzzCase): string | undefined => c.opts.method as string | undefined;
const oneSided = (c: FuzzCase): boolean => ["left", "right"].includes(c.opts.sides as string);

/** A category of the square table without counts off the diagonal */
const emptyCategory = (c: FuzzCase): boolean => {
  const t = mat(c.input.table);
  return t.some((r, i) => r.reduce((a, v, j) => a + (j === i ? 0 : v), 0) + t.reduce((a, row, j) => a + (j === i ? 0 : row[i]!), 0) === 0);
};

const KNOWN: KnownFuzz[] = [
  { fn: "BinomCI", when: (c) => method(c) === "midp", reason: "D0062: DescTools' midp limits are uniroot's with the absolute tolerance 1.22e-4 (1e-6 to 1e-4 off, worse near 0 and 1: 0.99988889 for 0.99999959 at 9999999 of 1e7); rStats.js's roots to the precision of the doubles" },
  { fn: "BinomCI", when: (c) => method(c) === "wilsoncc" && rWarned(c, /NaNs produced/), reason: "D0487: wilsoncc at x = 0 or n has no \"NaNs produced\" warning in rStats.js (DescTools warns about the limit that it then replaces by 0 or 1); the limits agree" },
  { fn: "BinomDiffCI", when: (c) => ["mee", "mn"].includes(method(c) ?? ""), reason: "D0064: DescTools' mee (uniroot, tolerance 1.22e-4) and mn (bisection to 1e-7) limits; rStats.js's roots of the score statistic" },
  { fn: "BinomDiffCI", when: (c) => rErr(c, /conf.level' has to be in \[0.5, 1\]/), reason: "D0487: a one-sided level of 0.5 (the two-sided level 0) is accepted by rStats.js; DescTools stops (\"'conf.level' has to be in [0.5, 1]\")" },
  { fn: "BinomRatioCI", when: oneSided, reason: "D0487: binomRatioCI applies sides as binomCI and binomDiffCI (the other limit becomes 0 or Infinity); DescTools computes the one-sided level but keeps both limits of that two-sided interval" },
  { fn: "BinomRatioCI", when: (c) => method(c) === "koopman", reason: "D0065: DescTools' Koopman limits (uniroot, tolerance 1.22e-4, steps of 1.0001 at the boundaries; at 0 of n1 it stops: \"f() values at end points not of opposite sign\"); rStats.js's limits are the roots of Koopman's statistic (#323: the statistic at rStats.js's lower limit is 2.70554345409565 for the quantile 2.70554345409540, at DescTools' 2.70578558). At x1 = n1 = 1e7 the lower limits differ by 9% (10.771 against 9.858), not checked further (the statistic is 0/0 there in double precision)" },
  { fn: "BinomRatioCI", when: (c) => c.opts.sides === "nonsense", reason: "D0401: a sides that is not one of the choices is an error in rStats.js; DescTools returns the two-sided interval" },
  { fn: "JonckheereTerpstraTest", when: (c) => rErr(c, /jtpdf/), reason: "D0263's kind (r-fails): DescTools' exact path fails on R 4.6 (\"Incorrect number of arguments (6), expecting 5 for 'jtpdf'\"; elsewhere it gives negative p-values); rStats.js's exact p-value" },
  { fn: "JonckheereTerpstraTest", when: dupes, reason: "D0075: with ties (equal values, also from rounding at 1e+-300 or an offset) clinfun and DescTools take the null variance without ties, rStats.js the permutation variance with the ties (all values equal: the variance 0, p NaN, where the packages give 1)" },
  { fn: "exact.test", when: (c) => nums((c.r.value as Any)?.nuisance).length > 1, reason: "D0489: Exact lists every nuisance value at which the supremum is reached; rStats.js's nuisanceParameter is one value" },
  { fn: "prop.trend.test", when: (c) => rWarned(c, /essentially perfect fit/), reason: "D1324 (NEW-htestA-4, R's warning): prop.trend.test's internal anova of a weighted lm warns \"ANOVA F-tests on an essentially perfect fit are unreliable\" where the proportions lie on the line of the scores; the statistic and p-value agree, rStats.js does not warn" },
  { fn: "CochranQTest", when: (c) => c.r.value !== undefined && ["NA", "NaN"].includes([(c.r.value as Any).p].flat()[0]), reason: "D0401: fewer than two complete blocks have no test (rStats.js: \"'y' must have at least two complete rows and two columns\"); DescTools gives NaN" },
  { fn: "StuartMaxwellTest", when: emptyCategory, reason: "D0491: the degrees of freedom count the categories that have counts off the diagonal (DescTools: the original number less 1)" },
  { fn: "GTest", when: (c) => c.opts.correct === "williams", reason: "D0490: Williams' correction with an empty row or column is an error (DescTools: q = Inf, G = 0, p = 1)" },
];

describe("fuzz1351-tests-htestAprop: proportions and tables on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
