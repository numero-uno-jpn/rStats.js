// A1 item 7: arima0 and autoArima drop the arima fit's scaledFit (the fit of x / c behind a fit far from unit scale);
// are their forecasts then still exact multiples of the base series' at x times 2^k (k = +-500, +-1000)?
import { arima0 } from "../../../src/timeseries/statsTs.js";
import { autoArima } from "../../../src/timeseries/autoArima.js";
import { predictArima, arima } from "../../../src/timeseries/arima.js";
import { forecast } from "../../../src/entries/timeseries.js";
const x = Array.from({ length: 60 }, (_, i) => 10 + Math.sin(i / 3) * 3 + ((i * 7) % 5) / 2 + i / 20);
const rel = (a: number[], b: number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!) / Math.max(Math.abs(b[i]!), 1e-300)));
for (const name of ["arima", "arima0", "autoArima"] as const) {
  const fit = (y: number[]): any => (name === "arima" ? arima(y, { order: [1, 0, 1] }) : name === "arima0" ? arima0(y, { order: [1, 0, 1] }) : autoArima(y));
  const fc = (y: number[]): { mean: number[]; se: number[] } => {
    const f = fit(y);
    if (name === "autoArima") { const r: any = forecast(f, { h: 4, level: [95] }); return { mean: r.mean, se: r.upper.map((u: number[], i: number) => u[0]! - r.mean[i]!) }; }
    const p = predictArima(f, 4); return { mean: p.pred, se: p.se };
  };
  const base = fc(x);
  for (const k of [500, -500, 1000, -1000]) {
    const s = 2 ** k; let r: any;
    try { const v = fc(x.map((t) => t * s)); r = { mean: rel(v.mean.map((t) => t / s), base.mean).toExponential(1), se: rel(v.se.map((t) => t / s), base.se).toExponential(1) }; } catch (e) { r = (e as Error).message; }
    console.log(name.padEnd(9), "k", String(k).padStart(5), JSON.stringify(r));
  }
}
