// node more.mjs <ets|arima> <seed> <seconds> <out>: ets with a multiplicative season or trend against fits at fixed alpha (a grid, then
// closer around the best of it); arima with regressors, missing values or q > 3 against random starts
import { writeFileSync } from "node:fs";
import { arima } from "../../src/timeseries/arima.js";
import { ets } from "../../src/timeseries/ets.js";
import { setWarningHandler } from "../../src/index.js";
setWarningHandler(() => {});
const [kind, seed, seconds, out] = [process.argv[2]!, Number(process.argv[3]), Number(process.argv[4]), process.argv[5]!];
let state = (seed * 6700417) % 2147483647;
const u = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const z = (): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const times = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const run = (f: () => number): number => { try { const v = f(); return Number.isFinite(v) ? v : -Infinity; } catch { return -Infinity; } };
interface Case { label: string; shape: string; now: () => number; best: () => number; data: unknown }
const make: Record<string, () => Case> = {
  ets: () => {
    const m = pick([4, 4, 7, 12]), model = pick(["MAM", "MNM", "MMM", "MMN", "MAM"]), n = m * pick([4, 7]), shape = pick(["plain", "walk", "outlier", "low"]);
    const season = times(m, () => Math.exp(0.3 * z())), growth = pick([0, 0.01, -0.01]); let level = shape === "low" ? 3 : 50;
    const y = times(n, (i) => { level *= Math.exp(growth + (shape === "walk" ? 0.15 : 0.03) * z()); return Number(Math.max(0.05, level * season[i % m]! * Math.exp(0.1 * z())).toFixed(2)); });
    if (shape === "outlier") y[Math.floor(u() * n)]! *= pick([0.1, 8]);
    const o = { frequency: m, model, damped: false }, at = (alpha: number): number => run(() => ets(y, { ...o, alpha }).loglik);
    return {
      label: `${model} ${m}`, shape, data: { y, m, model }, now: () => ets(y, o).loglik,
      best: () => {
        let best = -Infinity, where = 0;
        const look = (a: number): void => { if (a > 0.0001 && a < 0.9999) { const v = at(a); if (v > best) { best = v; where = a; } } };
        [0.0002, 0.03, 0.1, 0.25, 0.4, 0.6, 0.8, 0.95].forEach(look);
        for (const d of [0.08, 0.04, 0.02, 0.01]) { const c = where; look(c - d); look(c + d); }
        return best;
      },
    };
  },
  arima: () => {
    const how = pick(["xreg", "missing", "q4", "xreg seasonal"]), n = pick([40, 80, 150]), seasonal = how === "xreg seasonal" ? pick([[0, 1, 1], [1, 0, 1]] as const) : ([0, 0, 0] as const);
    const order = how === "q4" ? pick([[0, 0, 4], [1, 0, 4], [0, 0, 5]] as const) : pick([[1, 0, 1], [2, 0, 1], [2, 0, 2], [0, 1, 2], [1, 1, 1], [0, 0, 2]] as const);
    const root = (): number => 0.95 * (2 * u() - 1), poly = (k: number, s: number): number[] => { let c = [1]; for (let i = 0; i < k; i++) { const r = root(); c = times(c.length + 1, (j) => (c[j] ?? 0) - r * (c[j - 1] ?? 0)); } return c.slice(1).map((v) => -s * v); };
    const ar = poly(order[0], 1), ma = poly(order[2], -1), e = times(n + 50, z), w = [] as number[];
    e.forEach((v, t) => w.push(v + ar.reduce((s, a, j) => s + a * (w[t - 1 - j] ?? 0), 0) + ma.reduce((s, a, j) => s + a * (e[t - 1 - j] ?? 0), 0)));
    const x = times(n, () => [Number(z().toFixed(2))]), isX = how.startsWith("xreg"); let c = 0;
    const y = w.slice(50).map((v, t) => { c += v; return Number(((order[1] ? c : v) + 3 + (isX ? 1.5 * x[t]![0]! : 0)).toFixed(3)); });
    if (how === "missing") times(Math.ceil(n / 12), () => (y[Math.floor(1 + u() * (n - 1))] = NaN));
    const d = order[1] + seasonal[1], o = { order, ...(how === "xreg seasonal" ? { seasonal: { order: seasonal, period: 4 }, frequency: 4 } : {}), ...(isX ? { xreg: [x.map((r) => r[0]!)] } : {}) };
    const seen = y.filter((v) => !Number.isNaN(v)), mean = seen.reduce((a, b) => a + b, 0) / seen.length;
    return {
      label: `${how} ${order.join("")}`, shape: `n${n}`, data: { y, order, seasonal, ...(isX ? { x } : {}) }, now: () => arima(y, o).loglik,
      best: () => Math.max(...times(12, () => { const init = [...poly(order[0], 1), ...poly(order[2], -1), ...poly(seasonal[0], 1), ...poly(seasonal[2], -1), ...(d === 0 ? [mean] : []), ...(isX ? [1.5] : [])]; return run(() => arima(y, { ...o, method: "ML", init }).loglik); })),
    };
  },
};
const rows: any[] = [], until = Date.now() + 1000 * seconds; let failed = 0;
while (Date.now() < until) { const c = make[kind]!(), t0 = performance.now(), now = run(c.now), ms = performance.now() - t0; if (now === -Infinity) { failed++; continue; } const best = c.best(); rows.push({ label: c.label, shape: c.shape, ms, now, gap: best - now, data: c.data }); }
writeFileSync(out, JSON.stringify(rows));
console.log(kind, seed, rows.length, "failed", failed);
