// The analytical intervals of PBequi and TS on whole numbers: node analytic.mjs <bundle now> <bundle 1.49.1> [seconds]
const [, , now, old, sec = "30"] = process.argv;
setTimeout(() => process.exit(9), (+sec + 30) * 1000).unref();
const N = await import(now), O = await import(old);
for (const m of [N, O]) m.setWarningHandler?.(() => {});
let s = 3;
const u = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
const R = {}, end = Date.now() + +sec * 1000;
let i = 0;
while (Date.now() < end) {
  const m = ["PBequi", "TS"][i % 2], sd = [0.5, 1.5, 4][Math.floor(i / 2) % 3], g = [(v) => Math.round(v), (v) => v][Math.floor(i / 6) % 2], kind = Math.floor(i / 6) % 2 ? "continuous" : "whole";
  i++;
  const n = [15, 30, 60][Math.floor(u() * 3)], hi = [8, 30][Math.floor(u() * 2)], b = [1, 1.1][Math.floor(u() * 2)], x = [], y = [];
  for (let k = 0; k < n; k++) { const v = 50 + hi * u(); x.push(g(m === "TS" ? v : v + sd * z())); y.push(g(3 + b * v + sd * z())); }
  const xs = m === "TS" ? x : x;
  for (const [who, L] of [["now", N], ["1.49.1", O]]) {
    let a; try { a = L.mcreg(xs, y, { methodReg: m }); } catch { continue; }
    const r = (R[`${m} ${kind} sd ${sd} ${who}`] ??= { sets: 0, noSlope: 0, noIcpt: 0, coverSlope: 0, coverIcpt: 0, width: [], widthI: [] });
    r.sets++;
    const [c, d] = [a.slope.confInt, a.intercept.confInt];
    const fin = (v) => v.every(Number.isFinite);
    if (!fin(c)) r.noSlope++; else { r.coverSlope += c[0] <= b + 1e-9 && c[1] >= b - 1e-9; r.width.push(c[1] - c[0]); }
    if (!fin(d)) r.noIcpt++; else { r.coverIcpt += d[0] <= 3 && d[1] >= 3; r.widthI.push(d[1] - d[0]); }
  }
}
const med = (v) => +(v.sort((a, b) => a - b)[v.length >> 1] ?? NaN).toFixed(3);
for (const r of Object.values(R)) { r.coverSlope = +(r.coverSlope / (r.sets - r.noSlope)).toFixed(3); r.coverIcpt = +(r.coverIcpt / (r.sets - r.noIcpt)).toFixed(3); r.width = med(r.width); r.widthI = med(r.widthI); }
console.table(R);
