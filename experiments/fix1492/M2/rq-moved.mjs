// node rq-moved.mjs bundle : the slopes' nid standard errors, rank limits and confidence bounds with a moved covariate
import { resolve } from "node:path";
const m = await import(resolve(process.argv[2])); m.setWarningHandler(() => {});
let u = 9; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const bad = {}, seen = [];
for (let set = 0; set < 300; set++) {
  const len = [14, 20, 40, 100][set % 4], tau = [0.25, 0.5, 0.75][set % 3];
  const x = Array.from({ length: len }, () => Math.round((30 + 8 * N()) * 10) / 10), w = x.map(() => 1 + Math.floor(R() * 4));
  const y = x.map((v, i) => Math.round((20 + 0.4 * v + w[i] + 3 * N()) * 10) / 10);
  const get = (k, se) => m.rqSummary(m.rq("y ~ x + w", { y, x: x.map((v) => v + k), w }, { tau }), { se }).coefficients.slice(1).flatMap((c) => se === "nid" ? [c.stdError] : [c.lower, c.upper]);
  for (const se of ["nid", "rank", "ker"]) {
    let base; try { base = get(0, se); } catch { continue; }
    for (const k of [100, 2000, 45000, 2.46e6]) {
      const key = `${se} +${k}`; let got; try { got = get(k, se); } catch (e) { got = e.message; }
      if (typeof got === "string" || got.some((v, i) => !(Object.is(v, base[i]) || Math.abs(v - base[i]) <= 1e-4 * Math.abs(base[i])))) { bad[key] = (bad[key] ?? 0) + 1; if (seen.length < 8) seen.push({ set, key, got, base }); }
    }
  }
}
console.log(JSON.stringify(bad)); for (const s of seen) console.log(JSON.stringify(s));
