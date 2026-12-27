// The cases of the other meta-analyses (src/rcode/metaMore.ts).
//
// Written for rStats.js.

import { metagen } from "../../../src/meta/metagen.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const k = 16;
const seq = Array.from({ length: k }, (_, i) => i);
const study = seq.map((i) => `s${String(Math.floor(i / 2) + 1)}`);
const yi = seq.map((i) => Math.round(1000 * (0.4 + 0.35 * Math.sin(i * 2.1) + 0.3 * Math.cos(Math.floor(i / 2) * 1.7))) / 1000);
const vi = seq.map((i) => Math.round(1000 * (0.03 + 0.02 * ((i * 5) % 7) / 7)) / 1000);
const data: Columns = {
  yi, vi, study, id: seq.map((i) => i + 1), arm: seq.map((i) => (i % 2 ? "b" : "a")), time: seq.map((i) => 1 + ((i * 3) % 4)), x: seq.map((i) => Math.round(100 * Math.sin(i)) / 100),
  lon: seq.map((i) => i % 5), lat: seq.map((i) => (i * 3) % 7), all: seq.map(() => "one"),
};
const events = { ai: [4, 6, 3, 62, 33, 18, 8, 5], bi: [119, 300, 228, 1300, 500, 160, 254, 250], ci: [11, 29, 11, 248, 47, 37, 10, 8], di: [128, 274, 209, 1220, 460, 140, 240, 260] };
const rates = { x1i: [4, 6, 3, 12, 9], t1i: [100, 220, 150, 400, 280], x2i: [9, 12, 5, 20, 16], t2i: [110, 200, 160, 390, 300] };
const single = { xi: [4, 6, 3, 12, 9, 7], ni: [20, 30, 28, 40, 45, 22] };
const names = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];
const near = { names, values: names.map((_, i) => names.map((__, j) => Math.round(1000 * 0.6 ** Math.abs(i - j)) / 1000)) };
const spots = { names, values: names.map((_, i) => names.map((__, j) => Math.abs(i - j))) };
const NET = [
  [0.5, 0.3, 0.8, 0.2, 0.45, 0.9, 0.35], [0.1, 0.12, 0.2, 0.15, 0.18, 0.22, 0.14],
  ["a", "b", "a", "a", "a", "a", "c"], ["b", "c", "c", "b", "c", "d", "d"], ["1", "2", "3", "4", "5", "6", "7"],
];
const COMPONENTS = [[0.5, 0.3, 0.8, 0.2, 0.7], [0.1, 0.12, 0.2, 0.15, 0.2], ["a", "b", "a", "a", "a+b"], ["b", "p", "p", "b", "p"], ["1", "2", "3", "4", "5"]];

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, id: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${id}`, fn, args, ...pair, ...more });

const MV: Pair = { r: "function(x) c(x$beta, x$se, x$pval, x$ci.lb, x$sigma2, x$tau2, x$rho, x$gamma2, x$phi, logLik(x), x$QE)", js: (r) => [r.beta, r.se, r.pval, r["ci.lb"], r.sigma2.length ? r.sigma2 : 0, r.tau2.length ? r.tau2 : 0, r.rho.length ? r.rho : 0, r.gamma2.length ? r.gamma2 : 0, r.phi.length ? r.phi : 0, r["fit.stats"][r.method].ll, r.QE] };
const near5 = { tolerance: 2e-4, absolute: 1e-5 };
const mv = (id: string, options: Record<string, unknown>, more: Partial<AreaCase> = {}): AreaCase => c("rmaMv", id, [ref("d$yi"), ref("d$vi"), { data: ref("d"), ...options }], MV, { frames: { d: data }, ...near5, ...more });
const fitted = (options: Record<string, unknown>) => ({ frames: { d: data }, made: { fit: { fn: "rmaMv", args: [ref("d$yi"), ref("d$vi"), { data: ref("d"), ...options }] } } });
const two = fitted({ random: ["~ 1 | study", "~ 1 | id"] });
const cs = fitted({ random: "~ arm | study", struct: "HCS" });
const outer = fitted({ random: ["~ time | all", "~ arm | study"], struct: ["ID", "CS"], tau2: 0.01 });
const GLMM: Pair = { r: "function(x) c(x$beta, x$se, x$pval, x$tau2, x$QE.LRT, x$QE.Wld)", js: (r) => [r.beta, r.se, r.pval, r.tau2, r["QE.LRT"], r["QE.Wld"]] };
const CI: Pair = { r: "function(x) { m <- if (is.null(x$random)) do.call(rbind, lapply(x[seq_len(length(x) - 1)], function(y) y$random)) else x$random; c(t(m)) }", js: (r) => r.random.map((v: Any) => [v.estimate, v["ci.lb"], v["ci.ub"], ...(v.sqrt ?? [])]) };
const PRED: Pair = { r: "function(x) c(x$pred, x$se, x$ci.lb, x$ci.ub, x$pi.lb, x$pi.ub)", js: (r) => [r.pred, r.se, r["ci.lb"], r["ci.ub"], r["pi.lb"], r["pi.ub"]] };
const MEANS: Pair = { ...PRED, r: "function(x) c(x$pred, x$se, x$ci.lb, x$ci.ub)", js: (r) => [r.pred, r.se, r["ci.lb"], r["ci.ub"]] };
const ROBUST: Pair = { r: "function(x) c(x$beta, x$se, x$pval, x$ci.lb, x$ci.ub, x$QM, x$QMp)", js: (r) => [r.beta, r.se, r.pval, r["ci.lb"], r["ci.ub"], r.QM, r.QMp] };
const STEPS: Pair = { r: "function(x) c(x$estimate, x$se, x$pval, x$ci.lb, x$ci.ub)", js: (r) => [r.estimate, r.se, r.pval, r["ci.lb"], r["ci.ub"]] };
const META: Pair = { r: "function(x) c(x$TE.common, x$seTE.common, x$TE.random, x$seTE.random, x$lower.random, x$upper.random, x$tau2)", js: (r) => [r["TE.common"], r["seTE.common"], r["TE.random"], r["seTE.random"], r["lower.random"], r["upper.random"], r.tau2] };
const PROFILE: Pair = { r: "function(x) c(x[[1]], x$ll)", js: (r) => [r.x, r.ll] };
const m = (v: Any) => v.values;
const NETFIT: Pair = { r: "function(x) c(t(x$TE.common), t(x$seTE.random), t(x$lower.random), t(x$upper.common), t(x$TE.random), x$tau^2, x$Q, x$Q.heterogeneity, x$Q.inconsistency)", js: (r) => [m(r["TE.common"]), m(r["seTE.random"]), m(r["lower.random"]), m(r["upper.common"]), m(r["TE.random"]), r.tau2, r.Q, r["Q.heterogeneity"], r["Q.inconsistency"]] };
const network = (options?: Record<string, unknown>) => ({ made: { fit: { fn: "netmeta", args: [...NET, ...(options ? [options] : [])] } } });
const TEXT: Pair = { r: "function(x) utf8ToInt(paste(t(as.matrix(x)), collapse = '|'))", js: (r: string[][]) => [...r.flat().join("|")].map((s) => s.codePointAt(0)!) };
const NAMED: Pair = { r: "function(x) c(x)", js: (r) => Object.values(r) };
const COMB: Pair = { r: "function(x) c(x$Comp.common, x$seComp.common, x$Comp.random, x$seComp.random, x$Q.additive)", js: (r) => [r["Comp.common"], r["seComp.common"], r["Comp.random"], r["seComp.random"], r["Q.additive"]] };
const fit = ref("fit");

export const metaCases: AreaCase[] = [
  mv("two", { random: ["~ 1 | study", "~ 1 | id"] }),
  mv("nested", { random: "~ 1 | study/id", method: "ML", test: "t", level: 90 }),
  mv("cs", { random: "~ arm | study", struct: "CS", mods: "~ x", dfs: "contain", test: "t", btt: [2], sparse: false, cvvc: true, slab: seq.map((i) => `n${i}`) }),
  mv("un", { random: "~ arm | study", struct: "UN", mods: "~ arm - 1" }),
  mv("matrix-mods", { random: "~ 1 | study", mods: data.x, intercept: false }),
  mv("car", { random: "~ time | study", struct: "CAR", tau2: 0.05, rho: 0.3, control: { maxiter: 500 } }),
  mv("fixed", { random: ["~ 1 | study", "~ arm | id"], struct: "DIAG", sigma2: [0.04], tau2: [0.02, null] }),
  mv("spatial", { random: "~ lon + lat | all", struct: "SPEXP", dist: "manhattan", rho: 2, control: { rhoInit: [1], tau2Init: [0.1] } }),
  mv("known", { random: ["~ 1 | study", "~ 1 | id"], R: { study: near }, Rscale: "cor0", control: { sigma2Init: [0.05, 0.05] } }),
  mv("distances", { random: "~ study | all", struct: "SPGAU", dist: spots, rho: 1.5 }),
  mv("both", { random: ["~ arm | study", "~ arm | id"], struct: ["CS", "ID"], rho: 0.4, gamma2: 0.01, control: { gamma2Init: [0.02], phiInit: [0.1] } }),
  mv("phi", { random: ["~ arm | study", "~ arm | id"], struct: ["CS", "CS"], rho: 0.4, gamma2: 0.01, phi: 0.2 }),
  c("rmaMv", "mixed-case", [yi, vi, { mods: "~ g", random: "~ 1 | s", data: { g: yi.map((_, i) => ["a", "B", "c"][i % 3]!), s: yi.map((_, i) => `s${i >> 1}`) } }], MV, near5),
  c("rmaMv", "matrix", [yi.slice(0, 4), [[0.04, 0.02, 0, 0], [0.02, 0.05, 0, 0], [0, 0, 0.03, 0.01], [0, 0, 0.01, 0.06]]], MV, near5),
  c("rmaGlmm", "um-fs", [{ measure: "OR", ...events }], GLMM, near5),
  c("rmaGlmm", "um-rs", [{ measure: "OR", ...events, model: "UM.RS", cor: false, nAGQ: 1, test: "t", level: 90, coding: 1 }], GLMM, { tolerance: 3e-2 }),
  c("rmaGlmm", "cm-al", [{ measure: "IRR", ...rates, model: "CM.EL", method: "EE", drop00: true }], GLMM, near5),
  c("rmaGlmm", "sizes", [{ measure: "OR", ai: events.ai, n1i: [123, 306, 231, 1362, 533, 178, 262, 255], ci: events.ci, n2i: [139, 303, 220, 1468, 507, 177, 250, 268], model: "CM.AL", add: 0.25, to: "all" }], GLMM, near5),
  c("rmaGlmm", "plo", [{ measure: "PLO", ...single, mods: "~ z", data: { z: [1, 2, 4, 3, 5, 2] }, btt: [2] }], GLMM, near5),
  c("rmaGlmm", "plo-mi", [{ measure: "PLO", xi: single.xi, mi: single.ni.map((n, i) => n - single.xi[i]!), method: "EE", mods: [1, 2, 4, 3, 5, 2], intercept: true }], GLMM, near5),
  c("rmaGlmm", "irln", [{ measure: "IRLN", xi: single.xi, ti: [100, 220, 150, 400, 280, 130] }], GLMM, near5),
  c("confintRmaMv", "sigma2", [fit, { sigma2: 1, level: 90 }], CI, { ...two, tolerance: 1e-2, absolute: 2e-3 }),
  c("confintRmaMv", "tau2", [fit, { tau2: 2 }], CI, { ...cs, tolerance: 1e-2, absolute: 2e-3 }),
  c("confintRmaMv", "rho", [fit, { rho: 1 }], CI, { ...cs, tolerance: 1e-2, absolute: 2e-3 }),
  c("confintRmaMv", "gamma2", [fit, { gamma2: 1 }], CI, { ...outer, tolerance: 1e-2, absolute: 2e-3 }),
  c("confintRmaMv", "phi", [fit, { phi: 1 }], CI, { ...outer, tolerance: 1e-2, absolute: 2e-3 }),
  c("profileRmaMv", "gamma2", [fit, { gamma2: 1, xlim: [0.05, 0.2], steps: 3 }], PROFILE, { ...outer, ...near5 }),
  c("profileRmaMv", "phi", [fit, { phi: 1, steps: [0, 0.2] }], PROFILE, { ...outer, ...near5 }),
  c("predictRmaMv", "plain", [fit, { level: 80 }], PRED, { ...two, ...near5 }),
  c("predictRmaMv", "mods", [fit, { newmods: [0, 1] }], PRED, { ...fitted({ random: "~ 1 | study", mods: "~ x" }), ...near5 }),
  c("predictRmaMv", "levels", [fit, { tau2Levels: ["a", "b"] }], PRED, { ...cs, ...near5 }),
  c("predictRmaMv", "gamma", [fit, { tau2Levels: ["a", "b"], gamma2Levels: ["a", "b"] }], PRED, { ...fitted({ random: ["~ arm | study", "~ arm | id"], struct: ["HCS", "DIAG"], rho: 0.4, gamma2: [0.01, 0.02] }), ...near5 }),
  c("predictRmaMv", "robust", [fit, { robust: ref("rob") }], MEANS, { frames: { d: data }, made: { ...two.made, rob: { fn: "robustRma", args: [fit, ref("d$study")] } }, ...near5 }),
  c("profileRmaMv", "sigma2", [fit, { sigma2: 1, steps: 4 }], PROFILE, { ...two, tolerance: 1e-3 }),
  c("profileRmaMv", "tau2", [fit, { tau2: 1, xlim: [0.05, 0.3], steps: 3 }], PROFILE, { ...cs, ...near5 }),
  c("profileRmaMv", "rho", [fit, { rho: 1, steps: [0, 0.2] }], PROFILE, { ...cs, ...near5 }),
  c("robustRma", "rma", [fit, study], ROBUST, { made: { fit: { fn: "rma", args: [yi, vi, { method: "DL" }] } } }),
  c("robustRma", "mv", [fit, ref("d$study"), { adjust: false }], ROBUST, { ...two, ...near5 }),
  c("vcalc", "obs", [vi, { cluster: study, obs: data.arm!, rho: 0.6, subgroup: seq.map((i) => (i < 4 ? "u" : "v")), checkpd: false }], { r: "function(x) c(x)", js: (r) => r.V }),
  c("vcalc", "type", [vi, { cluster: seq.map((i) => Math.floor(i / 4)), obs: seq.map((i) => i % 2), type: seq.map((i) => Math.floor(i / 2) % 2), rho: [0.6, 0.3] }], { r: "function(x) c(x)", js: (r) => r.V }),
  c("vcalc", "contrasts", [vi.slice(0, 4), { cluster: [1, 1, 2, 2], grp1: ["a", "b", "a", "a"], grp2: ["c", "c", "b", "c"], w1: [20, 25, 30, 30], w2: [22, 22, 28, 31], time1: [1, 1, 1, 2], time2: [1, 1, 1, 2], phi: 0.8 }], { r: "function(x) c(x)", js: (r) => r.V }),
  c("vcalc", "rvars", [vi.slice(0, 4), { cluster: [1, 1, 2, 2], rvars: [[1, 0.5, 1, 0.3], [null, 1, null, 1]] }], { r: "function(x) c(x)", js: (r) => r.V }),
  c("cumulRmaMh", "plain", [fit], STEPS, { made: { fit: { fn: "rmaMh", args: [events] } } }),
  c("cumulRmaMh", "order", [fit, { order: [5, 3, 8, 1, 2, 7, 6, 4] }], STEPS, { made: { fit: { fn: "rmaPeto", args: [events] } } }),
  c("leave1outRmaMh", "plain", [fit], STEPS, { made: { fit: { fn: "rmaMh", args: [events] } } }),
  c("metapropGlmm", "plain", [single.xi, single.ni], META, near5),
  c("metapropGlmm", "options", [[2, 14, 3, 12, 25, 7], single.ni, { studlab: ["a", "b", "c", "d", "e", "f"], methodRandomCi: "HK", level: 0.9, levelMa: 0.9, levelPredict: 0.8, levelHetstat: 0.9 }], META, near5),
  c("metaSubgroup", "plain", [fit, data.arm!, (rows: number[]) => metagen(rows.map((i) => yi[i]!), rows.map((i) => Math.sqrt(vi[i]!)), { methodTau: "DL" }), { tauCommon: false }], { r: "function(x) c(x$TE.random.w, x$seTE.random.w, x$TE.common.w, x$Q.b.random, x$pval.Q.b.random)", js: (r) => [r["TE.random.w"], r["seTE.random.w"], r["TE.common.w"], r["Q.b.random"], r["pval.Q.b.random"]] }, { made: { fit: { fn: "metagen", args: [yi, vi.map(Math.sqrt), { methodTau: "DL" }] } } }),
  c("netmeta", "plain", [...NET], NETFIT),
  c("netmeta", "options", [...NET, { referenceGroup: "a", level: 0.9, levelMa: 0.9, levelPredict: 0.8, tau2: 0.02, sm: "OR" }], NETFIT),
  c("netrank", "random", [fit], NAMED, network()),
  c("netrank", "common", [fit, { random: false, smallValues: "undesirable" }], NAMED, network()),
  c("netleague", "random", [fit], TEXT, network({ sm: "OR" })),
  c("netleague", "options", [fit, { random: false, digits: 3, bracket: "[", separator: "; ", exponentiate: "never" }], TEXT, network({ sm: "OR" })),
  c("netsplit", "plain", [fit], { r: "function(x) c(x$direct.random$TE, x$indirect.random$TE, x$indirect.random$seTE, x$compare.random$TE, x$compare.random$p)", js: (r) => [r["direct.random"].TE, r["indirect.random"].TE, r["indirect.random"].seTE, r["compare.random"].TE, r["compare.random"].p] }, network()),
  c("decompDesign", "plain", [fit], { r: "function(x) c(unlist(x$Q.decomp), unlist(x$Q.het.design[, 2:4]))", js: (r) => [r["Q.decomp"].Q, r["Q.decomp"].df, r["Q.decomp"].pval, r["Q.het.design"].Q, r["Q.het.design"].df, r["Q.het.design"].pval] }, network()),
  c("netmeasures", "random", [fit], { r: "function(x) x$proportion", js: (r) => Object.values(r.proportion) }, network()),
  c("netmeasures", "common", [fit, { random: false }], { r: "function(x) x$proportion", js: (r) => Object.values(r.proportion) }, network()),
  c("netposet", "plain", [[[0.1, 0.2], [0.5, 0.9], [0.6, 0.4]]], { r: "function(x) c(t(x$M0.common))", js: (r) => r }),
  c("netconnection", "plain", [["a", "b", "a", "a"], ["b", "c", "c", "b"], ["1", "2", "3", "4"]], { r: "function(x) c(x$n.subnets, x$k, x$n, x$m, x$D.matrix)", js: (r) => [r["n.subnets"], r.k, r.n, r.m, r.D.values] }),
  c("netcomb", "plain", [fit], COMB, { made: { fit: { fn: "netmeta", args: COMPONENTS } } }),
  c("netcomb", "options", [fit, { inactive: "p", sep: "+" }], COMB, { made: { fit: { fn: "netmeta", args: COMPONENTS } } }),
  c("discomb", "plain", [...COMPONENTS], COMB),
  c("discomb", "options", [...COMPONENTS, { inactive: "p", sep: "+" }], COMB),
  c("pairwise", "events", [{ treat: ["a", "b", "a", "c"], studlab: ["1", "1", "2", "2"], event: [3, 5, 0, 8], n: [10, 12, 20, 22] }], { r: "function(x) c(x$TE, x$seTE)", js: (r) => [r.TE, r.seTE] }),
  c("pairwise", "options", [{ treat: ["a", "b", "a", "c"], studlab: ["1", "1", "2", "2"], event: [3, 5, 0, 8], n: [10, 12, 20, 22] }, { sm: "OR", incr: 0.1 }], { r: "function(x) c(x$TE, x$seTE)", js: (r) => [r.TE, r.seTE] }),
  c("pairwise", "means", [{ treat: ["a", "b", "a", "c"], studlab: ["1", "1", "2", "2"], mean: [3, 5, 2, 8], sd: [1, 2, 1.5, 2], n: [10, 12, 20, 22] }], { r: "function(x) c(x$TE, x$seTE)", js: (r) => [r.TE, r.seTE] }),
];
