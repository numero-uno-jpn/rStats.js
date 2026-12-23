// Random models with d + D >= 1 (AR root 0.9 to 0.999 in half of them, gaps, levels, seasonal parts, regressors): the
// likelihood reported against the dense one of the differences, the maximum against searches from other starting values,
// and the estimates of y against those of y + 100.
//   DENSE=<dense.mjs> LIB=<bundle> node arima-random.mjs <seed> <seconds> [v]
const { setup, deltaOf } = await import(process.env.DENSE); const L = await import(process.env.LIB); L.setWarningHandler?.(() => {});
let s0 = +process.argv[2]; const u = () => { s0 = (s0 + 0x6D2B79F5) | 0; let t = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()), ri = (a, b) => a + Math.floor(u() * (b - a + 1));
const C = { models: 0, errors: 0, nobs: 0, likelihood: 0, below: 0, belowMost: 0, edge: 0, levelDiffers: 0, ms: 0 }, out = [];
const end = Date.now() + 1000 * +process.argv[3];
for (let k = 0; Date.now() < end; k++) {
  let d = ri(0, 2), D = u() < .35 ? 1 : u() < .1 ? 2 : 0; if (d + D === 0) d = 1;
  const per = [2, 4, 4, 7, 12][ri(0, 4)], p = ri(0, 2), q = ri(0, 1), P = u() < .15 ? 1 : 0, Q = u() < .2 ? 1 : 0, nd = d + D * per, n = nd + ri(25, 60), del = deltaOf(d, D, per);
  const root = u() < .5 ? .9 + u() * .099 : u() * .9, w = [], y0 = [], lev = [0, 0, 50, 3000][ri(0, 3)];
  for (let t = 0; t < n; t++) { w.push((w[t - 1] ?? 0) * root + z()); let v = w[t]; if (t >= nd) for (let i = 0; i < nd; i++) v += del[i] * y0[t - i - 1]; else v = 3 * z(); y0.push(v); }
  const gap = ri(0, 5), y = y0.map((v, t) => (gap === 1 && t < 4 || gap === 2 && u() < .12 ? NaN : +(v + lev).toFixed(4))), X = u() < .2 ? [y.map(() => +z().toFixed(3))] : [];
  const o = { order: [p, d, q], seasonal: { order: [P, D, Q], period: per }, ...(X.length ? { xreg: X } : {}), method: u() < .5 ? "ML" : "CSS-ML" }, m = p + q + P + Q;
  const tag = [k, JSON.stringify([o.order, o.seasonal.order, per]), "n" + n, "gap" + gap, "lev" + lev, o.method].join(" ");
  let f; const t0 = performance.now(); try { f = L.arima(y, o); } catch (e) { C.errors++; continue; } C.ms += performance.now() - t0; C.models++;
  const S = setup(y, { p, d, q, P, D, Q, s: per, X }), c = f.coef, e = S.eval(c.slice(0, p), c.slice(p, p + q), c.slice(p + q, p + q + P), c.slice(p + q + P, m), c.slice(m));
  if (f.nobs !== S.nobs) C.nobs++;
  if (!(Math.abs(e.ll - f.loglik) < .03)) { C.likelihood++; out.push(`${tag} likelihood ${f.loglik} dense ${e.ll} ${c.map((v) => v.toFixed(6))}`); }
  if (f.warnings.some((v) => v.includes("edge"))) C.edge++;
  let best = -Infinity, at; for (const a of [-.4, .4, .8, .95]) for (const b of [-.4, .4]) { if (!m) break;
    const init = [...Array.from({ length: p }, (_, i) => (i ? 0 : a)), ...Array(q).fill(b), ...Array(P).fill(-b / 2), ...Array(Q).fill(b), ...X.map(() => 0)];
    try { const g = L.arima(y, { ...o, method: "ML", init }); if (g.nobs === f.nobs && g.loglik > best) { best = g.loglik; at = g.coef; } } catch { /* no fit from there */ } }
  if (best > f.loglik + .05) { C.below++; C.belowMost = Math.max(C.belowMost, best - f.loglik); out.push(`${tag} below ${f.loglik} ${c.map((v) => v.toFixed(4))} other ${best} ${at.map((v) => v.toFixed(4))}`); }
  try { const g = L.arima(y.map((v) => v + 100), o); if (Math.abs(g.loglik - f.loglik) > .03) { C.levelDiffers++; out.push(`${tag} +100: ${f.loglik} ${g.loglik}`); } } catch { C.levelDiffers++; out.push(`${tag} +100: error`); }
}
C.ms = Math.round(C.ms / C.models * 10) / 10; console.log(JSON.stringify(C)); if (process.argv[4]) console.log(out.slice(0, 40).join("\n"));
