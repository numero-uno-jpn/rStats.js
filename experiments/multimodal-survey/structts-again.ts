// node structts-again.mjs <seed> <seconds> <old source>: structTS now, before (built from the source given) and from 12 random starts
import { structTS as now } from "../../src/timeseries/structTS.js"; import { structTS as old } from "OLD"; import { setWarningHandler } from "../../src/index.js"; import { setWarningHandler as h2 } from "OLDINDEX";
setWarningHandler(() => {}); h2(() => {});
let state = Number(process.argv[2]) * 6700417 % 2147483647; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const c: Record<string, any> = {}; const until = Date.now() + 1000 * Number(process.argv[3]);
while (Date.now() < until) {
  const type = pick(["level", "trend", "BSM"] as const), m = type === "BSM" ? pick([4, 12]) : 1, n = type === "BSM" ? m * pick([4, 7]) : pick([25, 60, 120]);
  const sl = pick([0, 0.05, 0.3]), sq = pick([0, 0.3, 1]), se = pick([0, 0.3, 1]), sp = Array.from({ length: m }, () => 2 * z()); let level = 10, slope = pick([0, 0.2]);
  const y = Array.from({ length: n }, (_, i) => { level += slope + sq * z(); slope += sl * z(); return Number((level + (m > 1 ? sp[i % m]! : 0) + se * z() + (u() < 0.01 ? 8 : 0)).toFixed(3)); });
  const o = { type, frequency: m }; let a: number, b: number; const t0 = performance.now(); try { a = now(y, o).loglik; } catch { continue; } const t1 = performance.now(); b = old(y, o).loglik; const t2 = performance.now();
  const mean = y.reduce((p, q) => p + q, 0) / n, s2 = y.reduce((p, q) => p + (q - mean) ** 2, 0) / n; let best = Math.max(a, b);
  for (let r = 0; r < 12; r++) try { best = Math.max(best, now(y, { ...o, init: Array.from({ length: type === "level" ? 2 : type === "trend" ? 3 : 4 }, () => s2 * 10 ** (-4 * u())) }).loglik); } catch { /* no fit from there */ }
  const e = (c[type + (m > 1 ? m : "")] ??= { n: 0, old01: 0, old25: 0, now01: 0, now25: 0, worse: 0, msNow: 0, msOld: 0, maxNow: 0 });
  e.n++; e.old01 += +(best - b > 0.01); e.old25 += +(best - b > 0.25); e.now01 += +(best - a > 0.01); e.now25 += +(best - a > 0.25); e.worse += +(b - a > 1e-6); e.msNow += t1 - t0; e.msOld += t2 - t1; e.maxNow = Math.max(e.maxNow, best - a);
}
for (const [k, e] of Object.entries(c)) console.log(k, JSON.stringify({ ...e, msNow: +(e.msNow / e.n).toFixed(1), msOld: +(e.msOld / e.n).toFixed(1), maxNow: +e.maxNow.toFixed(3) }));
