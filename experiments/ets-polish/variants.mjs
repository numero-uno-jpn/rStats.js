import * as N from "./v.mjs"; import { writeFileSync } from "node:fs";
const part = +process.argv[2]; let s = 5501 + part * 40013; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const res = [], T = Date.now(); while (Date.now() - T < 50000) { const m = [1, 4, 4, 12, 12][Math.floor(u() * 5)], n = (m === 12 ? 26 : 16) + Math.floor(u() * 33); let l = 60; const k = Math.floor(u() * 3), S = Array.from({ length: m }, () => 6 * g());
  const y = Array.from({ length: n }, (_, t) => { if (k === 2) l += 1.5 * g(); return +(l + (k === 1 ? 0.3 * t : 0) + (m > 1 ? S[t % m] : 0) + 2 * g()).toFixed(1); }); if (Math.min(...y) <= 5) continue;
  const damped = u() < 0.25, model = (m > 1 ? ["AAA", "MAA", "MAA", "ANA", "MNA", "MAM", "MAM", "MNM"] : ["AAN", "MAN", "ANN", "MNN"])[Math.floor(u() * (m > 1 ? 8 : 4))]; const o = { frequency: m, model, damped: damped && model[1] !== "N" }; const e = { model, m, n, damped: o.damped, ll: [], ms: [] };
  for (const V of [0, 1, 2, 3]) { globalThis.ETSV = V; const t = performance.now(); try { const f = N.ets(y, o); e.ll.push(f.loglik); if (V === 0) e.p = JSON.stringify(f.par); if (V === 2) e.same = JSON.stringify(f.par) === e.p; } catch { e.ll.push(null); } e.ms.push(performance.now() - t); } res.push(e); }
writeFileSync(`r${part}.json`, JSON.stringify(res));
