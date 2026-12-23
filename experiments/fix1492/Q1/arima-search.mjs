// The likelihood, sigma2, nobs, forecasts and SE of random models (all orders, gaps, regressors) at two levels against
// direct Gaussian conditioning (or.mjs, gen.mjs of experiments/review4/round2/timeseries).
// LIB=<bundle> node arima-search.mjs <first seed> <seconds> [1: list]
import { gen, run, check, desc } from "../../review4/round2/timeseries/gen.mjs";
const L = await import(process.env.LIB), end = Date.now() + 1000 * +process.argv[3]; L.setWarningHandler?.(() => {});
const C = { models: 0, errors: 0, nobs: 0, ll: 0, sigma2: 0, forecast: 0, levels: 0, noSE: 0, better: 0 }, why = {};
for (let s = +process.argv[2]; Date.now() < end; s++) {
  const c = gen(s); if (c.method === "CSS") continue; const r = [];
  for (const lv of [0, 700, 45000]) { try { const { f, pr } = run(L, c, lv, lv > 0); r.push({ lv, f, k: check(c, f, pr, lv) }); } catch (e) { r.push({ lv, e: e.message }); } }
  if (r.every((v) => v.e)) { C.errors++; why[r[0].e.slice(0, 70)] = (why[r[0].e.slice(0, 70)] ?? 0) + 1; continue; }
  C.models++; const bad = new Set(); if (r.some((v) => v.e)) bad.add("levels");
  for (const { f, k } of r.filter((v) => v.f)) {
    if (f.nobs !== k.nu) bad.add("nobs"); if (!(Math.abs(f.loglik - k.ll) < 0.03)) bad.add("ll"); if (!(Math.abs(f.sigma2 / k.s2 - 1) < 0.01)) bad.add("sigma2");
    if (!(k.dp < 0.05 && k.dse < 0.02)) bad.add("forecast"); if (f.varCoef.some((v, i) => !(v[i] >= 0))) bad.add("noSE");
  }
  const ll = r.map((v) => v.f?.loglik); if (Math.max(...ll) - Math.min(...ll) > 0.03) bad.add("levels");
  for (const b of bad) C[b]++;
  if (bad.size && process.argv[4]) console.log(desc(c), [...bad].join(), r.map((v) => v.e ?? `${v.lv}: ${v.f.nobs}/${v.k.nu} ll ${v.f.loglik.toFixed(3)}/${v.k.ll.toFixed(3)} s2 ${v.f.sigma2.toPrecision(5)}/${v.k.s2.toPrecision(5)} dp ${v.k.dp.toPrecision(2)} dse ${v.k.dse.toPrecision(2)}`).join(" | "));
}
console.log(JSON.stringify(C), JSON.stringify(why));
