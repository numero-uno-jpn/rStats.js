// node clm-compare.mjs old new : bits of what follows a clm fit, on ordinary data
import { resolve } from "node:path";
const [o, n] = await Promise.all(process.argv.slice(2, 4).map((p) => import(resolve(p))));
o.setWarningHandler(() => {}); n.setWarningHandler(() => {});
let u = 9; const R = () => (u = (u * 16807) % 2147483647) / 2147483647, N = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const run = (m, f) => { try { return f(m); } catch (e) { return `error: ${e.message}`; } };
const str = (v) => JSON.stringify(v, (_, t) => typeof t === "number" ? (Object.is(t, -0) ? "-0" : String(t)) : t);
const stat = { calls: 0, same: 0, by: {} }, examples = [];
for (let set = 0; set < 120; set++) {
  const len = [30, 60, 150][set % 3];
  // covariates as people have them: scores, ages, small numbers, centred values
  const [mu, sd] = [[0, 1], [5, 2], [45, 12], [170, 8], [30, 8]][set % 5];
  const x = Array.from({ length: len }, () => Math.round((mu + sd * N()) * 10) / 10), G = x.map((_, i) => "123"[i % 3]), w = x.map(() => 1 + Math.floor(R() * 3));
  const y = x.map((v, i) => (v - mu) / sd + (G[i] === "2") + N() * Math.exp(0.2 * (v - mu) / sd)), res = y.map((v) => v < -0.4 ? "a" : v < 0.8 ? "b" : "c");
  const d = { y: res, x, G, w }, form = set % 2 ? "y ~ G" : "y ~ G + x", opt = { levels: { y: ["a", "b", "c"] }, ...(set % 4 < 2 ? { scale: "~ x" } : {}), ...(set % 7 === 0 ? { weights: "w" } : {}), ...(set % 11 === 0 ? { nominal: "~ x" } : {}) };
  const nd = { G: ["1", "3"], x: [mu, mu + sd] };
  const fit = (m) => m.clm(form, d, opt);
  const calls = {
    fit: (m) => { const f = fit(m); return { c: f.coefficients, fv: f.fittedValues, g: f.gradient, h: f.condH, th: f.Theta, w: f.warnings, ll: f.logLik }; },
    predict: (m) => m.clmPredict(fit(m), { newdata: nd, seFit: true, interval: true }), train: (m) => m.clmPredict(fit(m), { type: "cum.prob", seFit: true }),
    emm: (m) => m.emmSummary(m.emmeans(fit(m), "G")), emmProb: (m) => m.emmSummary(m.emmeans(fit(m), "G", { mode: "mean.class" })),
    conv: (m) => { const c = m.clmConvergence(fit(m)); return [c.eigenValues, c.coefficients]; }, slice: (m) => m.clmSlice(fit(m), { grid: 5 }),
    confint: (m) => m.clmConfint(fit(m), { method: "wald" }),
  };
  for (const [name, f] of Object.entries(calls)) {
    const a = run(o, f), b = run(n, f); stat.calls++;
    if (str(a) === str(b)) stat.same++; else { stat.by[name] = (stat.by[name] ?? 0) + 1; if (examples.length < 8) examples.push({ set, name, a: str(a).slice(0, 200), b: str(b).slice(0, 200) }); }
  }
}
console.log(JSON.stringify(stat)); for (const e of examples) console.log(JSON.stringify(e));
