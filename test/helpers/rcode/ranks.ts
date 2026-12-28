// The cases of the rank tests (src/rcode/ranks.ts).
//
// Written for rStats.js.

import type { PMCMRResult } from "../../../src/htest/multipleComparisons.js";
import type { PairwiseResult } from "../../../src/htest/pairwise.js";
import type { HTest } from "../../../src/htest/types.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const x = [1.83, 0.5, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.3];
const y = [0.878, 0.647, 0.598, 2.05, 1.06, 1.29, 1.07, 3.14, 1.31];
const tied = [3, 5, 5, 2, 8, 7, 5, 9, 4, 6];
const tied2 = [1, 5, 4, 2, 6, 3, 5, 7, 2, 1];
const response = [10.1, 9.8, 11.2, 10.5, 9.9, 11.5, 12.1, 11.8, 10.9, 12.6, 12.9, 13.4, 12.2, 13.8, 14.1];
const labels = [..."aaaaabbbbbccccc"];
const numbers = labels.map((l) => ({ a: 10, b: 9, c: 2 })[l]!);
const data: Columns = {
  y: response, g: labels, two: [..."uuuuuuuvvvvvvvv"], n: numbers, m: response.map((v, i) => (i === 3 || i === 9 ? null : v)),
  z: response.map((v, i) => v - 1 + ((i * 7) % 5) / 10),
};
const blocks = [[5.4, 5.5, 5.55], [5.85, 5.7, 5.75], [5.2, 5.6, 5.5], [5.55, 5.5, 5.4], [5.9, 5.85, 5.7]];
const trend = [[1.1, 2.3, 2.9], [2.0, 1.8, 3.1], [1.4, 2.2, 2.6], [0.9, 1.7, 1.6], [1.5, 1.9, 2.8]];
const long = { v: trend.flat(), w: trend.flatMap(() => ["w1", "w2", "w3"]), b: trend.flatMap((r, i) => r.map(() => `b${i}`)) };

const TEST = { r: "function(x) c(x$statistic, x$p.value)", js: (r: HTest) => [r.statistic, r.pValue] };
const INTERVAL = { r: "function(x) c(x$statistic, x$p.value, x$conf.int, x$estimate)", js: (r: HTest) => [r.statistic, r.pValue, r.confInt, r.estimate] };
const make = (fn: string, id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...TEST, ...more });
const w = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => make("wilcoxTest", id, args, more);
const PMCMR = { r: "function(x) c(t(x$statistic), t(x$p.value))", js: (r: PMCMRResult) => [r.statistic, r.pValue], absolute: 1e-9, tolerance: 1e-7 };
const PAIRWISE = { r: "function(x) t(x$p.value)", js: (r: PairwiseResult) => r.pValue };
const KRUSKAL = { r: "function(x) c(x$statistic, x$parameter, x$p.value)", js: (r: HTest) => [r.statistic, r.parameter, r.pValue] };

export const ranksCases: AreaCase[] = [
  w("two", [x, y]),
  w("one-mu", [x, { mu: 1 }]),
  w("paired-greater", [x, y, { paired: true, alternative: "greater" }]),
  w("ties", [tied, tied2]),
  w("ties-paired-less", [tied, tied2, { paired: true, alternative: "less" }]),
  w("approximate", [tied, tied2, { exact: false }]),
  w("exact-null", [x, y, { exact: null }]),
  w("exact-true", [x, y, { exact: true }]),
  w("no-correction", [tied, tied2, { exact: false, correct: false }]),
  w("edgeworth", [x, y, { exact: false, correct: 2 }]),
  w("interval", [x, y, { confInt: true }], INTERVAL),
  w("interval-paired", [x, y, { confInt: true, confLevel: 0.9, paired: true }], INTERVAL),
  // (the root of the search within tol.root)
  w("interval-approximate", [tied, tied2, { confInt: true, exact: false, tolRoot: 1e-8 }], { ...INTERVAL, tolerance: 1e-6 }),
  w("digits", [tied.map((v) => v / 10), tied2.map((v) => v / 10), { paired: true, digitsRank: 7 }]),
  w("digits-inf", [tied.map((v) => v / 10), tied2.map((v) => v / 10), { paired: true, digitsRank: Infinity }]),
  w("ref", [ref("data$y"), ref("data$z")], { frames: { data } }),
  w("formula", ["y ~ two", ref("data")], { frames: { data } }),
  w("formula-levels", ["m ~ two", ref("data"), { levels: { two: ["v", "u"] }, naAction: "omit" }], { frames: { data } }),
  w("formula-pair", ["Pair(y, z) ~ 1", data]),
  make("brunnerMunzelTest", "plain", [tied, tied2], INTERVAL),
  make("brunnerMunzelTest", "level", [tied, [...tied2, null], { confLevel: 0.9, alternative: "greater" }], INTERVAL),
  make("brunnerMunzelTest", "less", [tied2, tied, { alternative: "less" }], INTERVAL),
  make("kruskalTest", "samples", [[x, y, tied]], KRUSKAL),
  make("kruskalTest", "labels", [data.m, labels], KRUSKAL),
  make("kruskalTest", "blank", [data.m, labels.map((l) => (l === "b" ? "" : l))], KRUSKAL),
  make("kruskalTest", "ref", [ref("data$y"), ref("data$n")], { frames: { data }, ...KRUSKAL }),
  make("kruskalTest", "formula", ["m ~ g", ref("data"), { naAction: "omit" }], { frames: { data }, ...KRUSKAL }),
  make("friedmanTest", "matrix", [blocks], KRUSKAL),
  make("friedmanTest", "ref", [ref("m")], { values: { m: blocks }, ...KRUSKAL }),
  make("friedmanTest", "formula", ["v ~ w | b", ref("long"), { naAction: "fail" }], { frames: { long }, ...KRUSKAL }),
  make("friedmanTest", "formula-inline", ["v ~ w | b", long], KRUSKAL),
  make("jonckheereTest", "clinfun", [response, labels, { variant: "clinfun" }]),
  make("jonckheereTest", "clinfun-increasing", [response, labels, { variant: "clinfun", alternative: "increasing" }]),
  make("jonckheereTest", "clinfun-levels", [response, labels, { variant: "clinfun", alternative: "decreasing", levels: ["c", "b", "a"] }]),
  make("jonckheereTest", "approximate", [response, labels, { exact: false }]),
  make("jonckheereTest", "approximate-increasing", [response, numbers, { exact: false, alternative: "decreasing" }]),
  make("pageTest", "matrix", [trend]),
  make("pageTest", "greater", [trend, { alternative: "greater" }]),
  make("pageTest", "long", [long.v, long.w, long.b, { alternative: "greater", levels: { groups: ["w1", "w3", "w2"] } }]),
  make("pageTest", "formula", ["v ~ w | b", ref("long"), { naAction: "omit" }], { frames: { long } }),
  ...["kwAllPairsDunnTest", "kwAllPairsConoverTest", "kwAllPairsNemenyiTest"].flatMap((fn) => [
    make(fn, "plain", [response, labels], PMCMR),
    make(fn, "ties", [[...tied, ...tied2], [...Array(7).fill(1), ...Array(6).fill(2), ...Array(7).fill(3)]], PMCMR),
    make(fn, "levels", [data.m, labels, { levels: { g: ["c", "a", "b"] } }], PMCMR),
  ]),
  make("kwAllPairsDunnTest", "bh", [response, labels, { pAdjustMethod: "BH" }], PMCMR),
  make("kwAllPairsConoverTest", "single-step", [response, labels, { pAdjustMethod: "single-step" }], PMCMR),
  make("kwAllPairsConoverTest", "holm", [response, labels, { pAdjustMethod: "holm" }], PMCMR),
  make("kwAllPairsNemenyiTest", "chisquare", [[...tied, ...tied2], [...Array(7).fill(1), ...Array(6).fill(2), ...Array(7).fill(3)], { dist: "Chisquare" }], PMCMR),
  make("pairwiseWilcoxTest", "plain", [response, labels], PAIRWISE),
  make("pairwiseWilcoxTest", "options", [data.m, labels, { pAdjustMethod: "bonferroni", alternative: "less", exact: false, correct: false, mu: 0.5 }], PAIRWISE),
  make("pairwiseWilcoxTest", "paired", [response, labels, { paired: true, digitsRank: 8, levels: { g: ["b", "c", "a"] } }], PAIRWISE),
];
