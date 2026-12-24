// Time of ordinary fits: OLD=<bundle> LIB=<bundle> node timing.mjs
const A = await import(process.env.OLD), B = await import(process.env.LIB); A.setWarningHandler?.(() => {}); B.setWarningHandler?.(() => {});
let s = 7; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
for (const [n, order, seas, gaps, method] of [[100, [1, 0, 1], [0, 0, 0], 0], [100, [1, 1, 1], [0, 0, 0], 0], [100, [1, 1, 1], [0, 0, 0], 0, "ML"], [144, [0, 1, 1], [0, 1, 1], 0], [144, [1, 1, 1], [0, 1, 1], 0], [144, [1, 1, 1], [0, 1, 1], 0, "ML"], [144, [1, 1, 1], [0, 1, 1], 9], [300, [2, 1, 2], [0, 0, 0], 0], [120, [1, 2, 1], [0, 1, 1], 0]]) {
  const y = []; for (let t = 0, a = 0, b = 0; t < n; t++) { a = .5 * a + z(); b += a; y.push(b + 5 * Math.sin(t * Math.PI / 6) + 20); } for (let i = 0; i < gaps; i++) y[10 + 13 * i] = NaN;
  const o = { order, seasonal: { order: seas, period: 12 }, ...(method ? { method } : {}) }, ms = [A, B].map((L) => { L.arima(y, o); const t0 = performance.now(); let k = 0; do { L.arima(y, o); k++; } while (performance.now() - t0 < 1500); return (performance.now() - t0) / k; });
  const [f, g] = [A, B].map((L) => L.arima(y, o));
  console.log(`n ${n} (${order})(${seas})12 ${gaps ? gaps + " missing" : ""} ${method ?? ""}: ${ms.map((v) => v.toFixed(1)).join(" -> ")} ms; log-likelihood ${f.loglik.toFixed(4)} ${g.loglik.toFixed(4)} ${JSON.stringify(f.coef) === JSON.stringify(g.coef) ? "same bits" : ""}`);
}
