// Medians (ms) of single calls by two bundles, alternating, one process: node time2.mjs <before> <after>
import { pathToFileURL } from "node:url";
const [A, B] = await Promise.all(process.argv.slice(2, 4).map((p) => import(pathToFileURL(p).href)));
let s = 99; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
let e = 0; const ts = seq(120, (i) => (e = 0.6 * e + g()) + 0.05 * i), seas = ts.map((v, i) => 30 + v + 4 * Math.sin((i * Math.PI) / 6));
const k = 40, yi = seq(k, () => 0.3 + 0.5 * g()), vi = seq(k, () => 0.02 + 0.3 * u());
const n = 300, t = seq(n, () => -10 * Math.log(u())), st = seq(n, () => (u() < 0.7 ? 1 : 0)), X = seq(n, () => [g(), g(), u() < 0.5 ? 1 : 0]), ev = seq(n, () => Math.floor(u() * 4)), gp = seq(n, () => (u() < 0.5 ? "a" : "b"));
const M = seq(500, () => { const c = g(); return seq(10, () => c + g()); }), d = { x: seq(n, g), z: seq(n, g), q: seq(n, g) }; d.y = d.x.map((v, i) => 1e3 * (1 + v + 0.3 * d.z[i] + g())); d.b = d.x.map((v) => (v + g() > 0 ? 1 : 0)); d.o = d.x.map((v) => { const w = v + 1.5 * g(); return w < -0.7 ? "a" : w < 0.7 ? "b" : "c"; });
const T = {
  "arima(1,0,1) ML": (m) => m.arima(ts, { order: [1, 0, 1], method: "ML" }), "arima CSS": (m) => m.arima(ts, { order: [1, 0, 1], method: "CSS" }),
  "ets AAN": (m) => m.ets(ts.map((v) => v + 20), { model: "AAN" }), "ets AAA": (m) => m.ets(seas, { model: "AAA", frequency: 12 }), thetaf: (m) => m.thetaf(ts, { h: 4 }),
  boschloo: (m) => m.boschlooTest([[9, 4], [6, 11]]), "boschloo n1<>n2": (m) => m.boschlooTest([[9, 4], [6, 14]]), rmaREML: (m) => m.rma(yi, vi, { method: "REML" }), rmaPM: (m) => m.rma(yi, vi, { method: "PM" }),
  regtest: (m) => m.regtest(yi, vi), metainf: (m) => m.metainf(m.metagen(yi, vi.map(Math.sqrt))), survfitCoxph: (m) => m.survfitCoxph(t, st, X), cumincG: (m) => m.cuminc(t, ev, { group: gp }),
  "cov 500x10": (m) => m.cov(M), "cor 500x10": (m) => m.cor(M), "cor spearman": (m) => m.cor(M, { method: "spearman" }), cronbachAlpha: (m) => m.cronbachAlpha(M), polychor: (m) => m.polychor([[30, 12, 3], [10, 25, 9], [2, 11, 28]], { ML: true }),
  lm: (m) => m.lm("y ~ x + z + q", d), glmConfint: (m) => m.glmConfint(m.glm("b ~ x + z", d, { family: "binomial" })), clmConfint: (m) => m.clmConfint(m.clm("o ~ x + z", d)), lmInfluence: (m) => m.lmInfluence(m.lm("y ~ x + z + q", d)), step: (m) => m.step(m.lm("y ~ 1", d), d, { scope: "~ x + z + q" }),
  wilcoxTOST: (m) => m.wilcoxTOST(d.x, d.z, { eqb: 0.5 }), ppr: (m) => m.ppr(X.map((r) => r.slice(0, 2)), d.y, { nterms: 2 }), zTest: (m) => m.zTest(d.y, { sigmaX: 1e3 }), sfTest: (m) => m.sfTest(d.x), cv: (m) => m.cv(d.y),
};
const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
for (const [name, f] of Object.entries(T)) {
  try { f(A); f(B); const a = [], b = [], end = performance.now() + 1500; while (performance.now() < end || a.length < 5) for (const [m, r] of a.length % 2 ? [[A, a], [B, b]] : [[B, b], [A, a]]) { const t0 = performance.now(); f(m); r.push(performance.now() - t0); }
    const x = med(a), y = med(b); console.log(name.padEnd(18), x.toFixed(3).padStart(9), y.toFixed(3).padStart(9), `${((y / x - 1) * 100).toFixed(0)}%`.padStart(6), a.length); } catch (q) { console.log(name, "ERROR", q.message); }
}
