// Every kind of x, three builds: node search.mjs OLD.mjs BEFORE.mjs NOW.mjs SECONDS [ordinary|wild] (loess, predictLoess; NOW also the test helper)
// Values against the exact local fit (exactLocal), at the observations and at 6 points between neighbouring ones.
const [oldPath, beforePath, nowPath, seconds = "80"] = process.argv.slice(2);
setTimeout(() => process.exit(1), (+seconds + 30) * 1e3).unref();
const B = [await import(oldPath), await import(beforePath), await import(nowPath)], H = B[2], label = ["old", "before", "now"];
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const nor = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r()), exp = (r) => -Math.log(1 - r());
const kinds = {
  uniform: (r) => 10 * r(), normal: nor, exponential: exp, integers: (r) => Math.floor(10 * r()), ages: (r) => 18 + Math.floor(60 * r()), years: (r) => 2000 + Math.floor(20 * r()), "years .1": (r) => +(2000 + Math.floor(20 * r()) / 10).toFixed(1),
  "lognormal .5": (r) => Math.exp(0.5 * nor(r)), "lognormal 1": (r) => Math.exp(nor(r)), "lognormal 2": (r) => Math.exp(2 * nor(r)), "1/u": (r) => 1 / (1 - r()), likert: (r) => 1 + Math.floor(5 * r()), counts: (r) => Math.floor(Math.exp(1.2 * nor(r) + 1)),
  doses: (r) => [1, 2, 4, 8, 16][Math.floor(5 * r())], "log doses": (r) => [0.01, 0.1, 1, 10, 100][Math.floor(5 * r())], ...Object.fromEntries([1e-9, 1e-7, 1e-5, 1e-3, 1e-2].map((j) => [`doses ${j}`, (r) => Math.floor(6 * r()) + j * r()])),
  visits: (r) => [0, 7, 14, 28, 56, 84][Math.floor(6 * r())] + Math.round(1.5 * nor(r)), "2 groups 5": (r) => (r() < 0.5 ? 0 : 6) + r(), "2 groups 100": (r) => (r() < 0.5 ? 0 : 101) + r(), "2 groups 1e4": (r) => (r() < 0.5 ? 0 : 1e4) + r(),
  "one outlier": (r, i) => (i ? nor(r) : 50), "one far outlier": (r, i) => (i ? nor(r) : 1e4), "70% one value": (r) => (r() < 0.7 ? 5 : 10 * r()), "40% zeros": (r) => (r() < 0.4 ? 0 : 3 * exp(r)),
  "own: lunar months": (r) => 29.53 * Math.floor(8 * r()) + 0.3 * nor(r), "own: clock times": (r) => +(8 + 0.25 * Math.floor(12 * r()) + (r() < 0.2 ? 0.01 : 0)).toFixed(2), "own: powers of 3": (r) => 3 ** Math.floor(7 * r()), "own: arcsine": (r) => Math.sin(Math.PI * (r() - 0.5)), "own: detection limit": (r) => Math.max(0.5, Math.exp(nor(r))), "own: cauchy": (r) => Math.tan(Math.PI * (r() - 0.5)),
};
const T = Date.now(), tab = {}, names = Object.keys(kinds), fmt = (v) => (v < 1000 ? +v.toFixed(2) : v.toExponential(0));
for (let seed = 1; Date.now() - T < +seconds * 1e3; seed++) for (const [k, name] of names.entries()) {
  const r = rng(seed * 7717 + k), n = [12, 20, 35, 60][seed % 4], x = Array.from({ length: n }, (_, i) => kinds[name](r, i)), u = [...new Set(x)].sort((a, b) => a - b), lo = u[0], hi = u.at(-1);
  if (u.length < 3) continue;
  const degree = r() < 0.5 ? 1 : 2, span = [0.3, 0.5, 2 / 3, 0.75, 0.75][Math.floor(5 * r())], options = { span, degree, normalize: true, surface: "interpolate" };
  const y = x.map((v) => 30 + 8 * Math.sin((3 * u.indexOf(v)) / u.length) + nor(r)), line = x.map((v) => 5 + (3 * (v - lo)) / (hi - lo));
  const g = u.slice(1).flatMap((b, i) => (u.length > 15 && r() < 0.6 ? [] : [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].map((t) => u[i] + t * (b - u[i])))), dx = 1e-9 * (hi - lo);
  const exact = [...x, ...g].map((x0) => H.exactLocal({ x, y, options }, x0)), range = Math.max(...y) - Math.min(...y);
  const jumpsOf = (x0) => { const a = H.exactLocal({ x, y, options }, x0), b = H.exactLocal({ x, y, options }, x0 + dx); return Math.abs(a.value - b.value) > 1e-4 * range || a.growth !== a.growth || a.growth > 1e4; };
  const t = (tab[name] ??= { fits: 0, switched: 0, ...Object.fromEntries(label.flatMap((l) => [[l, { obs: 0, worst: 0, wild: 0, line: 0, constant: 0, jump: 0, se: 0, nan: 0, enp: 0 }]])) });
  t.fits++;
  B.forEach((M, b) => {
    const q = t[label[b]], f = M.loess(x, y, options), p = M.predictLoess(f, g, { se: true }), fl = M.loess(x, line, options), pl = M.predictLoess(fl, g).fit, one = M.predictLoess(M.loess(x, x.map(() => 100), options), g).fit;
    if (b === 2 && f.surface === "direct") t.switched++;
    // values at the observations off by more than 20 % of the range of y; the worst; fits whose curve leaves the data by 3 ranges
    const e = f.fitted.map((v, i) => Math.abs(v - exact[i].value) / range);
    if (e.some((v) => v > 0.2)) q.obs++;
    q.worst = Math.max(q.worst, ...e.filter((v) => v === v)); q.enp = Math.max(q.enp, f.enp);
    if (p.fit.some((v) => Math.abs(v - 32) > 3.5 * range)) q.wild++;
    if ([...fl.fitted.map((v, i) => v - line[i]), ...pl.map((v, i) => v - 5 - (3 * (g[i] - lo)) / (hi - lo))].some((v) => Math.abs(v) > 1e-3)) q.line++;
    if (one.some((v) => Math.abs(v - 100) > 1e-4)) q.constant++;
    if ([...f.fitted, ...p.fit].some((v) => v !== v)) q.nan++;
    const p2 = M.predictLoess(f, g.map((v) => v + dx)).fit;
    if (p.fit.some((v, i) => Math.abs(v - p2[i]) > 0.02 * range && !jumpsOf(g[i]))) q.jump++;
    // a standard error under a tenth of that of the exact fit, where that is more than 2 s
    if (p.se.some((s, i) => { const w = exact[n + i].norm; return w > 2 && w < Infinity && s / f.s < w / 10; })) q.se++;
  });
}
console.log("fits of a kind with a fault, old/before/now. obs: an observation more than .2 ranges from the exact fit; wild: the curve more than 3 ranges outside");
for (const [name, t] of Object.entries(tab)) console.log([name.padEnd(22), `${t.fits}`, `switched ${t.switched}`, ...["obs", "worst", "enp", "wild", "line", "constant", "jump", "se", "nan"].map((c) => `${c} ${label.map((l) => fmt(t[l][c])).join("/")}`)].join(" | "));
