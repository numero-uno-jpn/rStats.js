// node seasonal-again.mjs <seed> <seconds> <out>: arima of 1.51.1 (OLD), now, and 6 random starts of 1.51.1, for seasonal and differenced models
import { writeFileSync } from "node:fs";
import { arima } from "../../src/timeseries/arima.js";
// @ts-expect-error the alias of the build
import { arima as before } from "OLD";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
type Three = [number, number, number];
const [seed, seconds, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!]; let st = seed * 49979687 % 2147483647;
const u = (): number => (st = (st * 48271) % 2147483647) / 2147483647, z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const pac = (k: number, s: number): number[] => { let a: number[] = []; for (let i = 0; i < k; i++) { const v = 0.95 * (2 * u() - 1); a = [...a.map((w, j) => w - v * a[i - 1 - j]!), v]; } return a.map((v) => s * v); };
const rows: any[] = [], end = performance.now() + seconds * 1000;
while (performance.now() < end) {
  const m = pick([4, 4, 12]), order = pick<Three>([[1, 0, 1], [1, 1, 1], [2, 1, 2], [0, 1, 1], [0, 1, 2]]), seasonal = pick<Three>([[1, 0, 1], [0, 1, 1], [1, 0, 0], [1, 1, 1], [0, 0, 0], [0, 0, 1]]), n = m * pick([6, 10]), shape = pick(["plain", "walk", "outlier", "break"]), pat = Array.from({ length: m }, () => 5 * z()); let l = 60;
  if (order[1] === 0 && seasonal.join() === "0,0,0") continue;
  const y = Array.from({ length: n }, (_, t) => { if (shape === "walk") l += 1.5 * z(); return Number((l + 0.1 * t + pat[t % m]! + (shape === "break" && t > n / 2 ? 12 : 0) + 2 * z()).toFixed(3)); }); if (shape === "outlier") y[Math.floor(u() * n)]! *= 2;
  const o = { order, seasonal: { order: seasonal, period: m }, frequency: m }, run = (f: typeof arima, more = {}): any => { try { return f(y, { ...o, ...more }); } catch { return undefined; } };
  const t0 = performance.now(), a = run(before), t1 = performance.now(), b = run(arima), t2 = performance.now(), mean = y.reduce((c, d) => c + d, 0) / n; if (!a && !b) continue;
  const random = Math.max(...Array.from({ length: m === 4 ? 6 : 3 }, () => run(before, { method: "ML", init: [...pac(order[0], 1), ...pac(order[2], -1), ...pac(seasonal[0], 1), ...pac(seasonal[2], -1), ...(order[1] + seasonal[1] === 0 ? [mean] : [])] })?.loglik ?? -Infinity));
  rows.push({ label: `${order.join("")}-${seasonal.join("")}`, order, seasonal, m, n, shape, old: a?.loglik ?? -Infinity, now: b?.loglik ?? -Infinity, random, same: JSON.stringify(a?.coef) === JSON.stringify(b?.coef), coef: b?.coef, msOld: t1 - t0, msNow: t2 - t1, y });
}
writeFileSync(out, JSON.stringify(rows));
