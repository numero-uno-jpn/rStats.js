// How often the direct surface is taken, by kind of x, and the values at the observations beside the exact local fit:
// node rates.mjs OLD.mjs BEFORE.mjs NOW.mjs SECONDS (y = noise of sd 1; the largest distance of a fit, mean over the fits that switched for few values)
const [,, a, b, c, seconds = "80"] = process.argv; setTimeout(() => process.exit(1), (+seconds + 20) * 1e3).unref();
const M = [await import(a), await import(b), await import(c)], H = M[2]; M.forEach((m) => m.setWarningHandler?.(() => {}));
let s = 77; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const age = (p) => () => (u() < p ? 40 : Math.round(20 + 45 * u())), int = (k) => () => Math.floor(k * u());
const G = { ...Object.fromEntries([30, 50, 60, 75].map((p) => [`ages, ${p} % at 40`, age(p / 100)])), ...Object.fromEntries([3, 4, 5, 6, 7, 8, 10].map((k) => [`integers, ${k} levels`, int(k)])),
  ages: () => 18 + Math.floor(60 * u()), years: () => 2000 + Math.floor(20 * u()), uniform: u, normal: z, exponential: () => -Math.log(u()), "lognormal .5": () => Math.exp(z() / 2), "poisson 3": () => { let k = 0, p = u(); while (p > Math.exp(-3)) { p *= u(); k++; } return k; } };
const names = Object.keys(G), T = {}, t0 = Date.now();
for (let r = 0; Date.now() - t0 < seconds * 1e3; r++) for (const g of names) for (const n of [20, 50, 100]) for (const span of [0.3, 0.5, 0.75]) for (const degree of [1, 2]) {
  const x = Array.from({ length: n }, G[g]), y = x.map(z), o = { span, degree, statistics: "none" };
  if (new Set(x).size < 3) continue;
  const q = (T[`${g}|${degree}`] ??= { fits: 0, few: 0, unstable: 0, def: 0, defFew: 0, err: [0, 0, 0], worse: 0, moved: 0 }), f = M[2].loess(x, y, o);
  q.fits++; const few = f.warnings.some((w) => /too few/.test(w));
  if (few) q.few++; else if (f.surface === "direct") q.unstable++;
  if (span === 0.75) { q.def++; if (few) q.defFew++; }
  const F = [M[0].loess(x, y, o), M[1].loess(x, y, o), f], exact = x.map((v) => { for (const d of [2, 1, 0]) if (d <= degree) { const e = H.exactLocal({ x, y, options: { span, degree: d, normalize: true } }, v); if (e.value === e.value) return e.value; } return NaN; });
  const e = F.map((m) => Math.max(...m.fitted.map((v, i) => (exact[i] === exact[i] ? Math.abs(v - exact[i]) : 0))));
  const d = Math.max(...F[0].fitted.map((v, i) => Math.abs(v - f.fitted[i])));
  if (few) e.forEach((v, i) => { q.err[i] += v; });
  if (d > 0.1 && d < 5) { q.moved++; if (e[2] > e[0] + 0.1) q.worse++; }
}
const pc = (v, w) => `${((100 * v) / w).toFixed(1)}%`;
for (const [k, q] of Object.entries(T)) console.log(`${k} | fits ${q.fits} | direct: few values ${pc(q.few, q.fits)} (span .75: ${pc(q.defFew, q.def)}), unstable ${pc(q.unstable, q.fits)} | largest distance from the local fit, 1.49.1 / before / now ${q.err.map((v) => (q.few ? (v / q.few).toFixed(2) : "-")).join(" / ")} | moved by .1 to 5 from 1.49.1: ${q.moved}, of these further from the local fit ${q.worse}`);
