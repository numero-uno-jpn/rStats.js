// The cases of the ROC curves (src/rcode/roc.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const y = Array.from({ length: 40 }, (_, i) => (i % 5 < 2 ? 1 : 0));
const a = y.map((v, i) => Math.round((v * 1.2 + 1.6 * Math.sin(i * 2.71 + 1)) * 100) / 100);
const b = y.map((v, i) => Math.round((v * 0.7 + 1.4 * Math.cos(i * 1.93 + 2)) * 100) / 100);
const data: Columns = { y, a, b, s: y.map((v) => (v ? "sick" : "well")), m: a.map((v, i) => (i === 7 ? null : v)) };
const three = y.map((_, i) => ["p", "q", "r"][i % 3]!);
const c3 = three.map((v, i) => Math.round(({ p: 0, q: 0.8, r: 1.9 }[v]! + Math.sin(i * 1.31)) * 100) / 100);

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, id: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...pair, ...more });
const curve = { frames: { data }, made: { r1: { fn: "roc", args: [ref("data$y"), ref("data$a")] } } };
const curves = { frames: { data }, made: { ...curve.made, r2: { fn: "roc", args: [ref("data$y"), ref("data$b")] } } };
const r1 = ref("r1");
const r2 = ref("r2");
const separate = { made: { r1: { fn: "roc", args: [{ controls: a.slice(0, 20), cases: a.slice(20).map((v) => v + 1) }] }, r2: { fn: "roc", args: [{ controls: b.slice(0, 20), cases: b.slice(20).map((v) => v + 1) }] } } };

const finite = (v: number[]): number[] => v.map((u) => (Number.isFinite(u) ? u : 0));
const ROC: Pair = { r: "function(x) c(ifelse(is.finite(x$thresholds), x$thresholds, 0), x$sensitivities, x$specificities, x$auc)", js: (r) => [finite(r.thresholds), r.sensitivities, r.specificities, r.auc] };
const NUMBER: Pair = { r: "function(x) as.numeric(x)", js: (r) => r };
const AREA: Pair = { ...NUMBER, js: (r) => r.auc };
const VALUE: Pair = { ...NUMBER, js: (r) => r.value };
const AUC_CI: Pair = { r: "function(x) as.numeric(x)[c(1, 3)]", js: (r) => r.confInt };
const TEST: Pair = { r: "function(x) c(x$statistic, x$p.value, x$estimate)", js: (r) => [r.statistic, r.pValue, r.estimate] };
const DELONG: Pair = { r: "function(x) c(x$statistic, x$p.value, x$conf.int, x$estimate)", js: (r) => [r.statistic, r.pValue, r.confInt, r.estimate] };
const CI: Pair = { r: "function(x) c(t(as.matrix(x)))", js: (r) => r.ci };
const COORDS: Pair = {
  r: "function(x) { v <- unlist(x[c('threshold', 'sensitivity', 'specificity', 'accuracy', 'tn', 'tp', 'fn', 'fp', 'fpr', 'youden', 'closest.topleft')]); ifelse(is.finite(v), v, 0) }",
  js: (r) => finite(["threshold", "sensitivity", "specificity", "accuracy", "tn", "tp", "fn", "fp", "fpr", "youden", "closestTopleft"].flatMap((k) => r[k])),
};
const POWER: Pair = { r: "function(x) c(x$ncases, x$ncontrols, x$sig.level, x$power)", js: (r) => [r.ncases, r.ncontrols, r.sigLevel, r.power] };
const SMOOTH: Pair = { r: "function(x) c(x$auc, x$sensitivities, x$specificities)", js: (r) => [r.auc, r.sensitivities, r.specificities] };
const seeded = { seed: 11 };
const root = { tolerance: 1e-3 };

export const rocCases: AreaCase[] = [
  c("roc", "plain", [ref("data$y"), ref("data$a")], ROC, { frames: { data } }),
  c("roc", "options", [data.s, data.m, { levels: ["well", "sick"], direction: "<", naRm: true }], ROC),
  // (R sorts "a" before "B", rStats.js by code point)
  c("roc", "mixed-case", [data.s!.map((s) => (s === "sick" ? "B" : "a")), data.m, { direction: "<", naRm: true }], ROC),
  c("roc", "formula-mixed-case", ["g ~ m", { g: data.s!.map((s) => (s === "sick" ? "B" : "a")), m: data.m! }, { direction: ">" }], ROC),
  c("roc", "formula", ["s ~ m", ref("data"), { levels: ["sick", "well"] }], ROC, { frames: { data } }),
  c("roc", "samples", [{ controls: a.slice(0, 20), cases: b.slice(0, 15) }, { direction: ">" }], ROC),
  c("auc", "plain", [r1], AREA, curve),
  c("auc", "partial", [r1, { partialAuc: [1, 0.7], focus: "sensitivity", correct: true }], AREA, curve),
  c("ciAuc", "plain", [r1], AUC_CI, curve),
  c("ciAuc", "bootstrap", [r1, { method: "bootstrap", bootN: 100, bootStratified: false, confLevel: 0.9 }], AUC_CI, { ...curve, ...seeded }),
  c("ciAuc", "partial", [r1, { partialAuc: [1, 0.6], focus: "specificity", correct: true, bootN: 100 }], AUC_CI, { ...curve, ...seeded }),
  c("varRoc", "plain", [r1], VALUE, curve),
  c("varRoc", "bootstrap", [r1, { method: "bootstrap", bootN: 100, bootStratified: true }], VALUE, { ...curve, ...seeded }),
  c("varRoc", "partial", [r1, { partialAuc: [1, 0.6], focus: "sensitivity", correct: true, bootN: 100 }], VALUE, { ...curve, ...seeded }),
  c("covRoc", "plain", [r1, r2], VALUE, curves),
  c("covRoc", "bootstrap", [r1, r2, { method: "bootstrap", bootN: 100, bootStratified: false }], VALUE, { ...curves, ...seeded }),
  c("covRoc", "partial", [r1, r2, { partialAuc: [1, 0.6], focus: "specificity", correct: true, bootN: 100 }], VALUE, { ...curves, ...seeded }),
  c("ciSe", "points", [r1, [0.25, 0.5, 0.9], { bootN: 100, bootStratified: false, confLevel: 0.9 }], CI, { ...curve, ...seeded }),
  c("ciSp", "points", [r1, [0.25, 0.5, 0.9], { bootN: 100, bootStratified: true, confLevel: 0.9 }], CI, { ...curve, ...seeded }),
  c("ciSe", "stratified", [r1, 0.5, { bootN: 100, bootStratified: true }], CI, { ...curve, ...seeded }),
  c("ciSp", "loose", [r1, 0.5, { bootN: 100, bootStratified: false }], CI, { ...curve, ...seeded }),
  c("ciThresholds", "points", [r1, [0, 0.5], { bootN: 100, confLevel: 0.9, bootStratified: false }], { r: "function(x) c(t(x$sensitivity), t(x$specificity))", js: (r) => [r.sensitivity, r.specificity] }, { ...curve, ...seeded }),
  c("ciThresholds", "best", [r1, "best", { bootN: 100, bestMethod: "closest.topleft", bestWeights: [1, 0.4], bootStratified: true }], { r: "function(x) c(t(x$sensitivity), t(x$specificity))", js: (r) => [r.sensitivity, r.specificity] }, { ...curve, ...seeded }),
  c("ciCoords", "points", [r1, [0, 0.5], { bootN: 100, ret: ["specificity", "sensitivity", "accuracy"], input: "threshold", confLevel: 0.9, bootStratified: false }], { r: "function(x) unlist(lapply(x, function(m) t(m)))", js: (r) => r.ret.map((k: string) => r.ci[k]) }, { ...curve, ...seeded }),
  // (0.37: with 0.4 some bootstrap samples have tied thresholds, which pROC splits by rounding and rStats.js keeps since 1.52.2)
  c("ciCoords", "best", [r1, "best", { bootN: 100, bestMethod: "topleft", bestWeights: [1, 0.37], bestPolicy: "random", bootStratified: true }], { r: "function(x) unlist(lapply(x, function(m) t(m)))", js: (r) => r.ret.map((k: string) => r.ci[k]) }, { ...curve, ...seeded }),
  c("coords", "all", [r1], COORDS, curve),
  c("coords", "points", [r1, [0, 0.5], { input: "threshold" }], COORDS, curve),
  c("coords", "sensitivity", [r1, 0.75, { input: "sensitivity" }], COORDS, curve),
  c("coords", "best", [r1, "best", { bestMethod: "closest.topleft", bestWeights: [2, 0.3] }], COORDS, curve),
  c("rocTest", "delong", [r1, r2, { alternative: "greater", confLevel: 0.9 }], TEST, curves),
  c("rocTest", "scores", [ref("data$y"), ref("data$a"), ref("data$b"), { method: "delong", paired: true, levels: [0, 1], direction: "<" }], DELONG, { frames: { data } }),
  c("rocTest", "separate", [r1, r2, { paired: false }], TEST, separate),
  c("rocTest", "bootstrap", [r1, r2, { method: "bootstrap", bootN: 100, bootStratified: false }], TEST, { ...curves, ...seeded }),
  c("rocTest", "partial", [r1, r2, { partialAuc: [1, 0.6], focus: "sensitivity", correct: true, bootN: 100, bootStratified: true }], TEST, { ...curves, ...seeded }),
  c("rocTest", "scores-partial", [data.y, a, b, { partialAuc: [1, 0.6], bootN: 100 }], TEST, seeded),
  c("rocTest", "specificity", [r1, r2, { method: "specificity", specificity: 0.8, bootN: 100 }], { r: "function(x) c(x$statistic, x$p.value)", js: (r) => [r.statistic, r.pValue] }, { ...curves, ...seeded }),
  c("rocTest", "sensitivity", [r1, r2, { method: "sensitivity", sensitivity: 0.8, bootN: 100 }], { r: "function(x) c(x$statistic, x$p.value)", js: (r) => [r.statistic, r.pValue] }, { ...curves, ...seeded }),
  c("smoothRoc", "binormal", [r1, { method: "binormal", n: 50 }], SMOOTH, { ...curve, tolerance: 1e-6, absolute: 1e-9 }),
  c("smoothRoc", "density", [r1, { method: "density", bw: "nrd", adjust: 1.5, kernel: "epanechnikov", n: 50 }], SMOOTH, { ...curve, tolerance: 1e-6, absolute: 1e-9 }),
  c("smoothRoc", "bw", [r1, { method: "density", bw: 0.5, n: 50 }], SMOOTH, { ...curve, tolerance: 1e-6, absolute: 1e-9 }),
  c("smoothRoc", "normal", [r1, { method: "fitdistr", density: "normal", n: 50 }], SMOOTH, { ...curve, tolerance: 1e-6, absolute: 1e-9 }),
  c("smoothRoc", "fitted", [r1, { method: "fitdistr", densityControls: "normal", densityCases: "logistic", n: 50 }], SMOOTH, { ...curve, tolerance: 1e-3, absolute: 1e-3 }),
  c("multiclassRoc", "plain", [three, c3], { r: "function(x) as.numeric(x$auc)", js: (r) => r.auc }),
  c("multiclassRoc", "options", [three, c3, { levels: ["r", "p", "q"], direction: ">" }], { r: "function(x) as.numeric(x$auc)", js: (r) => r.auc }),
  c("multiclassRoc", "scores", [three, { p: c3.map((v) => -v), q: c3.map((v) => -Math.abs(v - 0.8)), r: c3 }], { r: "function(x) as.numeric(x$auc)", js: (r) => r.auc }),
  c("powerRocTest", "auc", [{ auc: 0.8, ncases: 20, ncontrols: 30, sigLevel: 0.1, alternative: "one.sided" }], POWER, root),
  c("powerRocTest", "size", [{ auc: 0.7, power: 0.9, kappa: 2 }], POWER, root),
  c("powerRocTest", "level", [{ auc: 0.7, power: 0.9, ncases: 40, ncontrols: 40, sigLevel: null }], POWER, root),
  c("powerRocTest", "curve", [r1, { power: 0.9 }], POWER, { ...curve, ...root }),
  c("powerRocTest", "curves", [r1, r2], POWER, { ...curves, ...root }),
  c("powerRocTest", "curves-size", [r1, r2, { power: 0.9, method: "delong" }], POWER, { ...curves, ...root }),
  c("powerRocTest", "parameters", [{ A1: 2.6, B1: 1, A2: 1.9, B2: 1, rn: 0.6, ra: 0.6, delta: 0.037 }, { power: 0.8, sigLevel: 0.05 }], POWER, root),
];
