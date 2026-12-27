// The cases of the tests of proportions and of contingency tables (src/rcode/proportions.ts).
//
// Written for rStats.js.

import type { HTest } from "../../../src/htest/types.js";
import { ref, type AreaCase } from "./area.js";

const two = [[12, 5], [4, 9]];
const three = [[10, 5, 2], [3, 8, 6], [1, 4, 9]];
const square = [[20, 10, 5], [3, 30, 15], [2, 5, 40]];
const strata = [[[2, 5], [6, 3]], [[4, 3], [2, 6]], [[5, 2], [1, 7]]];
const wide = [three, square];
const a = ["x", "y", "x", "z", "y", "x", "z", "z", "y", "x", null, "y"];
const b = ["p", "q", "q", "p", "q", "p", "p", "q", "q", "p", "p", "p"];
const before = [1, 1, 2, 1, 2, 2, 1, 1, 2, 1, 1, 2, 1, 1];
const after = [2, 1, 2, 2, 2, 1, 2, 1, 2, 2, 1, 2, 2, 1];

const CHISQ = { r: "function(x) c(x$statistic, x$parameter, x$p.value)", js: (r: HTest) => [r.statistic, r.parameter, r.pValue] };
const P = { r: "function(x) x$p.value", js: (r: HTest) => r.pValue };
const ESTIMATE = { r: "function(x) c(x$p.value, x$conf.int, x$estimate)", js: (r: HTest) => [r.pValue, r.confInt, r.estimate] };
const make = (fn: string, id: string, args: unknown[], more: Partial<AreaCase> = CHISQ): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...CHISQ, ...more });

export const proportionsCases: AreaCase[] = [
  make("chisqTest", "two", [two]),
  make("chisqTest", "no-correction", [two, { correct: false }]),
  make("chisqTest", "three", [three]),
  // (an empty string among strings is a label of its own)
  make("chisqTest", "blank", [["a", "", "b", "a", "b", "a", ""], ["x", "y", "x", "y", "y", "x", "x"]]),
  make("chisqTest", "fit", [[43, 52, 61, 44]]),
  make("chisqTest", "fit-p", [[43, 52, 61, 44], { p: [2, 3, 3, 2], rescaleP: true }]),
  make("chisqTest", "factors", [a, b]),
  make("chisqTest", "factors-levels", [a, b, { levels: { x: ["z", "y", "x"], y: ["q", "p"] } }]),
  make("chisqTest", "ref", [ref("m")], { values: { m: three } }),
  make("chisqTest", "simulated", [three, { simulatePValue: true, B: 500 }], { ...P, seed: 3 }),
  make("chisqTest", "fit-simulated", [[43, 52, 61, 44], { simulatePValue: true }], { ...P, seed: 4 }),
  make("fisherTest", "simulated", [three, { simulatePValue: true, B: 500 }], { ...P, seed: 5 }),
  make("fisherTest", "two", [two], P),
  make("fisherTest", "three", [three], P),
  make("fisherTest", "greater-or", [two, { alternative: "greater", or: 1.5, confInt: false }], P),
  // (the estimate and its limits: D0061)
  make("fisherTest", "level", [two, { confLevel: 0.9 }], { ...ESTIMATE, tolerance: 1e-3 }),
  make("fisherTest", "midp", [two, { midp: true }], P),
  make("fisherTest", "midp-less", [two, { midp: true, alternative: "less" }], P),
  ...[undefined, { alternative: "greater" }, { alternative: "less" }, { tsmethod: "central" }, { tsmethod: "square" }].map((o, i) =>
    make("boschlooTest", String(i), o === undefined ? [two] : [two, o], { ...P, tolerance: 1e-7 })),
  make("binomTest", "plain", [682, 925, { p: 0.75 }], ESTIMATE),
  make("binomTest", "pair", [[7, 5], { alternative: "less", confLevel: 0.9 }], ESTIMATE),
  make("binomTest", "trials", [3, 20], ESTIMATE),
  make("mcnemarTest", "table", [two]),
  make("mcnemarTest", "no-correction", [square, { correct: false }]),
  make("mcnemarTest", "samples", [before, after]),
  make("mcnemarTest", "samples-levels", [before.map(String), after.map(String), { levels: { x: ["2", "1"], y: ["2", "1"] } }]),
  make("stuartMaxwellTest", "plain", [square]),
  make("stuartMaxwellTest", "ref", [ref("m")], { values: { m: square } }),
  make("mantelhaenTest", "plain", [strata], { r: "function(x) c(x$statistic, x$parameter, x$p.value, x$conf.int, x$estimate)", js: (r: HTest) => [r.statistic, r.parameter, r.pValue, r.confInt, r.estimate] }),
  make("mantelhaenTest", "options", [strata, { correct: false, alternative: "less", confLevel: 0.9 }], ESTIMATE),
  make("mantelhaenTest", "exact", [strata, { exact: true }], P),
  make("mantelhaenTest", "wide", [wide]),
  make("propTrendTest", "plain", [[15, 10, 8, 4], [30, 30, 30, 30]]),
  make("propTrendTest", "score", [[15, 10, 8, 4], [30, 31, 29, 30], [0, 1, 3, 9]]),
  make("propTrendTest", "score-option", [[15, 10, 8, 4], [30, 31, 29, 30], { score: [0, 1, 3, 9] }]),
  ...[undefined, { alternative: "greater" }, { rowScores: [1, 2, 4], colScores: [0, 1, 5] }].map((o, i) =>
    make("lblTest", String(i), o === undefined ? [three] : [three, o], { r: "function(x) c(coin::statistic(x), coin::pvalue(x))", js: (r: HTest) => [r.statistic, r.pValue] })),
];
