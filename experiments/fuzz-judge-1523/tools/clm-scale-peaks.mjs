// clm with a scale formula on small data: does the fit depend on the order of the rows, and is there a higher maximum (from many
// starts)? LIB=<bundle> node clm-scale-peaks.mjs <seconds> <seed>
const R = await import(process.env.LIB); R.setWarningHandler?.(() => {});
const [secs, seed] = process.argv.slice(2).map(Number);
let s = seed * 7919 + 17;
const u = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
const c = { data: 0, order: 0, lower: 0, lowerPermuted: 0 }, shown = []; let ms = 0, fits = 0;
for (const end = Date.now() + secs * 1000; Date.now() < end;) {
  const n = 20 + Math.floor(u() * 40), num = u() < 0.4, link = ["logit", "probit", "cloglog"][Math.floor(u() * 3)];
  const d = { x1: Array.from({ length: n }, () => Math.round(70 + 18 * z()) / 100), h: Array.from({ length: n }, (_, i) => (num ? Math.round(50 * u()) / 10 : i < n / 2 ? "a" : "b")) };
  const sc = (v) => (num ? Math.exp(0.15 * v) : v === "b" ? 1.5 : 1), e = d.x1.map((x, i) => 1.5 * x + sc(d.h[i]) * z()), q = [...e].sort((a, b) => a - b);
  d.y = e.map((v) => String(1 + (v > q[Math.floor(n * 0.4)]) + (v > q[Math.floor(n * 0.6)])));
  const fit = (d, o = {}) => { const t = performance.now(); try { const f = R.clm("y ~ x1", d, { scale: "~ h", link, ...o }); return f.convergence.code === 0 ? f : undefined; } catch { return undefined; } finally { if (!o.start) { ms += performance.now() - t; fits++; } } };
  const o = d.y.map((_, i) => i).sort(() => u() - 0.5), e2 = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, o.map((i) => v[i])]));
  const a = fit(d), b = fit(e2);
  if (!a || !b) continue;
  c.data++;
  if (Math.abs(a.logLik - b.logLik) > 1e-5) c.order++;
  let best = a.logLik, at;
  const unit = num ? 0.4 : 1;
  for (const k of [-3, -2, -1, 0, 1, 2, 3]) for (const m of [0.3, 1, 3]) for (const b1 of [-3, 0, 3]) {
    const mid = b1 * 0.7, f = fit(d, { start: [mid - 0.3 * m, mid + 0.3 * m, b1, k * unit] });
    if (f && f.logLik > best + 1e-5) { best = f.logLik; at = f.coefficients; }
  }
  if (best > a.logLik + 1e-5) { c.lower++; if (shown.length < 4) shown.push([link, num, n, a.logLik.toFixed(5), a.coefficients.map((v) => v.toFixed(3)).join(), best.toFixed(5), at.map((v) => v.toFixed(3)).join()].join(" ")); }
  if (best > b.logLik + 1e-5) c.lowerPermuted++;
}
console.log(JSON.stringify(c), "ms per fit", (ms / fits).toFixed(1)); for (const l of shown) console.log("  " + l);
