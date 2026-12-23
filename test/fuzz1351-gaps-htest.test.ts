// The options of the tests that no comparison reached (1.47.0 W4, briefs/check-1.35.1/todo.json;
// experiments/fuzz1351-gaps-htest.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-gaps-htest.json): wilcox.test's
// tol.root and correct as a number, pairwise.wilcox.test's mu, paired, conf.level, tol.root and correct,
// pairwise.t.test's paired, chisq.test's and fisher.test's simulate.p.value and B (R's seed set before the call), and
// fisherTest's midp against exact2x2's fisher.exact(midp = TRUE). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { chisqTest, fisherTest, pairwiseTTest, pairwiseWilcoxTest, wilcoxTest } from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";
import { checkFuzz, nums, rows, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-gaps-htest";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The numbers of an htest as the experiment records them */
const ht = (t: Any): Fields => ({
  statistic: t.statistic ?? [],
  p: t.pValue,
  ...(t.parameter === undefined ? {} : { parameter: t.parameter }),
  ...(t.confInt === undefined ? {} : { conf: t.confInt }),
  ...(t.estimate === undefined ? {} : { estimate: t.estimate }),
  warnings: t.warnings ?? [],
});
/** A pairwise table's p-values by rows */
const pw = (t: Any): Fields => ({ p: t.pValue, warnings: t.warnings ?? [] });
const labels = (g: unknown): string[] => [g].flat() as string[];
const yOf = (i: Any): number[] | undefined => (i.y === null || i.y === undefined ? undefined : nums(i.y));

// The conditional MLE and the limits of the odds ratio (fisher.test, exact2x2's fisher.exact): R's uniroot stops within
// its absolute tolerance 1.22e-4 on psi in [0, 1] or on 1/psi in [eps, 1] (D0061, D0069 for the mid-p limits); compared
// on that scale (psi below 1, 2 - 1/psi above) within 2.5e-4 absolute, as test/fuzz135-htest.test.ts
const onUnirootScale = (v: number): number => (v <= 1 ? v : 2 - 1 / v);
const UNIROOT = { conf: onUnirootScale, estimate: onUnirootScale };
const UNIROOT_TOL = { fieldTol: { conf: 2.5e-4, estimate: 2.5e-4 } };

const CALLS: Record<string, FuzzCall> = {
  "wilcox.test": {
    call: (i, o) => {
      const y = yOf(i);
      return ht(y === undefined ? wilcoxTest(nums(i.x), o as Any) : wilcoxTest(nums(i.x), y, o as Any));
    },
  },
  "pairwise.wilcox.test": { 
    call: (i, o) => pw(pairwiseWilcoxTest(nums(i.x), labels(i.g), o as Any)),
    // differences tied up to rounding by default, where R splits them (experiments/fix1492/J5/log.md)
    rankedAsComputed: [113, 120, 126, 132, 140, 151, 154, 158, 168, 171, 195, 200, 207, 212],
  },
  "pairwise.t.test": { call: (i, o) => pw(pairwiseTTest(nums(i.x), labels(i.g), o as Any)), keepStrings: true },
  "chisq.test": {
    call: (i, o) => {
      setSeed(i.simSeed as number);
      return ht(chisqTest(i.table === undefined ? nums(i.x) : rows(i.table, i.nrow as number), o as Any));
    },
  },
  "fisher.test": {
    call: (i, o) => {
      setSeed(i.simSeed as number);
      return ht(fisherTest(rows(i.table, i.nrow as number), o as Any));
    },
    map: UNIROOT,
    options: UNIROOT_TOL,
  },
  "fisher.exact": { call: (i, o) => ht(fisherTest(rows(i.table, 2), o as Any)), map: UNIROOT, options: UNIROOT_TOL },
};

/** The signed rank test's differences (one sample: x - mu; paired: x - y), NaN dropped */
const signedDiffs = (c: FuzzCase): number[] => {
  const x = nums(c.input.x);
  const y = yOf(c.input);
  const mu = Number(c.opts.mu ?? 0);
  return (y === undefined ? x.map((v) => v - mu) : x.map((v, i) => v - y[i]!)).filter((v) => !Number.isNaN(v));
};
const tiesOrZeros = (d: readonly number[]): boolean => d.includes(0) || new Set(d.map(Math.abs)).size < d.length;
/** The exact signed rank interval (exact: TRUE, or unset with fewer than 50 differences) on differences with ties or zeros */
const signedExactTied = (c: FuzzCase): boolean => {
  const one = yOf(c.input) === undefined || c.opts.paired === true;
  const d = signedDiffs(c);
  return one && c.opts["conf.int"] === true && c.opts.exact !== false && (c.opts.exact === true || d.length < 50) && tiesOrZeros(d);
};
/** The exact two-sample interval with ties among the pooled (x - mu, y): the conditional interval (D0079, R-devel's rule) */
const twoSampleExactTied = (c: FuzzCase): boolean => {
  if (c.input.y === null || c.input.y === undefined || c.opts.paired === true || c.opts["conf.int"] !== true || c.opts.exact === false) return false;
  const mu = Number(c.opts.mu ?? 0);
  const x = nums(c.input.x).filter((v) => !Number.isNaN(v));
  const y = nums(c.input.y).filter((v) => !Number.isNaN(v));
  if (c.opts.exact !== true && !(x.length < 50 && y.length < 50)) return false;
  const all = [...x.map((v) => v - mu), ...y];
  return new Set(all).size < all.length;
};
const B = (c: FuzzCase): number | undefined => (c.opts.B === undefined ? undefined : Number(c.opts.B));

const KNOWN: KnownFuzz[] = [
  { fn: "wilcox.test", when: signedExactTied, reason: "D0078, D0079: the exact conditional interval of the signed rank test (one sample or paired) with ties or zeros: R 4.6.2 rejects at the lower end where P(V > v) <= a' (a strict tail), never reaches -Inf, and measures the level under the shifted data's own scores; rStats.js follows R-devel r91087 (P(V >= v), the original data's null distribution)" },
  { fn: "wilcox.test", when: twoSampleExactTied, reason: "D0079: the exact conditional interval of the rank sum test with ties: R 4.6.2 scans with the shifted data's own null distribution; rStats.js follows R-devel r91087 (the original data's null distribution)" },
  { fn: "chisq.test", when: (c) => c.opts["simulate.p.value"] === true && !(Number.isInteger(B(c)) && B(c)! > 0) && c.r.error === undefined, reason: "D0590: B must be a positive integer; R runs no simulation for B = 0 (and B = 0.5) and returns p = (1 + 0) / (B + 1), a value computed from no replicates" },
  { fn: "fisher.test", when: (c) => c.opts["simulate.p.value"] === true && !(Number.isInteger(B(c)) && B(c)! > 0) && c.r.error === undefined, reason: "D0590: B must be a positive integer (see chisq.test)" },
];

describe("fuzz1351-gaps-htest: the options of the tests left unreached", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
