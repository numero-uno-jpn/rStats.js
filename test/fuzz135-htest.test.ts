// R's classical tests on random inputs with random combinations of their options (1.35.0; experiments/fuzz135-htest.R,
// experiments/check135-fuzz-log.md): two samples (t, Wilcoxon, F, Ansari-Bradley, Mood, Kolmogorov-Smirnov,
// correlation), Shapiro-Wilk, k samples (Kruskal-Wallis, Fligner-Killeen, Bartlett, Welch's one-way, the pairwise
// tests), blocks (Friedman, Quade) and counts (binomial, proportions, Poisson, chi-squared, Fisher, McNemar,
// Cochran-Mantel-Haenszel). Each case is one R call; see test/helpers/fuzz.ts.
import { FLIGNER_TIES, flignerSplitTies, groupsOf } from "./helpers/exactRanks.js";
import { describe, expect, it } from "vitest";
import {
  ansariTest,
  bartlettTest,
  binomTest,
  chisqTest,
  corTest,
  fisherTest,
  flignerTest,
  friedmanTest,
  ksTest,
  kruskalTest,
  mantelhaenTest,
  mcnemarTest,
  moodTest,
  onewayTest,
  pairwisePropTest,
  pairwiseTTest,
  pairwiseWilcoxTest,
  poissonTest,
  propTest,
  quadeTest,
  shapiroTest,
  tTest,
  varTest,
  wilcoxTest,
} from "../src/entries/tests.js";
import { pnorm } from "../src/entries/distributions.js";
import { checkFuzz, nums, rows, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz135-htest";

/** The numbers of an htest as the experiment records them */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ht = (t: any): Fields => ({
  // (fisher.test has no statistic: R's empty vector)
  statistic: t.statistic ?? [],
  p: t.pValue,
  parameter: t.parameter,
  conf: t.confInt,
  estimate: t.estimate,
  warnings: t.warnings ?? [],
});
/** A pairwise table's p-values by rows */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pw = (t: any): Fields => ({ p: t.pValue, warnings: t.warnings ?? [] });
const y2 = (input: Record<string, unknown>): number[] | undefined => (input.y === null || input.y === undefined ? undefined : nums(input.y));
const labels = (g: unknown): string[] => [g].flat() as string[];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

const twoSample = (f: (x: number[], y: number[] | Opts, o?: Opts) => unknown) => (input: Record<string, unknown>, o: Opts) => {
  const y = y2(input);
  return ht(y === undefined ? f(nums(input.x), o) : f(nums(input.x), y, o));
};

// The conditional MLE and the limits of the odds ratio (fisher.test, 2 x 2, and mantelhaen.test(exact = TRUE)): R's
// uniroot stops within its absolute tolerance eps^0.25 = 1.2e-4 on psi in [0, 1] or on 1/psi in [eps, 1]; rStats.js
// gives the roots (D0061). Compared on that scale, psi -> psi below 1 and 2 - 1/psi above (0 and 2 at the ends), within
// 2.5e-4 absolute.
const onUnirootScale = (v: number): number => (v <= 1 ? v : 2 - 1 / v);
const UNIROOT = { conf: onUnirootScale, estimate: onUnirootScale };
const UNIROOT_TOL = { fieldTol: { conf: 2.5e-4, estimate: 2.5e-4 } };

// The asymptotic Kolmogorov-Smirnov p-values: R's are off Kolmogorov's limit just below z = 1 (D1002: up to 1.1e-4
// relative at z = 0.99, 3e-5 absolute); rStats.js gives the limit. The p-value of exact = FALSE within 5e-5 absolute.
const KS_TOL = (c: { opts: Record<string, unknown> }) => (c.opts.exact === false ? { fieldTol: { p: 5e-5 } } : {});

const CALLS: Record<string, FuzzCall> = {
  "t.test": { call: twoSample(tTest as never) },
  "wilcox.test": { call: twoSample(wilcoxTest as never), rankedAsComputed: [340] },
  "var.test": { call: (i, o) => ht(varTest(nums(i.x), nums(i.y), o)) },
  "ansari.test": { call: (i, o) => ht(ansariTest(nums(i.x), nums(i.y), o)) },
  "mood.test": { call: (i, o) => ht(moodTest(nums(i.x), nums(i.y), o)) },
  "ks.test": { call: (i, o) => ht(ksTest(nums(i.x), nums(i.y), o)), options: KS_TOL },
  "ks.test.pnorm": {
    call: (i, o) => {
      const { mean, sd, ...rest } = o as { mean: number; sd: number };
      return ht(ksTest(nums(i.x), (q: number) => pnorm(q, { mean, sd }), rest));
    },
    options: KS_TOL,
  },
  "cor.test": { call: (i, o) => ht(corTest(nums(i.x), nums(i.y), o)) },
  "shapiro.test": { call: (i) => ht(shapiroTest(nums(i.x))) },
  "kruskal.test": { call: (i) => ht(kruskalTest(nums(i.x), labels(i.g))) },
  "fligner.test": { call: (i) => ht(flignerTest(nums(i.x), labels(i.g))) },
  "bartlett.test": { call: (i) => ht(bartlettTest("x ~ g", { x: nums(i.x), g: labels(i.g) })) },
  "oneway.test": { call: (i, o) => ht(onewayTest(nums(i.x), labels(i.g), o)) },
  "pairwise.t.test": { call: (i, o) => pw(pairwiseTTest(nums(i.x), labels(i.g), o)) },
  "pairwise.wilcox.test": { call: (i, o) => pw(pairwiseWilcoxTest(nums(i.x), labels(i.g), o)) },
  "friedman.test": { call: (i) => ht(friedmanTest(rows(i.y, i.nrow))) },
  "quade.test": { call: (i) => ht(quadeTest(rows(i.y, i.nrow))) },
  "binom.test": { call: (i, o) => ht(binomTest(i.x, i.n, o)) },
  "prop.test": { call: (i, o) => ht(propTest(nums(i.x), nums(i.n), o)) },
  "poisson.test": { call: (i, o) => ht(poissonTest(nums(i.x), { ...o, T: nums(i.T) })) },
  "chisq.test": { call: (i, o) => ht(chisqTest(i.table === undefined ? nums(i.x) : rows(i.table, i.nrow), o)) },
  "fisher.test": { call: (i, o) => ht(fisherTest(rows(i.table, i.nrow), o)), map: UNIROOT, options: UNIROOT_TOL },
  "mcnemar.test": { call: (i, o) => ht(mcnemarTest(rows(i.table, i.nrow), o)) },
  "mantelhaen.test": { call: (i, o) => ht(mantelhaenTest((i.strata as unknown[]).map((s) => rows(s, i.nrow)), o)), map: UNIROOT, options: UNIROOT_TOL },
  "pairwise.prop.test": { call: (i, o) => pw(pairwisePropTest(nums(i.x), nums(i.n), o)) },
};

const rError = (re: RegExp) => (c: { r: { error?: string } }): boolean => re.test(c.r.error ?? "");
const rValue = (c: { r: { value?: unknown } }): Record<string, unknown> => (c.r.value ?? {}) as Record<string, unknown>;
/** R's expected first count n r T1 / (T1 + r T2) of two counts, where every other field agrees */
const poissonExpected = (c: Parameters<KnownFuzz["when"]>[0]): boolean => {
  const [x, T, R] = [nums(c.input.x), nums(c.input.T), rValue(c)];
  const r = Number(c.opts.r ?? 1);
  if (x.length !== 2 || r === 1) return false;
  const near = (a: number, b: number): boolean => a === b || Math.abs(a - b) <= 1e-9 * Math.abs(b);
  const t = CALLS["poisson.test"]!.call(c.input, { r, alternative: c.opts.alternative, confLevel: c.opts["conf.level"] }) as Record<string, unknown>;
  return near(nums(R.parameter)[0]!, ((x[0]! + x[1]!) * r * T[0]!) / (T[0]! + r * T[1]!))
    && ["statistic", "p", "conf", "estimate"].every((k) => nums(R[k]).every((v, i) => near([t[k]].flat()[i] as number, v)));
};
/** Whether R's estimate of ansari.test is an end of the range of its search (positive data) */
const ansariAtEnd = (c: Parameters<KnownFuzz["when"]>[0]): boolean => {
  const x = nums(c.input.x), y = nums(c.input.y), e = Number(rValue(c).estimate);
  return [Math.min(...x) / Math.max(...y), Math.max(...x) / Math.min(...y)].some((end) => Math.abs(e - end) <= 1e-12 * end);
};

const KNOWN: KnownFuzz[] = [
  { fn: "poisson.test", when: poissonExpected, reason: "1.49.2 (review htest6 H7), D0387: two counts and a ratio r other than 1: R's expected count1 has r on the other time base (the other fields agree)" },
  { fn: "fligner.test", when: (c) => flignerSplitTies(groupsOf(nums(c.input.x), labels(c.input.g)), Number(rValue(c).statistic), flignerTest(nums(c.input.x), labels(c.input.g)).statistic), reason: FLIGNER_TIES },
  { fn: "ansari.test", when: rError(/object 'cint' not found/), reason: "D0242: R fails for conf.int with ties when the exact interval is asked for (by default for m, n < 50); rStats.js gives the normal approximation" },
  { fn: "ansari.test", when: ansariAtEnd, reason: "1.49.2 (review4 R4): R's estimate is an end of its search range; rStats.js gives the crossing of the mean inside it" },
  { fn: "cor.test", when: (c) => c.opts.method === "kendall" && nums(c.input.x).filter((v, i) => !Number.isNaN(v) && !Number.isNaN(nums(c.input.y)[i]!)).length === 2, reason: "D0172: Kendall's tau of two pairs without the exact test: R NaN" },
  { fn: "oneway.test", when: (c) => c.opts["var.equal"] !== true && rValue(c).statistic?.toString() === "NaN", reason: "D0080: Welch's test with one constant group: R NaN, rStats.js the limit as its variance tends to 0" },
  { fn: "ks.test.pnorm", when: (c) => c.opts.alternative !== "two.sided" && rValue(c).p?.toString() === "NaN", reason: "D1004: one-sided exact p-value at a statistic that is a rounding residue above 0: R NaN, rStats.js 1" },
  { fn: "prop.test", when: (c) => c.r.error === undefined && rValue(c).statistic?.toString() === "NaN", reason: "D0979: no successes, or only successes, in every group: R NaN, rStats.js an error" },
];

describe("R's classical tests on random inputs and options (fuzz135-htest)", () => {
  it("agrees with R on every case but the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
