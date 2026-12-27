// The cases of the time series functions (src/rcode/timeseries.ts), in two areas: the models and the rest.
//
// Written for rStats.js.

import { ref, type AreaCase } from "./area.js";

const seq = Array.from({ length: 60 }, (_, i) => i);
const round = (v: number): number => Math.round(100 * v) / 100;
/** A quarterly series with a trend and a season */
const q = seq.map((i) => round(50 + 0.6 * i + [4, -2, -5, 3][i % 4]! + 2.5 * Math.sin(i * i * 1.3) + 1.5 * Math.sin(i / 3)));
/** An autoregression */
const a: number[] = [];
seq.forEach((i) => a.push(round(0.6 * (a[i - 1] ?? 0) + 2 * Math.sin(i * i * 0.9 + 1))));
const y = a.map((v) => round(v + 20));
/** A random walk */
const walk: number[] = [];
seq.forEach((i) => walk.push(round((walk[i - 1] ?? 100) + 1.5 * Math.sin(i * i * 1.7 + 2))));
const g = seq.map((i) => round(Math.cos(i * 1.1)));
const miss = (v: number[], ...at: number[]): (number | null)[] => v.map((w, i) => (at.includes(i) ? null : w));

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
const made = (fn: string, ...args: unknown[]): Pick<AreaCase, "made"> => ({ made: { fit: { fn, args } } });
const near = { tolerance: 1e-6, absolute: 1e-7 };
const far = { tolerance: 1e-4, absolute: 1e-4 };
/** R stops at a lower likelihood for this series (D0802): the same model, with forecasts some per cent apart */
const worse = { tolerance: 0.05 };
const V: Pair = { r: "function(x) as.vector(x)", js: (f) => f };
const HT: Pair = { r: "function(x) c(x$statistic, x$parameter, x$p.value)", js: (f) => [f.statistic, f.parameter, f.pValue] };
const STAT: Pair = { r: "function(x) c(x$statistic, x$p.value)", js: (f) => [f.statistic, f.pValue] };
const FC: Pair = { r: "function(x) c(x$mean, x$lower, x$upper)", js: (f) => { const n = f.mean.length, k = f.lower[0].length, by = (m: number[][]) => (m.length === n ? Array.from({ length: k }, (_, j) => m.map((row) => row[j])) : m); return [f.mean, by(f.lower), by(f.upper)]; } };
const MEAN: Pair = { r: "function(x) c(x$mean)", js: (f) => f.mean };
const ARIMA: Pair = { r: "function(x) c(coef(x), x$sigma2, x$loglik)", js: (f) => [f.coef, f.sigma2, f.loglik] };
const ARIMA0: Pair = { ...ARIMA, r: "function(x) c(x$coef, x$sigma2, x$loglik)" };
const SPEC: Pair = { r: "function(x) c(x$freq, x$spec)", js: (f) => [f.freq, f.spec] };
const ACF: Pair = { r: "function(x) c(x$lag, x$acf)", js: (f) => [f.lag, f.acf] };
const CX: Pair = { r: "function(x) c(Re(x), Im(x))", js: (f) => [f.re, f.im] };
const ETS: Pair = { r: "function(x) c(x$loglik, x$aicc)", js: (f) => [f.loglik, f.aicc] };
const KER: Pair = { r: "function(x) c(x$coef, x$m)", js: (f) => [f.coef, f.m] };
const KF: Pair = { r: "function(x) c(x$Lik, x$s2)", js: (f) => [f.Lik, f.s2] };
const STL: Pair = { r: "function(x) c(x$time.series)", js: (f) => [f.seasonal, f.trend, f.remainder] };
const k = { fn: "kernel", args: ["daniell", { m: 2 }] };
const mod = { made: { mod: { fn: "makeArima", args: [[0.5], [0.3], [1]] } } };
const model = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [20], P: [[2]], Pn: [[2]] };
const mstl = { made: { fit: { fn: "mstl", args: [q, { frequency: 4 }] } }, tolerance: 1e-8, absolute: 1e-9 };
const ar1 = made("arima", y, { order: [1, 0, 0] });

export const timeseriesModelCases: AreaCase[] = [
  c("ar", "plain", [y], { r: "function(x) c(x$order, x$ar, x$var.pred)", js: (f) => [f.order, f.ar, f.varPred] }),
  c("ar", "burg", [y, { method: "burg", orderMax: 3, aic: false, demean: true, varMethod: 2 }], { r: "function(x) c(x$order, x$ar, x$var.pred)", js: (f) => [f.order, f.ar, f.varPred] }),
  c("ar", "mle", [y, { method: "mle", orderMax: 1, aic: false }], { r: "function(x) c(x$order, x$ar)", js: (f) => [f.order, f.ar] }, { tolerance: 1e-3 }),
  c("ar", "ols", [y, { method: "ols", orderMax: 2 }], { r: "function(x) c(x$order, x$ar)", js: (f) => [f.order, f.ar] }),
  c("predictAr", "plain", [ref("fit"), 3], { r: "function(x) c(x$pred, x$se)", js: (f) => [f.pred, f.se] }, made("ar", y)),
  c("arima", "plain", [y, { order: [1, 0, 1] }], ARIMA, far),
  c("arima", "seasonal", [q, { order: [0, 1, 1], seasonal: { order: [0, 1, 1], period: 4 }, transformPars: true, method: "ML", kappa: 1e6, hessian: "R" }], ARIMA, far),
  c("arima", "xreg", [miss(y, 7), { order: [1, 0, 0], seasonal: [1, 0, 0], frequency: 4, xreg: [g], xregNames: ["g"], includeMean: true, init: [0.4, 0, 20, 0] }], ARIMA, far),
  c("arima", "css", [y, { order: [2, 0, 0], method: "CSS", nCond: 3, fixed: [NaN, 0, NaN], transformPars: false }], { r: "function(x) c(coef(x), x$sigma2)", js: (f) => [f.coef, f.sigma2] }, far),
  c("arima0", "plain", [y, { order: [1, 0, 0], includeMean: true, delta: -1 }], ARIMA0, far),
  c("arima0", "seasonal", [q, { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 4 }], ARIMA0, { tolerance: 1e-3 }),
  c("forecastArima", "plain", [walk, { order: [1, 1, 0], includeDrift: true }], ARIMA, far),
  c("forecastArima", "options", [q, { order: [1, 0, 0], seasonal: [0, 1, 1], frequency: 4, includeConstant: true, method: "CSS-ML", lambda: 0.5, biasadj: true }], ARIMA, far),
  c("forecastArima", "xreg", [y, { order: [1, 0, 0], xreg: [g], xregNames: ["g"], includeMean: false }], ARIMA, far),
  c("arimaorder", "plain", [ref("fit")], { r: "function(x) c(x)", js: (f) => Object.values(f) }, made("forecastArima", walk, { order: [1, 1, 0] })),
  c("autoArima", "plain", [walk], ARIMA, far),
  c("autoArima", "options", [q, { frequency: 4, d: 1, D: 1, maxP: 2, maxQ: 2, maxSeasonalP: 1, maxSeasonalQ: 1, maxOrder: 4, startP: 1, startQ: 1, startSeasonalP: 0, startSeasonalQ: 1, ic: "bic", stepwise: true, nmodels: 50, approximation: false, allowdrift: false, allowmean: true, seasonal: true }], ARIMA, far),
  c("autoArima", "tests", [y, { maxD: 1, maxSeasonalD: 0, stationary: false, test: "adf", seasonalTest: "ocsb", alpha: 0.1, lambda: 0.5, biasadj: true, xreg: [g], xregNames: ["g"], maxP: 2, maxQ: 1 }], ARIMA, far),
  c("predictArima", "plain", [ref("fit"), 3], { r: "function(x) c(x$pred, x$se)", js: (f) => [f.pred, f.se] }, { ...ar1, ...far }),
  c("predictArima", "xreg", [ref("fit"), 2, { newxreg: [[0.5, 1]] }], { r: "function(x) c(x$pred, x$se)", js: (f) => [f.pred, f.se] }, { ...made("arima", y, { order: [1, 0, 0], xreg: [g] }), ...far }),
  c("forecastFromArima", "plain", [ref("fit"), { h: 3, level: [80, 95], biasadj: false }], FC, { ...made("forecastArima", walk, { order: [1, 1, 0] }), ...far }),
  c("forecastFromArima", "xreg", [ref("fit"), { h: 2, xreg: [[0.5, 1]] }], FC, { ...made("forecastArima", y, { order: [1, 0, 0], xreg: [g] }), ...far }),
  c("arimaSim", "plain", [{ ar: [0.7], ma: [0.3] }, 5, { sd: 2 }], V, { seed: 4 }),
  c("arimaSim", "options", [{ ar: [0.5], order: [1, 1, 0] }, 4, { innov: [0.1, -0.2, 0.3, 1], nStart: 3, startInnov: [0, 1, 0.5] }], V, { seed: 1 }),
  c("arimaSim", "generator", [{ ma: [0.4] }, 4, { randGen: (n: number) => Array.from({ length: n }, (_, i) => i + 1) }], V, { codeArgs: [{ ma: [0.4] }, 4, { randGen: ref("function(n, ...) seq_len(n)") }] }),
  c("ets", "plain", [walk, { model: "ANN" }], ETS, far),
  c("ets", "options", [q, { frequency: 4, model: "ZZA", damped: false, additiveOnly: true, allowMultiplicativeTrend: false, restrict: true, ic: "bic", nmse: 4, optCrit: "lik" }], ETS, worse),
  c("ets", "fixed", [q, { frequency: 4, model: "AAA", damped: true, alpha: 0.3, beta: 0.1, gamma: 0.05, phi: 0.9, lambda: 0.5, biasadj: true }], ETS, { tolerance: 1e-3 }),
  c("forecastEts", "plain", [ref("fit"), { h: 3, level: [90], biasadj: false, npaths: 100, seed: 1 }], FC, { ...made("ets", walk, { model: "ANN" }), tolerance: 1e-3 }),
  c("forecast", "series", [walk, { h: 2, level: [80, 95] }], FC, { tolerance: 1e-2 }),
  c("forecast", "frequency", [q, { frequency: 4 }], MEAN, worse),
  c("forecast", "fit", [ref("fit"), { h: 2 }], FC, { ...ar1, ...far }),
  c("ses", "plain", [walk, { h: 2, level: [80, 95] }], FC, { tolerance: 1e-3 }),
  c("ses", "alpha", [y, { h: 2, initial: "simple", alpha: 0.3 }], FC, near),
  c("holt", "plain", [q, { h: 2 }], FC, { tolerance: 1e-2 }),
  c("holt", "options", [q, { h: 2, level: [90], damped: true, exponential: false, initial: "optimal" }], FC, { tolerance: 1e-2 }),
  c("hw", "plain", [q, { frequency: 4, h: 5, seasonal: "additive", damped: false, level: [95], initial: "optimal" }], FC, worse),
  c("meanf", "plain", [y, { h: 2, level: [80, 95] }], FC),
  c("naive", "plain", [y, { h: 2, level: [90] }], FC),
  c("snaive", "plain", [q, { frequency: 4, h: 5, level: [80, 95] }], FC),
  c("rwf", "plain", [q, { h: 3, drift: true, level: [80, 95], lag: 1 }], FC),
  c("stlf", "plain", [q, { frequency: 4, h: 5, level: [80, 95] }], FC, worse),
  c("thetaf", "plain", [walk, { h: 3, level: [80, 95] }], FC, { tolerance: 1e-3 }),
  c("thetaf", "seasonal", [q, { frequency: 4, h: 3 }], MEAN, { tolerance: 1e-3 }),
  c("croston", "plain", [[0, 1, 0, 3, 0, 2, 0, 0, 4], { h: 2, alpha: 0.2, type: "sba" }], MEAN),
  c("holtWinters", "plain", [q, { frequency: 4 }], { r: "function(x) c(x$alpha, x$beta, x$gamma, x$SSE)", js: (f) => [f.alpha, f.beta, f.gamma, f.SSE] }, far),
  c("holtWinters", "options", [q, { frequency: 4, seasonal: "multiplicative", alpha: 0.3, startPeriods: 3, lStart: 50, bStart: 0.5, sStart: [1.05, 0.98, 0.95, 1.02] }], { r: "function(x) c(x$alpha, x$SSE)", js: (f) => [f.alpha, f.SSE] }, far),
  c("holtWinters", "exponential", [y, { beta: false, gamma: false }], { r: "function(x) c(x$alpha, x$SSE)", js: (f) => [f.alpha, f.SSE] }, far),
  c("predictHoltWinters", "plain", [ref("fit"), { nAhead: 3, predictionInterval: true, level: 0.9 }], { r: "function(x) c(x)", js: (f) => [f.fit, f.upr, f.lwr] }, { ...made("holtWinters", q, { frequency: 4 }), ...far }),
  c("structTS", "plain", [walk, { type: "level" }], { r: "function(x) c(x$coef, x$loglik)", js: (f) => [Object.values(f.coef), f.loglik] }, { tolerance: 1e-3, absolute: 1e-3 }),
  c("structTS", "options", [walk, { type: "level", frequency: 1, init: [1, 0.5], fixed: [NaN, 0.1], optimControl: { maxit: 200, reltol: 1e-8, abstol: -1e300, parscale: 1, fnscale: 1, ndeps: 1e-3, alpha: 1, beta: 0.5, gamma: 2, type: 1, lmm: 5, factr: 1e4, pgtol: 0, temp: 10, tmax: 10 } }], { r: "function(x) c(x$coef, x$loglik)", js: (f) => [Object.values(f.coef), f.loglik] }, { tolerance: 1e-3, absolute: 1e-3 }),
  c("tsSmooth", "plain", [ref("fit")], V, { ...made("structTS", walk, { type: "level" }), js: (f: Any) => f.level, tolerance: 1e-3 }),
  c("naKalman", "level", [miss(walk, 5, 20), { type: "level" }], V, { tolerance: 1e-3 }),
  c("naKalman", "season", [miss(q, 5, 20), { frequency: 4, type: "BSM" }], V, { tolerance: 1e-3 }),
  c("stlm", "ets", [q, { frequency: 4, method: "ets", etsModel: "ANN", sWindow: 7, robust: false }], { r: "function(x) c(x$model$loglik, x$model$aicc)", js: (f) => [f.model.loglik, f.model.aicc] }, { tolerance: 1e-3 }),
  c("stlm", "lambda", [q, { frequency: 4, method: "arima", sWindow: "periodic", lambda: 0.5, biasadj: true }], { r: "function(x) c(x$model$loglik)", js: (f) => f.model.loglik }, { tolerance: 1e-3 }),
  c("forecastStlm", "plain", [ref("fit"), { h: 3, level: [80, 95] }], FC, { ...made("stlm", q, { frequency: 4, etsModel: "ANN", sWindow: 7 }), tolerance: 1e-3 }),
  c("tslm", "plain", [q, { frequency: 4 }], { r: "function(x) coef(x)", js: (f) => f.coefficients }, near),
  c("tslm", "trend", [y, { trend: true, season: false }], { r: "function(x) coef(x)", js: (f) => f.coefficients }, near),
  c("cvLm", "plain", [g.map((v, i) => [v, i]), y], { r: "function(x) c(x)", js: (f) => Object.values(f) }, near),
];

export const timeseriesCases: AreaCase[] = [
  c("accuracy", "plain", [{ y, fitted: y.map((v, i) => v - Math.sin(i)) }], { r: "function(x) c(x[1, 1:7])", js: (f) => Object.values(f.training) }),
  c("accuracy", "test", [{ y: q, fitted: q.map((v, i) => v - Math.sin(i)) }, { frequency: 4, test: { y: [80, 82, 90], forecast: [81, 84, 88] } }], { r: "function(x) c(t(x[, 1:6]))", js: (f) => [f.training, f.test].map((t) => ["ME", "RMSE", "MAE", "MPE", "MAPE", "MASE"].map((n) => t[n])) }),
  c("acf", "plain", [y, { lagMax: 6, ci: 0.9 }], ACF),
  c("acf", "options", [miss(y, 4), { type: "covariance", demean: false, naAction: "pass", lagMax: 4 }], ACF),
  c("ccf", "plain", [y, g, { lagMax: 3, type: "covariance", demean: true, naAction: "fail", ci: 0.9 }], ACF),
  c("pacf", "plain", [y, { lagMax: 5, naAction: "pass" }], ACF),
  c("acf2Ar", "plain", [[1, 0.6, 0.3, 0.1]], { r: "function(x) c(t(x))", js: (f) => f.flat() }),
  c("adfTest", "plain", [y, { alternative: "explosive", k: 2 }], HT),
  c("kpssTest", "plain", [walk, { null: "Trend", lshort: false }], HT),
  c("ppTest", "plain", [y, { alternative: "stationary", type: "Z(t_alpha)", lshort: true }], HT),
  c("poTest", "plain", [y.map((v, i) => [v, walk[i]!]), { demean: false, lshort: false }], HT),
  c("jarqueBeraTest", "plain", [y], HT),
  c("runsTest", "plain", [y.map((v) => v > 20), { alternative: "less" }], STAT),
  c("terasvirtaTest", "plain", [y, { lag: 2, type: "Chisq", scale: true }], HT, near),
  c("whiteTest", "plain", [y, { lag: 1, qstar: 2, q: 8, range: 3, type: "Chisq", scale: true, seed: 5 }], HT, near),
  c("armaAcf", "plain", [[0.5, -0.3], [0.4], { lagMax: 4 }], V),
  c("armaAcf", "pacf", [[0.5], [], { lagMax: 4, pacf: true }], V),
  c("armaToMa", "plain", [[1, -0.25], [1], 5], V),
  c("bizdays", "plain", [{ startYear: 2024, startPeriod: 3, n: 5, frequency: 12, finCenter: "London" }], V),
  c("easter", "plain", [{ startYear: 2024, startPeriod: 2, n: 8, frequency: 4, easterMon: true }], V),
  c("monthdays", "plain", [{ startYear: 2023, startPeriod: 2, n: 5, frequency: 4 }], V),
  c("fourier", "plain", [{ frequency: 4, K: 2, n: 5 }], V, { js: (f: Any) => f.columns, absolute: 1e-12 }),
  c("fourier", "ahead", [{ frequency: 12, K: 1, n: 5, h: 3 }], V, { js: (f: Any) => f.columns, absolute: 1e-12 }),
  c("seasonaldummy", "plain", [{ frequency: 4, n: 5, start: 2 }], V),
  c("seasonaldummy", "ahead", [{ frequency: 4, n: 5, h: 3 }], V),
  c("boxTest", "plain", [y, { lag: 4, type: "Ljung-Box", fitdf: 1 }], HT),
  c("boxCoxLambda", "guerrero", [q, { frequency: 4, method: "guerrero", lower: -1, upper: 2 }], V, { tolerance: 1e-4 }),
  c("boxCoxLambda", "loglik", [q, { method: "loglik" }], V, near),
  c("boxCox", "plain", [y, 0.3], V),
  c("invBoxCox", "plain", [[1, 2, 3], 0.3, { biasadj: true, fvar: 0.01 }], V),
  c("checkresiduals", "plain", [y.map((v) => v - 20), { frequency: 4 }], HT),
  c("convolve", "plain", [[1, 2, 3, 4, 5], [1, 0, -1], { type: "open", conj: true }], V, { absolute: 1e-12 }),
  c("convolve", "circular", [[1, 2, 3], [0, 1, 0.5]], V, { absolute: 1e-12 }),
  c("decompose", "plain", [q, { frequency: 4 }], { r: "function(x) c(x$figure, x$trend)", js: (f) => [f.figure, f.trend] }),
  c("decompose", "options", [q, { frequency: 4, type: "multiplicative", filter: [0.25, 0.25, 0.25, 0.25] }], { r: "function(x) c(x$figure, x$trend)", js: (f) => [f.figure, f.trend] }),
  c("diffinv", "plain", [[1, 2, 3, 4], { lag: 2, differences: 1, xi: [1, 1] }], V),
  c("dmTest", "plain", [y.map((v) => v - 20), g, { alternative: "less", h: 2, power: 1 }], STAT),
  c("fft", "plain", [y], CX, { absolute: 1e-10 }),
  c("fft", "complex", [{ re: [1, 2, 3], im: [0, 1, 0.5] }, { inverse: true }], CX, { absolute: 1e-12 }),
  c("mvfft", "plain", [[[1, 4, 2], [8, 5, 7]], { inverse: true }], { r: "function(x) c(Re(x), Im(x))", js: (f) => [f.map((v: Any) => v.re), f.map((v: Any) => v.im)] }, { absolute: 1e-12 }),
  c("nextn", "plain", [91, [2, 3]], V),
  c("tsFilter", "plain", [y, [0.25, 0.5, 0.25], { method: "convolution", sides: 2, circular: true }], V),
  c("tsFilter", "recursive", [y, [0.5], { method: "recursive", init: [1] }], V),
  c("findfrequency", "plain", [q], V),
  c("kalmanLike", "plain", [walk, { ...model, a: [100] }, { nit: -1, update: false }], KF),
  c("kalmanLike", "made", [walk, ref("mod")], KF, { ...mod, ...near }),
  c("kalmanRun", "plain", [walk, { ...model, a: [100] }, { nit: 0, update: false }], { r: "function(x) c(x$values, x$resid)", js: (f) => [f.values, f.resid] }),
  c("kalmanSmooth", "plain", [walk, { ...model, a: [100] }, { nit: -1 }], { r: "function(x) c(x$smooth, x$var)", js: (f) => [f.smooth, f.var] }),
  c("kalmanForecast", "plain", [3, model, { update: false }], { r: "function(x) c(x$pred, x$var)", js: (f) => [f.pred, f.var] }),
  c("makeArima", "plain", [[0.6], [0.3], [1], { kappa: 1e5, ssInit: "Rossignol2011" }], { r: "function(x) c(t(x$Pn), t(x$T), x$Z)", js: (f) => [f.Pn, f.T, f.Z] }),
  c("makeArima", "ar", [[0.5, -0.2], [], []], { r: "function(x) c(t(x$Pn), t(x$T), x$Z)", js: (f) => [f.Pn, f.T, f.Z] }),
  c("kernel", "plain", ["modified.daniell", { m: [1, 2] }], KER),
  c("kernel", "fejer", ["fejer", { m: 3, r: 2 }], KER),
  c("kernel", "own", [[0.5, 0.25], { name: "mine" }], KER),
  c("bandwidthKernel", "plain", [{ coef: [0.5, 0.25], m: 1, name: "mine" }], V),
  c("dfKernel", "plain", [ref("k")], V, { made: { k } }),
  c("kernelCoefficients", "plain", [ref("k")], V, { made: { k } }),
  c("kernelValue", "plain", [ref("k"), -2], V, { made: { k } }),
  c("kernapply", "plain", [y, ref("k"), { circular: true }], V, { made: { k }, absolute: 1e-11 }),
  c("kernapply", "kernels", [ref("k"), ref("k")], KER, { made: { k } }),
  c("ma", "plain", [y, 4, { centre: true }], V),
  c("mstl", "plain", [q, { frequency: 4, sWindow: 9, robust: false }], { r: "function(x) c(x)", js: (f) => [f.data, f.trend, f.seasonal ?? f.seasonals, f.remainder] }, near),
  c("remainder", "plain", [ref("fit")], V, mstl),
  c("seasadj", "plain", [ref("fit")], V, mstl),
  c("seasonalComponent", "plain", [ref("fit")], V, mstl),
  c("trendcycle", "plain", [ref("fit")], V, mstl),
  c("stl", "plain", [q, { frequency: 4, sWindow: "periodic" }], STL),
  c("stl", "options", [q, { frequency: 4, sWindow: 7, sDegree: 1, tWindow: 9, tDegree: 1, lWindow: 5, lDegree: 1, sJump: 1, tJump: 1, lJump: 1, robust: false, inner: 3, outer: 2 }], STL),
  c("naInterp", "plain", [miss(q, 6, 7, 31), { frequency: 4 }], V, near),
  c("ndiffs", "plain", [walk, { alpha: 0.05, test: "adf", type: "level", maxD: 2 }], V),
  c("nsdiffs", "plain", [q, { frequency: 4, test: "ocsb", maxD: 1 }], V),
  c("ocsbTest", "plain", [q, { frequency: 4, maxlag: 2, lagMethod: "AIC" }], { r: "function(x) c(x$statistics, x$critical)", js: (f) => [f.statistic, f.critical] }, near),
  c("specAr", "plain", [y, { nFreq: 6, order: 2, method: "burg", frequency: 4 }], SPEC),
  c("specAr", "fit", [ref("fit"), { nFreq: 5 }], SPEC, made("ar", y)),
  c("specPgram", "plain", [y, { spans: [3, 3], taper: 0.2, pad: 0.1, fast: true, demean: false, detrend: true, frequency: 4 }], SPEC),
  c("specPgram", "kernel", [miss(y, 0), { kernel: { coef: [0.5, 0.25], m: 1, name: "mine" }, naAction: "contiguous" }], SPEC),
  c("specPgram", "two", [[y, g], { spans: 3 }], { r: "function(x) c(x$spec, x$coh, x$phase[1:20])", js: (f) => [f.spec, f.coh, f.phase[0].slice(0, 20)] }),
  c("spectrum", "pgram", [y, { method: "pgram", spans: 3, taper: 0, pad: 0, fast: false, demean: true, detrend: false, frequency: 2, naAction: "fail" }], SPEC),
  c("spectrum", "ar", [y, { method: "ar", nFreq: 5, order: 1, arMethod: "ols" }], SPEC),
  c("spectrum", "kernel", [y, { kernel: { coef: [0.5, 0.25], m: 1, name: "mine" } }], SPEC),
  c("specTaper", "plain", [[2, 4, 6, 8, 10, 12, 14, 16, 18, 20], 0.2], V),
  c("tsclean", "plain", [miss(walk.map((v, i) => (i === 30 ? v + 60 : v)), 12), { frequency: 1, replaceMissing: true, iterate: 2 }], V, { tolerance: 1e-4 }),
  c("tsoutliers", "plain", [walk.map((v, i) => (i === 30 ? v + 60 : v)), { frequency: 1, iterate: 1 }], { r: "function(x) c(x$index, x$replacements)", js: (f) => [f.index.map((i: number) => i + 1), f.replacements] }, { tolerance: 1e-4 }),
  c("tsCV", "plain", [y.slice(0, 12), (v: number[], h: number) => Array.from({ length: h }, () => v.at(-1)!), { h: 2 }], { r: "function(x) c(t(x[-(1:3), ]))", js: (f) => f.slice(3) }, { codeArgs: [y.slice(0, 12), ref("function(y, h) forecast::naive(y, h = h)"), { h: 2 }] }),
  c("minRootModulus", "plain", [[1, -0.5, 0.06]], V),
];
