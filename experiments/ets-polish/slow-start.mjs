// additive errors with a season, few distinct values: how often does a slow start (alpha 0.01, gamma 0.01) reach a higher top?
import { fitModel } from "./fm.mjs"; import { writeFileSync } from "node:fs";
const part = +process.argv[2]; let s = 771 + part * 90001; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const d = [3,2,5,5,3,4,5,5,2,1,5,6,2,2,3,2,7,3,2,4,7,3,1,7];
const S = [{ alpha: 0.01, beta: 1e-3, gamma: 0.01 }, { alpha: 2e-4, beta: 2e-4, gamma: 2e-4 }, { alpha: 0.05, beta: 0.01, gamma: 0.3 }];
if (part === 1) { const sp = { error: "A", trend: "N", season: "A", damped: false, m: 4 }; console.log("2419", -fitModel(d, sp).filter.lik / 2, ...S.map((e) => -fitModel(d, sp, {}, undefined, "lik", "usual", e).filter.lik / 2)); }
const res = [], T = Date.now(); while (Date.now() - T < 40000) { const m = [1, 4, 4, 12][Math.floor(u() * 4)], n = (m === 12 ? 26 : 14) + Math.floor(u() * 24), A = Array.from({ length: m }, () => (u() < 0.5 ? 0.5 : 2) * g()), dg = u() < 0.5 ? 0 : 1; let l = 20; const w = u() < 0.4 ? 0.8 : 0;
  const y = Array.from({ length: n }, (_, t) => { l += w * g(); return +(l + (m > 1 ? A[t % m] : 0) + 1.8 * g()).toFixed(dg); }); if (Math.min(...y) <= 1) continue;
  const spec = { error: u() < 0.6 ? "A" : "M", trend: u() < 0.5 ? "N" : "A", season: m > 1 ? "A" : "N", damped: false, m }; const t0 = performance.now(), a = fitModel(y, spec), t1 = performance.now(); if (!a) continue;
  const e = S.map((q) => { const f = fitModel(y, spec, {}, undefined, "lik", "usual", q); return f ? -f.filter.lik / 2 : -Infinity; }); res.push({ k: spec.error + spec.trend + spec.season + "/" + m, dg, ll: -a.filter.lik / 2, e, ms: t1 - t0 }); }
writeFileSync(`s${part}.json`, JSON.stringify(res));
