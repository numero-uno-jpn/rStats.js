// node measure.mjs <seed> <seconds> <out>: glmNb against the profile likelihood of theta. With the log link and theta fixed the
// likelihood of the coefficients is concave, so one Newton search gives its maximum and a grid of theta shows every top
import { writeFileSync } from "node:fs";
import { glmNb } from "../../src/models/glmNb.js";
const [seed, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const poisson = (m: number): number => { if (m > 500) return Math.max(0, Math.round(m + Math.sqrt(m) * z())); let k = 0, p = Math.exp(-m), s = p; const v = u(); while (v > s && k < 5000) { k++; p *= m / k; s += p; } return k; };
const gamma = (a: number): number => { if (a < 1) return gamma(a + 1) * u() ** (1 / a); const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { const x = z(), v = (1 + c * x) ** 3; if (v > 0 && Math.log(u()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; } };
const logGamma = (y: number, t: number): number => { let s = 0; for (let i = 0; i < y; i++) s += Math.log1p(i / t) - Math.log(i + 1); return s; }; // log Gamma(y+t)/(Gamma(t) y!) - y log t
const end = performance.now() + seconds * 1000, rows: any[] = [];
while (performance.now() < end) {
  const n = pick([6, 10, 20, 40]), d = pick([1, 2, 3]), th = pick([0.2, 1, 5, 50]), shape = pick(["plain", "outlier", "wide", "small"]);
  const X = Array.from({ length: n }, () => [1, ...Array.from({ length: d }, (_, j) => (j === 1 ? Number(u() < 0.5) : z()))]), b = [shape === "small" ? -0.5 : 1.5, ...Array.from({ length: d }, () => (shape === "wide" ? 2 : 0.5) * z())];
  const y = X.map((r) => { const m = Math.min(3000, Math.exp(r.reduce((s, v, j) => s + v * b[j]!, 0))); return poisson((m * gamma(th)) / th); });
  if (shape === "outlier") y[0]! += pick([10, 50, 300]);
  if (y.filter((v) => v > 0).length < d + 3) continue;
  const p = d + 1;
  const at = (t: number, from: number[]): { b: number[]; ll: number } => {
    const f = (c: number[]): number => { let s = 0; for (let i = 0; i < n; i++) { const e = X[i]!.reduce((q, v, j) => q + v * c[j]!, 0), m = Math.exp(e); s += t === Infinity ? y[i]! * e - m : y[i]! * e - (y[i]! + t) * Math.log1p(m / t); } return s; };
    let c = from.slice(), v = f(c);
    for (let it = 0; it < 200; it++) {
      const H = Array.from({ length: p }, () => new Array<number>(p + 1).fill(0));
      for (let i = 0; i < n; i++) { const m = Math.exp(X[i]!.reduce((q, w, j) => q + w * c[j]!, 0)), r = t === Infinity ? y[i]! - m : (y[i]! - m) / (1 + m / t), w = t === Infinity ? m : ((y[i]! + t) * (m / t)) / (1 + m / t) ** 2; for (let a = 0; a < p; a++) { H[a]![p]! += X[i]![a]! * r; for (let e = 0; e < p; e++) H[a]![e]! += w * X[i]![a]! * X[i]![e]!; } }
      for (let a = 0; a < p; a++) H[a]![a]! *= 1 + 1e-12;
      for (let a = 0; a < p; a++) { for (let r = 0; r < p; r++) if (r !== a) { const k = H[r]![a]! / H[a]![a]!; for (let e = a; e <= p; e++) H[r]![e]! -= k * H[a]![e]!; } }
      const step = H.map((r, a) => r[p]! / r[a]!); let k = 1, next = c, w = v;
      for (; k > 1e-8; k /= 2) { next = c.map((q, j) => q + k * step[j]!); w = f(next); if (w >= v) break; }
      const gain = w - v; if (!(gain >= 0)) break; c = next; v = w; if (gain < 1e-12 * (1 + Math.abs(v))) break;
    }
    return { b: c, ll: v + (t === Infinity ? -y.reduce((s, q) => { for (let i = 2; i <= q; i++) s += Math.log(i); return s; }, 0) : y.reduce((s, q) => s + logGamma(q, t), 0)) };
  };
  const t0 = performance.now(); let fit; try { fit = glmNb(X.map((r) => r.slice(1)), y); } catch (e) { rows.push({ n, shape, error: String(e), X, y }); continue; }
  const ms = performance.now() - t0, grid = Array.from({ length: 41 }, (_, i) => 10 ** (-3 + i * 0.2));
  let c = [Math.log(y.reduce((a, e) => a + e, 0) / n), ...new Array<number>(d).fill(0)]; const limit = at(Infinity, c); c = limit.b;
  const values = grid.map((t) => { const r = at(t, c); return r.ll; }), tops = values.flatMap((v, i) => (i > 0 && i < 40 && v > values[i - 1]! && v >= values[i + 1]! ? [i] : []));
  let best = limit.ll, theta = Infinity;
  for (const i of tops) { let [lo, hi] = [Math.log(grid[i - 1]!), Math.log(grid[i + 1]!)]; const g = (Math.sqrt(5) - 1) / 2; for (let q = 0; q < 40; q++) { const [a, e] = [hi - g * (hi - lo), lo + g * (hi - lo)]; if (at(Math.exp(a), c).ll > at(Math.exp(e), c).ll) hi = e; else lo = a; } const t = Math.exp((lo + hi) / 2), v = at(t, c).ll; if (v > best) [best, theta] = [v, t]; }
  const several = tops.length + Number(values[40]! > values[39]!) > 1;
  rows.push({ n, shape, ms, ll: fit.twoLogLik / 2, best, theta: fit.theta === Infinity ? "Inf" : fit.theta, at: theta === Infinity ? "Inf" : theta, several, msProfile: performance.now() - t0 - ms, ...(best > fit.twoLogLik / 2 + 1e-4 ? { X, y } : {}) });
}
writeFileSync(out, JSON.stringify(rows)); const ok = rows.filter((e) => !e.error), m = (k: string): string => (ok.reduce((s, e) => s + e[k], 0) / ok.length).toFixed(2);
console.log("glmNb fits", ok.length, "errors", rows.length - ok.length, "several tops", ok.filter((e) => e.several).length, "| below >1e-4", ok.filter((e) => e.best > e.ll + 1e-4).length, ">.25", ok.filter((e) => e.best > e.ll + 0.25).length, "| above the profile >1e-4", ok.filter((e) => e.ll > e.best + 1e-4).length, "| ms", m("ms"), "profile", m("msProfile"));
for (const e of rows.filter((e) => e.error || e.best > e.ll + 1e-4).slice(0, 5)) console.log("  ", e.shape, e.n, e.error ?? `${e.ll.toFixed(5)} -> ${e.best.toFixed(5)} theta ${e.theta} -> ${e.at}`);
