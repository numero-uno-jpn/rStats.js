// The cases of causal inference (src/rcode/causal.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const n = 48;
const seq = Array.from({ length: n }, (_, i) => i);
const x1 = seq.map((i) => Math.round(100 * Math.sin(i * 1.3)) / 100);
const x2 = seq.map((i) => (i % 3 === 0 ? 1 : 0));
const g = seq.map((i) => ["a", "b", "c"][(i * i + (i >> 2)) % 3]!);
const tr = seq.map((i) => (((i * 7) % 11) / 11 + x1[i]! * 0.3 > 0.45 ? 1 : 0));
const lab = tr.map((v) => (v ? "new" : "old"));
const y = seq.map((i) => Math.round(100 * (1 + 0.6 * tr[i]! + 0.8 * x1[i]! + Math.cos(i * i))) / 100);
const yb = seq.map((i) => ((i * 5) % 7 < 3 + tr[i]! ? 1 : 0));
const time = seq.map((i) => Math.round(100 * (2 + ((i * 17) % n) * 0.3) + i) / 100);
const status = seq.map((i) => (i % 5 === 0 ? 0 : 1));
const m = seq.map((i) => Math.round(100 * (0.5 * tr[i]! + 0.3 * x1[i]! + Math.sin(i * i + 1))) / 100);
const w = seq.map((i) => 1 + (i % 4) / 3);
const covs = { x1, x2, g };
const d: Columns = { tr, x1, x2, y, yb, m };
const score = x1.map((v, i) => v + i / 1e4);

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
const near = { tolerance: 1e-6, absolute: 1e-7 };
const W: Pair = { r: "function(x) c(x$weights, x$ps)", js: (r) => [r.weights, r.ps ?? []] };
const FIT: Pair = { r: "function(x) c(coef(x), t(vcov(x)))", js: (r) => [r.coefficients, r.vcov] };
const BAL: Pair = { r: "function(x) with(x$Balance, c(Diff.Un, V.Ratio.Un, if (exists(\"Diff.Adj\")) c(Diff.Adj, V.Ratio.Adj)))", js: (r) => [r.diffUn, r.vRatioUn, r.diffAdj, r.vRatioAdj].map((v: Any) => (v ?? []).map((u: Any) => u ?? NaN)) };
const RAW: Pair = { r: "function(x) with(x$Balance, c(Diff.Un, V.Ratio.Un))", js: (r) => [r.diffUn, r.vRatioUn].map((v: Any) => v.map((u: Any) => u ?? NaN)) };
const PAIRS: Pair = { r: "function(x) c(x$index.treated, x$index.control, x$weights)", js: (r) => [r.indexTreated, r.indexControl, r.weights] };
const VALUE: Pair = { r: "function(x) c(x)", js: (r) => r };
const MED: Pair = { r: "function(x) c(x$d0, x$d0.ci, x$d0.p, x$z1, x$z1.ci, x$tau.coef, x$n0)", js: (r) => [r.d0.estimate, r.d0.ci, r.d0.p, r.z1.estimate, r.z1.ci, (r.tau ?? r.total).estimate, (r.n0 ?? r.prop0).estimate] };
const SS: Pair = { r: "function(x) c(x$slopes[[1]], x$slopes[[\"Est.\"]], x$slopes[[\"S.E.\"]], x$slopes[[4]], x$slopes[[5]], x$slopes[[\"p\"]])", js: (r) => [r.values, r.estimate, r.se, r.lower, r.upper, r.p] };
const weighted = (options: Record<string, unknown> = {}): Partial<AreaCase> => ({ made: { fit: { fn: "weightit", args: [tr, covs, options] } }, ...near });
const models = (family: Record<string, unknown> = {}, more: Partial<AreaCase> = {}): Partial<AreaCase> => ({
  frames: { d }, made: { fm: { fn: "lm", args: ["m ~ tr + x1", ref("d")] }, fy: Object.keys(family).length ? { fn: "glm", args: ["yb ~ tr + m + x1", ref("d"), family] } : { fn: "lm", args: ["y ~ tr + m + x1", ref("d")] } }, seed: 7, tolerance: 1e-7, absolute: 1e-9, ...more,
});
const slopes = { frames: { d }, made: { fit: { fn: "lm", args: ["y ~ m * x1 + x2", ref("d")] } }, ...near };

export const causalCases: AreaCase[] = [
  c("weightit", "plain", [tr, covs], W, near),
  c("weightit", "levels", [lab, covs, { levels: { tr: ["old", "new"] }, method: "ps", estimand: "ATT", link: "probit" }], W, near),
  c("weightit", "stabilized", [tr, { x1, tr: x2 }, { method: "glm", stabilize: true, link: "cloglog" }], W, near),
  c("weightit", "overlap", [tr, covs, { estimand: "ATO", link: "cauchit" }], W, near),
  c("weightit", "ebal", [tr, covs, { method: "ebal", estimand: "ATC" }], { r: "function(x) x$weights", js: (r) => r.weights }, { tolerance: 1e-4, absolute: 1e-4 }),
  c("weightit", "ipt", [tr, covs, { method: "ipt" }], { r: "function(x) x$weights", js: (r) => r.weights }, { tolerance: 1e-4, absolute: 1e-4 }),
  c("weightit", "cbps", [tr, covs, { method: "cbps" }], { r: "function(x) x$weights", js: (r) => r.weights }, { tolerance: 1e-4, absolute: 1e-4 }),
  c("weightSummary", "plain", [ref("fit")], { r: "function(x) c(x$coef.of.var, x$scaled.mad, x$negative.entropy)", js: (r) => ["coefOfVar", "scaledMad", "negativeEntropy"].flatMap((k) => [r.treated[k], r.control[k]]) }, weighted()),
  c("trimWeights", "fit", [ref("fit"), { at: 0.9, lower: true }], { r: "function(x) x$weights", js: (r) => r.weights }, weighted()),
  c("trimWeights", "vector", [w, { at: 3 }], VALUE),
  c("trimWeights", "treat", [w, { at: 0.8, treat: lab, levels: { treat: ["old", "new"] } }], VALUE),
  c("lmWeightit", "plain", [tr, y, { weightit: ref("fit") }], FIT, weighted()),
  c("lmWeightit", "options", [seq.map((i) => [tr[i]!, x1[i]!]), y, { weightit: ref("fit"), vcov: "HC0", confLevel: 0.9, naAction: "fail" }], FIT, weighted()),
  c("glmWeightit", "binomial", [tr, yb.map((v) => (v ? "yes" : "no")), { weightit: ref("fit"), family: "binomial", levels: { y: ["no", "yes"] } }], FIT, weighted()),
  c("glmWeightit", "quasipoisson", [tr, y.map((v) => Math.abs(v)), { weightit: ref("fit"), family: "quasipoisson", vcov: "asympt", confLevel: 0.9, naAction: "omit" }], FIT, weighted()),
  c("coxphWeightit", "plain", [time, status, tr, { weightit: ref("fit"), vcov: "HC0" }], FIT, weighted()),
  c("coxphWeightit", "options", [time, status.map((v) => (v ? "dead" : "alive")), tr, { weightit: ref("fit"), levels: { status: ["alive", "dead"] }, ties: "breslow", confLevel: 0.9 }], FIT, { ...weighted(), tolerance: 0.05 }),
  c("coxphWeightit", "ties", [time.map(Math.round), status, tr, { weightit: ref("fit"), vcov: "HC0", ties: "breslow", naAction: "fail" }], FIT, weighted()),
  c("match", "plain", [tr, score], PAIRS, { seed: 2 }),
  c("match", "options", [lab, score, { levels: { tr: ["old", "new"] }, estimand: "ATC", M: 2, caliper: 0.5 }], PAIRS, { seed: 2 }),
  c("match", "ate", [tr, score, { estimand: "ATE" }], PAIRS, { seed: 2 }),
  c("matchWeights", "plain", [ref("fit")], VALUE, { made: { fit: { fn: "match", args: [tr, score] } }, seed: 2 }),
  c("balTab", "raw", [tr, covs], RAW),
  c("balTab", "weights", [lab, covs, { weights: w, estimand: "ATT", binary: "std", levels: { tr: ["old", "new"], g: ["c", "a", "b"] } }], BAL),
  c("balTab", "weightit", [tr, covs, { weightit: ref("fit") }], BAL, weighted({ estimand: "ATT" })),
  c("balTab", "weightit-ebal", [tr, covs, { weightit: ref("fit") }], BAL, { ...weighted({ method: "ebal" }), tolerance: 1e-4, absolute: 1e-5 }),
  c("balTab", "match", [tr, { x1, x2 }, { match: ref("fit") }], BAL, { made: { fit: { fn: "match", args: [tr, score] } }, seed: 2 }),
  c("tableOneSmd", "plain", [x1, lab], VALUE),
  c("tableOneSmd", "factor", [g, tr, { factor: true, levels: { group: [1, 0] } }], VALUE),
  c("mediate", "plain", [ref("fm"), ref("fy"), ref("d"), { treat: "tr", mediator: "m", sims: 60 }], MED, models()),
  c("mediate", "options", [ref("fm"), ref("fy"), ref("d"), { treat: "tr", mediator: "m", sims: 60, treatValue: 1, controlValue: 0, covariates: { x1: 0.5 }, confLevel: 0.9, robustSE: true }], MED, models()),
  c("mediate", "bootstrap", [ref("fm"), ref("fy"), ref("d"), { treat: "tr", mediator: "m", sims: 60, boot: true, bootCiType: "bca" }], MED, models()),
  c("mediate", "binomial", [ref("fm"), ref("fy"), ref("d"), { treat: "tr", mediator: "m", sims: 60 }], MED, models({ family: "binomial", link: "probit" })),
  c("simSlopes", "plain", [ref("fit"), ref("d"), { pred: "m", modx: "x1" }], SS, slopes),
  c("simSlopes", "options", [ref("fit"), ref("d"), { pred: "m", modx: "x1", modxValues: [-0.5, 0, 0.5], johnsonNeyman: false, jnAlpha: 0.1, ciWidth: 0.9, robust: "HC3" }], SS, slopes),
  c("johnsonNeyman", "plain", [ref("fit"), ref("d"), { pred: "m", modx: "x1", alpha: 0.2 }], { r: "function(x) c(x$bounds)", js: (r) => r.bounds }, slopes),
];
