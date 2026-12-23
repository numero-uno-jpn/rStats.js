// PMCMRplus's multiple comparisons against R (oracle/mcomp.R, fixture mcompPMCMR; rules in test/helpers/mcomp.ts)
import { describe, it } from "vitest";
import {
  dscfAllPairsTest,
  dunnettTest,
  gamesHowellTest,
  kwAllPairsDunnTest,
  kwManyOneDunnTest,
  manyOneUTest,
  tukeyTest,
  type Alternative,
  type PMCMRResult,
} from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { loadMcompFixture, McompComparison, type McompKnownDifference } from "./helpers/mcomp.js";

const fixture = loadMcompFixture("mcompPMCMR");

/**
 * Studentized-range p-values (dscfAllPairsTest, gamesHowellTest, tukeyTest) that differ from R by more than 1e-12 and
 * are within 1e-12 of the fixture's full-precision reference: case -> positions in the flattened p-value table (NaN
 * cells included).
 */
const RANGE_P: Record<number, number[]> = {
  0: [2],
  2: [2, 3],
  3: [2],
  14: [0, 4, 8],
  16: [0, 3, 4, 7, 8],
  17: [0, 4, 6],
  28: [0, 4, 5, 8, 10, 12, 13],
  30: [0, 4, 5, 8, 9, 10, 12, 13, 14, 15],
  31: [4, 5, 8, 9, 10, 12, 13, 14, 15],
  42: [2],
  44: [0, 2, 3],
  45: [0, 2, 3],
};
const KNOWN: McompKnownDifference[] = Object.entries(RANGE_P).flatMap(([c, idx]) =>
  idx.map((index) => ({ case: Number(c), field: "pValue", index, reason: "R's ptukey is accurate to only about 8 digits" })),
);

function run(a: Record<string, unknown>): PMCMRResult {
  const x = (a.x as string[]).map(num);
  const g = a.g as string[];
  const alt = a.alternative === undefined ? {} : { alternative: a.alternative as Alternative };
  const adj = a["p.adjust.method"] === undefined ? {} : { pAdjustMethod: a["p.adjust.method"] as string };
  switch (a.fn) {
    case "dscfAllPairsTest":
      return dscfAllPairsTest(x, g);
    case "kwAllPairsDunnTest":
      return kwAllPairsDunnTest(x, g, adj);
    case "kwManyOneDunnTest":
      return kwManyOneDunnTest(x, g, { ...alt, ...adj });
    case "dunnettTest":
      return dunnettTest(x, g, alt);
    case "gamesHowellTest":
      return gamesHowellTest(x, g);
    case "tukeyTest":
      return tukeyTest(x, g);
    case "manyOneUTest":
      return manyOneUTest(x, g, { ...alt, ...adj });
    default:
      throw new Error(`unknown function ${String(a.fn)}`);
  }
}

/**
 * Recorded difference (1.49.2, review htest-6 F1; experiments/fix1492/B/differences.md): PMCMRplus takes the sign of
 * manyOneUTest's statistic from the rank sums, so that with unequal group sizes a lower group gets a positive z. In
 * cases 62 to 67 (control of 6, first group of 9) the first statistic has the opposite sign here, and the one-sided
 * p-value of that comparison is the one R gives for the other alternative (cases 63 and 64 swap it).
 */
function recorded(i: number): { expected: Record<string, unknown>; reference: Record<string, unknown> | undefined } {
  const c = fixture.cases[i]!;
  if (i < 62 || i > 67) return { expected: c.expected, reference: c.reference };
  const other = i === 63 ? fixture.cases[64]! : i === 64 ? fixture.cases[63]! : c;
  const first = (mine: unknown, theirs: unknown): unknown => [(theirs as unknown[])[0], ...(mine as unknown[]).slice(1)];
  const statistic = c.expected.statistic as string[][];
  return {
    expected: {
      ...c.expected,
      statistic: [[String(-Number(statistic[0]![0]))], ...statistic.slice(1)],
      "p.value": first(c.expected["p.value"], other.expected["p.value"]),
    },
    reference: c.reference === undefined ? undefined : { ...c.reference, "p.value": first(c.reference["p.value"], other.reference!["p.value"]) },
  };
}

describe("mcompPMCMR", () => {
  it(`matches R (${fixture.r_version})`, () => {
    const cmp = new McompComparison(KNOWN);
    fixture.cases.forEach((c, i) => {
      const { expected: e, reference } = recorded(i);
      if (e.error !== undefined) return cmp.error(i, e.error as string, () => run(c.args));
      const r = run(c.args);
      cmp.strings(i, "method", e.method, r.method);
      cmp.strings(i, "rowNames", e.rowNames, r.rowNames);
      cmp.strings(i, "colNames", e.colNames, r.colNames);
      cmp.strings(i, "pAdjustMethod", e["p.adjust.method"], r.pAdjustMethod);
      cmp.strings(i, "warnings", e.warnings, r.warnings);
      cmp.numbers(i, "statistic", e.statistic, r.statistic);
      // the Dunnett-type p-values (rule 1) against the reference only
      const singleStep = (c.args["p.adjust.method"] ?? "single-step") === "single-step";
      const dunnett =
        c.args.fn === "dunnettTest" || ((c.args.fn === "kwManyOneDunnTest" || c.args.fn === "manyOneUTest") && singleStep);
      cmp.numbers(i, "pValue", e["p.value"], r.pValue, reference?.["p.value"], dunnett);
    });
    cmp.check("mcompPMCMR", fixture.cases.length);
  });
});
