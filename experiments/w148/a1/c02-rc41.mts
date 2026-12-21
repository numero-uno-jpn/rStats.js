// A1 item 6 (RC4-1): forecastFromArima on stats-arima fits whose coefficients are fixed at R's 17-digit estimates
// (experiments/w148/a1/02-rc41-arima-17.txt), against forecast::forecast of R's fits
import { readFileSync } from "node:fs";
import { arima } from "../../../src/timeseries/arima.js";
import { forecastFromArima } from "../../../src/timeseries/forecastArima.js";
const r = JSON.parse(readFileSync("experiments/w148/a1/02-rc41-arima-17.txt", "utf8"));
const y = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140];
const rel = (a: number[], b: number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!) / Math.abs(b[i]!)));
for (const [k, level] of [["ar1", [95]], ["arima211", [80, 95]]] as const) {
  const e = r[k];
  const coef = e.coef.map(Number);
  const free = arima(y, { order: e.order });
  const fx = arima(y, { order: e.order, fixed: coef, transformPars: false });
  const f = forecastFromArima(fx, { h: 3, level: [...level] });
  const lower = level.flatMap((_, j) => f.lower.map((row) => row[j]!));
  const upper = level.flatMap((_, j) => f.upper.map((row) => row[j]!));
  console.log(k, "free coef rel", rel(free.coef, coef).toExponential(2), "sigma2 free", free.sigma2, "fixed", fx.sigma2, "R", e.sigma2,
    "| mean", rel(f.mean, e.mean.map(Number)).toExponential(2), "lower", rel(lower, e.lower.map(Number)).toExponential(2), "upper", rel(upper, e.upper.map(Number)).toExponential(2));
}
