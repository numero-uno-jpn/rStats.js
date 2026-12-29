// The value a function maximises (or minus the one it minimises) in two versions of the library, on data made the way the
// fuzzing makes them (rounding, ties, outliers, units, ...), for functions the fuzzing does not have.
//   node measure.mjs <old.mjs> <new.mjs> <rstats-fuzz> <function> <first seed> <seconds> <out.json>
import { writeFileSync } from "node:fs";
const [oldLib, newLib, fuzz, fn, from, seconds, out] = process.argv.slice(2);
const libs = { old: await import(oldLib), now: await import(newLib) };
for (const R of Object.values(libs)) R.setWarningHandler?.(() => {});
const { Rng } = await import(`${fuzz}/src/rng.mjs`), { drawQuirks, measure } = await import(`${fuzz}/src/data.mjs`);
const VALUE = ["farOrigin", "decimals", "ties", "outlier", "gap", "skewed", "tinyUnits", "hugeUnits"], NO_GAP = VALUE.filter((q) => q !== "gap");
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** A series: a level or trend, a season, noise. */
const series = (g, q, m) => {
  const n = g.int(Math.max(12, 3 * m), Math.max(60, 7 * m)), s = range(m, () => (m > 1 ? 1.5 * g.norm() : 0)), step = g.pick([0, 0.1, 0.5, 1]), noise = g.pick([0.05, 0.3, 1]); let l = 0, b = g.pick([-0.1, 0, 0, 0.1]);
  return measure(g, range(n, (i) => { b += g.pick([0, 0.05]) * g.norm(); l += b + step * g.norm(); return l + s[i % m] + noise * g.norm(); }), q);
};
/** Items with common factors. */
const items = (g, q, p, k) => { const n = g.pick([30, 60, 150, 300]), L = range(p, (i) => range(k, (j) => (i % k === j ? g.unif(0.4, 0.95) : g.unif(-0.2, 0.3)))), F = range(n, () => range(k, () => g.norm()));
  const col = range(p, (i) => measure(g, F.map((f) => f.reduce((s, v, j) => s + v * L[i][j], 0) + g.unif(0.2, 0.9) * g.norm()), q.filter(() => g.bool(0.5)))); return range(n, (r) => col.map((c) => c[r])); };
const kinds = {
  holtWinters: { quirks: NO_GAP, make(g, q) { const m = g.pick([1, 4, 7, 12]), y = series(g, q, m), o = m === 1 ? { gamma: false, ...(g.bool(0.4) ? { beta: false } : {}) } : { frequency: m, seasonal: y.every((v) => v > 0) && g.bool(0.4) ? "multiplicative" : "additive", ...(g.bool(0.2) ? { beta: false } : {}) };
    return { kind: `${m === 1 ? "none" : o.seasonal}${o.beta === false ? " no trend" : ""}`, args: [y, o] }; }, fit: (R, [y, o]) => { const f = R.holtWinters(y, o); return [-y.length / 2 * Math.log(f.SSE), [f.alpha, f.beta, f.gamma]]; } },
  structTS: { quirks: NO_GAP, make(g, q) { const type = g.pick(["level", "trend", "BSM"]), m = type === "BSM" ? g.pick([4, 12]) : 1; return { kind: type, args: [series(g, q, m), { type, ...(m > 1 ? { frequency: m } : {}) }] }; }, fit: (R, a) => { const f = R.structTS(...a); return [f.loglik, Object.values(f.coef)]; } },
  factanal: { quirks: VALUE, make(g, q) { const p = g.int(5, 10), k = g.int(1, p >= 8 ? 4 : p >= 6 ? 3 : 2); return { kind: `${k} factors`, args: [items(g, q, p, k), k] }; },
    fit: (R, [x, k]) => { const f = R.factanal(x, k, { rotation: "none" }), r = R.cor(x), p = r.length, s = range(p, (i) => range(p, (j) => (i === j ? 1 : 0) * f.uniquenesses[i] + f.loadings[i].reduce((a, v, h) => a + v * f.loadings[j][h], 0)));
      const e = R.eigen(s, { symmetric: true }), w = e.values, v = e.vectors; let tr = 0; for (let h = 0; h < p; h++) { let a = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) a += v[i][h] * r[i][j] * v[j][h]; tr += a / w[h]; }
      return [-x.length / 2 * (w.reduce((a, b) => a + Math.log(b), 0) + tr), f.uniquenesses]; } },
  omega: { quirks: VALUE, make(g, q) { const p = g.int(6, 12), k = g.int(2, 3); return { kind: `${k} factors`, args: [items(g, q, p, k), { nfactors: k }] }; },
    fit: (R, [x, o]) => { const L = R.omega(x, o).orthog, r = R.cor(x); let s = 0; for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) { const e = r[i][j] - L[i].reduce((a, v, h) => a + v * L[j][h], 0); s += 2 * e * e; } return [-s, [o.nfactors]]; } },
  rmaMv: { quirks: ["decimals", "ties", "outlier", "farOrigin", "tinyUnits", "hugeUnits"], make(g, q) {
    const k = g.int(8, 32), kind = g.pick(["1", "nested", "crossed", "CS", "HCS", "UN", "AR"]), f = range(k, () => `s${g.int(1, g.int(4, 9))}`), h = range(k, () => `t${g.int(1, 4)}`), id = range(k, (i) => `r${i}`), e1 = {}, e2 = {};
    const z = range(k, (i) => (e1[f[i]] ??= g.pick([0, 0.5, 1]) * g.norm()) + (e2[h[i]] ??= g.pick([0, 0.5]) * g.norm()) + 0.4 * g.norm()), y = measure(g, z, q), sd = Math.sqrt(y.reduce((s, v) => s + (v - y.reduce((a, b) => a + b, 0) / k) ** 2, 0) / k) || 1;
    const v = range(k, () => Number((sd * sd * 0.15 * Math.exp(g.norm())).toPrecision(4))), seen = {}, time = f.map((s) => (seen[s] = (seen[s] ?? 0) + 1)), arm = f.map((s, i) => (i % 2 ? "a" : "b")), data = { f, h, id, time, arm };
    const o = { 1: { random: "~ 1 | f" }, nested: { random: "~ 1 | f/id" }, crossed: { random: ["~ 1 | f", "~ 1 | h", "~ 1 | id"] }, CS: { random: "~ arm | f", struct: "CS" }, HCS: { random: "~ arm | f", struct: "HCS" }, UN: { random: "~ arm | f", struct: "UN" }, AR: { random: "~ time | f", struct: "AR" } }[kind];
    return { kind, args: [y, v, { ...o, data, method: g.bool(0.25) ? "ML" : "REML" }] }; }, fit: (R, [y, v, o]) => { const f = R.rmaMv(y, v, o); return [f["fit.stats"][o.method].ll, [f.sigma2, f.tau2, f.rho].flat()]; } },
};
const K = kinds[fn], rows = [], end = Date.now() + Number(seconds) * 1000;
for (let s = Number(from); Date.now() < end; s++) {
  const g = new Rng(`again-${fn}`, s), q = s % 4 === 0 ? [] : drawQuirks(g, K.quirks), c = K.make(g, q), r = { seed: s, kind: c.kind, q };
  for (const [n, R] of Object.entries(libs)) { const t = performance.now(); try { const [v, par] = K.fit(R, c.args); r[n] = v; r[`${n}Par`] = par; } catch (e) { r[`${n}Error`] = e.message.slice(0, 90); } r[`${n}Ms`] = performance.now() - t; }
  rows.push(r);
}
writeFileSync(out, JSON.stringify(rows));
