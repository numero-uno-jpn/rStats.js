// Random loess designs, 1 to 4 predictors. LIB=<bundle with loess> node loess-search.mjs <from> <seconds>
// Checks: y + 2000; every predictor a x + b (a also < 0); the least squares fit by an independent Gram-Schmidt where the
// polynomial is well determined; the distance of the values from the data. seeds with a fault are printed.
const L = await import(process.env.LIB);
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tsd = (v) => { const s = [...v].sort((a, b) => a - b), t = Math.ceil(.1 * s.length), k = s.slice(t, s.length - t), m = k.reduce((a, b) => a + b, 0) / k.length; return Math.sqrt(k.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, k.length - 1)); };
const basis = (u, deg, drop) => { const z = [1]; if (deg) z.push(...u); if (deg > 1) for (let j = 0; j < u.length; j++) for (let k = j; k < u.length; k++) if (j !== k || !drop.includes(j)) z.push(u[j] * u[k]); return z; };
function direct(X, w, x0, deg, drop, y) { // value at x0 by modified Gram-Schmidt, undefined if not well determined
  const idx = w.flatMap((v, i) => (v > 0 ? [i] : [])), p = x0.length, T = idx.reduce((a, i) => a + w[i], 0);
  const mid = x0.map((_, j) => idx.reduce((a, i) => a + w[i] * X[i][j], 0) / T), sp = mid.map((m, j) => Math.max(...idx.map((i) => Math.abs(X[i][j] - m))));
  if (sp.some((s, j) => deg && !(s > 1e-3 * Math.max(...idx.map((i) => Math.abs(X[i][j] - x0[j])))))) return undefined;
  const Z = idx.map((i) => basis(X[i].map((v, j) => (v - mid[j]) / sp[j]), deg, drop).map((v) => v * Math.sqrt(w[i]))), e = basis(x0.map((v, j) => (v - mid[j]) / sp[j]), deg, drop), r = idx.map((i) => y[i] * Math.sqrt(w[i]));
  const k = e.length; if (k > idx.length) return undefined; let val = 0;
  for (let c = 0; c < k; c++) { const col = Z.map((z) => z[c]); const own = Math.hypot(...col); let ec = e[c];
    for (let q = 0; q < 2; q++) for (let b = 0; b < c; b++) { const f = col.reduce((a, v, i) => a + v * Z[i][b], 0); for (let i = 0; i < col.length; i++) col[i] -= f * Z[i][b]; ec -= f * e[b]; }
    const n = Math.hypot(...col); if (!(n > 1e-3 * own)) return undefined; col.forEach((v, i) => { Z[i][c] = v / n; }); e[c] = ec / n; val += e[c] * col.reduce((a, v, i) => a + v / n * r[i], 0); }
  return val;
}
const end = Date.now() + 1000 * +process.argv[3]; const C = { designs: 0, points: 0, shift: 0, unit: 0, wellDetermined: 0, notLS: 0, far3: 0, far10: 0, far100: 0, maxFar: 0, nan: 0 }; const hits = [];
for (let sd = +process.argv[2]; Date.now() < end; sd++) {
  const u = rng(sd * 7919 + 1), ri = (a, b) => a + Math.floor(u() * (b - a + 1)), g = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const p = ri(1, 4), n = ri(8, 50), kinds = Array.from({ length: p }, () => ri(0, 5)), lv = [[0, 1], [.1, .3, .7], [0, 10, 20, 40], [.2, 1.7], [1, 2, 3, 4, 5]];
  const X = Array.from({ length: n }, () => { const r = []; for (const k of kinds) r.push(k === 5 ? (r.length && u() < .9 ? 2 * r[0] + 1 : +(u() * 10).toFixed(1)) : k === 4 ? +(u() * 10).toFixed(2) : lv[k][ri(0, lv[k].length - 1)]); return r; });
  const y = X.map((r) => 20 + r.reduce((a, v) => a + v, 0) + .3 * g()), deg = ri(0, 2), span = Math.min(3, ri(2, 5) / n + (u() < .5 ? u() : 0) + 1e-3);
  const w = u() < .4 ? X.map(() => [0, 1, 1, 2, .5][ri(0, 4)]) : X.map(() => 1); if (w.filter(Boolean).length < 4) continue;
  const o = { degree: deg, span, weights: w, surface: "direct", statistics: "none", family: u() < .3 ? "symmetric" : "gaussian" };
  const par = p > 1 && u() < .3 ? [ri(0, p - 1)] : [], drop = deg === 2 && u() < .3 ? [ri(0, p - 1)] : []; if (par.length) o.parametric = par; if (drop.length) o.dropSquare = drop;
  const N = Array.from({ length: 12 }, () => { const a = X[ri(0, n - 1)], b = X[ri(0, n - 1)], t = u(); return a.map((v, j) => (u() < .5 ? v : v + t * (b[j] - v))); });
  const run = (X, y, N) => { const f = L.loess(X, y, o); return [...f.fitted, ...L.predictLoess(f, N).fit]; };
  let a, b, c; const A = X[0].map(() => (u() < .3 ? -1 : 1) * 10 ** ri(-3, 3)), B = X[0].map(() => ri(-3, 3) * 1000), aff = (M) => M.map((r) => r.map((v, j) => v * A[j] + B[j]));
  try { a = run(X, y, N); } catch (e) { C.err ??= {}; C.err[e.message.slice(0, 60)] = (C.err[e.message.slice(0, 60)] ?? 0) + 1; continue; }
  b = run(X, y.map((v) => v + 2000), N).map((v) => v - 2000); c = run(aff(X), y, aff(N)); C.designs++;
  const P = [...X, ...N], lo = Math.min(...y), hi = Math.max(...y), R = hi - lo, used = w.map((v, i) => v > 0 ? i : -1).filter((i) => i >= 0);
  const sc = p > 1 ? X[0].map((_, j) => tsd(X.map((r) => r[j]))) : [1], dv = X[0].map((_, j) => j).filter((j) => !par.includes(j));
  let worst = {};
  P.forEach((x0, i) => { C.points++; if (Number.isNaN(a[i])) { C.nan++; return; }
    if (Math.abs(a[i] - b[i]) > 1e-6 * (1 + Math.abs(a[i] - 20))) { C.shift++; worst.shift = [i, a[i], b[i]]; }
    if (Math.abs(a[i] - c[i]) > 1e-5 * (1 + Math.abs(a[i] - 20))) { C.unit++; worst.unit = [i, a[i], c[i]]; }
    const far = Math.max(lo - a[i], a[i] - hi) / R; if (far > 3) C.far3++; if (far > 10) C.far10++; if (far > 100) C.far100++; if (far > C.maxFar) C.maxFar = far; if (far > 10) worst.far = [i, a[i], lo, hi];
    if (o.family === "gaussian" && dv.length) { const d = X.map((r) => Math.hypot(...dv.map((j) => (r[j] - x0[j]) / sc[j]))), q = Math.floor(n * span + 1e-5), h = span <= 1 ? [...d].sort((s, t) => s - t)[q - 1] : Math.max(...d) * span ** (1 / dv.length);
      const k = d.map((v, m) => w[m] * (v / h < 1 - 1e-12 ? (1 - (v / h) ** 3) ** 3 : 0)); if (h > 0 && k.some((v) => v > 0)) { const v = direct(X, k, x0, deg, drop, y); if (v !== undefined) { C.wellDetermined++; if (Math.abs(v - a[i]) > 1e-6 * (1 + Math.abs(v))) { C.notLS++; worst.ls = [i, a[i], v]; } } } } });
  if (Object.keys(worst).length && hits.length < 12) hits.push([sd, `p${p} n${n} deg${deg} span${span.toFixed(3)} ${o.family} par${par} drop${drop} kinds${kinds}`, JSON.stringify(worst)].join(" "));
}
console.log(JSON.stringify(C)); if (process.argv[4]) console.log(hits.join("\n"));
