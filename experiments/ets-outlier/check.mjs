// node check.mjs <part> <seconds> <outlier|plain>: ets of the version before (old.mjs), of this one (new.mjs) and with a dense set of starts (x2.mjs)
import * as O from "./old.mjs"; import * as N from "./new.mjs"; import * as X from "./x2.mjs"; import { writeFileSync } from "node:fs";
const part = +process.argv[2], secs = +process.argv[3], mode = process.argv[4]; let s = 31337 + part * 70001 + (mode === "plain" ? 5e6 : 0);
const u = () => (s = (s * 48271) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
globalThis.EXTRA = ({ names, nSmooth, u0, scale, spec, med, y }) => { const out = [], T = spec.trend !== "N"; for (const l of [u0[nSmooth], med / scale, y[0] / scale]) for (const b of T ? [1, 0] : [1]) for (const a of [2e-4, 0.02, 0.1, 0.3, 0.6, 0.95]) { const v = u0.slice(); v[nSmooth] = l; if (T && !b) v[nSmooth + 1] = spec.trend === "M" ? 1 : 0; const set = (n, z) => { const i = names.indexOf(n); if (i >= 0) v[i] = z; }; set("alpha", a); set("beta", Math.max(1e-4, a / 10)); set("gamma", Math.max(1e-4, Math.min(0.05, (1 - a) / 2))); out.push(v); } return out; };
const res = [], T = Date.now(), run = (L, y, o) => { const t = performance.now(); let r; try { r = L.ets(y, o); } catch { r = null; } return [r, performance.now() - t]; };
while (Date.now() - T < secs * 1000) { const n = 14 + Math.floor(u() * 26), m = u() < 0.6 ? 1 : 4, kind = ["level", "trend", "walk"][Math.floor(u() * 3)]; let l = 100;
  const y = Array.from({ length: n }, (_, t) => { if (kind === "walk") l += 3 * g(); return +((kind === "trend" ? l + 1.5 * t : l) + (m > 1 ? [6, -4, 3, -5][t % 4] : 0) + 3 * g()).toFixed(2); });
  if (mode === "outlier") for (let k = u() < 0.8 ? 1 : 2; k > 0; k--) { const i = Math.floor(u() * n); y[i] = +(y[i] * [3, 10, 100][Math.floor(u() * 3)]).toFixed(3); }
  const models = m > 1 ? ["MNA", "MAA", "MNM", "MAM", "AAA"] : ["MNN", "MAN", "AAN", "MMN"], model = mode === "plain" && u() < 0.15 ? "ZZZ" : models[Math.floor(u() * models.length)], damped = model !== "ZZZ" && model[1] !== "N" && u() < 0.3, o = { model, frequency: m, ...(model === "ZZZ" ? {} : { damped }) };
  const [a, ta] = run(O, y, o), [b, tb] = run(N, y, o); const same = JSON.stringify(a) === JSON.stringify(b);
  const d = mode === "outlier" && model[0] === "M" ? run(X, y, o)[0] : null;
  res.push({ model: model + (damped ? "d" : ""), n, a: a?.loglik ?? null, b: b?.loglik ?? null, d: d?.loglik ?? null, ta, tb, same, y: a && b && b.loglik < a.loglik - 1e-6 ? y : undefined }); }
writeFileSync(`c-${mode}${part}.json`, JSON.stringify(res));
