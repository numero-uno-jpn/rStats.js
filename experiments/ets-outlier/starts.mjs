import * as X from "./x3.mjs"; import { writeFileSync } from "node:fs";
const part = +process.argv[2], secs = +process.argv[3]; let s = 555000 + part * 99991; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
globalThis.REC = []; const LAB = []; globalThis.LAB = LAB;
globalThis.EXTRA = ({ names, nSmooth, u0, init, scale, spec, med, y }) => { if (globalThis.NEST) { const z = [[y.find((v) => !Number.isNaN(v)) / scale, 0.02], [med / scale, 2e-4], [med / scale, 0.1]]; return z.map(([l, a]) => { const v = u0.slice(); v[nSmooth] = l; for (const n of names) v[names.indexOf(n)] = n === "alpha" ? a : n === "phi" ? 0.95 : 0.05; return v; }); } LAB.length = 0; for (let q = 0; q < globalThis.FLATN; q++) LAB.push("flat"); const out = []; const T = spec.trend !== "N";
  const first = y.find((v) => !Number.isNaN(v));
  for (const [ln, l] of [["init", u0[nSmooth]], ["med", med / scale], ["first", first / scale]]) for (const b of T ? ["b", "0"] : ["b"]) for (const a of [2e-4, 0.02, 0.1, 0.3, 0.6, 0.95]) {
    const v = u0.slice(); v[nSmooth] = l; if (T && b === "0") v[nSmooth + 1] = spec.trend === "M" ? 1 : 0;
    const set = (n, z) => { const i = names.indexOf(n); if (i >= 0) v[i] = z; }; set("alpha", a); set("beta", Math.max(1e-4, a / 10)); set("gamma", Math.max(1e-4, Math.min(0.05, (1 - a) / 2)));
    out.push(v); LAB.push(`${ln}|${b}|${a}`); } return out; };
const KIND = ["level", "trend", "walk"], OUT = [["x3", 3], ["x10", 10], ["x100", 100]], res = []; const T = Date.now();
while (Date.now() - T < secs * 1000) { const n = 14 + Math.floor(u() * 26), m = u() < 0.6 ? 1 : 4, kind = KIND[Math.floor(u() * 3)], [on, of] = OUT[Math.floor(u() * 3)], where = Math.floor(u() * n);
  let l = 100; const y = Array.from({ length: n }, (_, t) => { if (kind === "walk") l += 3 * g(); return +((kind === "trend" ? l + 1.5 * t : l) + (m > 1 ? [6, -4, 3, -5][t % 4] : 0) + 3 * g()).toFixed(2); }); y[where] = +(y[where] * of).toFixed(3);
  for (const model of m > 1 ? ["MNA", "MAA", "MNM", "MAM"] : ["MNN", "MAN"]) { if (u() < 0.4) continue; let f; REC.length = 0; try { f = X.ets(y, { model, damped: false, frequency: m }); } catch { continue; }
    const FL = globalThis.FL0; const own = Math.min(...REC.filter((r) => r.i < OWN - FL).map((r) => r.v)), best = Math.min(...REC.map((r) => r.v)); const at = REC.filter((r) => r.i >= OWN - FL).map((r) => [LAB[r.i - OWN + FL], +(r.v - best).toFixed(4), +(r.v0 - best).toFixed(3), +r.ms.toFixed(1)]);
    res.push({ model, kind, on, n, pos: +(at.length), gap: own - best, at, own: REC.filter((r) => r.i < OWN - FL).map((r) => +r.ms.toFixed(1)), where, y: own - best > 1 ? y : undefined }); } }
writeFileSync(`t${part}.json`, JSON.stringify(res));
