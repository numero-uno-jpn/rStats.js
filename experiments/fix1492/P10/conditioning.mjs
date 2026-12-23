// Forecasts, their SE and sigma2 of arima at a level and a date origin against direct Gaussian conditioning on the short
// series (levels diffuse), and nested models: one regressor less must not have a higher likelihood. node conditioning.mjs [cases]
import { L, direct, f6, fitAt, pick, randomCase, tryIt } from "./util.mjs";
const N = Number(process.argv[2] ?? 100); let used = 0, bad = 0, nested = 0, compared = 0;
for (let k = 1000; k < 1000 + N; k++) {
  const c = randomCase(k), level = pick([0, 2000, 45000, 1e6]), origin = pick([0, 45000]);
  const f = tryIt(() => fitAt(c, level, origin)); if (f.err) { console.log(k, f.err); continue; }
  if (c.regs.length > 1 && !c.fixed) { const g = fitAt({ ...c, regs: [c.regs[0]] }, level, origin); compared++; if (g.nobs === f.nobs && f.loglik < g.loglik - 0.02) { nested++; console.log("below the nested model", k, f6([f.loglik, g.loglik]), f.warnings); } }
  const { phi } = f.model; if (phi.some((v) => Math.abs(v) > 0.93) || f.nobs !== c.x.filter((v) => !Number.isNaN(v)).length - f.model.delta.length) continue; // (my covariance is cut off; values left out)
  used++;
  const h = 4, xf = c.regs.map((r, j) => Array.from({ length: h }, (_, i) => r[r.length - 1] + (j ? 0 : 30 * (i + 1))));
  const p = L.predictArima(f, h, c.regs.length ? { newxreg: xf.map((r, j) => r.map((v) => v + (j ? 0 : origin))) } : {}), d = direct(c, f, h);
  const reg = f.coef.slice(f.coef.length - c.regs.length), mean = d.mean.map((v, i) => v + level + reg.reduce((a, b, j) => a + b * xf[j][i], 0));
  const e = Math.max(...p.pred.map((v, i) => Math.abs(v - (mean[i])) / p.se[i]), ...p.se.map((v, i) => Math.abs(v / Math.sqrt(d.v[i] * f.sigma2) - 1)), Math.abs(f.sigma2 / d.sigma2 - 1));
  if (e > 0.01) { bad++; console.log(k, c.order.join(), c.seasonal.join(), c.s, "gaps", c.gaps, "+", level, "@", origin, f6([e, p.pred.map((v) => v - level), mean.map((v) => v - level), p.se, d.v.map((v) => Math.sqrt(v * f.sigma2)), f.sigma2, d.sigma2])); }
}
console.log({ used, bad, nested, compared });
