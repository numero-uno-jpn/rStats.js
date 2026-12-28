// node again.mjs <seed> <seconds> <out> [auto]: arima of 1.51.1 (OLD) and of src on new series, and the best of 20 random starts
import { writeFileSync } from "node:fs";
import { arima as old } from "OLD";
import { arima } from "../../src/timeseries/arima.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [seed, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!];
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
  const [p, q] = pick([[1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [3, 3], [0, 2], [0, 1]] as const), n = pick([30, 50, 100, 200]), level = pick([0, 20]), includeMean = u() < 0.8, ar = poly(p), ma = poly(q).map((v) => -v), e = Array.from({ length: n + 100 }, z), w: number[] = [];
  for (let t = 0; t < n + 100; t++) w.push(e[t]! + ar.reduce((s, a, i) => s + a * (w[t - 1 - i] ?? 0), 0) + ma.reduce((s, a, i) => s + a * (e[t - 1 - i] ?? 0), 0));
  const y = w.slice(100).map((v) => Number((v + (includeMean ? level : 0)).toFixed(4))), order = [p, 0, q] as const, o = { order, includeMean }, mean = y.reduce((a, b) => a + b, 0) / n;
  let a, b; const t0 = performance.now(); try { a = old(y, o); } catch (x) { a = String(x); } const t1 = performance.now(); try { b = arima(y, o); } catch (x) { b = String(x); } const t2 = performance.now();
  if (typeof a === "string" || typeof b === "string") { rows.push({ p, q, n, error: [typeof a === "string" ? a : "", typeof b === "string" ? b : ""] }); continue; }
  let best = -Infinity; for (let i = 0; i < 20; i++) try { best = Math.max(best, old(y, { ...o, method: "ML", init: [...poly(p), ...poly(q).map((v) => -v), ...(includeMean ? [mean] : [])] }).loglik); } catch { /* a start that fails */ }
  rows.push({ p, q, n, includeMean, old: a.loglik, now: b.loglik, best, top: Math.max(a.loglik, b.loglik, best), same: JSON.stringify(a.coef) === JSON.stringify(b.coef), ms: [t1 - t0, t2 - t1], coef: b.coef, y });
}
writeFileSync(out, JSON.stringify(rows));
