// The cases of the regression models beside lm and glm (src/rcode/regression.ts), in two areas.
//
// Written for rStats.js.

import { ref, type AreaCase, type Columns } from "./area.js";

const n = 48;
const seq = Array.from({ length: n }, (_, i) => i);
const round = (v: number, k = 1000): number => Math.round(k * v) / k;
const x = seq.map((i) => round(Math.cos(i * 1.7) * 1.5));
const z = seq.map((i) => round(Math.sin(i * 2.9 + 1)));
const g = seq.map((i) => ["a", "b", "c"][(i * 7 + (i >> 2)) % 3]!);
const noise = seq.map((i) => Math.sin(i * i * 1.1 + 0.3));
const latent = seq.map((i) => x[i]! * 0.6 + (g[i] === "b" ? 0.5 : 0) - 0.3 * z[i]! + noise[i]!);
const word = latent.map((v) => (v < -0.6 ? "low" : v < 0.5 ? "mid" : "top"));
const d: Columns = {
  x, z, g, word,
  r: latent.map((v) => (v < -0.6 ? "1" : v < 0.5 ? "2" : "3")),
  y: latent.map((v) => round(v + 2)),
  k: seq.map((i) => Math.max(0, Math.round(Math.exp(1.2 + 0.4 * x[i]! + 1.1 * noise[i]!)))),
  p: latent.map((v) => round(1 / (1 + Math.exp(-0.7 * v)))),
  w: seq.map((i) => 1 + (i % 3) / 2),
  m: x.map((v, i) => (i === 4 ? null : v)),
  id: seq.map((i) => 1 + Math.floor(i / 4)),
  t: seq.map((i) => 1 + (i % 4)),
  o: seq.map((i) => round(0.1 * Math.sin(i))),
  b: latent.map((v, i) => (v + Math.sin(i * 3.3) > 0 ? 1 : 0)),
  yes: latent.map((v, i) => (v + Math.sin(i * 3.3) > 0 ? "yes" : "no")),
};

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, frames: { d }, ...pair, ...more });
const made = (fn: string, ...args: unknown[]): { fn: string; args: unknown[] } => ({ fn, args });
const on = (fn: string, ...args: unknown[]): Pick<AreaCase, "made"> => ({ made: { fit: made(fn, ...args) } });
const near = { tolerance: 1e-6, absolute: 1e-7 };
const far = { tolerance: 1e-4, absolute: 1e-5 };
const NUM: Pair = { r: "function(x) c(x)", js: (f) => f };
const T = (m: Any): unknown => (Array.isArray(m) ? m : m.values);
const MAT: Pair = { r: "function(x) c(t(as.matrix(x)))", js: T };
/** The cells of a table of tests that are numbers in both */
const table = (r: string, js: (f: Any) => unknown): Pair => ({ r, js });
const nd = { x: [0, 1, -0.5], z: [0.2, 0, 1], g: ["a", "b", "c"] };

const levels = { r: ["1", "2", "3"] };
const CLM: Pair = { r: "function(x) c(coef(x), x$logLik)", js: (f) => [f.coefficients, f.logLik] };
const clm = on("clm", "r ~ x + g", ref("d"), { levels });
const NOM: Pair = table("function(x) c(t(as.matrix(x)[, 1:3])[-1], t(as.matrix(x)[-1, 4:5]))", (f) => [f.values.flatMap((v: Any) => v.slice(0, 3)).slice(1), f.values.slice(1).map((v: Any) => v.slice(3))]);
const SLICE: Pair = { r: "function(x) unlist(lapply(x, function(s) c(s[[1]], s$logLik)))", js: (f) => f.slices.map((s: Any) => [s.value, s.logLik]) };
const POLR = (formula: string) => made("polr", formula, ref("d"), { levels });
const MULT: Pair = { r: "function(x) c(t(coef(x)), x$deviance)", js: (f) => [f.coefficients, f.deviance] };
const multinom = on("multinom", "word ~ x + g", ref("d"));
const TAB = { counts: [12, 5, 7, 9, 4, 11, 8, 6], dim: [2, 2, 2], names: ["a", "b", "c"] };
const LOGLIN: Pair = { r: "function(x) c(x$lrt, x$pearson, x$df, x$fit, unlist(x$param))", js: (f) => [f.lrt, f.pearson, f.df, f.fit, (f.paramNames as string[]).map((k) => f.param[k])] };
const LOGLM: Pair = { r: "function(x) c(x$lrt, x$pearson, x$df, fitted(x))", js: (f) => [f.lrt, f.pearson, f.df, f.fit] };
const freq: Columns = { g: ["a", "b", "c", "a", "b", "c"], h: ["p", "p", "p", "q", "q", "q"], k: [5, 8, 3, 7, 4, 9] };
const NB: Pair = { r: "function(x) c(coef(x), x$theta, x$twologlik)", js: (f) => [f.coefficients, f.theta, f.twoLogLik ?? f.twologlik] };
const theta: Pair = { r: "function(x) c(x)", js: (f) => (typeof f === "number" ? f : f.theta) };
const poisson = on("glm", "k ~ x", ref("d"), { family: "poisson" });
const mu = seq.map((i) => round(3 + Math.cos(i)));
const NLS: Pair = { r: "function(x) c(coef(x), deviance(x))", js: (f) => [Object.values(f.coefficients), f.deviance] };
const curve: Columns = { conc: [0.02, 0.02, 0.06, 0.06, 0.11, 0.11, 0.22, 0.22, 0.56, 0.56, 1.1, 1.1], rate: [76, 47, 97, 107, 123, 139, 159, 152, 191, 201, 207, 200], w: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2] };
const start = { Vm: 200, K: 0.05 };
const mm = "rate ~ Vm * conc / (K + conc)";
const nls = { frames: { curve }, ...on("nls", mm, ref("curve"), { start }) };
const RLM: Pair = { r: "function(x) c(coef(x), x$s, x$w)", js: (f) => [Object.values(f.coefficients), f.scale, f.robustWeights] };
const RQ: Pair = { r: "function(x) c(coef(x))", js: (f) => { const b: Any[] = Object.values(f.coefficients); return Array.isArray(b[0]) ? b[0].map((_: Any, i: number) => b.map((v) => v[i])) : b; } };
const rq = on("rq", "y ~ x + z", ref("d"));
const TOBIT: Pair = { r: "function(x) c(coef(x), x$scale, x$loglik[2])", js: (f) => [f.coefficients, f.scale, Array.isArray(f.loglik) ? f.loglik[1] : f.loglik] };
const BETA: Pair = { r: "function(x) c(unlist(coef(x)), diag(vcov(x)), x$loglik)", js: (f) => [f.coefficients.mean, f.coefficients.precision, f.vcov.map((v: Any, i: number) => v[i]), f.loglik] };
const betareg = on("betareg", "p ~ x | z", ref("d"));
const GEE: Pair = { r: "function(x) c(coef(x), vcov(x))", js: (f) => [f.coefficients, f.covariance] };
const geeglm = on("geeglm", "y ~ x + z", ref("d"), { id: "id", corstr: "exchangeable" });

const MLE = { fn: "mle", args: [(p: Any) => (p.m - 3) ** 2 + (p.s - 1) ** 2 + p.m * p.s, { start: { m: 1, s: 2 }, control: { reltol: 1e-14 } }], r: "stats4::mle(function(m, s) (m - 3)^2 + (s - 1)^2 + m * s, start = list(m = 1, s = 2), control = list(reltol = 1e-14))" };
const X = x.map((v, i) => [v, z[i]!]);
const GLMNET: Pair = { r: "function(x) c(x$lambda, as.matrix(coef(x)))", js: (f) => [f.lambda, f.a0.map((a: number, i: number) => [a, f.beta[i]])] };
const CV: Pair = { r: "function(x) c(x$lambda, x$cvm, x$cvsd, x$lambda.min, x$lambda.1se)", js: (f) => [f.lambda, f.cvm, f.cvsd, f.lambdaMin, f.lambda1se] };
const GN = made("glmnet", X, d.y, { lambda: [0.3, 0.1, 0.02] });
const games: Columns = { a: ["u", "v", "w", "u", "t", "t"], b: ["v", "w", "u", "w", "u", "v"], w: [3, 2, 1, 4, 2, 3], l: [1, 2, 3, 1, 2, 2], one: [1, 0, 1, 0, 1, 0], ha: [1, 0, 1, 0, 0, 1], hb: [0, 1, 0, 0, 1, 0] };
const BTM: Pair = { r: "function(x) c(coef(x), deviance(x))", js: (f) => [f.coefficients, f.deviance] };
const QV = { estimate: [0, 1, 2], vcov: [[1, 0.2, 0.1], [0.2, 1.4, 0.3], [0.1, 0.3, 1.2]], names: ["a", "b", "c"] };
const even: Columns = { g: seq.slice(0, 24).map((i) => ["a", "b", "c"][i % 3]!), h: seq.slice(0, 24).map((i) => ["p", "q"][Math.floor(i / 3) % 2]!), y: (d.y as number[]).slice(0, 24) };

export const regressionCases: AreaCase[] = [
  c("clm", "plain", ["r ~ x + g", ref("d"), { levels }], CLM, near),
  c("clm", "options", ["word ~ m + g", { ...d }, { link: "probit", threshold: "symmetric", weights: "w", contrasts: { g: "contr.sum" }, naAction: "omit", maxIter: 200, levels: { word: ["low", "mid", "top"] } }], CLM, near),
  c("clm", "effects", ["r ~ x", { ...d }, { nominal: "~ z", scale: "~ g", levels }], CLM, near),
  c("clm", "start", ["r ~ x", ref("d"), { start: [-1, 1, 0], link: "cloglog", threshold: "flexible", levels }], CLM, near),
  c("clmAnova", "two", [ref("one"), ref("fit")], table("function(x) c(x$AIC, x$logLik, x$LR.stat[2], x$df[2], x$`Pr(>Chisq)`[2])", (f) => [f.values.map((v: Any) => v[1]), f.values.map((v: Any) => v[2]), f.values[1].slice(3)]), { made: { one: made("clm", "r ~ x", ref("d"), { levels }), ...clm.made }, ...near }),
  c("clmAnova", "type", [ref("fit"), { type: "II" }], MAT, { ...clm, ...near }),
  c("clmConfint", "wald", [ref("fit"), { method: "wald", level: 0.9, parm: [1, 3] }], MAT, { ...clm, ...near }),
  c("clmConfint", "profile", [ref("fit"), { parm: "x" }], MAT, { ...clm, tolerance: 1e-3 }),
  c("clmConvergence", "plain", [ref("fit")], { r: "function(x) c(coef(x)[, 1:2])", js: (f) => [f.coefficients.estimate, f.coefficients.stdErr] }, { ...clm, ...near }),
  c("clmNominalTest", "plain", [ref("fit"), { scope: ["g"] }], NOM, { ...clm, ...near }),
  c("clmScaleTest", "plain", [ref("fit"), { scope: "x" }], NOM, { ...clm, ...near }),
  c("clmPredict", "fit", [ref("fit"), { seFit: true, interval: true, level: 0.9 }], { r: "function(x) unlist(x)", js: (f) => [f.fit, f.seFit, f.lwr, f.upr] }, { ...clm, ...near }),
  c("clmPredict", "newdata", [ref("fit"), { newdata: nd, type: "prob" }], { r: "function(x) c(t(x$fit))", js: (f) => f.fit }, { ...clm, ...near }),
  c("clmSlice", "parm", [ref("fit"), { parm: "x", lambda: 2, grid: 5, quadApprox: false }], SLICE, { ...clm, ...near }),
  c("clmSlice", "position", [ref("fit"), { parm: 3, grid: 4 }], SLICE, { ...clm, ...near }),
  c("clmSummary", "plain", [ref("fit")], { r: "function(x) c(t(coef(x)))", js: (f) => f.values }, { ...clm, ...near }),
  c("clmVcov", "plain", [ref("fit")], MAT, { ...clm, ...near }),
  c("polrAnova", "plain", [ref("one"), ref("two")], table("function(x) c(x$`Resid. df`, x$`Resid. Dev`, x$`LR stat.`[2], x$`Pr(Chi)`[2])", (f) => [f.table["Resid. df"], f.table["Resid. Dev"], f.table["LR stat."][1], f.table["Pr(Chi)"][1]]), { made: { one: POLR("r ~ x"), two: POLR("r ~ x + g") }, ...near }),
  c("polrVcov", "plain", [ref("fit")], MAT, { made: { fit: POLR("r ~ x + g") }, ...near }),
  c("multinom", "plain", ["word ~ x + g", ref("d")], MULT, near),
  c("multinom", "options", ["r ~ m + g", { ...d }, { decay: 0.1, weights: "w", levels: { r: ["3", "2", "1"] }, contrasts: { g: "contr.sum" }, naAction: "exclude", maxit: 500 }], { ...MULT, r: "function(x) c(t(coef(x)))", js: (f) => f.coefficients }, near),
  c("multinomAnova", "plain", [ref("one"), ref("fit")], table("function(x) c(x$`Resid. df`, x$`Resid. Dev`, x$`LR stat.`[2], x$`Pr(Chi)`[2])", (f) => [f.residDf, f.residDev, f.lrStat[1], f.pValue[1]]), { made: { one: made("multinom", "word ~ x", ref("d")), ...multinom.made }, ...near }),
  c("multinomConfint", "plain", [ref("fit"), { level: 0.9 }], { r: "function(x) c(x[, 1, ], x[, 2, ])", js: (f) => [f.lower, f.upper] }, { ...multinom, ...near }),
  c("multinomPredict", "probs", [ref("fit"), { newdata: nd, type: "probs" }], MAT, { ...multinom, ...near }),
  c("multinomPredict", "class", [ref("fit"), { type: "class" }], { r: "function(x) as.integer(x)", js: (f) => f.map((v: string) => ["low", "mid", "top"].indexOf(v) + 1) }, multinom),
  c("multinomSummary", "plain", [ref("fit")], { r: "function(x) c(t(x$coefficients), t(x$standard.errors), t(x$Wald.ratios))", js: (f) => [f.coefficients, f.se, f.zValue] }, { ...multinom, ...near }),
  c("multinomVcov", "plain", [ref("fit")], { r: "function(x) c(x)", js: (f) => f.vcov }, { ...multinom, ...near }),
  c("loglin", "plain", [TAB, [[1, 2], 3]], LOGLIN),
  c("loglin", "options", [TAB, [[1, 2], [1, 3], [2, 3]], { start: [1, 1, 1, 1, 1, 1, 1, 2], eps: 1e-6, iter: 50 }], LOGLIN),
  c("loglm", "table", ["~ a + b * c", TAB, { eps: 1e-6, iter: 50, start: [1, 1, 1, 1, 1, 1, 1, 1] }], LOGLM),
  c("loglm", "frame", ["k ~ g + h", ref("d"), { levels: { g: ["c", "a", "b"], h: ["q", "p"] } }], LOGLM, { frames: { d: freq } }),
  c("loglm", "columns", ["k ~ g + h", { ...freq }], LOGLM),
  c("loglmAnova", "plain", [ref("one"), ref("two")], { r: "function(x) c(x[, 1], x[, 2], x[2:3, 3], x[2:3, 4], x[2:3, 5])", js: (f) => [f.deviance, f.df, f.deltaDeviance.slice(1), f.deltaDf.slice(1), f.p.slice(1)] }, { made: { one: made("loglm", "~ a + b + c", TAB), two: made("loglm", "~ a * b + c", TAB) } }),
  c("loglmResiduals", "plain", [ref("fit"), { type: "pearson" }], NUM, { made: { fit: made("loglm", "~ a + b + c", TAB) } }),
  c("glmNb", "plain", ["k ~ x + g", ref("d")], NB, near),
  c("glmNb", "options", ["k ~ m + g", { ...d }, { link: "sqrt", weights: "w", levels: { g: ["b", "a", "c"] }, contrasts: { g: "contr.sum" }, initTheta: 2, maxit: 200, naAction: "omit" }], NB, near),
  c("glmNb", "matrix", [x.map((v, i) => [v, z[i]!]), d.k, { offset: d.o, weights: d.w, start: [1, 0.3, 0], intercept: true }], NB, far),
  c("glmNb", "power", [x.map((v) => v + 3), d.k, { link: { power: 0.5 }, intercept: false }], NB, near),
  c("glmNbAnova", "plain", [ref("one"), ref("two")], { r: "function(x) c(x$theta, x[[4]], x$`LR stat.`[2], x$`Pr(Chi)`[2])", js: (f) => [f.rows.map((v: Any) => v.theta), f.rows.map((v: Any) => v.twoLogLik), f.rows[1].lrStatistic, f.rows[1].pValue] }, { made: { one: made("glmNb", "k ~ x", ref("d")), two: made("glmNb", "k ~ x + g", ref("d")) }, ...near }),
  c("thetaMl", "fit", [ref("fit")], theta, { ...poisson, ...near }),
  c("thetaMl", "values", [d.k, mu, { weights: d.w }], theta, near),
  c("thetaMd", "fit", [ref("fit")], theta, { ...poisson, ...near }),
  c("thetaMd", "values", [d.k, mu, 46, { weights: d.w }], theta, near),
  c("thetaMm", "fit", [ref("fit")], theta, { ...poisson, ...near }),
  c("thetaMm", "values", [d.k, mu, 46, { weights: d.w }], theta, near),
  c("negativeBinomial", "plain", [2, "sqrt"], { r: "function(x) c(x$variance(4), x$linkfun(4))", js: (f) => [4 + 16 / f.theta, f.link === "sqrt" ? 2 : NaN] }),
  c("negativeBinomial", "power", [1.5, { power: 0.5 }], { r: "function(x) x$linkfun(4)", js: (f) => 4 ** f.link.power }),
];

export const regressionMoreCases: AreaCase[] = [
  c("nls", "plain", [mm, ref("curve"), { start }], NLS, { frames: { curve }, ...near }),
  c("nls", "port", [mm, { ...curve }, { start: { Vm: 150, K: 0.05 }, algorithm: "port", lower: { Vm: 100 }, upper: [190, 1], weights: "w", naAction: "omit", control: { maxiter: 200, tol: 1e-9, minFactor: 1e-6, warnOnly: true, scaleOffset: 1 } }], NLS, { frames: { curve }, ...near }),
  c("nls", "selfstart", ["rate ~ SSmicmen(conc, Vm, K)", ref("curve")], NLS, { frames: { curve }, ...near }),
  c("nlsAnova", "plain", [ref("fit"), ref("two")], { r: "function(x) c(x$Res.Df, x$`Res.Sum Sq`, x$`F value`[2], x$`Pr(>F)`[2])", js: (f) => [f.table["Res.Df"], f.table["Res.Sum Sq"], f.table["F value"][1], f.table["Pr(>F)"][1]] }, { frames: { curve }, made: { ...nls.made, two: made("nls", `${mm} + base`, ref("curve"), { start: { ...start, base: 0 } }) }, ...near }),
  c("nlsConfint", "wald", [ref("fit"), { method: "wald", level: 0.9, parm: ["K"] }], MAT, { ...nls, ...near }),
  c("nlsConfint", "profile", [ref("fit")], MAT, { ...nls, tolerance: 1e-3 }),
  c("nlsConfint", "parm", [ref("fit"), { method: "profile", level: 0.9, parm: ["K"] }], MAT, { ...nls, tolerance: 1e-3 }),
  c("nlsPredict", "plain", [ref("fit"), { newdata: { conc: [0.1, 0.5] } }], NUM, { ...nls, ...near }),
  c("nlsSummary", "plain", [ref("fit")], { r: "function(x) c(t(coef(x)), x$sigma)", js: (f) => [f.coefficients.values, f.sigma] }, { ...nls, ...near }),
  c("nlsVcov", "plain", [ref("fit")], MAT, { ...nls, ...near }),
  c("getInitial", "plain", ["rate ~ SSmicmen(conc, Vm, K)", ref("curve")], { r: "function(x) unlist(x)", js: (f) => Object.values(f) }, { frames: { curve }, ...near }),
  ...([["SSasymp", 3, -2, -1], ["SSasympOff", 8, -0.5, 1], ["SSasympOrig", 6, -1], ["SSbiexp", 4, 0, 1.5, -2], ["SSfpl", 1, 10, 5, 1.2], ["SSgompertz", 10, 2, 0.7], ["SSlogis", 10, 5, 1.2], ["SSmicmen", 200, 0.06], ["SSweibull", 10, 8, -1, 1.5]] as const).map(([fn, ...p]) => c(fn, "plain", [[1, 2.5, 6], ...p], { r: "function(x) x", js: (f) => f.value })),
  c("SSfol", "plain", [4, [0.5, 2, 12], -2.5, 0.4, -3], { r: "function(x) x", js: (f) => f.value }),
  c("psiHuber", "plain", [[-3, 0, 1, 2], { k: 1.2 }], NUM),
  c("psiHuber", "deriv", [[-3, 0, 1, 2], { deriv: 1 }], NUM),
  c("psiHampel", "plain", [[-9, -5, 1, 3], { a: 1.5, b: 3, c: 7, deriv: 0 }], NUM),
  c("psiBisquare", "plain", [[-5, 0, 1, 3], { c: 4, deriv: 1 }], NUM),
  c("rlm", "plain", ["y ~ x + g", ref("d")], RLM, near),
  c("rlm", "options", ["y ~ m", { ...d }, { psi: "bisquare", c: 4.5, scaleEst: "Huber", k2: 1.4, weights: "w", wtMethod: "inv", init: "ls", naAction: "omit", maxit: 500, acc: 1e-10, method: "M" }], RLM, near),
  c("rlm", "case", ["y ~ x", ref("d"), { psi: "huber", k: 1.2, weights: "w", wtMethod: "case", scaleEst: "proposal 2", init: [2, 0.5] }], { r: "function(x) c(coef(x), x$s)", js: (f) => [Object.values(f.coefficients), f.scale] }, near),
  c("rlm", "hampel", ["y ~ x", ref("d"), { psi: "hampel", a: 1.5, b: 3, c: 7 }], RLM, near),
  c("rlmSummary", "plain", [ref("fit")], { r: "function(x) c(t(coef(x)))", js: (f) => f.values }, { ...on("rlm", "y ~ x + z", ref("d")), ...near }),
  c("rlmVcov", "plain", [ref("fit")], MAT, { ...on("rlm", "y ~ x + z", ref("d")), ...near }),
  c("rq", "plain", ["y ~ x + z", ref("d")], RQ, near),
  c("rq", "options", ["y ~ m + g", { ...d }, { tau: [0.3, 0.62], method: "fn", eps: 1e-10, maxit: 100, weights: "w", levels: { g: ["b", "a", "c"] }, contrasts: { g: "contr.sum" }, naAction: "omit" }], RQ, far),
  c("rqAnova", "nested", [ref("fit"), ref("one")], { r: "function(x) unlist(x$table)", js: (f) => [f.df, f.dfResidual, f.statistic, f.pValue] }, { made: { ...rq.made, one: made("rq", "y ~ x", ref("d")) }, ...near }),
  c("rqAnova", "taus", [ref("fit")], { r: "function(x) unlist(x$table)", js: (f) => [f.df, f.dfResidual, f.statistic, f.pValue] }, { ...on("rq", "y ~ x + z", ref("d"), { tau: [0.25, 0.5] }), ...near }),
  c("rqPredict", "plain", [ref("fit"), nd], NUM, { ...rq, ...near }),
  c("rqPredictInterval", "plain", [ref("fit"), nd, { interval: "confidence", type: "none", level: 0.9 }], { r: "function(x) c(x)", js: (f) => [f.fit, f.lower, f.upper] }, { ...rq, ...near }),
  c("rqSummary", "nid", [ref("fit"), { se: "nid", covariance: true, level: 0.9 }], { r: "function(x) c(t(coef(x)))", js: (f) => f.coefficients.map((v: Any) => [v.estimate, v.stdError, v.statistic, v.pValue]) }, { ...rq, ...near }),
  c("rqSummary", "ker", [ref("fit"), { se: "ker" }], { r: "function(x) c(t(coef(x)))", js: (f) => f.coefficients.map((v: Any) => [v.estimate, v.stdError, v.statistic, v.pValue]) }, { ...rq, ...near }),
  c("rqSummary", "rank", [ref("fit"), { se: "rank", level: 0.9, iid: true }], { r: "function(x) c(t(coef(x)))", js: (f) => f.coefficients.map((v: Any) => [v.estimate, v.lower, v.upper]) }, { ...rq, ...near }),
  c("rqSummary", "boot", [ref("fit"), { se: "boot", R: 50, bsmethod: "xy" }], { r: "function(x) c(t(coef(x)))", js: (f) => f.coefficients.map((v: Any) => [v.estimate, v.stdError, v.statistic, v.pValue]) }, { ...rq, ...near, seed: 3 }),
  c("tobit", "plain", ["y ~ x + g", ref("d"), { left: 1 }], TOBIT, near),
  c("tobit", "options", ["y ~ m", { ...d }, { left: 1, right: 3, dist: "logistic", weights: "w", naAction: "omit", control: { maxiter: 60, relTolerance: 1e-11, tolerChol: 1e-11 } }], TOBIT, near),
  c("tobit", "t", ["y ~ x", ref("d"), { left: 1, dist: "t", df: 5 }], TOBIT, near),
  c("tobit", "parms", ["y ~ x", ref("d"), { left: 1, dist: "t", parms: 6 }], TOBIT, near),
  c("tobitSummary", "plain", [ref("fit")], { r: "function(x) c(t(x$coefficients[, 1:4]))", js: (f) => f.estimate.map((v: number, i: number) => [v, f.se[i], f.z[i], f.p[i]]) }, { ...on("tobit", "y ~ x", ref("d"), { left: 1 }), ...near }),
  c("betareg", "plain", ["p ~ x + g", ref("d")], BETA, near),
  c("betareg", "options", ["p ~ m | z", { ...d }, { link: "probit", linkPhi: "log", type: "BC", weights: "w", naAction: "omit", maxit: 300 }], BETA, near),
  c("betaregSummary", "plain", [ref("fit")], { r: "function(x) c(t(coef(x)[[1]]), t(coef(x)[[2]]))", js: (f) => [f.mean, f.precision].map((t: Any) => t.estimate.map((v: number, i: number) => [v, t.se[i], t.z[i], t.p[i]])) }, { ...betareg, ...near }),
  c("betaregConfint", "plain", [ref("fit"), { level: 0.9 }], { r: "function(x) c(x)", js: (f) => [f.lower, f.upper] }, { ...betareg, ...near }),
  c("betaregPredict", "plain", [ref("fit"), { newdata: nd, type: "precision" }], NUM, { ...betareg, ...near }),
  c("betaregPredict", "quantile", [ref("fit"), { newdata: nd, type: "quantile", at: [0.25, 0.75], elementwise: false }], MAT, { ...betareg, ...near }),
  c("betaregResiduals", "plain", [ref("fit"), { type: "deviance" }], NUM, { ...betareg, ...near }),
  c("geeglm", "plain", ["y ~ x + g", ref("d"), { id: "id" }], GEE, near),
  c("geeglm", "options", ["yes ~ x + z", { ...d }, { id: "id", waves: "t", family: "binomial", link: "probit", corstr: "ar1", "std.err": "san.se", weights: "w", offset: "o", epsilon: 1e-11, maxit: 200, "scale.fix": false, naAction: "omit", levels: { yes: ["no", "yes"] } }], GEE, far),
  c("geeglm", "family", ["k ~ x", ref("d"), { id: "id", family: { family: "poisson", link: "log" }, corstr: "exchangeable" }], GEE, far),
  c("geeAnova", "one", [ref("fit"), { test: "Wald" }], { r: "function(x) c(t(as.matrix(x)))", js: (f) => f.values }, { ...geeglm, ...far }),
  c("geeAnova", "two", [ref("fit"), ref("one")], { r: "function(x) c(x$Df, x$X2, x[[3]])", js: (f) => f.values }, { made: { ...geeglm.made, one: made("geeglm", "y ~ x", ref("d"), { id: "id", corstr: "exchangeable" }) }, ...far }),
  c("geeSummary", "plain", [ref("fit")], { r: "function(x) c(t(as.matrix(coef(x))))", js: (f) => f.values }, { ...geeglm, ...far }),
  c("geeQIC", "plain", [ref("fit")], { r: "function(x) c(x)", js: (f) => [f.QIC, f.QICu, f.Q, f.CIC, f.params, f.QICC] }, { ...geeglm, ...far }),
  c("geePredict", "plain", [ref("fit"), { newdata: nd, type: "response" }], NUM, { ...geeglm, ...far }),
  c("geeVcov", "plain", [ref("fit")], MAT, { ...geeglm, ...far }),
  c("geeVcov", "naive", [ref("fit"), { type: "naive" }], MAT, { ...geeglm, ...far }),
  c("mle", "plain", [(p: Any) => (p.m - 3) ** 2 + (p.s - 1) ** 2 + p.m * p.s, { start: { m: 1, s: 2 }, nobs: 10, control: { reltol: 1e-14 } }], { r: "function(x) c(coef(x), vcov(x), logLik(x))", js: (f) => [Object.values(f.coef), f.vcov, f.logLik] }, { codeArgs: [ref("function(m, s) (m - 3)^2 + (s - 1)^2 + m * s"), { start: { m: 1, s: 2 }, nobs: 10, control: { reltol: 1e-14 } }], ...far }),
  c("mleSummary", "plain", [ref("fit")], { r: "function(x) c(t(coef(x)), x@m2logL)", js: (f) => [f.estimate.map((v: number, i: number) => [v, f.stdError[i]]), f.m2logL] }, { made: { fit: MLE }, ...far }),
  c("mleProfile", "plain", [ref("fit"), { which: [1], alpha: 0.05, zmax: 2, del: 0.5 }], { r: "function(x) x@profile[[1]]$z", js: (f) => f[0].z }, { made: { fit: MLE }, ...far }),
  c("mleProfile", "steps", [ref("fit"), { maxsteps: 50 }], { r: "function(x) c(x@profile[[1]]$z, x@profile[[2]]$z)", js: (f) => [f[0].z, f[1].z] }, { made: { fit: MLE }, ...far }),
  c("mleConfint", "spline", [ref("fit"), { method: "spline", level: 0.9 }], { r: "function(x) c(x)", js: (f) => [f.lower, f.upper] }, { made: { fit: MLE }, ...far }),
  c("mleConfint", "exact", [ref("fit"), { parm: [1] }], { r: "function(x) c(x)", js: (f) => [f.lower, f.upper] }, { made: { fit: MLE }, tolerance: 1e-3 }),
  c("mle", "box", [(p: Any) => (p.m - 3) ** 2 + (p.s - 1) ** 2 + p.m * p.s, { start: { m: 1, s: 2 }, method: "L-BFGS-B", lower: { s: 0 }, upper: { m: 1.5 } }], { r: "function(x) c(coef(x), logLik(x))", js: (f) => [Object.values(f.coef), f.logLik] }, { codeArgs: [ref("function(m, s) (m - 3)^2 + (s - 1)^2 + m * s"), { start: { m: 1, s: 2 }, method: "L-BFGS-B", lower: { s: 0 }, upper: { m: 1.5 } }], ...far }),
  c("mle", "bounds", [(p: Any) => (p.m - 3) ** 2 + (p.s - 1) ** 2 + p.m * p.s, { start: { m: 1, s: 2 }, method: "L-BFGS-B", lower: { m: 0 }, upper: { m: 2 }, control: { lmm: 6, factr: 10, pgtol: 0, maxit: 200 }, fixed: { s: 1.5 } }], { r: "function(x) c(coef(x), logLik(x))", js: (f) => [Object.values(f.coef), f.logLik] }, { codeArgs: [ref("function(m, s) (m - 3)^2 + (s - 1)^2 + m * s"), { start: { m: 1, s: 2 }, method: "L-BFGS-B", lower: { m: 0 }, upper: { m: 2 }, control: { lmm: 6, factr: 10, pgtol: 0, maxit: 200 }, fixed: { s: 1.5 } }], ...far }),
  c("glmnet", "plain", [X, d.y, { nlambda: 6 }], GLMNET, far),
  c("glmnet", "options", [ref("X"), d.y, { family: "gaussian", alpha: 0.5, lambda: [0.3, 0.1, 0.01], standardize: false, intercept: false, weights: d.w, offset: d.o, penaltyFactor: [1, 2], lowerLimits: -1, upperLimits: [0.5, 1], thresh: 1e-13, maxit: 200000 }], GLMNET, { values: { X }, ...far }),
  c("glmnet", "binomial", [X, d.yes, { family: "binomial", nlambda: 5, lambdaMinRatio: 0.05, dfmax: 2, pmax: 2, levels: { y: ["yes", "no"] } }], GLMNET, far),
  c("glmnet", "multinomial", [X, d.word, { family: "multinomial", typeMultinomial: "grouped", lambda: [0.1, 0.02] }], { r: "function(x) c(x$lambda, x$dev.ratio)", js: (f) => [f.lambda, f.devRatio] }, far),
  c("cvGlmnet", "plain", [X, d.y, { foldid: d.t, nlambda: 6, typeMeasure: "mae", grouped: true, keep: true }], CV, far),
  c("cvGlmnet", "folds", [X, d.b, { foldid: seq.map((i) => i % 3), family: "binomial", nlambda: 5, typeMeasure: "class" }], CV, far),
  c("cvGlmnet", "options", [X, d.y, { foldid: d.t, alpha: 0.5, lambda: [0.3, 0.1, 0.01], standardize: false, intercept: true, weights: d.w, offset: d.o, penaltyFactor: [1, 2], lowerLimits: -1, upperLimits: [0.5, 1], thresh: 1e-13, maxit: 200000, typeMeasure: "mse" }], CV, far),
  c("cvGlmnet", "multinomial", [X, d.word, { foldid: d.t, family: "multinomial", typeMultinomial: "ungrouped", nlambda: 4, lambdaMinRatio: 0.05, dfmax: 2, pmax: 2, levels: { y: ["top", "mid", "low"] }, typeMeasure: "deviance" }], CV, far),
  c("glmnetCoef", "plain", [ref("fit"), [0.1, 0.02]], { r: "function(x) c(as.matrix(x))", js: (f) => f }, { made: { fit: GN }, ...far }),
  c("glmnetPredict", "plain", [ref("fit"), [[1, 0], [0.5, 1]], { s: [0.1, 0.02], type: "response" }], { r: "function(x) c(x)", js: (f) => f }, { made: { fit: GN }, ...far }),
  c("glmnetPredict", "offset", [ref("fit"), [[1, 0], [0.5, 1]], { s: 0.1, offset: [0.5, 1] }], { r: "function(x) c(x)", js: (f) => f }, { made: { fit: made("glmnet", X, d.y, { lambda: [0.3, 0.1], offset: d.o }) }, ...far }),
  c("btm", "counts", [ref("games"), { outcome: ["w", "l"], player1: "a", player2: "b" }], BTM, { frames: { games }, ...near }),
  c("btm", "numbers", [{ ...games, a: games.a!.map((v) => ({ t: 10, u: 9, v: 2, w: 1 })[v as string]!), b: games.b!.map((v) => ({ t: 10, u: 9, v: 2, w: 1 })[v as string]!) }, { outcome: ["w", "l"], player1: "a", player2: "b", formula: "~ .." }], BTM, near),
  c("btm", "options", [{ ...games }, { outcome: ["w", "l"], player1: "a", player2: "b", refcat: "w", link: "probit", levels: ["w", "v", "u", "t"] }], BTM, { frames: { games }, ...near }),
  c("btm", "home", [ref("games"), { outcome: "one", player1: "a", player2: "b", formula: "~ .. + home", contestCovariates: { home: ["ha", "hb"] }, levels: { players: ["t", "u", "v", "w"] } }], BTM, { frames: { games }, ...near }),
  c("btm", "predictors", [ref("games"), { outcome: ["w", "l"], player1: "a", player2: "b", formula: "~ size[..]", predictors: { size: [1, 3, 2, 5] } }], BTM, { frames: { games }, ...near }),
  c("btAbilities", "plain", [ref("fit")], { r: "function(x) c(x[, 1], x[, 2])", js: (f) => [f.ability ?? f.abilities, f.se ?? f.stdError] }, { frames: { games }, ...on("btm", ref("games"), { outcome: ["w", "l"], player1: "a", player2: "b" }), ...near }),
  c("countsToBinomial", "plain", [[[0, 3, 1], [2, 0, 4], [5, 1, 0]], ["a", "b", "c"]], { r: "function(x) c(x$win1, x$win2)", js: (f) => [f.win1, f.win2] }),
  c("qvcalc", "plain", [QV], { r: "function(x) c(x$qvframe$quasiSE, x$qvframe$quasiVar)", js: (f) => [f.quasiSE, f.quasiVar] }, near),
  c("worstErrors", "plain", [ref("fit")], { r: "function(x) c(x)", js: (f) => f }, { made: { fit: made("qvcalc", QV) }, ...near }),
  c("line", "plain", [d.x, d.y, { iter: 3 }], { r: "function(x) c(coef(x), residuals(x))", js: (f) => [f.coefficients, f.residuals] }),
  c("line", "one", [d.y], { r: "function(x) coef(x)", js: (f) => f.coefficients }),
  c("alias", "plain", [ref("fit"), { complete: true, partial: false }], { r: "function(x) c(t(x$Complete))", js: (f) => f.complete.values }, { ...on("lm", "y ~ x + z + I(x + 2 * z)", ref("d")), absolute: 1e-10 }),
  c("dummyCoef", "plain", [ref("fit"), ref("d"), { useNa: true, contrasts: {} }], { r: "function(x) unlist(x)", js: (f) => Object.values(f).map((v: Any) => v.values) }, on("lm", "y ~ g + word", ref("d"))),
  c("modelTables", "effects", [ref("fit"), ref("d"), { type: "effects", se: true, cterms: ["g"] }], { r: "function(x) c(x$tables$g, x$se[['g']])", js: (f) => [f.tables.g.values, f.se.g] }, { frames: { d: even }, ...on("aov", "y ~ g + h", ref("d")) }),
  c("modelTables", "means", [ref("fit"), ref("d"), { type: "means" }], { r: "function(x) c(x$tables$g, x$tables$h)", js: (f) => [f.tables.g.values, f.tables.h.values] }, { frames: { d: even }, ...on("aov", "y ~ g + h", ref("d")) }),
  c("proj", "plain", [ref("fit"), { onedf: true, unweightedScale: false }], { r: "function(x) c(t(x))", js: (f) => f.values }, { frames: { d: even }, ...on("aov", "y ~ g + h", ref("d")), absolute: 1e-10 }),
  c("replications", "plain", ["~ g + h", ref("d")], { r: "function(x) unlist(x)", js: (f) => Object.values(f.replications) }, { frames: { d: even } }),
  c("replications", "data", ["y ~ g + h", { ...even }], { r: "function(x) unlist(x)", js: (f) => Object.values(f.replications) }),
  c("seContrast", "groups", [ref("fit"), [even.g!.map((v) => v === "a"), even.g!.map((v) => v === "b")], { coef: [1, -1] }], NUM, { frames: { d: even }, ...on("aov", "y ~ g + h", ref("d")) }),
  c("seContrast", "matrix", [ref("fit"), even.g!.map((v) => [v === "a" ? 1 : v === "b" ? -1 : 0])], NUM, { frames: { d: even }, ...on("aov", "y ~ g + h", ref("d")) }),
  c("simulateLm", "plain", [ref("fit"), { nsim: 2, seed: 4 }], { r: "function(x) c(as.matrix(x))", js: (f) => f }, on("lm", "y ~ x", ref("d"))),
  c("simulateGlm", "plain", [ref("fit"), { nsim: 2, seed: 4 }], { r: "function(x) c(as.matrix(x))", js: (f) => f }, poisson),
  c("simulateGlm", "seedless", [ref("fit")], { r: "function(x) c(as.matrix(x))", js: (f) => f }, { ...poisson, seed: 9 }),
  c("geeglm", "user", ["y ~ x", ref("d"), { id: "id", corstr: "userdefined", zcor: seq.slice(0, 12).flatMap(() => [[1, 0], [1, 1], [1, 2], [1, 0], [1, 1], [1, 0]]), "scale.value": 1 }], GEE, far),
  ...([
    ["bfgs", "BFGS", { maxit: 200, reltol: 1e-14, abstol: -1e300, parscale: [1, 2], fnscale: 1, ndeps: [1e-3, 1e-3], type: 1 }],
    ["simplex", "Nelder-Mead", { alpha: 1.1, beta: 0.4, gamma: 1.9, reltol: 1e-12 }],
    ["annealing", "SANN", { temp: 5, tmax: 5, maxit: 500 }],
  ] as const).map(([name, method, control]) => c("mle", name, [(p: Any) => (p.m - 3) ** 2 + (p.s - 1) ** 2 + p.m * p.s, { start: { m: 1, s: 2 }, method, control }], { r: "function(x) c(coef(x), logLik(x))", js: (f) => [Object.values(f.coef), f.logLik] }, { codeArgs: [ref("function(m, s) (m - 3)^2 + (s - 1)^2 + m * s"), { start: { m: 1, s: 2 }, method, control }], seed: 3, tolerance: 1e-6, absolute: 1e-6 })),
];
