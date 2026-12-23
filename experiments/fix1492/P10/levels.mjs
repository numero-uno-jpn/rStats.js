// Fits at a level and a date origin against the same data near 0 (log-likelihood, sigma2, slopes and their SE, forecasts
// and their SE), and the fit near 0 against the best of several starts. node levels.mjs [cases]
import { L, U, f6, fitAt, pick, randomCase, tryIt } from "./util.mjs";
const N = Number(process.argv[2] ?? 300), bad = {}, note = (k, d) => { (bad[k] ??= []).push(d); };
const se = (f) => f.varCoef.map((r, i) => Math.sqrt(r[i]));
for (let k = 0; k < N; k++) {
  const c = randomCase(k), level = pick([100, 2000, 20000, 45000, 1e6]), origin = pick([0, 20000, 45000]);
  const a = tryIt(() => fitAt(c, 0, 0)), b = tryIt(() => fitAt(c, level, origin)), id = `${k} ${c.order}|${c.seasonal}|${c.s} n${c.x.length} gaps${c.gaps} regs${c.regs.length}${c.fixed ? " fixed" : ""} +${level} @${origin}`;
  if (a.err || b.err) { note(a.err === b.err ? "error in both" : "ERROR IN ONE", `${id} ${a.err ?? "-"} / ${b.err ?? "-"}`); continue; }
  if (a.warnings.length === 0 && se(a).some(Number.isNaN)) note("NaN SE without a warning", id);
  if (Math.abs(a.loglik - b.loglik) > 0.03) note("log-likelihood", `${id} ${f6([a.loglik, b.loglik])}`);
  else {
    const arma = c.order[0] + c.order[2] + c.seasonal[0] + c.seasonal[2], sa = se(a), sb = se(b), free = a.mask.filter(Boolean).length;
    if (Math.abs(b.sigma2 / a.sigma2 - 1) > 0.02) note("sigma2", `${id} ${f6([a.sigma2, b.sigma2])}`);
    for (let j = arma; j < free; j++) if (Math.abs(sb[j] / sa[j] - 1) > 0.05) note("SE of a slope", `${id} ${f6([sa, sb])}`);
    if (c.regs.length === 0) {
      const p = L.predictArima(a, 4), q = L.predictArima(b, 4);
      if (p.pred.some((v, i) => Math.abs(q.pred[i] - level - v) > 0.1 * p.se[i]) || p.se.some((v, i) => Math.abs(q.se[i] / v - 1) > 0.02)) note("forecast", `${id} ${f6([p.pred, q.pred.map((v) => v - level), p.se, q.se])}`);
    }
    const F = (z, r) => L.forecastArima(z, { order: c.order, seasonal: c.seasonal, frequency: c.s, ...(r.length ? { xreg: r } : {}) });
    if (!c.fixed) {
      const s0 = F(c.x, c.regs).sigma2, s1 = F(c.x.map((v) => v + level), c.regs.map((r, j) => (j ? r : r.map((v) => v + origin)))).sigma2;
      if (Math.abs(s1 / s0 - 1) > 0.03) note("sigma2 of forecastArima", `${id} ${f6([s0, s1])}`);
    }
  }
  // other starts of the ARMA part (the likelihood leaves out values of prediction variance 1e4 and more, as R's, so next to a
  // unit root it has fewer terms and is no longer comparable: only fits with as many)
  const na = c.order[0] + c.order[2] + c.seasonal[0] + c.seasonal[2];
  let best = a.loglik, from = 0;
  for (const v of [-0.6, 0.6, 0.3]) { const f = tryIt(() => fitAt(c, 0, 0, { method: "ML", init: [...Array(na).fill(v), ...c.regs.map(() => NaN)] })); if (f.nobs === a.nobs && f.loglik > best) { best = f.loglik; from = v; } }
  if (best - a.loglik > 0.1) note(a.warnings.length ? "below another start, warned" : "BELOW ANOTHER START", `${id} ${f6([a.loglik, best, from])} ${f6(a.coef)}`);
}
for (const [k, v] of Object.entries(bad)) { console.log(`${k}: ${v.length} of ${N}`); v.slice(0, Number(process.env.SHOW ?? 6)).forEach((d) => console.log("   ", d)); }
