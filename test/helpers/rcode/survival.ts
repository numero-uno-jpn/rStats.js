// The cases of the analysis of survival times (src/rcode/survival.ts).
//
// Written for rStats.js.

import type { CumincResult } from "../../../src/models/competingRisks.js";
import type { CoxphResult } from "../../../src/models/coxph.js";
import type { SurvdiffResult, SurvfitResult } from "../../../src/models/survival.js";
import type { SurvfitCoxphResult } from "../../../src/models/survfitCoxph.js";
import { ref, type AreaCase, type Columns } from "./area.js";

const time = [61, 92, 30, 245, 182, 400, 120, 300, 15, 210, 150, 365, 75, 270, 45, 330, 92, 210];
const status = [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1];
const n = time.length;
const sex = Array.from({ length: n }, (_, i) => "mf"[(i * 5) % 2]!);
const data: Columns = {
  time, status, sex, age: [62, 55, 70, 48, 66, 51, 59, 73, 68, 45, 57, 50, 64, 61, 71, 53, 60, 49],
  site: Array.from({ length: n }, (_, i) => `c${i % 3}`), dead: status.map((s) => (s === 1 ? "dead" : "alive")), two: status.map((s) => s + 1),
  w: Array.from({ length: n }, (_, i) => 1 + (i % 4) / 2), k: Array.from({ length: n }, (_, i) => 1 + (i % 3)), m: Array.from({ length: n }, (_, i) => (i === 2 ? null : (i * 7) % 5)),
  pair: Array.from({ length: n }, (_, i) => Math.floor(i / 2) + 1), start: time.map((t, i) => (i % 3 === 0 ? 0 : Math.floor(t / 4))),
};
const x = (data.age as number[]).map((a, i) => [a, (i * 7) % 5]);
const fs = [1, 2, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 1, 2, 1, 0, 1, 2];
const frames = { data };

const CURVE = {
  r: "function(x) { x <- summary(x, censored = TRUE); c(x$time, x$n.risk, x$n.event, x$surv, x$std.err, x$lower, x$upper, x$cumhaz) }",
  js: (r: SurvfitResult) => [r.time, r.nRisk, r.nEvent, r.surv, r.stdErr, r.lower, r.upper, r.cumhaz],
};
const NO_LIMITS = { r: "function(x) c(x$time, x$surv, x$cumhaz)", js: (r: SurvfitResult) => [r.time, r.surv, r.cumhaz] };
const MEAN = { r: "function(x) c(x$time, x$surv, rbind(x$table)[, 'rmean'], rbind(x$table)[, 'se(rmean)'], rbind(x$table)[, 'median'])", js: (r: SurvfitResult & { rmean: number[]; seRmean: number[]; median: number[][] }) => [r.time, r.surv, r.rmean, r.seRmean, r.median.map((m) => m[0])] };
const km = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `survfit-${id}`, fn: "survfit", args, frames, ...CURVE, ...more });
const DIFF = { r: "function(x) c(x$obs, x$exp, x$chisq, x$pvalue)", js: (r: SurvdiffResult) => [r.obs, r.exp, r.chisq, r.pvalue] };
const COX = {
  r: "function(x) c(coef(x), t(x$var), x$loglik, x$score, x$wald.test, x$n, x$nevent)", tolerance: 1e-7, // (the iterations stop at 1e-9 of the likelihood)
  js: (r: CoxphResult) => [r.coefficients, r.var, r.loglik, r.score, r.wald, r.n, r.nevent],
};
const cox = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `coxph-${id}`, fn: "coxph", args, frames, ...COX, ...more });
const model = (formula = "Surv(time, status) ~ age + sex", options?: Record<string, unknown>): NonNullable<AreaCase["made"]> => ({ fit: { fn: "coxph", args: [formula, ref("data"), ...(options === undefined ? [] : [options])] } });
const of = (fn: string, id: string, made: NonNullable<AreaCase["made"]>, options: Record<string, unknown> | undefined, more: Pick<AreaCase, "r" | "js"> & Partial<AreaCase>): AreaCase =>
  ({ id: `${fn}-${id}`, fn, args: [ref("fit"), ...(options === undefined ? [] : [options])], made, frames, tolerance: 1e-7, absolute: 1e-10, ...more });
const ZPH = { r: "function(x) c(x$table)", js: (r: { chisq: number[]; df: number[]; p: number[] }) => [r.chisq, r.df, r.p] };
const ROWS = { r: "function(x) t(x)", js: (r: unknown) => r };
const COX_CURVES = { r: "function(x) c(x$time, x$n.risk, x$surv, x$std.err, x$lower, x$upper)", js: (r: SurvfitCoxphResult) => [r.time, r.nRisk, r.surv, r.stdErr, r.lower, r.upper] };
const COX_PLAIN = { r: "function(x) c(x$time, x$surv, x$cumhaz)", js: (r: SurvfitCoxphResult) => [r.time, r.surv, r.cumhaz] };
const AT = { r: "function(x) c(x$surv, x$lower, x$upper)", js: (r: SurvfitCoxphResult) => [r.at!.surv, r.at!.lower, r.at!.upper] };
const CIF = {
  r: "function(x) c(unlist(lapply(x[names(x) != 'Tests'], function(z) c(z$time, z$est, z$var))), if (!is.null(x$Tests)) t(x$Tests[, c('stat', 'pv')]))",
  js: (r: CumincResult) => [r.curves.map((c) => [c.time, c.est, c.var]), (r.tests ?? []).map((t) => [t.stat, t.pValue])],
};
const cif = (id: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => ({ id: `cuminc-${id}`, fn: "cuminc", args, frames, ...CIF, ...more });
const newdata = { age: [50, 65], sex: ["f", "m"] };

const base: Columns = { id: [1, 2, 3], fu: [10, 20, 15], st: [1, 0, 1], from: [0, 2, 1] };
const lab: Columns = { id: [1, 2, 2, 3, 3], day: [4, 3, 12, 20, 6], v: [1, 2, 3, 4, null], u: ["a", "b", "a", "b", "b"] };
const MERGED = (...columns: string[]) => ({ r: `function(x) unlist(x[c(${columns.map((c) => `"${c}"`).join(", ")})])`, js: (r: Columns) => columns.map((c) => r[c]) });
const first = { id: "id", ops: { death: { type: "event", time: "fu", value: "st" } } };
const merged = { t1: { fn: "tmerge", args: [ref("base"), ref("base"), first] } };

export const survivalCases: AreaCase[] = [
  km("one", [time, status]),
  km("groups", [time, status, { group: sex }]),
  km("coded", [time, data.two, { group: data.k }]),
  km("levels", [ref("data$time"), ref("data$dead"), { group: ref("data$site"), levels: { status: ["alive", "dead"], group: ["c2", "c0", "c1"] } }]),
  km("start", [time, status, { start: data.start, confType: "log-log" }]),
  km("id", [time, status, { start: data.start, id: Array.from({ length: n }, (_, i) => i), group: sex }]),
  km("weights", [time, status, { weights: data.k, group: sex }]),
  km("robust", [time, status, { weights: data.w, cluster: data.pair }]),
  km("robust-true", [time, status, { robust: true, confType: "plain", confInt: 0.9 }]),
  km("estimators", [time, status, { ctype: 2, stype: 2 }]),
  km("rmean", [time, status, { rmean: 200, group: sex }], MEAN),
  km("rmean-individual", ["Surv(time, status) ~ sex", ref("data"), { rmean: "individual", scale: 30 }], MEAN),
  km("formula", ["Surv(time, status) ~ sex", ref("data")]),
  km("formula-one", ["Surv(time, status == 1) ~ 1", data]),
  km("formula-two", ["Surv(start, time, status) ~ sex + site", ref("data"), { naAction: "omit" }]),
  km("formula-levels", ["Surv(time, dead) ~ site", ref("data"), { levels: { dead: ["alive", "dead"], site: ["c1", "c0", "c2"] } }]),
  km("formula-written-levels", ["Surv(time, dead) ~ strata(site)", data, { levels: { dead: ["alive", "dead"] } }]),
  km("formula-weights", ["Surv(time, status) ~ sex", ref("data"), { weights: "w", cluster: "pair" }]),
  km("formula-id", ["Surv(start, time, status) ~ 1", ref("data"), { id: "age", confInt: 0.99 }]),
  ...["log", "log-log", "plain", "logit", "arcsin"].map((confType) => km(`type-${confType}`, [time, status, { confType }])),
  km("type-none", [time, status, { confType: "none" }], NO_LIMITS),
  km("cox", [ref("fit"), { newdata, confType: "log-log" }], { made: model(), ...COX_CURVES, tolerance: 1e-7 }),
  { ...km("cox-times", [ref("fit"), { newdata, times: [50, 200] }]), made: model(), ...AT, tolerance: 1e-7 },
  { id: "survdiff-plain", fn: "survdiff", args: [time, status, sex], ...DIFF },
  { id: "survdiff-ref", fn: "survdiff", args: [ref("data$time"), ref("data$two"), ref("data$site"), { rho: 1 }], frames, ...DIFF },
  { id: "survdiff-levels", fn: "survdiff", args: [time, data.dead, data.site, { levels: { status: ["alive", "dead"], group: ["c2", "c0", "c1"] } }], ...DIFF },
  cox("formula", ["Surv(time, status) ~ age + sex", ref("data")]),
  cox("written", ["Surv(time, two) ~ log(age) + factor(k)", data]),
  cox("strata", ["Surv(time, status) ~ age + m + strata(site)", ref("data"), { naAction: "omit", ties: "breslow" }]),
  cox("cluster", ["Surv(time, status) ~ age + cluster(pair)", ref("data")]),
  cox("weights", ["Surv(time, status) ~ age + sex", ref("data"), { weights: "w", id: "pair" }]),
  cox("robust", ["Surv(time, status) ~ age", ref("data"), { weights: data.k, robust: true, confLevel: 0.9 }]),
  cox("levels", ["Surv(time, dead) ~ age + site", ref("data"), { levels: { dead: ["alive", "dead"], site: ["c1", "c2", "c0"] }, ties: "exact" }]),
  cox("start", ["Surv(start, time, status) ~ age", ref("data"), { ties: "efron", init: [0.1], control: { eps: 1e-10, iterMax: 30, tolerChol: 1e-12, tolerInf: 1e-5, timefix: true } }]),
  cox("tt", ["Surv(time, status) ~ age + tt(age)", ref("data"), { tt: ref("f") }], { args: ["Surv(time, status) ~ age + tt(age)", ref("data"), { tt: (v: number[], t: number[]) => v.map((a, i) => a * Math.log(t[i]!)) }], codeArgs: ["Surv(time, status) ~ age + tt(age)", ref("data"), { tt: ref("function(x, t, ...) x * log(t)") }] }),
  cox("frailty", ["Surv(time, status) ~ age + frailty(site)", ref("data")], { r: "function(x) c(coef(x)[1], x$loglik)", js: (r: CoxphResult) => [r.coefficients[0], r.loglik], tolerance: 1e-5 }),
  cox("arrays", [time, status, x]),
  cox("arrays-ref", [ref("data$time"), ref("data$status"), ref("x")], { values: { x } }),
  cox("arrays-options", [time, status, x, { start: data.start, strata: data.site, weights: data.k, ties: "breslow", init: [0, 0.1], control: { iterMax: 15 } }]),
  cox("arrays-robust", [time, data.dead, x, { levels: { status: ["alive", "dead"] }, cluster: data.pair, robust: true, nocenter: [-1, 0, 1], confLevel: 0.9 }]),
  cox("arrays-id", [time, status, x, { id: data.pair }]),
  of("coxZph", "plain", model(), undefined, ZPH),
  ...["km", "rank", "identity", "log"].map((transform) => of("coxZph", transform, model("Surv(time, status) ~ age + site"), { transform }, ZPH)),
  of("coxZph", "terms", model("Surv(time, status) ~ age + site"), { terms: false }, ZPH),
  of("coxZph", "global", model("Surv(time, status) ~ age + site"), { global: false, collapseTerms: true }, ZPH),
  ...["score", "dfbeta", "dfbetas", "martingale", "deviance", "schoenfeld", "scaledsch", "partial"].map((type) => of("coxphResiduals", type, model(), { type }, ROWS)),
  of("coxphResiduals", "weighted", model("Surv(time, status) ~ age + sex", { weights: "w" }), { type: "score", weighted: true }, ROWS),
  of("coxphResiduals", "collapse", model(), { type: "dfbeta", collapse: ref("data$pair") }, ROWS),
  of("coxphResiduals", "not-collapsed", model(), { type: "martingale", collapse: false }, ROWS),
  of("survfitCoxph", "mean", model("Surv(time, status) ~ age"), undefined, COX_CURVES),
  of("survfitCoxph", "newdata", model(), { newdata, confInt: 0.9 }, COX_CURVES),
  of("survfitCoxph", "none", model(), { newdata: ref("nd"), confType: "none" }, { ...COX_PLAIN, frames: { data, nd: newdata } }),
  ...["log", "log-log", "plain"].map((confType) => of("survfitCoxph", confType, model(), { newdata, confType }, COX_CURVES)),
  of("survfitCoxph", "times", model(), { newdata, times: [2, 5, 9], scale: 30 }, AT),
  { ...of("survfitCoxph", "arrays", {}, undefined, COX_CURVES), args: [time, status, x, { newdata: [[50, 1], [60, 3]], weights: data.w, robust: true, ties: "breslow" }] },
  { ...of("survfitCoxph", "arrays-strata", {}, undefined, COX_PLAIN), args: [time, data.two, x, { start: data.start, strata: data.sex, init: [0, 0], nocenter: [0], control: { iterMax: 25, eps: 1e-10, tolerChol: 1e-12, tolerInf: 1e-5, timefix: true }, confLevel: 0.9, newdata: [[50, 1]] }] },
  { ...of("survfitCoxph", "arrays-levels", {}, undefined, COX_PLAIN), args: [time, data.dead, x, { levels: { status: ["alive", "dead"] } }] },
  cif("plain", [time, fs]),
  cif("groups", [time, fs, { group: sex }]),
  cif("strata", [ref("data$time"), ref("fs"), { group: ref("data$sex"), strata: ref("data$site"), rho: 1 }], { values: { fs } }),
  cif("codes", [time, fs.map((v) => ["none", "a", "b"][v]!), { group: data.k, cencode: "none", levels: { group: [3, 1, 2] } }]),
  { id: "tmerge-first", fn: "tmerge", args: [ref("base"), ref("base"), { ...first, tstart: "from", tstop: "fu", idname: "who", tstartname: "a", tstopname: "b" }], frames: { base }, ...MERGED("who", "a", "b", "death") },
  { id: "tmerge-second", fn: "tmerge", args: [ref("t1"), ref("lab"), { id: "id", ops: { v: { type: "tdc", time: "day", value: "v", init: 0 }, count: { type: "cumtdc", time: "day" }, seen: { type: "event", time: "day" } } }], frames: { base, lab }, made: merged, ...MERGED("id", "tstart", "tstop", "death", "v", "count", "seen") },
  { id: "tmerge-options", fn: "tmerge", args: [ref("t1"), lab, { id: "id", ops: { v: { type: "tdc", time: "day", value: "v" } }, delay: 1, naRm: false, tdcstart: 9 }], frames: { base }, made: merged, ...MERGED("id", "tstart", "tstop", "v") },
];
