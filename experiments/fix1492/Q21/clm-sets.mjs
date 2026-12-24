// The sets of round 6 (k4.mjs): node clm-sets.mjs <bundle> <seed> <count> <n> <mode> [only these, by comma]. One line per set with a limit that is not finite
setTimeout(() => process.exit(9), 100000).unref();
const l = await import(process.argv[2]); l.setWarningHandler?.(() => {});
let s = (+process.argv[3]) * 7919 + 3; const N = +process.argv[4], n = +process.argv[5], mode = process.argv[6], only = process.argv[7]?.split(",").map(Number);
const u = () => (s = (s * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307 * u());
let total = 0, most = 0, nan = 0;
for (let it = 0; it < N; it++) {
  const K = 3 + Math.floor(u() * 2), I = [...Array(n).keys()], d = { x: I.map(() => +z().toFixed(2)), g: I.map((i) => i % 2), w: I.map(() => +z().toFixed(2)) }, be = z(), ze = z() * 0.7;
  let y = I.map((i) => be * d.x[i] + 0.5 * d.g[i] + Math.exp(ze * d.g[i]) * Math.log(1 / u() - 1)); const c = [-1, 0.5, 1.8].slice(0, K - 1);
  y = y.map((v) => c.filter((q) => v > q).length); if (new Set(y).size < K) continue; d.y = y.map((v) => "L" + v);
  const link = u() < 0.4 ? "probit" : "logit", nom = mode === "nominal" || mode === "both", sc = mode !== "nominal", sv = nom || u() < 0.4 ? "w" : "g";
  if (only !== undefined && !only.includes(it)) continue;
  const o = { link, ...(sc ? { scale: "~ " + sv } : {}), ...(nom ? { nominal: "~ g" } : {}) }; let f;
  try { f = l.clm(nom ? "y ~ x + w" : "y ~ x + g", d, o); } catch { continue; }
  const t = performance.now(), r = l.clmConfint(f), ms = performance.now() - t; total += ms; most = Math.max(most, ms);
  if (process.env.DATA) console.log(JSON.stringify(d));
  if (r.values.flat().some((v) => Number.isNaN(v))) nan++;
  if (only !== undefined || process.env.ALL) console.log(it, link, o.scale, f.convergence.code, ms.toFixed(0), "ms", JSON.stringify(r.values.map((v) => v.map((w) => (Number.isFinite(w) ? +w.toPrecision(8) : String(w))))), r.warnings.map((w) => w.replace("the profile of ", "")).join("; "));
}
console.log("sets", N, "ms", total.toFixed(0), "slowest", most.toFixed(0), "sets with NaN", nan);
