// node measure.mjs <seed> <seconds> <method> <out>: arima against the best of 20 random starts whose inverted roots are drawn
// inside the unit circle (Wheeler and Ionides, arXiv 2310.01198, Algorithm 1)
import { writeFileSync } from "node:fs";
import { arima } from "../../src/timeseries/arima.js";
import { arimaStarts } from "./profile.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [seed, seconds, method, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]! as "ML" | "CSS-ML", process.argv[5]!];
let state = seed * 7919 + 13; const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
/** the coefficients c of 1 - c1 B - ... with random inverted roots, pairs real or complex with probability 1/2 */
const poly = (k: number): number[] => {
  let c = [1]; const times = (f: number[]): void => { const o = new Array<number>(c.length + f.length - 1).fill(0); c.forEach((a, i) => f.forEach((b, j) => { o[i + j]! += a * b; })); c = o; }, r = (): number => 0.05 + 0.9 * u();
  let left = k; for (; left >= 2; left -= 2) if (u() < 0.5) { const m = r(), w = Math.PI * u(); times([1, -2 * m * Math.cos(w), m * m]); } else { const same = u() < 0.5 ? 1 : -1, a = r() * pick([-1, 1]); times([1, -a]); times([1, -same * Math.sign(a) * r()]); }
  if (left) times([1, -pick([-1, 1]) * r()]);
  return c.slice(1).map((v) => -v);
};
const end = performance.now() + seconds * 1000, rows: any[] = [];
while (performance.now() < end) {
  const [p, q] = pick([[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [3, 3], [0, 2], [2, 0]] as const), n = pick([50, 100, 200]), ar = poly(p), ma = poly(q).map((v) => -v), e = Array.from({ length: n + 100 }, z), w: number[] = [];
  for (let t = 0; t < n + 100; t++) w.push(e[t]! + ar.reduce((s, a, i) => s + a * (w[t - 1 - i] ?? 0), 0) + ma.reduce((s, a, i) => s + a * (e[t - 1 - i] ?? 0), 0));
  const y = w.slice(100), order = [p, 0, q] as const; let base; const t0 = performance.now();
  try { base = arima(y, { order, method }); } catch (x) { rows.push({ p, q, n, error: String(x) }); continue; }
  const ms = performance.now() - t0, mean = y.reduce((a, b) => a + b, 0) / n, found: { ll: number; coef: number[] }[] = [];
  for (let i = 0; i < 20; i++) try { const f = arima(y, { order, method: "ML", init: [...poly(p), ...poly(q).map((v) => -v), mean] }); found.push({ ll: f.loglik, coef: f.coef }); } catch { /* a start that fails */ }
  const best = found.reduce((a, b) => (b.ll > a.ll ? b : a), { ll: -Infinity, coef: [] as number[] });
  // the trial: arima from each of the starts of profile.ts besides its own
  const msStarts = performance.now() - t0 - ms, t1 = performance.now(), own = q > 0 ? arimaStarts(y, p, q, 4, (c) => { try { return arima(y, { order, method: "ML", fixed: c, transformPars: false }).loglik; } catch { return -Infinity; } }) : { starts: [], evals: 0, tops: 0 }, t2 = performance.now(), each = own.starts.map((init) => { try { return arima(y, { order, method: "ML", init }).loglik; } catch { return -Infinity; } });
  const trial = [1, 2, 3, 4].map((k) => Math.max(base.loglik, ...each.slice(0, k))), top = Math.max(best.ll, trial[3]!);
  rows.push({ trial, top, alone: Math.max(...each), count: each.length, msGrid: t2 - t1, msTrial: performance.now() - t2, p, q, n, ms, ll: base.loglik, best: best.ll, coef: base.coef, at: best.coef, share: found.filter((f) => f.ll > best.ll - 0.01).length / found.length, msStarts, ...(best.ll > base.loglik + 0.01 ? { y } : {}) });
}
writeFileSync(out, JSON.stringify(rows)); const ok = rows.filter((e) => !e.error);
const mean = (a: any[], k: string): string => (a.reduce((s, e) => s + e[k], 0) / a.length).toFixed(1), low = (a: any[], f: (e: any) => number, by: number): number => a.filter((e) => f(e) < e.top - by).length;
const line = (name: string, a: any[]): void => { if (a.length) console.log(name.padEnd(5), a.length, "| below >.01 (>.25): now", low(a, (e) => e.ll, 0.01), `(${low(a, (e) => e.ll, 0.25)})`, "20 starts", low(a, (e) => e.best, 0.01), `(${low(a, (e) => e.best, 0.25)})`, "trial by starts 1-4", [0, 1, 2, 3].map((k) => `${low(a, (e) => e.trial[k], 0.01)} (${low(a, (e) => e.trial[k], 0.25)})`).join(" "), "without its own", low(a, (e) => e.alone, 0.01), "| ms now", mean(a, "ms"), "grid", mean(a, "msGrid"), "4 fits", mean(a, "msTrial"), "starts", mean(a, "count")); };
console.log(method, "errors", rows.length - ok.length); line("all", ok); for (const k of [...new Set(ok.map((e) => `${e.p},${e.q}`))].sort()) line(k, ok.filter((e) => `${e.p},${e.q}` === k));
