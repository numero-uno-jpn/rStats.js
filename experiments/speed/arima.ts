// arima with the short filter against OLD (the file before): the log-likelihood, the coefficients and the times
import { arima as now } from "../../src/timeseries/arima.js";
import { arima as old } from "OLD";
import { rnorm, runif, setSeed } from "../../src/index.js";
setSeed(Number(process.argv[2] ?? 1));
const u = (): number => runif(1)[0]!, end = Date.now() + 45000, t = [0, 0];
let n = 0, lower = 0, higher = 0, errors = 0, worst = 0, coef = 0;
while (Date.now() < end) {
  const N = [40, 100, 240][Math.floor(u() * 3)]!, s = u() < 0.6 ? [4, 12][Math.floor(u() * 2)]! : 0, z = rnorm(N), y: number[] = [], k = (m: number): number => Math.floor(u() * (m + 1));
  let e = 0; for (let i = 0; i < N; i++) { e = 0.6 * e + z[i]!; y.push(50 + e + (s ? 3 * Math.sin((2 * Math.PI * i) / s) : 0) + (u() < 0.01 ? 8 : 0)); }
  if (u() < 0.15) y[5 + k(20)] = NaN;
  const o = { order: [k(2), k(1), k(2)] as [number, number, number], ...(s && { seasonal: { order: [k(1), k(1), k(1)] as [number, number, number], period: s } }), method: u() < 0.5 ? "ML" as const : "CSS-ML" as const };
  const run = (f: typeof now, i: number) => { const a = performance.now(); try { return f(y, o); } catch { return undefined; } finally { t[i]! += performance.now() - a; } };
  const a = run(now, 0), b = run(old, 1); n++;
  if (!a || !b) { if (!a !== !b) errors++; continue; }
  const d = a.loglik - b.loglik; worst = Math.max(worst, Math.abs(d));
  if (d < -1e-6) { lower++; console.log("lower", d.toExponential(2), JSON.stringify(o), N); } if (d > 1e-6) higher++;
  if (Math.abs(d) <= 1e-6) coef = Math.max(coef, ...a.coef.map((c, i) => Math.abs(c - b.coef[i]!)));
}
console.log(n, "fits; ms", t.map((v) => (v / n).toFixed(1)).join(" before "), "; loglik lower", lower, "higher", higher, "largest difference", worst.toExponential(1), "; coefficients within", coef.toExponential(1), "; an error in one", errors);
