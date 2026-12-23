// LIB=<bundle> node jump.mjs: (1) the largest change of the curve when the gap is widened by 0.5 % (in ranges of y),
// (2) prior weights (0, 1e-3, 1 to 3) against the exact fit, (3) the review's examples
import { exact, rng } from "./exact.mjs";
const N = await import(process.env.LIB), O = await import("/private/tmp/claude-501/s/026722924481/scratchpad/r12/lib/old.mjs"); for (const m of [N, O]) m.setWarningHandler?.(() => {});
for (const surface of ["interpolate", "direct"]) for (const degree of [1, 2]) for (const span of [0.3, 0.75]) {
  let step = 0, data = 0, at = 0, before, bd, ov = 0;
  for (let G = 5; G < 3000; G *= 1.005) {
    const r = rng(4), x = Array.from({ length: 40 }, (_, i) => (i % 2 ? 0 : 1 + G) + (i + r.u()) / 40), y = x.map((v) => (v > 2 ? 40 + 3 * r.z() : 20 + 10 * v + r.z())), f = N.loess(x, y, { span, degree, surface, statistics: "none" });
    const g = N.predictLoess(f, Array.from({ length: 41 }, (_, i) => 1 + (G * i) / 40)).fit, range = Math.max(...y) - Math.min(...y);
    if (before) { const d = Math.max(...g.map((v, i) => Math.abs(v - before[i]))) / range; if (d > step) { step = d; at = G; } data = Math.max(data, ...f.fitted.map((v, i) => Math.abs(v - bd[i]) / range)); }
    ov = Math.max(ov, ...g.map((v) => Math.max(v - Math.max(...y), Math.min(...y) - v) / range)); before = g; bd = f.fitted;
  }
  console.log("gap", surface, degree, span, "largest step of the curve", step.toPrecision(3), "at", at.toFixed(0), "of the fitted values", data.toPrecision(3), "beyond", ov.toPrecision(3));
}
for (const surface of ["interpolate", "direct"]) { let n = 0, off = 0, oo = 0, worse = 0;
  for (let s = 1; s <= 120; s++) { const r = rng(s), degree = 1 + (s % 2), span = [0.3, 0.5, 0.75][s % 3], x = Array.from({ length: 50 }, (_, i) => [i % 2 ? 0 : 500, 0, i % 3][s % 3] + r.u()), y = x.map((v) => 20 + 5 * Math.sin(4 * v) + r.z()), weights = x.map((_, i) => [1, 2, 0, 3, 1e-3][(i * 7 + s) % 5]);
    const [a, b] = [N, O].map((m) => m.loess(x, y, { degree, span, surface, weights }).fitted), R = Math.max(...y) - Math.min(...y);
    x.forEach((v, i) => { const e = exact(x.map((u) => [u]), y, weights, [v], { span, degree }); if (!(e.g <= 100)) return; n++; const p = !(Math.abs(a[i] - e.v) <= 0.01 * R), q = !(Math.abs(b[i] - e.v) <= 0.01 * R); off += p; oo += q; worse += p && !q; }); }
  console.log("weights", surface, n, "off", off, "/", oo, "worse", worse); }
{ const x = [], y = []; for (let i = 0; i < 20; i++) { x.push(i * .15); y.push(20 + 4 * i * .15); } for (let i = 0; i < 20; i++) { x.push(720 + i * .15); y.push(40); }
  for (const degree of [1, 2]) { const f = N.loess(x, y, { span: .3, degree }); console.log("LA1", f.fitted.slice(14, 20), f.s, N.predictLoess(f, [3, 5, 10, 50, 200, 360, 500, 700, 719]).fit.map((v) => v.toFixed(2)).join(" ")); } }
