// The cases of the other tests and of reliability (src/rcode/tests.ts).
//
// Written for rStats.js.

import type { PMCMRResult } from "../../../src/htest/multipleComparisons.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const x = [1.83, 0.5, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.3, 2.2];
const y = [0.878, 0.647, 0.598, 2.05, 1.06, 1.29, 1.07, 3.14, 1.31, 1.9];
const tied = [3, 5, 5, 2, 8, 7, 5, 9, 4, 6];
const response = [10.1, 9.8, 11.2, 10.5, 9.9, 11.5, 12.1, 11.8, 10.9, 12.6, 12.9, 13.4, 12.2, 13.8, 14.1];
const labels = [..."aaaaabbbbbccccc"];
const levels = { g: ["b", "a", "c"] };
const data: Columns = {
  y: response, g: labels, two: [..."uuuuuuuvvvvvvvv"], m: response.map((v, i) => (i === 3 || i === 9 ? null : v)),
  n: response.map((v, i) => (i === 3 ? null : Math.round(10 * v))), e: response.map((_, i) => i % 4 !== 1), w: response.map((_, i) => 1 + (i % 3)), b: response.map((_, i) => `s${i % 3}`),
};
const whole = (v: number[]): number[] => v.map((u) => Math.round(1000 * u));
const blocks = [[5.4, 5.5, 5.55], [5.85, 5.7, 5.75], [5.2, 5.6, 5.5], [5.55, 5.5, 5.4], [5.9, 5.85, 5.7], [5.1, 5.3, 5.6]];
const long = { v: blocks.flat(), w: blocks.flatMap(() => ["w1", "w2", "w3"]), b: blocks.flatMap((r, i) => r.map(() => `b${i}`)) };
const ratings = [[9, 2, 5, 8], [6, 1, 3, 2], [8, 4, 6, 8], [7, 1, 2, 6], [10, 5, 6, 9], [6, 2, 4, 7]];
const six = Array.from({ length: 24 }, (_, i) => {
  const f = Math.sin(i * 1.7) * 2;
  const h = Math.cos(i * 2.3) * 2;
  return [f, f, f, h, h, h].map((v, j) => Math.round((v + 1.3 * Math.sin((i + 1) * (j + 2) * 1.31)) * 100) / 100);
});

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: any) => unknown } // eslint-disable-line @typescript-eslint/no-explicit-any
const c = (fn: string, id: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...pair, ...more });
const framed = { frames: { data } };

const TEST: Pair = { r: "function(x) c(x$statistic, x$p.value)", js: (r: Any) => [r.statistic, r.pValue] };
const WITH_DF: Pair = { r: "function(x) c(x$statistic, x$parameter, x$p.value)", js: (r: Any) => [r.statistic, r.parameter, r.pValue] };
const INTERVAL: Pair = { r: "function(x) c(x$statistic, x$p.value, x$conf.int, x$estimate)", js: (r: Any) => [r.statistic, r.pValue, r.confInt, r.estimate] };
const PMCMR = { r: "function(x) c(t(x$statistic), t(x$p.value))", js: (r: PMCMRResult) => [r.statistic, r.pValue] };
const PMCMR_TOL = { absolute: 1e-9, tolerance: 1e-7 };
const RANDOM = { absolute: 3e-3, tolerance: 1e-9 };
const MATRIX_P: Pair = { r: "function(x) t(x$p.value)", js: (r: Any) => r.pValue };
const SELF: Pair = { r: "function(x) x", js: (r: unknown) => r };
const row = (k: string) => (r: Any) => [r[k].t, r[k].se, r[k].df, r[k].pValue];
const TOST: Pair = {
  r: "function(x) c(t(as.matrix(x$TOST)), t(as.matrix(x$effsize[, 1:4])), x$eqb$low_eq, x$eqb$high_eq)",
  js: (r: Any) => [row("tTest")(r), row("lower")(r), row("upper")(r), r.raw.estimate, r.raw.se, r.raw.confInt, r.smd.estimate, r.smd.se, r.smd.confInt, r.bounds.raw[0], r.bounds.smd[0], r.bounds.raw[1], r.bounds.smd[1]],
};
const LOG_TOST: Pair = {
  r: "function(x) c(t(as.matrix(x$TOST)), x$effsize$estimate, x$effsize$lower.ci, x$effsize$upper.ci)",
  js: (r: Any) => [row("tTest")(r), row("lower")(r), row("upper")(r), r.log.estimate, r.ratio.estimate, r.log.confInt[0], r.ratio.confInt[0], r.log.confInt[1], r.ratio.confInt[1]],
};
const tostRow = (k: string) => (r: Any) => [r[k].statistic, r[k].pValue];
const WILCOX_TOST: Pair = {
  r: "function(x) c(t(as.matrix(x$TOST)), t(as.matrix(x$effsize[, 1:3])))",
  js: (r: Any) => [tostRow("test")(r), tostRow("lower")(r), tostRow("upper")(r), r.location.estimate, r.location.confInt, r.ses.estimate, r.ses.confInt],
};
const WILCOX_TESTS: Pair = {
  r: "function(x) c(t(as.matrix(x$TOST)), unlist(x$effsize[1, 1:3]))",
  js: (r: Any) => [tostRow("test")(r), tostRow("lower")(r), tostRow("upper")(r), r.location.estimate, r.location.confInt],
};
const LEVENE: Pair = { r: "function(x) c(x$Df, x[[2]][1], x[[3]][1])", js: (r: Any) => [r.table[0][0], r.table[1][0], r.table[0][1], r.table[0][2]] };
const FREE: Pair = { r: "function(x) c(coef(x), vcov(x), logLik(x))", js: (r: Any) => [r.coefficients, r.vcov, r.logLik] };
const MCR: Pair = {
  r: "function(x) t(x@para)[c(1, 3, 4, 5, 7, 8)]",
  js: (r: Any) => [r.intercept.estimate, r.intercept.confInt, r.slope.estimate, r.slope.confInt],
};
const ICCS: Pair = {
  r: "function(x) c(x$results$ICC, x$results$F, x$results$p, x$results[[7]], x$results[[8]])",
  js: ({ results: r }: { results: Any[] }) => ["ICC", "F", "pValue", "lower", "upper"].map((k) => r.map((v) => v[k])),
};
const IRR_ICC: Pair = { r: "function(x) c(x$value, x$Fvalue, x$df1, x$df2, x$p.value, x$lbound, x$ubound)", js: (r: Any) => [r.value, r.fValue, r.df1, r.df2, r.pValue, r.lbound, r.ubound] };
const BLAND: Pair = { r: "function(x) c(x$means, x$diffs, x$lines, x$CI.lines, x$critical.diff)", js: (r: Any) => [r.means, r.diffs, r.lowerLimit, r.meanDiff, r.upperLimit, r.lowerLimitConfInt, r.meanDiffConfInt, r.upperLimitConfInt, r.criticalDiff] };
const EQUIVALENCE: Pair = { r: "function(x) c(x$parameter, x$tost.p.value, x$tost.interval, x$estimate)", js: (r: Any) => [r.parameter, r.pValue, r.confInt, r.estimate] };
const FACTORS: Pair = { r: "function(x) c(x$uniquenesses, abs(t(x$loadings)))", js: (r: Any) => [r.uniquenesses, r.loadings.flat().map(Math.abs)] };
const DUNN: Pair = { r: "function(x) c(x$chi2, sort(x$Z), sort(x$P.adjusted))", js: (r: Any) => [r.chi2, [...r.zValue].sort((a, b) => a - b), [...r.pAdjusted].sort((a, b) => a - b)] };
const free = (args: unknown[]) => ({ made: { fit: { fn: "free1way", args } } });
const loose = { tolerance: 1e-6, absolute: 1e-8 };

// (three correlated groups of three)
const nine = Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (__, j) => (i === j ? 1 : (Math.floor(i / 3) === Math.floor(j / 3) ? 0.6 : 0.3) - 0.01 * ((i + j) % 4))));
const line = [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1.2, 1.9, 3.3, 3.8, 5.6, 5.9, 7.4, 7.7, 9.5, 9.8]];

export const testsCases: AreaCase[] = [
  c("ansariTest", "exact", [x, y], TEST),
  c("ansariTest", "less", [x, y, { alternative: "less", exact: false }], TEST),
  c("ansariTest", "interval", [x, y, { confInt: true, confLevel: 0.9 }], INTERVAL),
  c("ansariTest", "formula", ["m ~ two", ref("data"), { naAction: "omit", levels: { two: ["v", "u"] } }], TEST, framed),
  c("moodTest", "plain", [x, y], TEST),
  c("moodTest", "formula", ["m ~ two", ref("data"), { alternative: "greater", naAction: "omit", levels: { two: ["v", "u"] } }], TEST, framed),
  c("varTest", "plain", [x, y], INTERVAL),
  c("varTest", "options", [x, y, { ratio: 2, alternative: "less", confLevel: 0.9 }], INTERVAL),
  c("varTest", "formula", ["m ~ two", ref("data"), { naAction: "omit", levels: { two: ["v", "u"] } }], INTERVAL, framed),
  c("ksTest", "two", [x, y], TEST),
  c("ksTest", "asymptotic", [x, y, { exact: false, alternative: "greater" }], TEST),
  c("ksTest", "function", [x, (q: number) => 1 - Math.exp(-q / 2)], TEST, { codeArgs: [x, ref("function(q) 1 - exp(-q / 2)")] }),
  c("ksTest", "formula", ["m ~ two", ref("data"), { levels: { two: ["v", "u"] }, naAction: "omit" }], TEST, framed),
  c("bartlettTest", "samples", [[x, y, tied]], WITH_DF),
  c("bartlettTest", "formula", ["m ~ g", ref("data"), { naAction: "omit" }], WITH_DF, framed),
  c("flignerTest", "samples", [[whole(x), whole(y), whole(tied)]], WITH_DF),
  c("flignerTest", "labels", [data.n, labels], WITH_DF),
  c("flignerTest", "formula", ["n ~ g", ref("data"), { naAction: "omit" }], WITH_DF, framed),
  c("quadeTest", "matrix", [blocks], WITH_DF),
  c("quadeTest", "formula", ["v ~ w | b", ref("long"), { naAction: "omit" }], WITH_DF, { frames: { long } }),
  c("leveneTest", "median", [response, labels], LEVENE),
  c("leveneTest", "mean", [ref("data$m"), ref("data$g"), { center: "mean" }], LEVENE, framed),
  c("cochranQTest", "plain", [[[1, 1, 0], [1, 0, 0], [1, 1, 1], [0, 1, 0], [1, 1, 0]]], WITH_DF),
  c("gTest", "table", [[[10, 20], [30, 15]]], WITH_DF),
  c("gTest", "williams", [[[10, 20, 8], [30, 15, 9]], { correct: "williams" }], WITH_DF),
  c("gTest", "yates", [[[10, 20], [30, 15]], { correct: "yates" }], WITH_DF),
  c("gTest", "goodness", [[10, 20, 15], { p: [1, 2, 1], rescaleP: true }], WITH_DF),
  c("poissonTest", "one", [10, { T: 4, r: 2 }], INTERVAL),
  c("poissonTest", "two", [[11, 23], { T: [8, 9], alternative: "less", confLevel: 0.9 }], INTERVAL),
  c("poissonTest", "ratio", [[11, 23], { T: [8, 9], r: 2 }], { r: "function(x) c(x$p.value, x$conf.int, x$estimate)", js: (r: Any) => [r.pValue, r.confInt, r.estimate] }),
  c("propTest", "one", [15, 40, { p: 0.3, alternative: "greater" }], INTERVAL),
  c("propTest", "two", [[15, 25], [40, 45], { correct: false, confLevel: 0.9 }], INTERVAL),
  c("propTest", "default", [[15, 25], [40, 45]], INTERVAL),
  c("propTest", "three", [[15, 25, 9], [40, 45, 30]], { ...WITH_DF }),
  c("propTest", "matrix", [[[15, 25], [25, 20]]], INTERVAL),
  c("pairwisePropTest", "plain", [[10, 15, 25], [30, 30, 32]], MATRIX_P),
  c("pairwisePropTest", "options", [[10, 15, 25], [30, 30, 32], { pAdjustMethod: "bonferroni", correct: false }], MATRIX_P),
  c("pAdjust", "holm", [[0.01, 0.02, 0.03, 0.4]], SELF),
  c("pAdjust", "place", [[0.01, 0.02, 0.03, 0.4], "BY"], SELF),
  c("pAdjust", "options", [[0.01, 0.02, null, 0.4], { method: "hommel", n: 6 }], SELF),
  c("pearsonTest", "plain", [response], TEST),
  c("pearsonTest", "options", [response, { nClasses: 5, adjust: false }], TEST),
  c("pgrubbs", "plain", [[1.5, 2, 2.3], 10], SELF),
  c("pgrubbs", "type", [0.3, 10, 10], SELF),
  c("qgrubbs", "plain", [[0.9, 0.95], 10], SELF),
  c("qgrubbs", "type", [0.95, 10, 10], SELF, loose),
  c("zTest", "one", [x, { sigmaX: 1, mu: 1.5 }], INTERVAL),
  c("zTest", "two", [x, y, { sigmaX: 1, sigmaY: 0.8, alternative: "less", confLevel: 0.9 }], { ...TEST, r: "function(x) c(x$statistic, x$p.value, x$conf.int[2], x$estimate)", js: (r: Any) => [r.statistic, r.pValue, r.confInt[1], r.estimate] }),
  c("tamhaneT2Test", "labels", [response, labels, { welch: false, levels }], PMCMR, PMCMR_TOL),
  c("tamhaneT2Test", "samples", [[x, y, tied]], PMCMR, PMCMR_TOL),
  c("dscfAllPairsTest", "plain", [response, labels, { levels }], PMCMR, PMCMR_TOL),
  c("scheffeTest", "plain", [response, labels, { levels }], PMCMR, PMCMR_TOL),
  c("scheffePostHoc", "plain", [response, labels], { r: "function(x) c(x$g[, 1:4])", js: (r: Any) => [r.diff, r.lower, r.upper, r.pValue] }),
  c("scheffePostHoc", "contrasts", [response, labels, { contrasts: [[1, 1], [-1, 1], [0, -2]], confLevel: 0.9 }], { r: "function(x) c(x$g[, 1:4])", js: (r: Any) => [r.diff, r.lower, r.upper, r.pValue] }),
  c("scheffePostHoc", "p-only", [response, labels, { confLevel: null }], { r: "function(x) x$g[!is.na(x$g)]", js: (r: Any) => r.pValue }),
  c("glhtDunnett", "plain", [response, labels], { r: "function(x) c(x$test$coefficients, x$test$sigma, x$test$tstat, x$test$pvalues)", js: (r: Any) => [r.estimate, r.stdError, r.tValue, r.pValue] }, RANDOM),
  c("glhtDunnett", "options", [response, labels, { alternative: "greater", levels }], { r: "function(x) c(x$test$coefficients, x$test$sigma, x$test$tstat, x$test$pvalues)", js: (r: Any) => [r.estimate, r.stdError, r.tValue, r.pValue] }, RANDOM),
  c("dunnTest", "plain", [response, labels], DUNN),
  c("dunnTest", "options", [response, labels, { method: "holm", altp: true, levels }], { ...DUNN, r: "function(x) c(x$chi2, sort(x$Z), sort(x$altP.adjusted))" }),
  ...["bonferroni", "sidak", "hs", "hochberg", "bh", "by"].map((method) => c("dunnTest", method, [response, labels, { method }], DUNN)),
  c("kwManyOneDunnTest", "plain", [response, labels], PMCMR, RANDOM),
  c("kwManyOneDunnTest", "options", [response, labels, { alternative: "greater", pAdjustMethod: "holm", levels }], PMCMR, PMCMR_TOL),
  c("kwManyOneConoverTest", "plain", [response, labels], PMCMR, RANDOM),
  c("kwManyOneConoverTest", "options", [response, labels, { alternative: "less", pAdjustMethod: "BH", levels }], PMCMR, PMCMR_TOL),
  c("manyOneUTest", "plain", [response, labels], PMCMR, RANDOM),
  c("manyOneUTest", "options", [response, labels, { alternative: "greater", pAdjustMethod: "bonferroni", levels }], PMCMR, PMCMR_TOL),
  c("williamsTest", "plain", [response, labels], { r: "function(x) c(x$statistic, x$crit.value)", js: (r: Any) => [r.statistic, r.critValue] }, { tolerance: 1e-6 }),
  c("williamsTest", "less", [response.map((v) => -v), labels, { alternative: "less", levels: { g: ["a", "b", "c"] } }], { r: "function(x) c(x$statistic, x$crit.value)", js: (r: Any) => [r.statistic, r.critValue] }, { tolerance: 1e-6 }),
  c("shirleyWilliamsTest", "greater", [response, labels, { alternative: "greater", method: "look-up", levels: { g: ["a", "b", "c"] } }], { r: "function(x) c(x$statistic, x$crit.value)", js: (r: Any) => [r.statistic, r.critValue] }, { tolerance: 1e-6 }),
  c("frdAllPairsNemenyiTest", "matrix", [blocks], PMCMR, PMCMR_TOL),
  c("frdAllPairsNemenyiTest", "long", [ref("long$v"), ref("long$w"), ref("long$b")], PMCMR, { ...PMCMR_TOL, frames: { long } }),
  c("frdAllPairsConoverTest", "matrix", [blocks, { pAdjustMethod: "holm" }], PMCMR, PMCMR_TOL),
  c("frdAllPairsConoverTest", "long", [long.v, long.w, long.b, { levels: { groups: ["w2", "w1", "w3"] } }], PMCMR, PMCMR_TOL),
  c("frdManyOneNemenyiTest", "matrix", [blocks, { alternative: "greater" }], PMCMR, RANDOM),
  c("frdManyOneNemenyiTest", "long", [long.v, long.w, long.b, { levels: { groups: ["w2", "w1", "w3"] } }], PMCMR, RANDOM),
  c("free1way", "plain", [ref("data$y"), ref("data$g")], FREE, { ...framed, ...loose }),
  c("free1way", "options", [response, data.two, { link: "probit", weights: data.w, blocks: data.b, levels: { groups: ["v", "u"] } }], FREE, loose),
  c("free1way", "event", [response, data.b, { event: data.e, link: "cloglog" }], FREE, loose),
  c("free1way", "exact", [tied.concat(x), tied.map(() => "a").concat(x.map(() => "b")).map((g, i) => (i % 3 === 0 ? "b" : g)), { exact: true }], FREE, loose),
  c("free1way", "mu", [response, data.b, { mu: 0.5, nbins: 4 }], FREE, loose),
  c("free1way", "jeffreys", [response, data.b, { MPL_Jeffreys: true, nbins: 2, B: 0 }], FREE, { tolerance: 1e-4, absolute: 1e-5 }),
  c("free1waySummary", "plain", [ref("fit")], { r: "function(x) c(coef(x))", js: (r: Any) => ["estimate", "se", "z", "pValue"].map((k) => r.coefficients.map((v: Any) => v[k])) }, { ...free([response, data.b]), ...loose }),
  c("free1waySummary", "wald", [ref("fit"), { test: "Wald" }], { r: "function(x) c(x$statistic, x$p.value)", js: (r: Any) => [r.test.statistic, r.test.pValue] }, { ...free([response, data.b]), ...loose }),
  c("free1waySummary", "permutation", [ref("fit"), { test: "Permutation", alternative: "greater" }], { r: "function(x) x$p.value", js: (r: Any) => r.test.pValue }, { ...free([x.concat(y), x.map(() => "a").concat(y.map(() => "b"))]), ...loose }),
  c("free1wayConfint", "wald", [ref("fit"), { test: "Wald", level: 0.9 }], { r: "function(x) c(t(x))", js: (r: unknown) => r }, { ...free([response, data.b]), ...loose }),
  c("free1wayConfint", "auc", [ref("fit"), { test: "LRT", what: "AUC" }], { r: "function(x) c(t(x))", js: (r: unknown) => r }, { ...free([x.concat(y), x.map(() => "a").concat(y.map(() => "b"))]), tolerance: 1e-4 }),
  c("mauchlyTest", "plain", [ratings.map((r) => r.slice(0, 3))], TEST),
  c("mauchlyTest", "group", [six.map((r) => r.slice(0, 3)), { group: six.map((_, i) => (i % 2 ? "a" : "b")), X: "~ 1" }], TEST),
  c("mauchlyTest", "idata", [six.map((r) => r.slice(0, 3)), { idata: { t: ["p", "q", "r"] }, M: "~ t", X: "~ 1" }], TEST),
  c("cronbachAlpha", "plain", [ratings], { r: "function(x) unlist(x$total[1:4])", js: (r: Any) => [r.rawAlpha, r.stdAlpha, r.G6, r.averageR] }),
  c("ICC", "anova", [ratings, { lmer: false }], ICCS),
  c("ICC", "lmer", [ratings, { confLevel: 0.9 }], ICCS, { tolerance: 3e-3, absolute: 1e-4 }),
  c("ICC", "alpha", [ratings, { alpha: 0.1, lmer: false }], ICCS),
  c("icc", "oneway", [ratings], IRR_ICC),
  c("icc", "options", [ratings, { model: "twoway", type: "agreement", unit: "average", r0: 0.1, confLevel: 0.9 }], IRR_ICC),
  c("kendallW", "plain", [ratings], { r: "function(x) c(x$value, x$statistic, x$p.value)", js: (r: Any) => [r.value, r.statistic, r.pValue] }),
  c("kendallW", "correct", [ratings, { correct: true }], { r: "function(x) c(x$value, x$statistic, x$p.value)", js: (r: Any) => [r.value, r.statistic, r.pValue] }),
  c("omega", "three", [null, { nfactors: 3, covmat: nine }], { r: "function(x) c(x$omega_h, x$omega.lim, x$alpha, x$omega.tot, x$G6)", js: (r: Any) => [r.omegaH, r.omegaLim, r.alpha, r.omegaTot, r.G6] }, { tolerance: 1e-5 }),
  c("omega", "covmat", [null, { covmat: [[1, 0.5, 0.4, 0.3], [0.5, 1, 0.45, 0.35], [0.4, 0.45, 1, 0.3], [0.3, 0.35, 0.3, 1]], nfactors: 1 }], { r: "function(x) c(x$omega_h, x$alpha, x$omega.tot, x$G6)", js: (r: Any) => [r.omegaH, r.alpha, r.omegaTot, r.G6] }, { tolerance: 1e-5 }),
  c("factanal", "varimax", [six, 2], FACTORS, { tolerance: 1e-4, absolute: 1e-5 }),
  c("factanal", "promax", [six, 2, { rotation: "promax", control: { lower: 0.01, start: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5] } }], FACTORS, { tolerance: 1e-4, absolute: 1e-5 }),
  c("factanal", "scores", [six, 2, { rotation: "none", scores: "Bartlett" }], { r: "function(x) c(x$uniquenesses, abs(t(x$scores)))", js: (r: Any) => [r.uniquenesses, r.scores.flat().map(Math.abs)] }, { tolerance: 1e-3, absolute: 1e-4 }),
  c("factanal", "covmat", [null, 1, { covmat: [[1, 0.5, 0.4, 0.3], [0.5, 1, 0.45, 0.35], [0.4, 0.45, 1, 0.3], [0.3, 0.35, 0.3, 1]], nObs: 50 }], { r: "function(x) c(x$uniquenesses, x$STATISTIC, x$PVAL)", js: (r: Any) => [r.uniquenesses, r.statistic, r.pValue] }, { tolerance: 1e-4 }),
  c("polyserial", "two-step", [response, response.map((_, i) => 1 + (i * 7 % 15 > 4 ? 1 : 0) + (i > 9 ? 1 : 0))], { r: "function(x) x", js: (r: Any) => r.rho }),
  c("polyserial", "ml", [response, response.map((_, i) => 1 + (i * 7 % 15 > 4 ? 1 : 0) + (i > 9 ? 1 : 0)), { ML: true, stdErr: true }], { r: "function(x) c(x$rho, x$chisq)", js: (r: Any) => [r.rho, r.chisq] }, { tolerance: 3e-3 }),
  c("blandAltman", "plain", [x, y], BLAND),
  c("blandAltman", "options", [x, y, { two: 2, mode: 2, confLevel: 0.9, ciMethod: "package" }], BLAND),
  ...["PaBa", "LinReg", "WLinReg", "Deming"].map((methodReg) => c("mcreg", methodReg, [x, y, { methodReg, methodCi: "analytical" }], MCR, loose)),
  c("mcreg", "default", [x, y], MCR, loose),
  c("mcreg", "jackknife", [x, y, { methodReg: "Deming", methodCi: "jackknife", errorRatio: 2, confLevel: 0.9 }], MCR, loose),
  c("mcreg", "wdeming", [x, y, { methodReg: "WDeming", iterMax: 60, threshold: 1e-9 }], MCR, loose),
  c("mcreg", "bootstrap", [x, [...y.slice(0, 9), null], { methodReg: "PaBa", methodCi: "bootstrap", methodBootstrapCi: "quantile", nsamples: 99, rngSeed: 3, naRm: true, slopeMeasure: "tangent" }], MCR, loose),
  c("mcreg", "nested", [x, y, { methodReg: "LinReg", methodCi: "nestedbootstrap", methodBootstrapCi: "tBoot", nsamples: 50, nnested: 10, rngSeed: 5 }], MCR, loose),
  c("mcreg", "large", [x, y, { methodReg: "PaBaLarge", nBins: 1e5 }], MCR, { tolerance: 1e-4, absolute: 1e-5 }),
  c("mcreg", "equivariant", [line[0], line[1], { methodReg: "PBequi", methodCi: "analytical" }], MCR, loose),
  c("mcreg", "theil-sen", [x, y, { methodReg: "TS", methodCi: "analytical" }], MCR, loose),
  c("tost", "plain", [x, y], EQUIVALENCE),
  c("tost", "options", [x, y, { epsilon: 0.7, paired: true, confLevel: 0.9 }], EQUIVALENCE),
  c("tost", "pooled", [x, y, { varEqual: true, alpha: 0.1 }], EQUIVALENCE),
  c("tTOST", "plain", [x, y, { eqb: 1 }], TOST, { tolerance: 1e-6 }),
  c("tTOST", "one", [x, undefined, { lowEqbound: 0.5, highEqbound: 2.5, hypothesis: "MET", alpha: 0.1 }], TOST, { tolerance: 1e-6 }),
  c("tTOST", "pooled", [x, y, { eqb: [-0.5, 0.8], varEqual: true, biasCorrection: false, eqboundType: "SMD", smdCi: "goulet", mu: 0 }], TOST, { tolerance: 1e-6 }),
  c("tTOST", "paired", [x, y, { eqb: 1, paired: true, rmCorrection: true, smdCi: "t" }], TOST, { tolerance: 1e-6 }),
  c("tTOST", "glass", [x, y, { eqb: 1, glass: "glass1", smdCi: "z" }], TOST, { tolerance: 1e-6 }),
  c("tsumTOST", "two", [{ m1: 1.8, sd1: 0.7, n1: 12, m2: 1.4, sd2: 0.9, n2: 15 }, { eqb: 0.8 }], TOST, { tolerance: 1e-6 }),
  c("tsumTOST", "one", [{ m1: 1.8, sd1: 0.7, n1: 12 }, { lowEqbound: 1, highEqbound: 2, hypothesis: "MET", alpha: 0.1, biasCorrection: false, smdCi: "goulet" }], TOST, { tolerance: 1e-6 }),
  c("tsumTOST", "paired", [{ m1: 1.8, sd1: 0.7, n1: 12, m2: 1.4, sd2: 0.9, n2: 12, r12: 0.4 }, { eqb: 0.5, paired: true, rmCorrection: true, eqboundType: "SMD", mu: 0 }], TOST, { tolerance: 1e-6 }),
  c("tsumTOST", "glass", [{ m1: 1.8, sd1: 0.7, n1: 12, m2: 1.4, sd2: 0.9, n2: 15 }, { eqb: 0.8, varEqual: true, glass: "glass2", smdCi: "t" }], TOST, { tolerance: 1e-6 }),
  c("logTOST", "plain", [x, y], LOG_TOST),
  c("logTOST", "options", [x, y, { eqb: [0.7, 1.6], hypothesis: "MET", paired: true, alpha: 0.1, null: 1 }], LOG_TOST),
  c("logTOST", "pooled", [x, y, { varEqual: true }], LOG_TOST),
  c("wilcoxTOST", "plain", [x, y, { eqb: 1 }], WILCOX_TOST, { tolerance: 3e-3, absolute: 2e-4 }),
  c("wilcoxTOST", "options", [x, y, { lowEqbound: -0.5, highEqbound: 0.8, hypothesis: "MET", ses: "cstat", alpha: 0.1, mu: 0 }], WILCOX_TOST, { tolerance: 3e-3, absolute: 2e-4 }),
  c("wilcoxTOST", "odds", [x, y, { eqb: 1, ses: "odds" }], WILCOX_TOST, { tolerance: 3e-3, absolute: 2e-4 }),
  c("wilcoxTOST", "paired", [x, y, { eqb: 1, paired: true, ses: "rb" }], WILCOX_TESTS, { tolerance: 3e-3, absolute: 2e-4 }),
];
