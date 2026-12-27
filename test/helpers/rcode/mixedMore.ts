// The cases of the other mixed models (src/rcode/mixedMore.ts).
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const n = 72;
const seq = Array.from({ length: n }, (_, i) => i);
const g = seq.map((i) => `g${i % 9}`);
const h = seq.map((i) => `h${Math.floor(i / 9)}`);
const u = seq.map((i) => Math.sin((i % 9) * 2.1) * 0.9);
const x = seq.map((i) => Math.round(100 * Math.cos(i * 1.7)) / 100);
const a = seq.map((i) => ["p", "q", "r"][(i * i) % 3 === 0 ? i % 3 : (i >> 1) % 3]!);
const noise = seq.map((i) => Math.sin(i * i * 1.1) * 1.1);
const latent = seq.map((i) => x[i]! * 0.8 + u[i]! + noise[i]!);
const r = latent.map((v) => (v < -0.6 ? "1" : v < 0.5 ? "2" : "3"));
const word = latent.map((v) => (v < -0.6 ? "low" : v < 0.5 ? "mid" : "top"));
const y = latent.map((v) => Math.round(1000 * (v + 2)) / 1000);
const b = latent.map((v, i) => (v + Math.sin(i * 3.3) > 0 ? 1 : 0));
const time = seq.map((i) => Math.round(100 * (1 + 8 * Math.exp(-latent[i]!) + i / 50)) / 100);
const s = seq.map((i) => (i % 5 === 0 ? 0 : 1));
const w = seq.map((i) => 1 + (i % 3) / 2);
const d: Columns = { r, word, x, a, g, h, y, b, time, s, w, m: x.map((v, i) => (i === 4 ? null : v)), pos: seq.map((i) => Math.round(1000 * Math.exp(0.4 * x[i]! + 0.5 * u[i]! + 0.2 * noise[i]!)) / 1000), alive: s.map((v) => (v ? "dead" : "alive")) };

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, frames: { d }, ...pair, ...more });
const near = { tolerance: 1e-4, absolute: 1e-5 };
const M: Pair = { r: "function(x) c(x$coefficients, x$logLik)", js: (f) => [f.coefficients, f.logLik] };
const CM: Pair = { r: "function(x) c(fixef(x), as.matrix(vcov(x)), unlist(lapply(VarCorr(x), function(v) diag(as.matrix(v)))), x$loglik[2])", js: (f) => [f.coefficients, f.vcov, f.varCorr.flatMap((v: Any) => v.variance), f.loglik[1]] };
const levels = { r: ["1", "2", "3"] };
const clmm = (formula: string) => ({ fn: "clmm", args: [formula, ref("d"), { levels }] });
const coxme = (formula: string) => ({ fn: "coxme", args: [formula, ref("d")] });
const lmer = { made: { fit: { fn: "lmer", args: ["y ~ x + (1 | g)", ref("d")] } }, tolerance: 1e-6, absolute: 1e-7 };
const glmer = { made: { fit: { fn: "glmer", args: ["b ~ x + (1 | g)", ref("d"), { family: "binomial" }] } } };
const SIM: Pair = { r: "function(x) as.matrix(x)", js: (f) => f };
const BOOT: Pair = { r: "function(x) c(x$t0, t(x$t))", js: (f) => [f.t0, f.t] };
const fixed = (f: Any): number[] => (f.fixef ?? f.beta) as number[];
const formula = "Surv(time, s) ~ x + (1 | g)";

export const mixedMoreCases: AreaCase[] = [
  c("clmm", "plain", ["r ~ x + (1 | g)", ref("d"), { levels }], M, near),
  c("clmm", "options", ["r ~ x + a + (1 | g)", { ...d }, { link: "probit", threshold: "symmetric", nAGQ: 7, weights: "w", contrasts: { a: "contr.sum" }, levels: { r: ["3", "2", "1"] } }], M, near),
  c("clmm", "start", ["word ~ m + (1 | g)", ref("d"), { link: "cauchit", threshold: "equidistant", start: [0, 1, 0, 0], naAction: "omit", levels: { word: ["low", "mid", "top"] } }], M, near),
  c("clmm", "two", ["r ~ x + (1 | g) + (1 | h)", ref("d"), { link: "loglog", levels }], M, near),
  c("clmmSummary", "plain", [ref("fit")], { r: "function(x) x$coefficients[, 2]", js: (f) => f.values.map((v: Any) => v[1]) }, { made: { fit: clmm("r ~ x + (1 | g)") }, tolerance: 1e-3, absolute: 1e-4 }),
  c("clmmVcov", "plain", [ref("fit")], { r: "function(x) c(x)", js: (f) => f.values ?? f.vcov ?? f }, { made: { fit: clmm("r ~ x + (1 | g)") }, tolerance: 1e-3, absolute: 1e-4 }),
  c("clmmAnova", "plain", [ref("one"), ref("two")], { r: "function(x) c(x$LR.stat[2], x$df[2], x$`Pr(>Chisq)`[2])", js: (f) => f.values[1].slice(3) }, { made: { one: clmm("r ~ 1 + (1 | g)"), two: clmm("r ~ x + (1 | g)") }, ...near }),
  c("coxme", "plain", [formula, ref("d")], CM, near),
  c("coxme", "options", ["Surv(time, alive) ~ m + a + (1 | g)", ref("d"), { ties: "breslow", weights: "w", levels: { alive: ["alive", "dead"], a: ["r", "q", "p"] }, vinit: [0.3], sparse: false, control: { iterMax: 60 }, naAction: "omit" }], CM, near),
  c("coxme", "fixed", [formula, { ...d }, { vfixed: [0.5], sparse: [5, 0.5] }], CM, near),
  c("coxmePredict", "lp", [ref("fit")], { r: "function(x) c(x)", js: (f) => f }, { made: { fit: coxme(formula) }, ...near }),
  c("coxmePredict", "risk", [ref("fit"), "risk"], { r: "function(x) c(x)", js: (f) => f }, { made: { fit: coxme(formula) }, ...near }),
  c("coxmeAnova", "plain", [ref("one"), ref("two")], { r: "function(x) c(x$loglik, x$Chisq[2], x$Df[2])", js: (f) => { const t = f.rows ?? f.table; return [t.map((v: Any) => v.loglik), t[1].chisq, t[1].df]; } }, { made: { one: { fn: "coxph", args: ["Surv(time, s) ~ x", ref("d")] }, two: coxme(formula) }, ...near }),
  c("simulateLmer", "plain", [ref("fit"), { nsim: 2, seed: 4 }], SIM, lmer),
  c("simulateLmer", "options", [ref("fit"), { useU: true, seed: null, newparams: { theta: [0.5], beta: [1, 2], sigma: 0.7 } }], SIM, { ...lmer, seed: 6 }),
  c("simulateLmer", "newdata", [ref("fit"), { seed: 1, reForm: "NA", newdata: { x: [0, 1, 0.5], g: ["g1", "g2", "new"] }, allowNewLevels: true }], SIM, lmer),
  c("simulateLmer", "all", [ref("fit"), { seed: 1, reForm: null }], SIM, lmer),
  c("simulateGlmer", "plain", [ref("fit"), { nsim: 2, seed: 4 }], SIM, glmer),
  c("simulateGlmer", "options", [ref("fit"), { useU: 1, seed: null, newparams: { theta: [0.5], beta: [1, 2] } }], SIM, { ...glmer, seed: 5 }),
  c("simulateGlmer", "gamma", [ref("fit"), { seed: 5, newparams: { sigma: 0.5 } }], SIM, { made: { fit: { fn: "glmer", args: ["pos ~ x + (1 | g)", ref("d"), { family: "Gamma", link: "log" }] } }, tolerance: 1e-3 }),
  c("simulateGlmer", "newdata", [ref("fit"), { seed: 1, reForm: "~(1 | g)", newdata: { x: [0, 1, 0.5], g: ["g1", "g2", "g3"] }, allowNewLevels: false }], SIM, glmer),
  c("bootMerLmer", "plain", [ref("fit"), fixed, { nsim: 3, seed: 2 }], BOOT, { ...lmer, codeArgs: [ref("fit"), ref("lme4::fixef"), { nsim: 3, seed: 2 }], tolerance: 1e-4, absolute: 1e-5 }),
  c("bootMerLmer", "semiparametric", [ref("fit"), fixed, { nsim: 3, seed: 2, useU: true, type: "semiparametric" }], BOOT, { ...lmer, codeArgs: [ref("fit"), ref("lme4::fixef"), { nsim: 3, seed: 2, useU: true, type: "semiparametric" }], tolerance: 1e-4, absolute: 1e-5 }),
  c("bootMerLmer", "form", [ref("fit"), fixed, { nsim: 2, seed: 2, reForm: "~0" }], BOOT, { ...lmer, codeArgs: [ref("fit"), ref("lme4::fixef"), { nsim: 2, seed: 2, reForm: "~0" }], tolerance: 1e-4, absolute: 1e-5 }),
  c("bootMerGlmer", "plain", [ref("fit"), fixed, { nsim: 2, seed: 2, useU: false, type: "parametric", reForm: null }], BOOT, { ...glmer, codeArgs: [ref("fit"), ref("lme4::fixef"), { nsim: 2, seed: 2, useU: false, type: "parametric", reForm: null }], tolerance: 1e-3, absolute: 1e-3 }),
  c("kenwardRoger", "plain", [ref("fit")], { r: "function(x) as.matrix(x)", js: (f) => f.vcovAdj }, lmer),
  c("emmprep", "plain", [ref("fit"), { df: 5, sigma: 0.2, measure: "RR" }], { r: "function(x) c(x@bhat, x@V)", js: (f) => [f.fit.beta.rows, f.fit.covariance] }, { made: { fit: { fn: "rma", args: [[0.1, 0.3, 0.2, 0.5, 0.4], [0.01, 0.02, 0.03, 0.02, 0.01], { mods: "~ z", data: { z: [1, 2, 3, 4, 6] } }] } }, tolerance: 1e-6 }),
];
