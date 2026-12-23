// The kinds of data of log.md: every fitted and predicted value against the exact local least squares fit (QR, exact.mjs, from
// the review) and 1.49.1. LIB=<bundle> node kinds.mjs [seeds]. "worse": off by more than 1 % of the range of y from the
// exact value, where 1.49.1 is not (data points; points between). "off": the same without regard to 1.49.1 (new / old).
// "beyond": the furthest a value lies outside the range of y, in ranges (new / Q6 / old)
import { exact, rng } from "./exact.mjs";
const R = "/private/tmp/claude-501/s/026722924481/scratchpad/r12/lib/";
const N = await import(process.env.LIB), O = await import(R + "old.mjs"), Q6 = await import(R + "new.mjs");
for (const m of [N, O, Q6]) m.setWarningHandler?.(() => {});
const seeds = Number(process.argv[2] ?? 6), rep = (n, g) => Array.from({ length: n }, (_, i) => g(i));
const two = (gap) => (r, n) => rep(n, (i) => (i % 2 ? 0 : 1 + gap) + r.u());
export const kinds = {
  "ordinary, uniform": (r, n) => rep(n, () => 10 * r.u()), "ordinary, normal": (r, n) => rep(n, () => r.z()), "even steps": (r, n) => rep(n, (i) => i),
  "ties, 6 doses": (r, n) => rep(n, (i) => i % 6), "dose ladder": (r, n) => rep(n, (i) => [0, 0.01, 0.1, 1, 10, 100][i % 6]),
  ...Object.fromEntries([1e-9, 1e-6, 1e-4, 1e-3, 1e-2].map((j) => ["near-ties " + j, (r, n) => rep(n, (i) => (i % 4) + j * r.u())])),
  ...Object.fromEntries([5, 30, 100, 300, 1000, 1e6].map((g) => ["two groups, gap " + g, two(g)])),
  "small group": (r, n) => rep(n, (i) => (i < n - 5 ? 0 : 500) + r.u()), "three groups": (r, n) => rep(n, (i) => [0, 100, 5000][i % 3] + r.u()),
  exponential: (r, n) => rep(n, () => -Math.log(r.u())), "lognormal 1.5": (r, n) => rep(n, () => Math.exp(1.5 * r.z())), "lognormal 2.5": (r, n) => rep(n, () => Math.exp(2.5 * r.z())),
  "1/u": (r, n) => rep(n, () => 1 / r.u()), "one far outlier": (r, n) => rep(n, (i) => (i ? r.u() : 1000)), "outlier between": (r, n) => rep(n, (i) => (i ? (i % 2 ? 0 : 1000) + r.u() : 400)),
};
const several = {
  "2, continuous": (r) => [10 * r.u(), 5 * r.u()], "2, doses": (r, i) => [10 * r.u(), i % 3], "2, near-ties": (r, i) => [10 * r.u(), (i % 3) + 1e-4 * r.u()],
  "2, r 0.9999": (r) => { const t = 10 * r.u(); return [t, t + 0.03 * r.z()]; }, "2, r 0.999999": (r) => { const t = 10 * r.u(); return [t, t + 0.003 * r.z()]; },
  "3, continuous": (r) => [r.u(), r.u(), r.u()], "3, collinear": (r) => { const t = 10 * r.u(); return [t, t + 0.01 * r.z(), t + 0.01 * r.z()]; }, "2, lognormal": (r) => [Math.exp(2 * r.z()), Math.exp(r.z())],
};
const f3 = (v) => (v === 0 ? "0" : v < 1e4 ? v.toPrecision(3) : v.toExponential(0));
function run(name, make, p, surface) {
  let nd = 0, ng = 0, wd = 0, wg = 0, w6 = 0, w6g = 0, od = 0, oo = 0, gd = 0, go = 0, same = 0, ex = [0, 0, 0], worst = [0];
  for (const truth of ["noise", "line"]) for (const degree of [0, 1, 2]) for (let s = 1; s <= seeds; s++) {
    const r = rng(s * 31 + degree), n = [40, 60, 90][s % 3], X = make(r, n), span = [0.3, 0.75, 0.5, 0.2, 1.2][s % 5];
    const a = p === 1 ? X : X.map((v) => v[0]), order = a.slice().sort((u, v) => u - v), rank = new Map(order.map((v, i) => [v, i / n]));
    // the mean follows the rank (a curve in every group, whatever the widths), or is a line without noise
    const lo = order[0], hi = order[n - 1], y = a.map((v, i) => (truth === "line" ? 20 + (20 * (v - lo)) / (hi - lo) + (p > 1 ? X[i][1] : 0) : 20 + 10 * Math.sin(5 * rank.get(v)) + 0.5 * r.z()));
    const yl = Math.min(...y), yh = Math.max(...y), range = yh - yl;
    const between = p === 1 ? order.slice(1).flatMap((v, i) => [0.1, 0.5, 0.9].map((t) => order[i] + t * (v - order[i]))).filter((_, i) => i % 3 === s % 3 || n < 50) : rep(40, () => { const u = X[Math.floor(r.u() * n)], w = X[Math.floor(r.u() * n)]; return u.map((v, j) => (v + w[j]) / 2); });
    const o = { span, degree, surface, normalize: false };
    const [q, k, z] = [N, O, Q6].map((m) => { const f = m.loess(X, y, { ...o, statistics: "none" }); return { f: f.fitted, g: m.predictLoess(f, between).fit }; });
    const pt = (v) => (p === 1 ? [v] : v), XX = X.map(pt), one = y.map(() => 1);
    if (q.f.every((v, i) => v === k.f[i])) same++;
    const check = (at, vn, vo, v6, isData) => at.forEach((v, i) => {
      const e = exact(XX, y, one, pt(v), { span, degree });
      if (isData) nd++; else ng++;
      [vn, v6, vo].forEach((u, j) => { if (Number.isFinite(u[i])) ex[j] = Math.max(ex[j], (yl - u[i]) / range, (u[i] - yh) / range); });
      if (!(e.g <= 100)) return;
      const bad = (u) => !(Math.abs(u - e.v) <= 0.01 * range), b = bad(vn[i]), c = bad(vo[i]), d = bad(v6[i]);
      if (isData) { od += b; oo += c; wd += b && !c; w6 += d && !c; } else { gd += b; go += c; wg += b && !c; w6g += d && !c; }
      if (b && !c && Math.abs(vn[i] - e.v) / range > worst[0]) worst = [Math.abs(vn[i] - e.v) / range, truth, degree, s, span, v, vn[i], vo[i], e.v, e.g];
    });
    check(X, q.f, k.f, z.f, true); check(between, q.g, k.g, z.g, false);
  }
  console.log(`${name.padEnd(20)} data ${nd}: worse ${wd} (Q6 ${w6}), off ${od} / ${oo}; between ${ng}: worse ${wg} (Q6 ${w6g}), off ${gd} / ${go}; beyond ${ex.map(f3).join(" / ")}; same bits ${same} of ${6 * seeds}` + (worst[0] ? "\n     worst " + worst.map((v) => (typeof v === "number" ? +v.toPrecision(6) : v)).join(" ") : ""));
}
for (const surface of ["interpolate", "direct"]) { console.log("surface " + surface); for (const [k, g] of Object.entries(kinds)) run(k, g, 1, surface); }
console.log("several predictors"); for (const [k, g] of Object.entries(several)) run(k, (r, n) => rep(n, (i) => g(r, i)), k.startsWith("3") ? 3 : 2, "direct");
