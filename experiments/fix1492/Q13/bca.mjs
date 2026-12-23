// Coverage of mcreg's BCa intervals: node bca.mjs <bundle now> <bundle 1.49.1> [seconds] [seed]
import { setTimeout as later } from "node:timers";
const [, , now, old, sec = "50", seed = "1"] = process.argv;
later(() => process.exit(9), (+sec + 60) * 1000).unref();
const N = await import(now), O = await import(old);
for (const m of [N, O]) m.setWarningHandler?.(() => {});
let s = +seed;
const u = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
const R = {}, end = Date.now() + +sec * 1000;
const kinds = { whole: (v) => Math.round(v), tenth: (v) => Math.round(v * 10) / 10, continuous: (v) => v };
const methods = ["PaBa", "PBequi", "TS", "Deming", "LinReg"];
let i = 0;
while (Date.now() < end) {
  const m = methods[i % 5], kind = Object.keys(kinds)[Math.floor(i / 5) % 3], g = kinds[kind];
  i++;
  const n = [15, 30][Math.floor(u() * 2)], x = [], y = [], b = u() < 0.5 ? 1 : 1.2, sd = [0.4, 1.5][Math.floor(u() * 2)];
  for (let k = 0; k < n; k++) { const v = 5 + 25 * u(); x.push(g(m === "LinReg" ? v : v + sd * z())); y.push(g(2 + b * v + sd * z())); }
  const o = { methodReg: m, methodCi: "bootstrap", methodBootstrapCi: "BCa", rngSeed: 1 + Math.floor(u() * 1e6), nsamples: 199 };
  let a, c;
  try { a = N.mcreg(x, y, o); c = O.mcreg(x, y, o); } catch { continue; }
  const r = (R[`${m} ${kind}`] ??= { sets: 0, slope: 0, slopeOld: 0, icpt: 0, icptOld: 0, out: 0, outOld: 0, bitsDiffer: 0, width: 0, widthOld: 0 });
  r.sets++;
  const has = ([l, h], v) => l <= v + 1e-9 && h >= v - 1e-9;
  if (m !== "LinReg" || true) { r.slope += has(a.slope.confInt, b); r.slopeOld += has(c.slope.confInt, b); r.icpt += has(a.intercept.confInt, 2); r.icptOld += has(c.intercept.confInt, 2); }
  const inside = (q) => has(q.slope.confInt, q.slope.estimate) && has(q.intercept.confInt, q.intercept.estimate);
  r.out += !inside(a); r.outOld += !inside(c);
  r.width += a.slope.confInt[1] - a.slope.confInt[0]; r.widthOld += c.slope.confInt[1] - c.slope.confInt[0];
  r.bitsDiffer += JSON.stringify([a.slope, a.intercept]) !== JSON.stringify([c.slope, c.intercept]);
}
for (const r of Object.values(R)) { for (const k of ["slope", "slopeOld", "icpt", "icptOld"]) r[k] = +(r[k] / r.sets).toFixed(3); r.width = +(r.width / r.sets).toFixed(4); r.widthOld = +(r.widthOld / r.sets).toFixed(4); }
console.table(R);
