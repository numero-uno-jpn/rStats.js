// node measure.mjs <kind> <seed> <seconds> <out>: fits of src against the best of many starts (or of fixed parameters), all by
// public options. Values are "higher is better"; for holtWinters -n/2 log(SSE)
import { writeFileSync } from "node:fs";
import { holtWinters } from "../../src/timeseries/holtWinters.js";
import { structTS } from "../../src/timeseries/structTS.js";
import { arima } from "../../src/timeseries/arima.js";
import { ets } from "../../src/timeseries/ets.js";
import { factanal } from "../../src/descriptive/factanal.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [kind, seed, seconds, out] = [process.argv[2]!, Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
/** a positive series with a level, a trend, a season and noise; some with an outlier or a break */
const series = (n: number, m: number, mult = false): { y: number[]; shape: string } => {
  const shape = pick(["plain", "plain", "walk", "outlier", "break"]), amp = pick([0, 3, 10]), pat = Array.from({ length: m }, () => amp * z()), slope = pick([0, 0.2, -0.1]); let l = 60;
  const y = Array.from({ length: n }, (_, t) => { if (shape === "walk") l += 1.5 * z(); const s = pat[t % m]!, base = l + slope * t + (shape === "break" && t > n / 2 ? 12 : 0); return Math.max(1, (mult ? base * (1 + s / 40) : base + s) + pick([1, 3]) * z()); });
  if (shape === "outlier") y[Math.floor(u() * n)]! *= pick([0.4, 2.5]);
  return { y: y.map((v) => Number(v.toFixed(3))), shape };
};
interface Case { label: string; shape: string; fit: () => number; others: (() => number)[]; data: unknown }
const make: Record<string, () => Case> = {
  holtWinters: () => {
    const m = pick([4, 12]), n = m * pick([3, 5, 8]), type = pick(["level", "trend", "additive", "multiplicative"]), { y, shape } = series(n, m, type === "multiplicative");
    const base = { frequency: m, ...(type === "level" ? { beta: false as const, gamma: false as const } : type === "trend" ? { gamma: false as const } : { seasonal: type as "additive" }) }, d = type === "level" ? 1 : type === "trend" ? 2 : 3;
    const v = (p: number[]): number => run(() => -(n / 2) * Math.log(holtWinters(y, { ...base, alpha: Math.max(1e-9, p[0]!), ...(d > 1 ? { beta: p[1]! } : {}), ...(d > 2 ? { gamma: p[2]! } : {}) }).SSE));
    // the best of a grid, then a pattern search from the best three
    const search = (): number => {
      const g = [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1], pts = Array.from({ length: g.length ** d }, (_, i) => Array.from({ length: d }, (_, k) => g[Math.floor(i / g.length ** k) % g.length]!)).map((p) => ({ p, f: v(p) })).filter((e) => Number.isFinite(e.f)).sort((a, b) => b.f - a.f).slice(0, 3);
      return Math.max(...pts.map(({ p, f }) => { for (let h = 0.08; h > 1e-4; h /= 2) for (let k = 0, moved = true; moved && k < 20; k++) { moved = false; for (let j = 0; j < d; j++) for (const by of [-h, h]) { const c = p.map((w, i) => (i === j ? Math.max(0, Math.min(1, w + by)) : w)), e = v(c); if (e > f) { p = c; f = e; moved = true; } } } return f; }));
    };
    return { label: type, shape, fit: () => -(n / 2) * Math.log(holtWinters(y, base).SSE), others: [search], data: { y, m } };
  },
  structTS: () => {
    const type = pick(["level", "trend", "BSM"] as const), m = type === "BSM" ? pick([4, 12]) : 1, n = type === "BSM" ? m * pick([4, 7]) : pick([25, 60, 120]), { y, shape } = series(n, Math.max(m, 4)), k = type === "level" ? 2 : type === "trend" ? 3 : 4;
    const mean = y.reduce((a, b) => a + b, 0) / n, s2 = y.reduce((a, b) => a + (b - mean) ** 2, 0) / n, o = { type, frequency: m };
    return { label: type, shape, fit: () => structTS(y, o).loglik, others: Array.from({ length: 12 }, () => { const init = Array.from({ length: k }, () => s2 * 10 ** (-4 * u())); return () => structTS(y, { ...o, init }).loglik; }), data: { y, m } };
  },
  factanal: () => {
    const p = pick([5, 6, 8, 10]), q = p < 6 ? pick([1, 2]) : pick([1, 2, 3]), n = pick([30, 60, 150]), L = Array.from({ length: p }, () => Array.from({ length: q }, () => (u() < 0.6 ? 0.8 * z() : 0)));
    const x = Array.from({ length: n }, () => { const f = Array.from({ length: q }, z); return L.map((r) => Number((r.reduce((s, v, j) => s + v * f[j]!, 0) + pick([0.4, 0.9]) * z()).toFixed(4))); });
    if (((p - q) ** 2 - p - q) / 2 < 0) return make.factanal!();
    const v = (start?: number[]): number => -(n / 2) * factanal(x, q, { rotation: "none", ...(start ? { control: { start } } : {}) }).objective;
    return { label: `${p},${q}`, shape: `n${n}`, fit: () => v(), others: Array.from({ length: 15 }, () => { const start = Array.from({ length: p }, () => 0.02 + 0.96 * u()); return () => v(start); }), data: { x, q } };
  },
  arima: () => {
    const m = pick([4, 12]), order = pick([[1, 0, 1], [0, 1, 1], [1, 1, 1], [2, 1, 2], [1, 0, 0]] as const), seasonal = pick([[0, 0, 0], [1, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]] as const); if (order[1] + seasonal[1] === 0 && seasonal[0] + seasonal[2] === 0) return make.arima!();
    const n = m * pick([6, 10]), { y, shape } = series(n, m), o = { order, seasonal: { order: seasonal, period: m }, frequency: m }, r = (): number => 0.95 * (2 * u() - 1), pair = (k: number, s: number): number[] => { if (k === 0) return []; const a = r(); if (k === 1) return [s * a]; const b = r(); return [s * (a - a * b), s * b]; }, mean = y.reduce((a, b) => a + b, 0) / n;
    return { label: `${order.join("")}-${seasonal.join("")}`, shape, fit: () => arima(y, o).loglik, others: Array.from({ length: 8 }, () => { const init = [...pair(order[0], 1), ...pair(order[2], 1), ...pair(seasonal[0], 1), ...pair(seasonal[2], 1), ...(order[1] + seasonal[1] === 0 ? [mean] : [])]; return () => arima(y, { ...o, method: "ML", init }).loglik; }), data: { y, m, order, seasonal } };
  },
  ets: () => {
    const m = pick([4, 7, 12]), model = pick(["MAM", "MNM", "ANM", "MMM", "MMN"]), n = m * pick([4, 7]), { y, shape } = series(n, m, true), o = { frequency: m, model, damped: false };
    return { label: model, shape, fit: () => ets(y, o).loglik, others: [0.01, 0.1, 0.3, 0.5, 0.7, 0.9].map((alpha) => () => ets(y, { ...o, alpha }).loglik), data: { y, m, model } };
  },
};
const end = performance.now() + seconds * 1000, rows: any[] = [];
const run = (f: () => number): number => { try { const v = f(); return Number.isFinite(v) ? v : -Infinity; } catch { return -Infinity; } };
while (performance.now() < end) {
  const c = make[kind]!(), t0 = performance.now(), now = run(c.fit), t1 = performance.now(), best = Math.max(...c.others.map(run));
  if (now === -Infinity && best === -Infinity) continue;
  if (best === -Infinity) { console.log("nothing to compare with", c.label, c.shape); continue; }
  rows.push({ label: c.label, shape: c.shape, now: now === -Infinity ? null : now, best, ms: t1 - t0, msOthers: performance.now() - t1, ...(best > now + 0.01 ? { data: c.data } : {}) });
}
writeFileSync(out, JSON.stringify(rows));
const line = (name: string, a: any[]): string => `${name} ${a.length}: below >.01 ${a.filter((e) => e.now !== null && e.best > e.now + 0.01).length}, >.25 ${a.filter((e) => e.now !== null && e.best > e.now + 0.25).length}, >1 ${a.filter((e) => e.now !== null && e.best > e.now + 1).length}, error ${a.filter((e) => e.now === null).length}, ms ${(a.reduce((s, e) => s + e.ms, 0) / a.length).toFixed(1)}`;
console.log(`== ${kind}\n${line("all", rows)}`); for (const k of ["label", "shape"]) console.log(" ", [...new Set(rows.map((e) => e[k]))].sort().map((v) => { const a = rows.filter((e) => e[k] === v); return `${v} ${a.filter((e) => e.best > (e.now ?? -Infinity) + 0.01).length}/${a.length}`; }).join("  "));
