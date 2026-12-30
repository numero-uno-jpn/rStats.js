// ets(x, "ANN") with 32 of 100 values missing: the mean of sigma2 (true value 1) and the share of the next values inside
// the 95% interval, for three divisors. "scaled": each squared residual over 1 + (the missing values just before it) alpha^2
// node experiments/ets-missing-sigma2/coverage.mjs <bundle> <alpha> [series]
import { pathToFileURL } from "node:url";
const M = await import(pathToFileURL(process.argv[2]).href), alpha = Number(process.argv[3]), N = Number(process.argv[4] ?? 1500);
M.setSeed(1660 + Math.round(alpha * 10));
for (const kind of ["together", "scattered"]) {
  const s2 = [0, 0, 0, 0], inside = [0, 0, 0, 0]; let n = 0;
  for (let r = 0; r < N; r++) {
    const e = M.rnorm(101), x = []; let l = 10; for (const v of e) { x.push(l + v); l += alpha * v; }
    const y = x.slice(0, 100), gone = new Set();
    if (kind === "together") { gone.add(4); for (let i = 19; i < 50; i++) gone.add(i); } else { const u = M.runif(100); for (const i of [...u.keys()].sort((a, b) => u[a] - u[b]).slice(0, 32)) gone.add(i); }
    for (const i of gone) y[i] = NaN;
    const f = M.ets(y, { model: "ANN" }), a = f.alpha ?? f.par?.alpha, fc = M.forecast(f, { h: 1 }), mean = Array.from(fc.mean)[0];
    let sse = 0, scaled = 0, before = 0, m = 0;
    Array.from(f.residuals).forEach((v, i) => { if (gone.has(i)) { before++; return; } sse += v * v; scaled += (v * v) / (1 + before * a * a); before = 0; m++; });
    const q = [sse / 98, sse / (m - 2), scaled / (m - 2), f.sigma2];
    q.forEach((v, j) => { s2[j] += v; if (Math.abs(x[100] - mean) <= 1.959964 * Math.sqrt(v)) inside[j]++; }); n++;
  }
  console.log(`alpha ${alpha} ${kind} (${n}): ` + ["length", "observed", "scaled", "rStats.js"].map((w, j) => `${w} ${(s2[j] / n).toFixed(2)} ${((100 * inside[j]) / n).toFixed(1)}%`).join(" | "));
}
