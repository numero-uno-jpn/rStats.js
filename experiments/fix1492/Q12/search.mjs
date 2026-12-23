// LIB=<bundle.sh's file> node search.mjs [seconds] [filter]: random fits of every kind, against the exact local fit (exactLocal of
// the test helper), 1.49.1 (old.mjs) and the build before this block (new.mjs). See log.md for the columns.
const R = "/private/tmp/claude-501/s/026722924481/scratchpad/r14/lib/";
const N = await import(process.env.LIB), O = await import(R + "old.mjs"), P = await import(R + "new.mjs");
for (const m of [N, O, P]) m.setWarningHandler?.(() => {});
const stop = Date.now() + 1000 * Number(process.argv[2] ?? 50), filter = new RegExp(process.argv[3] ?? "."), K = Number(process.env.SEED ?? 1);
const extraKinds = process.env.BLIND ? (await import(process.env.BLIND)).default : undefined;
const kinds = extraKinds ?? N.kinds;
const rng = (seed) => { let s = (seed * 7919 + 12345) % 2147483647; return { u: () => (s = (s * 48271) % 2147483647) / 2147483647 }; };
const T = Object.fromEntries(Object.keys(kinds).filter((k) => filter.test(k)).map((k) => [k, { fits: 0, nd: 0, nb: 0, wd: [0, 0], wb: [0, 0], pd: [0, 0], off: [0, 0, 0, 0], big: [0, 0, 0], bits: 0, all: 0, con: [0, 0], jump: 0, jumps: 0, jumpsP: 0, bigE: "" }]));
let seed = K;
for (; Date.now() < stop; seed++) for (const [name, t] of Object.entries(T)) {
  const c0 = N.randomCase(kinds[name], seed);
  if (c0 === undefined) continue;
  const { x: X, y, at: between, options: { degree, span } } = c0, o = { ...c0.options, statistics: "none" }, n = y.length, p = Array.isArray(X[0]) ? X[0].length : 1, r = rng(seed);
  const a = p === 1 ? X : X.map((v) => v[0]), lo = Math.min(...a), hi = Math.max(...a);
  const range = Math.max(...y) - Math.min(...y), run = (m, x, yy) => { const f = m.loess(x, yy, o); return [...f.fitted, ...m.predictLoess(f, between).fit]; };
  const at = [...X, ...between], [vn, vp, vo] = [N, P, O].map((m) => run(m, X, y));
  if (process.env.ONE && +process.env.ONE === seed) console.log(JSON.stringify({ x: X, y, options: o }));
  if (process.env.BITS && !vn.slice(0, n).every((v, i) => v === vo[i])) console.log("bits", name, "seed", seed, "n", n, "deg", degree, "span", span, o.surface, o.weights ? "w" : "", "largest difference", Math.max(...vn.slice(0, n).map((v, i) => Math.abs(v - vo[i]) / range)));
  if (vn.every((v, i) => v === vo[i])) t.all++;
  t.fits++; t.nd += n; t.nb += between.length;
  t.bits += vn.slice(0, n).every((v, i) => v === vo[i]) ? 1 : 0;
  const c = run(N, X, y.map(() => 100)), straight = a.map((v) => 20 + 10 * (v - lo) / (hi - lo)), line = p === 1 ? run(N, X, straight) : undefined, lineOld = p === 1 ? run(O, X, straight) : undefined;
  c.forEach((v, i) => { if (Math.abs(v - 100) > 1e-6) { t.con[0]++; if (process.env.CON) console.log("constant", name, "seed", seed, "n", n, "deg", degree, "span", span, o.surface, o.weights ? "w" : "", at[i], i < n, v); } });
  // a line, where the degree is 1 or more and the exact fit is determined
  const near = X.map((v) => (p === 1 ? v + 1e-9 * (hi - lo) * (r.u() - 0.5) : 0)), moved = p === 1 ? [run(N, near, y), run(P, near, y)] : undefined;
  at.forEach((x0, i) => {
    const e = N.exactLocal({ x: X, y, options: o }, x0);
    if (!(e.growth <= 100)) return;
    const err = [vn, vp, vo].map((u) => Math.abs(u[i] - e.value) / range), data = i < n;
    [0.01, 0.05].forEach((lim, k) => { if (err[2] <= lim && !(err[0] <= lim)) { (data ? t.wd : t.wb)[k]++; if (process.env.SHOW) console.log(name, "seed", seed, "deg", degree, "span", span, o.surface, o.weights ? "w" : "", "x0", x0, data ? "data" : "between", "new", vn[i], "old", vo[i], "exact", e.value, "g", e.growth); } if (err[2] <= lim && !(err[1] <= lim)) t.pd[k]++; });
    if (e.growth <= 5) {
      if (!(err[0] <= 0.05)) t.off[data ? 0 : 2]++;
      if (!(err[2] <= 0.05)) t.off[data ? 1 : 3]++;
      err.forEach((v, k) => { if (v > t.big[k]) { t.big[k] = v; if (k === 0) t.bigE = `seed ${seed} deg ${degree} span ${span} x0 ${x0}`; } });
      if (line && degree > 0 && Math.abs(lineOld[i] - (20 + 10 * (x0 - lo) / (hi - lo))) < 1e-5 && !(Math.abs(line[i] - (20 + 10 * (x0 - lo) / (hi - lo))) < 1e-5)) { t.con[1]++; if (process.env.LINE) console.log("line", name, "seed", seed, "deg", degree, "span", span, o.surface, "x0", x0, data, line[i], 20 + 10 * (x0 - lo) / (hi - lo), e.growth); }
    }
    if (moved && data && Math.abs(N.exactLocal({ x: near, y, options: o }, near[i]).value - e.value) < 1e-4 * range) { const j = Math.abs(moved[0][i] - vn[i]) / range; if (j > 0.001) { t.jumps++; if (process.env.JUMP) console.log("jump", name, "seed", seed, "deg", degree, "span", span, o.surface, o.weights ? "w" : "", "x0", x0, vn[i], moved[0][i], "exact", e.value, e.growth); } if (Math.abs(moved[1][i] - vp[i]) / range > 0.001) t.jumpsP++; t.jump = Math.max(t.jump, j); }
  });
}
const f = (v) => (v === 0 ? "0" : v < 1e-3 ? v.toExponential(0) : v < 1000 ? String(+v.toPrecision(2)) : v.toExponential(0));
console.log("kind | fits | values at x, between | worse than old at x: 1 %, 5 % | between: 1 %, 5 % | the same before this block | off 5 %, new / old, at x; between | largest error new / before / old | constant missed, line missed where 1.49.1 has it | jumps > 0.1 % new / before, largest | 1.49.1's bits at x, and between");
let sum = 0;
for (const [k, t] of Object.entries(T)) { sum += t.fits; console.log([k, t.fits, `${t.nd}, ${t.nb}`, t.wd.join(", "), t.wb.join(", "), t.pd.join(", "), `${t.off[0]} / ${t.off[1]}; ${t.off[2]} / ${t.off[3]}`, t.big.map(f).join(" / "), t.con.join(", "), `${t.jumps} / ${t.jumpsP}, ${f(t.jump)}`, `${Math.round((100 * t.bits) / t.fits)}, ${Math.round((100 * t.all) / t.fits)} %`, process.env.WHERE ? t.bigE : ""].join(" | ")); }
console.log("fits", sum);
