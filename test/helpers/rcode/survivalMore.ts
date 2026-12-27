// The cases of the other functions of survival times (src/rcode/survivalMore.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const n = 40;
const seq = Array.from({ length: n }, (_, i) => i);
const x1 = seq.map((i) => Math.round(100 * Math.sin(i * 1.3)) / 100);
const x2 = seq.map((i) => Math.round(100 * Math.cos(i * 0.77 + 1)) / 100);
// (times without ties)
const time = seq.map((i) => Math.round(100 * (3 + ((i * 17) % n) * 0.4 * Math.exp(-0.3 * x1[i]!) + i * 0.013)) / 100);
const status = seq.map((i) => (i % 4 === 0 ? 0 : 1));
const cause = seq.map((i) => (i % 4 === 0 ? 0 : i % 3 === 0 ? 2 : 1));
const g = seq.map((i) => ["a", "b"][i % 2]!);
const w = seq.map((i) => 1 + (i % 3) / 2);
const X = seq.map((i) => [x1[i]!, x2[i]!]);
const id = seq.map((i) => Math.floor(i / 2));
const arm = seq.map((i) => (i % 5 < 2 ? 1 : 0));
const upper = time.map((t, i) => (i % 3 === 0 ? t + 1.5 : t));
const data: Columns = { time, status, x1, x2, g, w, id, m: x1.map((v, i) => (i === 3 ? null : v)), s: status.map((v) => (v ? "dead" : "alive")) };
const pairs = seq.map((i) => i % 2);
const stratum = seq.map((i) => `p${Math.floor(i / 4)}`);

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
const near = { tolerance: 1e-6, absolute: 1e-8 };
const SR: Pair = { r: "function(x) c(coef(x), x$scale, t(vcov(x)), x$loglik[2])", js: (r) => [r.coefficients, r.scale, r.var, r.loglik[1]] };
const sr = (name: string, args: unknown[], more: Partial<AreaCase> = {}): AreaCase => c("survreg", name, args, SR, { ...near, ...more });
const parametric = (options: Record<string, unknown> = {}) => ({ made: { fit: { fn: "survreg", args: [time, status, X, options] } }, ...near });
const VALUE: Pair = { r: "function(x) c(t(as.matrix(x)))", js: (r) => r };
const COX: Pair = { r: "function(x) c(coef(x), t(vcov(x)), x$loglik)", js: (r) => [r.coefficients, r.var, r.loglik] };
const CONC: Pair = { r: "function(x) c(x$concordance, x$var, x$count)", js: (r) => [r.concordance, r.var, Array.isArray(r.count) ? r.count.map((v: Any) => Object.values(v)) : Object.values(r.count)] };
const CRR: Pair = { r: "function(x) c(x$coef, t(x$var), x$loglik)", js: (r) => [r.coefficients, r.var, r.loglik] };
const competing = (args: unknown[] = [X]) => ({ made: { fit: { fn: "crr", args: [time, cause, ...args] } }, ...near });
const RMST: Pair = { r: "function(x) c(x$tau, x$RMST.arm1$rmst[1:4], x$RMST.arm0$rmst[1:4], t(x$unadjusted.result))", js: (r) => [r.tau, [r.arm1, r.arm0].flatMap((a) => [a.rmst.estimate, a.rmst.se, a.rmst.confInt]), [r.difference, r.ratio, r.rmtlRatio].flatMap((v) => [v.estimate, v.confInt, v.pValue])] };
const SROC: Pair = { r: "function(x) c(x$TP, x$FP, x$Survival, x$AUC)", js: (r) => [r.tp, r.fp, r.survival, r.auc] };
const TROC: Pair = { r: "function(x) if (is.null(x$AUC)) c(x$AUC_1, x$AUC_2) else x$AUC", js: (r) => (r.auc ?? [r.auc1, r.auc2]) };
const marks = { marker: x1.map((v, i) => Math.round(100 * (v + ((i * 7) % 5) / 5)) / 100 + i / 1e4) };
const at = [6.1, 10.1];
const two = {
  made: {
    a: { fn: "timeROC", args: [time, status, marks.marker, { times: at, iid: true }] },
    b: { fn: "timeROC", args: [time, status, x2.map((v, i) => v + i / 1e4), { times: at, iid: true }] },
  }, ...near,
};
const SVY: Pair = { r: "function(x) c(coef(x), t(vcov(x)))", js: (r) => [r.coefficients, r.vcov] };
const count = seq.map((i) => (i * 5) % 7);
const glm = { made: { fit: { fn: "glm", args: ["y ~ x1 + x2", ref("d"), { family: "poisson" }] } }, frames: { d: { y: count, x1, x2 } }, ...near };

export const survivalMoreCases: AreaCase[] = [
  sr("plain", [time, status, X]),
  sr("null", [time, undefined, undefined, { dist: "lognormal", levels: undefined }]),
  sr("options", [time, status, X, { dist: "loglogistic", weights: w, offset: x2.map((v) => v / 10), strata: g, init: [2, 0, 0], control: { maxiter: 50, relTolerance: 1e-10, tolerChol: 1e-10 }, confLevel: 0.9, robust: false }]),
  sr("levels", [time, data.s, X, { levels: { event: ["alive", "dead"] }, scale: 1, type: "right" }], { r: "function(x) c(coef(x), t(vcov(x)), x$loglik[2])", js: (r: Any) => [r.coefficients, r.var, r.loglik[1]] } as Partial<AreaCase>),
  sr("cluster", [time, status, X, { robust: true, cluster: id }]),
  sr("t", [time, status, X, { dist: "t", df: 5, intercept: true }]),
  sr("parms", [time, status, X, { dist: "t", parms: 6 }]),
  sr("origin", [time, status, X, { dist: "gaussian", intercept: false }]),
  sr("left", [time, status, X, { type: "left", dist: "gaussian" }]),
  sr("interval", [time, seq.map((i) => (i % 3 === 0 ? 3 : 1)), X, { type: "interval", time2: upper, dist: "weibull" }]),
  sr("interval2", [time, undefined, X, { type: "interval2", time2: upper, dist: "lognormal" }]),
  sr("formula", ["Surv(time, s) ~ m + g", ref("d"), { levels: { s: ["alive", "dead"], g: ["b", "a"] }, weights: "w", dist: "exponential", naAction: "omit" }], { frames: { d: data }, r: "function(x) c(coef(x), t(vcov(x)), x$loglik[2])", js: (r: Any) => [r.coefficients, r.var, r.loglik[1]] } as Partial<AreaCase>),
  c("survregPredict", "lp", [ref("fit")], VALUE, parametric()),
  c("survregPredict", "quantile", [ref("fit"), { type: "quantile", p: [0.2, 0.5], seFit: true }], { r: "function(x) c(t(x$fit), t(x$se.fit))", js: (r) => [r.fit, r.seFit] }, parametric()),
  c("survregPredict", "new", [ref("fit"), { type: "response", newX: [[0.1, 0.2], [1, -1]], newStrata: ["a", "b"] }], VALUE, parametric({ strata: g })),
  c("survregPredict", "newdata", [ref("fit"), { type: "uquantile", p: 0.5, newdata: { x1: [0, 1], g: ["a", "b"] } }], VALUE, { frames: { d: data }, made: { fit: { fn: "survreg", args: ["Surv(time, status) ~ x1 + g", ref("d")] } }, ...near }),
  ...["response", "deviance", "working", "dfbeta", "dfbetas", "ldcase", "ldresp", "ldshape", "matrix"].map((type) => c("survregResiduals", type, [ref("fit"), { type, weighted: false }], VALUE, parametric())),
  c("survregResiduals", "weighted", [ref("fit"), { type: "deviance", weighted: true }], VALUE, parametric({ weights: w })),
  c("clogit", "exact", [pairs, X, stratum], COX, near),
  c("clogit", "options", [pairs.map((v) => (v ? "case" : "control")), X, stratum, { method: "approximate", levels: { y: ["control", "case"] }, confLevel: 0.9, control: { eps: 1e-10, iterMax: 30 } }], COX, near),
  c("concordance", "arrays", [time, status, x1, { weights: w, reverse: true }], CONC),
  c("concordance", "strata", [time, status, x1, { strata: g }], { r: "function(x) c(x$concordance, x$var)", js: (r) => [r.concordance, r.var] }),
  c("concordance", "fit", [ref("fit")], { r: "function(x) c(x$concordance, x$var)", js: (r) => [r.concordance, r.var] }, { made: { fit: { fn: "coxph", args: [time, status, X] } } }),
  c("crr", "plain", [time, cause, X], CRR, near),
  c("crr", "options", [time, cause, X, { failcode: 2, cencode: 0, gtol: 1e-8, maxiter: 20, init: [0.1, 0], variance: true, confLevel: 0.9, names: ["u", "v"] }], CRR, near),
  c("crr", "censoring-groups", [time, cause, X, { cengroup: g }], { r: "function(x) x$coef", js: (r) => r.coefficients }, near),
  c("crr", "tf", [time, cause, X, { cov2: x1.map((v) => [v]), tf: (t: readonly number[]) => t.map((v) => [v / 10]) }], CRR, { codeArgs: [time, cause, X, { cov2: x1.map((v) => [v]), tf: ref("function(t) t / 10") }], ...near }),
  c("predictCrr", "plain", [ref("fit"), [[0.1, 0.2], [1, -1]]], { r: "function(x) c(t(x[, -1]))", js: (r) => (Array.isArray(r) ? r.map((v: Any) => v.slice(1)) : r.cif ?? r) }, competing()),
  c("timepoints", "plain", [ref("fit"), [5, 9]], { r: "function(x) c(t(x$est), t(x$var))", js: (r) => [r.est, r.var] }, { made: { fit: { fn: "cuminc", args: [time, cause, { group: g }] } } }),
  c("rmst2", "plain", [time, status, arm], RMST, near),
  c("rmst2", "options", [time, data.s, g, { tau: 10, confLevel: 0.9, levels: { status: ["alive", "dead"], arm: ["a", "b"] } }], RMST, near),
  c("rmst2", "covariates", [time, status, arm, { tau: 10, covariates: X, covariateNames: ["u", "v"] }], { r: "function(x) c(t(x$adjusted.result))", js: (r) => { const a = r.adjusted; return [a.difference, a.ratio, a.rmtlRatio].flatMap((v: Any) => [v.estimate, v.confInt, v.pValue]); } }, near),
  c("survSplit", "plain", ["Surv(time, status) ~ x1", ref("d"), { cut: [6, 10] }], { r: "function(x) c(x$x1, x$tstart, x$time, x$status)", js: (r) => [r.x1, r.tstart, r.time, r.status] }, { frames: { d: { time, status, x1 } } }),
  c("survSplit", "options", ["Surv(time, s) ~ x1 + g", { ...data }, { cut: [6, 10], start: "from", end: "to", event: "ev", episode: "ep", id: "row", zero: -1, levels: { s: ["alive", "dead"] } }], { r: "function(x) c(x$x1, x$from, x$to, x$ev, x$ep, x$row)", js: (r) => [r.x1, r.from, r.to, r.ev, r.ep, r.row] }),
  c("survivalROC", "km", [time, status, marks.marker, { predictTime: 10 }], SROC),
  c("survivalROC", "cuts", [time, data.s, marks.marker, { predictTime: 10, method: "KM", cutValues: [-0.5, 0, 0.5, 1], levels: { status: ["alive", "dead"] } }], SROC),
  c("survivalROC", "nne", [time, status, marks.marker, { predictTime: 10, span: 0.2, window: "asymmetric" }], SROC, near),
  c("survivalROC", "lambda", [time, status, marks.marker, { predictTime: 10, method: "NNE", lambda: 0.3 }], SROC, near),
  c("timeROC", "plain", [time, status, marks.marker, { times: at }], TROC),
  c("timeROC", "competing", [time, cause, marks.marker, { times: at, cause: 2, weighting: "marginal", roc: false, iid: true }], TROC),
  c("timeROC", "cox", [time, status, marks.marker, { times: at, weighting: "cox", otherMarkers: x2.map((v) => [v]) }], TROC, near),
  c("timeROC", "aalen", [time, status, marks.marker, { times: at, weighting: "aalen" }], TROC, near),
  c("seSpPPVNPV", "plain", [0.5, time, status, marks.marker, { times: at }], { r: "function(x) c(x$TP, x$FP, x$PPV, x$NPV)", js: (r) => [r.tp, r.fp, r.ppv, r.npv] }),
  c("seSpPPVNPV", "options", [0.5, time, cause, marks.marker, { times: at, cause: 1, weighting: "marginal", iid: true }], { r: "function(x) c(x$TP, x$FP_1, x$FP_2, x$PPV, x$NPV_1, x$NPV_2)", js: (r) => [r.tp, r.fp1, r.fp2, r.ppv, r.npv1, r.npv2] }),
  c("seSpPPVNPV", "cox", [0.5, time, status, marks.marker, { times: at, weighting: "cox", otherMarkers: x2.map((v) => [v]) }], { r: "function(x) c(x$TP, x$FP, x$PPV, x$NPV)", js: (r) => [r.tp, r.fp, r.ppv, r.npv] }, near),
  c("timeROCConfint", "plain", [ref("a"), { level: 0.9, nSim: 200 }], { r: "function(x) c(t(x$CI_AUC), t(x$CB_AUC), x$C.alpha)", js: (r) => [r.auc.ci, r.auc.band, r.auc.cAlpha] }, { ...two, seed: 4, tolerance: 1e-4 }),
  c("timeROCCompare", "plain", [ref("a"), ref("b")], { r: "function(x) x$p_values_AUC", js: (r) => r.auc.pValues }, two),
  c("timeROCCompare", "adjusted", [ref("a"), ref("b"), { adjusted: true }], { r: "function(x) c(x$p_values_AUC[2, ])", js: (r) => r.auc.adjusted ?? r.auc.pValuesAdjusted }, { ...two, tolerance: 1e-2, absolute: 2e-3 }),
  c("svyglm", "gaussian", [X, time, { weights: w }], SVY, near),
  c("svyglm", "binomial", [X, pairs.map((v, i) => (v === 1 || i % 6 === 0 ? "yes" : "no")), { weights: w, family: "quasibinomial", levels: { y: ["no", "yes"] }, link: "probit", epsilon: 1e-12, maxit: 60 }], SVY, near),
  c("svyglm", "negative-binomial", [x1, count, { weights: w, family: { family: "negative.binomial", theta: 3 } }], SVY, near),
  c("svyglm", "quasi", [x1, count.map((v) => v + 1), { weights: w, family: { family: "quasi", link: "log", variance: "mu" } }], SVY, near),
  c("svyglm", "power", [x1, count.map((v) => v + 1), { weights: w, family: "quasi", link: { power: 0.5 } }], SVY, near),
  c("svyglm", "power-family", [x1, count.map((v) => v + 1), { weights: w, family: { family: "quasi", link: { power: 0.5 } } }], SVY, near),
  c("modelMatrix", "plain", ["~ m * g + I(x2^2)", ref("d")], { r: "function(x) c(t(x))", js: (r) => r.x }, { frames: { d: data } }),
  c("modelMatrix", "options", ["time ~ g + x1", { ...data }, { contrasts: { g: "contr.sum" }, levels: { g: ["b", "a"] } }], { r: "function(x) c(t(x))", js: (r) => r.x }),
  c("naResid", "plain", [ref("fit"), seq.slice(1).map((v) => v / 2)], VALUE, { frames: { d: data }, made: { fit: { fn: "lm", args: ["time ~ m", ref("d"), { naAction: "exclude" }] } } }),
  c("glmCovratio", "plain", [ref("fit")], VALUE, glm),
  c("glmDfbetas", "plain", [ref("fit")], VALUE, glm),
  c("glmDffits", "plain", [ref("fit")], VALUE, glm),
  c("tmergeCounts", "plain", [ref("t2")], { r: "function(x) c(t(x))", js: (r) => Object.values(r).map((v: Any) => Object.values(v)) }, {
    frames: { base: { id: [1, 2, 3], futime: [10, 20, 15], status: [1, 0, 1] }, long: { id: [1, 1, 2, 3], day: [0, 5, 25, 7], value: [1.5, 2, 3, 4] } },
    made: { t1: { fn: "tmerge", args: [ref("base"), ref("base"), { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } }] }, t2: { fn: "tmerge", args: [ref("t1"), ref("long"), { id: "id", ops: { v: { type: "tdc", time: "day", value: "value" } } }] } },
  }),
];
