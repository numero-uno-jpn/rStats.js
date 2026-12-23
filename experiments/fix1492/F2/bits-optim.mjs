// Random problems of ordinary size through nlm, nlminb and optim (BFGS, CG): the build given first against 1.49.1.
// usage: node bits-optim.mjs <new.mjs> <base.mjs>
const [a, b] = await Promise.all(process.argv.slice(2, 4).map((p) => import(p)));
let seed = 1;
const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const problems = () => {
  const n = 1 + Math.floor(u() * 4), kind = Math.floor(u() * 5);
  const c = Array.from({ length: n }, () => (u() - 0.5) * 10);
  const w = Array.from({ length: n }, () => 10 ** (u() * 3 - 1));
  const k = 10 ** (u() * 6 - 3);
  const x0 = Array.from({ length: n }, () => (u() - 0.5) * 10);
  const f = [
    (x) => k * x.reduce((s, v, i) => s + w[i] * (v - c[i]) ** 2, 0),
    (x) => x.reduce((s, v, i) => s + w[i] * (v - c[i]) ** 2 + 0.1 * (v - c[i]) ** 4, 1),
    (x) => x.reduce((s, v, i) => s + Math.log(Math.cosh(w[i] * (v - c[i]))), 0),
    (x) => x.reduce((s, v, i) => s + Math.abs(v - c[i]) + w[i] * (v - c[i]) ** 2, k),
    (x) => k * x.reduce((s, v, i) => s + (v - c[i]) ** 2 + (i ? 10 * (v - x[i - 1] ** 2 / 10) ** 2 : 0), 1),
  ][kind];
  return { n, kind, x0, f };
};
const calls = {
  nlm: (m, p) => m.nlm(p.f, p.x0),
  nlminb: (m, p) => m.nlminb(p.x0, p.f),
  nlminbBox: (m, p) => m.nlminb(p.x0, p.f, { lower: -3, upper: 3 }),
  bfgs: (m, p) => m.optim(p.x0, p.f, { method: "BFGS" }),
  cg: (m, p) => m.optim(p.x0, p.f, { method: "CG" }),
};
const count = {}, diff = {}, shown = {};
const worse = {};
for (let t = 0; t < 1500; t++) {
  const p = problems();
  for (const [name, call] of Object.entries(calls)) {
    const [x, y] = [a, b].map((m) => { try { return JSON.stringify(call(m, p)); } catch (e) { return String(e); } });
    count[name] = (count[name] ?? 0) + 1;
    if (x !== y) {
      diff[name] = (diff[name] ?? 0) + 1;
      const [r, q] = [x, y].map((z) => { try { const o = JSON.parse(z); return o.minimum ?? o.objective ?? o.value; } catch { return NaN; } });
      if (r > q + 1e-9 * Math.abs(q) + 1e-12) { worse[name] = (worse[name] ?? 0) + 1; console.log("WORSE", name, t, p.kind, r, q); }
      if ((shown[name] = (shown[name] ?? 0) + 1) <= 3) console.log(name, t, p.kind, p.n, "\n  new ", x.slice(0, 300), "\n  base", y.slice(0, 300));
    }
  }
}
console.log(count, diff, "worse", worse);
// CG: f at par against value, in both builds
seed = 1;
let off = [0, 0], cgDiff = 0;
for (let t = 0; t < 1500; t++) {
  const p = problems();
  [a, b].forEach((m, i) => { try { const r = m.optim(p.x0, p.f, { method: "CG" }); if (Math.abs(p.f(r.par) - r.value) > 1e-9 * Math.abs(r.value)) off[i]++; } catch {} });
}
console.log("CG par/value disagree (new, base):", off);
