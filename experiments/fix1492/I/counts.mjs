// node counts.mjs <bundle>: every horizon and count argument with -1, 1.5, NaN and an object: each must be an error
const R = await import(process.argv[2]);
const y = Array.from({ length: 48 }, (_, i) => 20 + 0.3 * i + 3 * Math.sin((2 * Math.PI * i) / 12) + ((i * 37) % 11) / 7);
const a = [1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2, 4.9], b = [2.2, 2.1, 3.8, 3.9, 4.1, 3.0, 5.0, 4.9, 6.2, 5.1], st = [0, 1, 0, 0, 1, 1, 0, 1, 1, 1];
const g = ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b"];
const fit = R.arima(y, { order: [1, 0, 0] }), ar = R.ar(y), hw = R.holtWinters(y, { frequency: 12 }), es = R.ets(y);
const lmf = R.lm("y ~ x", { y: a, x: b }), lmm = R.lmer("y ~ x + (1 | g)", { y: [1, 3, 2, 5, 4, 6, 7, 5, 8, 9, 7, 10], x: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] });
const roc = R.roc(st, a), roc2 = R.roc(st, b);
const T = [[3, 1], [1, 4]];
const calls = {
  "predictArima nAhead": (v) => R.predictArima(fit, v), "predictAr nAhead": (v) => R.predictAr(ar, v), "predictHoltWinters nAhead": (v) => R.predictHoltWinters(hw, { nAhead: v }),
  "kalmanForecast nAhead": (v) => R.kalmanForecast(v, { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] }),
  "forecast(arima) h": (v) => R.forecast(fit, { h: v }), "forecast(ets) h": (v) => R.forecast(es, { h: v }), "forecast(hw) h": (v) => R.forecast(hw, { h: v }), "forecast(numbers) h": (v) => R.forecast(y, { h: v }),
  "forecast(ar) h": (v) => R.forecast(ar, { h: v }), "forecastEts h": (v) => R.forecastEts(es, { h: v }), "forecastArima h": (v) => R.forecastArima(fit, { h: v }),
  "meanf h": (v) => R.meanf(y, { h: v }), "naive h": (v) => R.naive(y, { h: v }), "rwf h": (v) => R.rwf(y, { h: v }), "snaive h": (v) => R.snaive(y, { frequency: 12, h: v }),
  "ses h": (v) => R.ses(y, { h: v }), "holt h": (v) => R.holt(y, { h: v }), "hwForecast h": (v) => R.hw?.(y, { frequency: 12, h: v }), "thetaf h": (v) => R.thetaf(y, { h: v }),
  "croston h": (v) => R.croston(y, { h: v }), "tsCV h": (v) => R.tsCV(y, (s, h) => Array(h).fill(s.at(-1)), { h: v }),
  "arimaSim n": (v) => R.arimaSim({ ar: [0.5] }, v), "arimaSim nStart": (v) => R.arimaSim({ ar: [0.5] }, 5, { nStart: v }),
  "rnorm n": (v) => R.rnorm(v), "runif n": (v) => R.runif(v), "rbinom n": (v) => R.rbinom(v, 3, 0.5), "rpois n": (v) => R.rpois(v, 3), "sample size": (v) => R.sample([1, 2, 3], { size: v }),
  "sampleInt n": (v) => R.sampleInt(v), "ppoints n": (v) => R.ppoints(v), "nextn n": (v) => R.nextn(v), "r2dtable n": (v) => R.r2dtable(v, [2, 2], [2, 2]), "rfree1way n": (v) => R.rfree1way(v),
  "chisqTest B": (v) => R.chisqTest(T, { simulatePValue: true, B: v }), "fisherTest B": (v) => R.fisherTest([[3, 1, 2], [1, 4, 2]], { simulatePValue: true, B: v }),
  "ksTest B": (v) => R.ksTest(a, b, { simulatePValue: true, B: v }), "free1way B": (v) => R.free1way(a, g, { exact: false, B: v }),
  "shirleyWilliamsTest nperm": (v) => R.shirleyWilliamsTest(a, g, { nperm: v }),
  "simulateFit nsim": (v) => R.simulateFit?.(lmf, { nsim: v }), "simulate nsim": (v) => R.simulate?.(lmf, { nsim: v }), "simulateLmer nsim": (v) => R.simulateLmer(lmm, { nsim: v }),
  "confintLmer nsim": (v) => R.confintLmer(lmm, { method: "boot", nsim: v }), "bootMerLmer nsim": (v) => R.bootMerLmer(lmm, (f) => [f.sigma], { nsim: v }),
  "rocTest bootN": (v) => R.rocTest(roc, roc2, { method: "bootstrap", bootN: v }), "ciAuc bootN": (v) => R.ciAuc(roc, { method: "bootstrap", bootN: v }),
  "ciSe bootN": (v) => R.ciSe(roc, { bootN: v }), "ciCoords bootN": (v) => R.ciCoords(roc, 0.5, { bootN: v }), "ciSp bootN": (v) => R.ciSp(roc, { bootN: v }),
  "rqSummary R": (v) => R.rqSummary(R.rq("y ~ x", { y: a, x: b }), { se: "boot", R: v }),
  "wilcoxTOST R": (v) => R.boot_t_TOST?.(a, b, { eqb: 0.5, R: v }), "bootTTOST R": (v) => R.bootTTOST?.(a, b, { eqb: 0.5, R: v }), "bootSmdCalc R": (v) => R.bootSmdCalc?.(a, b, { R: v }),
  "timeROCCompare nSim": (v) => R.timeROCCompare?.(R.timeROC([1,2,3,4,5,6,7,8,9,10], st, a, { times: [4], iid: true }), R.timeROC([1,2,3,4,5,6,7,8,9,10], st, b, { times: [4], iid: true }), { adjusted: true, nSim: v }),
};
const bad = { "-1": -1, "1.5": 1.5, NaN: NaN, object: { nAhead: 3 }, "'3'": "3" };
const only = process.argv[3];
for (const [name, f] of Object.entries(calls)) {
  if (only && !name.includes(only)) continue;
  const out = [];
  for (const [label, v] of Object.entries(bad)) {
    try { R.setSeed(1); const r = f(v); if (r === undefined) { out.push(`${label}: no such function`); break; } out.push(`${label}: RETURNS ${JSON.stringify(r)?.slice(0, 50)}`); }
    catch (e) { if (/is not a function|Cannot read|is not iterable|Invalid array length/.test(e.message)) out.push(`${label}: CRYPTIC ${e.message.slice(0, 60)}`); }
  }
  if (out.length) console.log(name, "|", out.join(" ; "));
}
