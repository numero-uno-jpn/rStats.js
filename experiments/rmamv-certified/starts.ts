// node starts.mjs <seed> <levels> <seconds> <out>: struct UN (2 or 3 levels), rmaMv against BFGS over G = LL' from 16 random starts
import { writeFileSync } from "node:fs";
import { rmaMv } from "../../src/entries/tests.js";
import { optim } from "../../src/optim/optim.js";
import { prepare } from "./bound.js";
const [seed, q, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const end = performance.now() + seconds * 1000, rows: unknown[] = [];
for (let c = 0; performance.now() < end; c++) {
  const shape = ["plain", "spread", "outlier", "small"][Math.floor(u() * 4)]!, groups = shape === "small" ? 4 : 5 + Math.floor(u() * 6), a: string[] = [], o: number[] = [];
  for (let g = 0; g < groups; g++) for (let i = 0; i < q; i++) if (u() < 0.8) { a.push(`g${g}`); o.push(i); }
  const n = a.length; if (n < 6 || new Set(o).size < q) continue;
  const v = a.map(() => Number((0.05 * Math.exp((shape === "spread" ? 2.5 : 0.8) * z())).toPrecision(4))), sd = Array.from({ length: q }, () => [0, 0.2, 0.6][Math.floor(u() * 3)]!), common: Record<string, number> = {}, rho = [0, 0.7, 1][Math.floor(u() * 3)]!;
  const y = a.map((g, i) => Number((sd[o[i]!]! * (Math.sqrt(rho) * (common[g] ??= z()) + Math.sqrt(1 - rho) * z()) + Math.sqrt(v[i]!) * z()).toFixed(4)));
  if (shape === "outlier") y[Math.floor(u() * n)]! += (u() < 0.5 ? -1 : 1) * 3;
  const cells = Array.from({ length: q }, (_, i) => Array.from({ length: i + 1 }, (_, j) => [i, j] as const)).flat();
  const pre = prepare({ n, v, y, A: cells.map(([i, j]) => Float64Array.from({ length: n * n }, (_, s) => { const e = Math.floor(s / n), f = s % n; return a[e] === a[f] && ((o[e] === i && o[f] === j) || (o[e] === j && o[f] === i)) ? 1 : 0; })) });
  const G = (w: readonly number[]): number[] => { const L = (i: number, k: number): number => (k > i ? 0 : w[(i * (i + 1)) / 2 + k]!); return cells.map(([i, j]) => { let s = 0; for (let k = 0; k < q; k++) s += L(i, k) * L(j, k); return s; }); };
  const t0 = performance.now(); let fit;
  try { fit = rmaMv(y, v, { random: "~ o | a", struct: "UN", data: { a, o: o.map((e) => `o${e}`) } } as never); } catch (e) { rows.push({ c, shape, n, error: String(e) }); continue; }
  const ms = performance.now() - t0, ll = fit["fit.stats"].REML.ll + ((n - 1) / 2) * Math.log(2 * Math.PI);
  let best = -Infinity, at: number[] = []; const t1 = performance.now(), tops: number[] = [];
  for (let s = 0; s < 16; s++) {
    const scale = 0.05 * 10 ** (3 * u() - 1);
    try { const r = optim(cells.map(() => Math.sqrt(scale) * z()), (w: number[]) => { const f = -pre.value(G(w)); return Number.isFinite(f) ? f : 1e10; }, { method: "BFGS", control: { reltol: 1e-12, maxit: 300 } } as never) as { value: number; par: number[] }; tops.push(-r.value); if (-r.value > best) { best = -r.value; at = G(r.par); } } catch { /* a start without a value */ }
  }
  rows.push({ c, shape, n, ms, ll, best, at, tau2: fit.tau2, rho: fit.rho, msStarts: performance.now() - t1, several: tops.some((t) => t < best - 0.01), ...(best > ll + 1e-4 ? { data: { a, o, y, v } } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
const ok = (rows as any[]).filter((e) => !e.error), m = (k: string): string => (ok.reduce((s, e) => s + e[k], 0) / ok.length).toFixed(1);
console.log("UN", q, "fits", ok.length, "errors", rows.length - ok.length, "several tops", ok.filter((e) => e.several).length, "| rmaMv below >.002", ok.filter((e) => e.best > e.ll + 2e-3).length, ">.25", ok.filter((e) => e.best > e.ll + 0.25).length, "| the starts below rmaMv >.002", ok.filter((e) => e.ll > e.best + 2e-3).length, "| ms", m("ms"), "max", Math.max(...ok.map((e) => e.ms)).toFixed(0), "starts", m("msStarts"));
for (const e of ok.filter((e) => e.best > e.ll + 2e-3).slice(0, 4)) console.log("  ", e.c, e.shape, e.n, e.ll.toFixed(4), "->", e.best.toFixed(4), JSON.stringify(e.tau2), JSON.stringify(e.rho), JSON.stringify(e.at));
