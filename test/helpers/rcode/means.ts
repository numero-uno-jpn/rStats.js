// The cases of the comparisons of means (src/rcode/means.ts).
//
// Written for rStats.js.

import type { AovEzResult } from "../../../src/models/aovEz.js";
import type { AnovaEffectSizeTable, CohensDResult } from "../../../src/htest/effectSize.js";
import type { PMCMRResult } from "../../../src/htest/multipleComparisons.js";
import type { OnewayTestResult } from "../../../src/htest/onewayTest.js";
import type { PairwiseResult } from "../../../src/htest/pairwise.js";
import type { TTestResult } from "../../../src/htest/tTest.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const x = [5.1, 4.9, 6.2, 5.8, 6.0, 5.5, 5.3, 6.1];
const y = [4.1, 4.5, 5.0, 4.8, 5.2, 4.4, 4.9, 5.6];
const missing = [5.1, null, 6.2, 5.8, 6.0, 5.5, NaN, 6.1];
const response = [10.1, 9.8, 11.2, 10.5, 9.9, 11.5, 12.1, 11.8, 10.9, 12.6, 12.9, 13.4, 12.2, 13.8, 14.1];
const labels = [..."aaaaabbbbbccccc"];
const numbers = [...labels].map((l) => ({ a: 10, b: 9, c: 2 })[l]!);
const data: Columns = {
  y: response, g: labels, two: [..."uuuuuuuvvvvvvvv"], "my group": labels, n: numbers,
  h: [..."pqpqpqpqpqpqpqp"], m: response.map((v, i) => (i === 3 || i === 9 ? null : v)), z: response.map((v, i) => v - 1 + ((i * 7) % 5) / 10),
};
const long: Columns = {
  id: Array.from({ length: 24 }, (_, i) => `s${Math.floor(i / 3) + 1}`),
  B: Array.from({ length: 24 }, (_, i) => (i < 12 ? "p" : "q")),
  W: Array.from({ length: 24 }, (_, i) => ["w1", "w2", "w3"][i % 3]!),
  y: [5.1, 6.3, 7.2, 4.8, 6.9, 6.5, 5.6, 6.0, 8.1, 5.0, 6.6, 7.7, 6.2, 6.8, 9.4, 5.9, 7.7, 8.8, 6.6, 7.1, 10.2, 6.1, 7.9, 9.0],
};

const HTEST = { r: "function(x) c(x$statistic, x$parameter, x$p.value, x$conf.int, x$estimate, x$stderr)", js: (r: TTestResult) => [r.statistic, r.parameter, r.pValue, r.confInt, r.estimate, r.stdErr] };
const t = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `t-${id}`, fn: "tTest", args, ...HTEST, ...more });
const F = { r: "function(x) c(x$statistic, x$parameter, x$p.value)", js: (r: OnewayTestResult) => [r.statistic, r.parameter, r.pValue] };
const oneway = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `oneway-${id}`, fn: "onewayTest", args, ...F, ...more });
// (the p-values of Tukey's distribution are computed to fewer digits in R)
const GAMES_HOWELL = { absolute: 1e-8 }; // (degrees of freedom that are no integers: fewer digits still)
const PMCMR = { r: "function(x) c(t(x$statistic), t(x$p.value))", js: (r: PMCMRResult) => [r.statistic, r.pValue], absolute: 1e-9, tolerance: 1e-7 };
const pmcmr = (fn: string, id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...PMCMR, ...(fn === "gamesHowellTest" ? GAMES_HOWELL : {}), ...more });
const pairwise = (id: string, options?: Record<string, unknown>, given: unknown[] = [response, labels]): AreaCase => ({
  id: `pairwise-t-${id}`, fn: "pairwiseTTest", args: [...given, ...(options === undefined ? [] : [options])],
  r: "function(x) t(x$p.value)", js: (r: PairwiseResult) => r.pValue,
});
const EFFECT = { r: "function(x) as.data.frame(x)[1, ]", js: (r: CohensDResult) => [r.value, ...(r.ci === undefined ? [] : [r.ci, r.ciLow, r.ciHigh])], tolerance: 1e-6 };
const d = (id: string, args: unknown[], fn = "cohensD"): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...EFFECT });
const TABLE = {
  r: "function(x) { x <- as.data.frame(x); t(x[vapply(x, is.numeric, TRUE)]) }", js: (r: AnovaEffectSizeTable) => r.table, tolerance: 2e-4, absolute: 1e-7, // (D0126: the limits)
};
const oneFit = { fit: { fn: "aov", args: ["y ~ g", ref("data")], r: "aov(y ~ g, data = data)" } };
const twoFit = { fit: { fn: "aov", args: ["y ~ g * h", ref("data")], r: "aov(y ~ g * h, data = data)" } };
const strata = { fit: { fn: "aov", args: ["y ~ B * W + Error(id/W)", ref("long")], r: "aov(y ~ B * W + Error(id/W), data = long)" } };
const effect = (fn: string, id: string, made: NonNullable<AreaCase["made"]>, options?: Record<string, unknown>, frames: Record<string, Columns> = { data }): AreaCase => ({
  id: `${fn}-${id}`, fn, args: [ref("fit"), ...(options === undefined ? [] : [options])], made, frames, ...TABLE,
});
const ez = (id: string, options: Record<string, unknown>, given: unknown = ref("long")): AreaCase => ({
  id: `aovEz-${id}`, fn: "aovEz", args: [given, { id: "id", dv: "y", ...options }], frames: { long },
  r: "function(x) t(as.matrix(x$anova_table))", js: (r: AovEzResult) => r.anova.table,
});

export const meansCases: AreaCase[] = [
  t("one", [x, { mu: 5 }]),
  t("one-plain", [x]),
  t("welch", [x, y]),
  t("missing", [missing, y]),
  t("pooled-greater", [x, y, { varEqual: true, alternative: "greater" }]),
  t("less", [x, y, { alternative: "l" }]),
  t("paired-level", [missing, y, { paired: true, confLevel: 0.99, mu: 0.2 }]),
  t("ref", [ref("data$y"), ref("data$z"), { varEqual: false }], { frames: { data } }),
  t("formula", ["y ~ two", ref("data")], { frames: { data } }),
  t("formula-inline", ["m ~ two", data, { confLevel: 0.9 }]),
  t("formula-levels", ["y ~ two", ref("data"), { levels: { two: ["v", "u"] } }], { frames: { data } }),
  t("formula-one", ["y ~ 1", ref("data"), { mu: 11 }], { frames: { data } }),
  t("formula-pair", ["Pair(y, z) ~ 1", ref("data")], { frames: { data } }),
  t("formula-omit", ["m ~ two", ref("data"), { naAction: "omit" }], { frames: { data } }),
  t("formula-fail", ["y ~ two", ref("data"), { naAction: "fail" }], { frames: { data } }),
  oneway("groups", [[x, y, response]]),
  oneway("groups-equal", [[x, y, response], { varEqual: true }]),
  oneway("labels", [response, labels]),
  oneway("labels-numbers", [data.m, numbers, { varEqual: true }]),
  oneway("ref", [ref("data$y"), ref("data$g")], { frames: { data } }),
  oneway("formula", ["y ~ g", ref("data"), { varEqual: true }], { frames: { data } }),
  oneway("formula-two", ["y ~ two + h", ref("data"), { naAction: "omit" }], { frames: { data } }),
  ...["tukeyTest", "gamesHowellTest"].flatMap((fn) => [
    pmcmr(fn, "plain", [response, labels]),
    pmcmr(fn, "numbers", [response, numbers]),
    pmcmr(fn, "levels", [response, labels, { levels: { g: ["b", "empty", "c", "a"] } }]),
    pmcmr(fn, "ref-levels", [ref("data$y"), ref("data$g"), { levels: { g: ["c", "empty", "a", "b"] } }], { frames: { data } }),
    pmcmr(fn, "missing", [data.m, labels]),
  ]),
  // (random numbers in R's p-values)
  pmcmr("dunnettTest", "greater", [response, labels, { alternative: "greater" }], { absolute: 2e-3 }),
  pmcmr("dunnettTest", "less-levels", [response, labels, { alternative: "less", levels: { g: ["c", "a", "b"] } }], { absolute: 2e-3 }),
  pairwise("plain"),
  pairwise("bonferroni-greater", { pAdjustMethod: "bonferroni", alternative: "greater" }),
  pairwise("separate", { poolSd: false, pAdjustMethod: "none" }),
  pairwise("paired", { paired: true, pAdjustMethod: "BH" }),
  pairwise("levels", { levels: { g: ["c", "a", "b"] }, alternative: "less" }),
  pairwise("numbers", undefined, [data.m!, numbers]),
  d("two", [x, y]),
  d("averaged", [x, y, { pooledSd: false }]),
  d("mu-level", [x, y, { mu: 0.3, ci: 0.9 }]),
  d("paired", [x, y, { paired: true }]),
  d("one", [x, undefined, { mu: 5 }]),
  d("no-interval", [x, y, { ci: null }]),
  d("greater", [x, y, { alternative: "greater" }]),
  d("less", [x, y, { alternative: "less" }]),
  d("adjust", [x, y, { adjust: true }]),
  d("two", [x, y], "hedgesG"),
  d("options", [x, y, { pooledSd: false, mu: 0.1, ci: 0.8, alternative: "less" }], "hedgesG"),
  d("paired", [x, y, { paired: true }], "hedgesG"),
  ...["etaSquared", "omegaSquared", "epsilonSquared"].flatMap((fn) => [
    effect(fn, "one", oneFit),
    effect(fn, "two", twoFit),
    effect(fn, "plain", twoFit, { partial: false, ci: 0.9 }),
    effect(fn, "two-sided", twoFit, { alternative: "two.sided" }),
    effect(fn, "no-interval", twoFit, { ci: null }),
    effect(fn, "strata", strata, undefined, { long }),
  ]),
  effect("etaSquared", "generalized", twoFit, { generalized: true }),
  effect("etaSquared", "observed", twoFit, { generalized: ["h"] }),
  ez("within", { within: "W" }),
  ez("mixed", { within: "W", between: ["B"] }),
  ez("inline", { within: ["W"], between: "B" }, long),
  ez("type-2", { within: "W", between: "B", type: 2 }),
  ez("hf", { within: "W", correction: "HF" }),
  ez("none-pes", { within: "W", correction: "none", es: "pes" }),
  ez("both", { within: "W", between: "B", es: ["pes", "ges"] }),
  ez("observed", { within: "W", between: "B", observed: "B" }),
];
