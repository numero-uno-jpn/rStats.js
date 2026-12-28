// node holtwinters.mjs <seed> <seconds> <out>: 1.51.1 (OLD), now, and a finer search (a grid of 12 other values, then a pattern
// search from its best 6 points), on fresh series. -n/2 log(SSE), higher is better
import { writeFileSync } from "node:fs";
import { holtWinters } from "../../src/timeseries/holtWinters.js";
// @ts-expect-error the alias of the build
import { holtWinters as before } from "OLD";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [seed, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!];
let state = seed * 104729 + 7; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const G = Array.from({ length: 12 }, (_, i) => (i + 0.5) / 12), rows: any[] = [], end = performance.now() + seconds * 1000;
while (performance.now() < end) {
  const m = pick([4, 7, 12]), n = m * pick([3, 5, 8]), type = pick(["level", "trend", "additive", "multiplicative"]), shape = pick(["plain", "walk", "outlier", "break"]), amp = pick([0, 3, 10]), pat = Array.from({ length: m }, () => amp * z()), slope = pick([0, 0.2, -0.1]), noise = pick([1, 3]); let l = 60;
  const y = Array.from({ length: n }, (_, t) => { if (shape === "walk") l += 1.5 * z(); const base = l + slope * t + (shape === "break" && t > n / 2 ? 12 : 0); return Number(Math.max(1, (type === "multiplicative" ? base * (1 + pat[t % m]! / 40) : base + pat[t % m]!) + noise * z()).toFixed(3)); });
  if (shape === "outlier") y[Math.floor(u() * n)]! *= pick([0.4, 2.5]);
  const o = { frequency: m, ...(type === "level" ? { beta: false as const, gamma: false as const } : type === "trend" ? { gamma: false as const } : { seasonal: type as "additive" }) }, d = type === "level" ? 1 : type === "trend" ? 2 : 3;
  const L = (sse: number): number => (Number.isFinite(sse) ? -(n / 2) * Math.log(sse) : -Infinity);
  const v = (p: readonly number[]): number => { try { return L(holtWinters(y, { ...o, alpha: Math.max(1e-9, p[0]!), ...(d > 1 ? { beta: p[1]! } : {}), ...(d > 2 ? { gamma: p[2]! } : {}) }).SSE); } catch { return -Infinity; } };
  const t0 = performance.now(), a = before(y, o), t1 = performance.now(), b = holtWinters(y, o), t2 = performance.now();
  const top = Array.from({ length: 12 ** d }, (_, i) => Array.from({ length: d }, (_, k) => G[Math.floor(i / 12 ** k) % 12]!)).map((p) => ({ p, f: v(p) })).sort((c, e) => e.f - c.f).slice(0, 6);
  const fine = Math.max(...top.map(({ p, f }) => { for (let h = 0.05; h > 1e-4; h /= 2) for (let k = 0, moved = true; moved && k < 20; k++) { moved = false; for (let j = 0; j < d; j++) for (const by of [-h, h]) { const c = p.map((w, i) => (i === j ? Math.max(0, Math.min(1, w + by)) : w)), e = v(c); if (e > f) { p = c; f = e; moved = true; } } } return f; }));
  rows.push({ type, shape, n, old: L(a.SSE), now: L(b.SSE), fine, same: a.SSE === b.SSE && a.alpha === b.alpha, msOld: t1 - t0, msNow: t2 - t1, ...(Math.max(fine, L(b.SSE)) > L(a.SSE) + 0.01 ? { y, m } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
