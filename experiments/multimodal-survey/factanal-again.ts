// node factanal-again.mjs <seed> <seconds> <out> [big]: 1.51.1 (OLD), now, and 40 random starts of 1.51.1 (10 for big: 15 to 30 variables)
import { writeFileSync } from "node:fs";
import { factanal } from "../../src/descriptive/factanal.js";
// @ts-expect-error the alias of the build
import { factanal as before } from "OLD";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [seed, seconds, out, big] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!, process.argv[5] === "big"];
let state = seed * 32452843 % 2147483647; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const rows: any[] = [], end = performance.now() + seconds * 1000;
while (performance.now() < end) {
  const p = pick(big ? [15, 20, 30] : [5, 6, 7, 9, 12]), q = pick(big ? [2, 4, 6] : [1, 2, 3]), n = pick(big ? [60, 200] : [30, 60, 150, 400]), simple = u() < 0.5;
  if (((p - q) ** 2 - p - q) / 2 <= 0) continue;
  const L = Array.from({ length: p }, (_, i) => Array.from({ length: q }, (_, j) => (simple ? (i % q === j ? 0.4 + 0.5 * u() : 0) : u() < 0.6 ? 0.8 * z() : 0))), sd = L.map((r) => (simple ? Math.sqrt(1 - r.reduce((a, v) => a + v * v, 0)) : pick([0.4, 0.9])));
  const x = Array.from({ length: n }, () => { const f = Array.from({ length: q }, z); return L.map((r, i) => Number((r.reduce((s, v, j) => s + v * f[j]!, 0) + sd[i]! * z()).toFixed(4))); });
  const run = (f: typeof factanal, start?: number[]): any => { try { return f(x, q, { rotation: "none", ...(start ? { control: { start } } : {}) }); } catch { return undefined; } }, L2 = (r: any): number => (r ? -(n / 2) * r.objective : -Infinity);
  const t0 = performance.now(), a = run(before), t1 = performance.now(), b = run(factanal), t2 = performance.now();
  const best = Math.max(L2(a), L2(b), ...Array.from({ length: big ? 10 : 40 }, () => L2(run(before, Array.from({ length: p }, () => 0.02 + 0.96 * u())))));
  if (best === -Infinity) continue;
  rows.push({ p, q, n, old: a ? L2(a) : null, now: b ? L2(b) : null, best, same: JSON.stringify(a) === JSON.stringify(b), msOld: t1 - t0, msNow: t2 - t1, hOld: a?.uniquenesses.some((v: number) => v <= 0.00501), hNow: b?.uniquenesses.some((v: number) => v <= 0.00501), ...(L2(b) > L2(a) + 0.01 ? { x } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
const m = (r: any[], k: string, by: number): number => r.filter((e) => e[k] !== null && e.best > e[k] + by).length, avg = (r: any[], k: string): string => (r.reduce((s, e) => s + e[k], 0) / r.length).toFixed(1);
for (const v of ["all", ...new Set(rows.map((e) => e.p))].sort()) { const r = rows.filter((e) => v === "all" || e.p === v); console.log(`p ${v} n ${r.length}: below .01 (.25) 1.51.1 ${m(r, "old", 0.01)} (${m(r, "old", 0.25)}) now ${m(r, "now", 0.01)} (${m(r, "now", 0.25)}); lower than 1.51.1 ${r.filter((e) => e.now < e.old - 1e-9).length}; same bits ${r.filter((e) => e.same).length}; errors ${r.filter((e) => e.old === null).length} -> ${r.filter((e) => e.now === null).length}; Heywood ${r.filter((e) => e.hOld).length} -> ${r.filter((e) => e.hNow).length}; ms ${avg(r, "msOld")} -> ${avg(r, "msNow")}, max ${Math.max(...r.map((e) => e.msNow)).toFixed(0)}`); }
