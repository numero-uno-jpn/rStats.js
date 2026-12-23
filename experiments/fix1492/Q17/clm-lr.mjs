// The limits of clmConfint against an own likelihood, minimised over the other parameters from several starts (BFGS with
// numerical derivatives, then Nelder-Mead on the best): node clm-lr.mjs <bundle> <first seed> <last seed> [v]
// The own minimum is an upper bound of the true one: a statistic below the level at a "limit" proves that it is none.
setTimeout(() => process.exit(9), 110000).unref();
const N = await import(process.argv[2]);
const [from, to] = [Number(process.argv[3]), Number(process.argv[4])], verbose = process.argv[5] === "v";
const F = {
  logit: (x) => (x === Infinity ? 1 : x === -Infinity ? 0 : 1 / (1 + Math.exp(-x))),
  probit: (x) => N.pnorm(x),
  cloglog: (x) => (x === Infinity ? 1 : x === -Infinity ? 0 : -Math.expm1(-Math.exp(x))),
};
/** F(b) - F(a) without cancellation */
const mass = (link, a, b) => (link === "cloglog" ? Math.exp(-Math.exp(a)) - Math.exp(-Math.exp(b)) : a > 0 ? F[link](-a) - F[link](-b) : F[link](b) - F[link](a));
export function sample(seed) {
  let s = 7919 * seed + 13; const u = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), pick = (a) => a[Math.floor(u() * a.length)];
  const link = pick(["logit", "probit", "cloglog"]), scale = pick(["x", "g", "g", "x + g", ""]), nominal = pick(["", "", "g"]), K = pick([3, 3, 4]), n = 15 + Math.floor(46 * u());
  const b = pick([0, 1, 3]), whole = u() < 0.5, x = [], g = [], y = [];
  for (let i = 0; i < n; i++) { x.push(whole ? Math.round(3 * u()) : z()); g.push(u() < 0.5 ? 0 : 1); y.push(Math.max(1, Math.min(K, Math.round(K / 2 + 0.7 * b * x[i] + g[i] + z())))); }
  return { link, scale, nominal, K, n, x, g, y };
}
const c = { sets: 0, limits: 0, good: 0, inf: 0, nan: 0, jump: 0, falseJump: 0, below: 0, above: 0, reached: 0, refused: 0, ms: 0, most: 0 }, out = [];
for (let seed = from; seed <= to; seed++) {
  const d = sample(seed); if (new Set(d.y).size < d.K) continue;
  const data = { x: d.x, g: d.g, y: d.y.map((v) => "L" + v) }, w = [];
  let fit, ci; const t0 = performance.now();
  N.setWarningHandler(() => {});
  try {
    fit = N.clm(d.nominal ? "y ~ x" : "y ~ x + g", data, { link: d.link, ...(d.scale && { scale: "~ " + d.scale }), ...(d.nominal && { nominal: "~ g" }) });
    ci = N.clmConfint(fit); w.push(...ci.warnings);
  } catch { c.refused++; continue; }
  const ms = performance.now() - t0; if (ms > 700) out.push(`${seed} slow ${Math.round(ms)} ms n ${d.n} scale ${d.scale} nominal ${d.nominal} ${JSON.stringify(ci.values.map((r) => r.map((v) => +v.toPrecision(4))))} ${w}`); c.ms += ms; c.most = Math.max(c.most, ms); c.sets++;
  // parameters: thresholds of each group as the first and the logs of the steps, slopes, logs of the scale
  const groups = d.nominal ? 2 : 1, q = d.K - 1, loc = d.nominal ? [d.x] : [d.x, d.g], sc = (d.scale ? d.scale.split(" + ") : []).map((v) => d[v]);
  const nT = groups * q, size = nT + loc.length + sc.length;
  const nll = (p) => {
    let v = 0;
    for (let i = 0; i < d.n; i++) {
      const o = d.nominal ? d.g[i] * q : 0; let hi = p[o], lo = -Infinity;
      if (d.y[i] === d.K) { lo = p[o]; for (let j = 1; j < q; j++) lo += Math.exp(p[o + j]); hi = Infinity; }
      else for (let j = 1; j < d.y[i]; j++) { lo = hi; hi += Math.exp(p[o + j]); }
      let e = 0, l = 0; loc.forEach((r, j) => { e += p[nT + j] * r[i]; }); sc.forEach((r, j) => { l += p[nT + loc.length + j] * r[i]; });
      const k = Math.exp(-l), m = mass(d.link, lo === -Infinity ? lo : (lo - e) * k, hi === Infinity ? hi : (hi - e) * k);
      v -= m > 0 ? Math.log(m) : -1e3;
    }
    return Number.isFinite(v) ? v : 1e6;
  };
  const names = [...(d.nominal ? ["x"] : ["x", "g"]), ...(d.scale ? d.scale.split(" + ").map((v) => "sca." + v) : [])];
  const profile = (k, value, extra = []) => {
    const free = Array.from({ length: size }, (_, j) => j).filter((j) => j !== k), f = (v) => { const p = new Array(size); p[k] = value; free.forEach((j, i) => { p[j] = v[i]; }); return nll(p); };
    let best = Infinity, at;
    const zero = new Array(size).fill(0), starts = [...extra];
    for (const l of [0, -1.5, 1.5, -4, 4]) for (const b of [0, value]) { const p = zero.map((_, j) => (j >= nT + loc.length ? l : j >= nT ? (k < nT + loc.length ? b : 0) : 0)); starts.push(p); }
    if (extra[0]) for (const l of [-3, 3]) starts.push(extra[0].map((v, j) => (j >= nT + loc.length ? v + l : v)));
    for (const st of starts) {
      try { const o = N.optim(free.map((j) => st[j]), f, { method: "BFGS", control: { maxit: 200, reltol: 1e-12 } }); if (o.value < best) { best = o.value; at = Array.from(o.par); } } catch {}
    }
    for (let m = 0; m < 2; m++) { const o = N.optim(at, f, { method: "Nelder-Mead", control: { maxit: 1500, reltol: 1e-13 } }); if (o.value < best) { best = o.value; at = Array.from(o.par); } }
    const p = new Array(size); p[k] = value; free.forEach((j, i) => { p[j] = at[i]; });
    return { value: best, p };
  };
  const n0 = -fit.logLik, label = `${seed} n ${d.n} K ${d.K} ${d.link} scale ~${d.scale} nominal ~${d.nominal}`;
  names.forEach((name, r) => [0, 1].forEach((side) => {
    const row = ci.rows.indexOf(name); if (row < 0) return;
    const v = ci.values[row][side], text = side ? "upper" : "lower", k = nT + r; c.limits++;
    if (Number.isNaN(v)) { c.nan++; if (verbose) out.push(`${label} ${name} ${text} NaN`); return; }
    if (!Number.isFinite(v)) {
      // (the level must not be reached far out: a point well beyond with a statistic above the level is a limit missed)
      c.inf++; const far = (side ? 1 : -1) * 60, lr = 2 * (profile(k, far).value - n0);
      if (lr > 3.85 && lr < 1e3 && !name.startsWith("sca")) { c.reached++; out.push(`${label} ${name} ${text} infinite, but ${lr.toFixed(3)} at ${far}`); }
      return;
    }
    const at = profile(k, v), lr = 2 * (at.value - n0), warned = w.some((t) => t.includes(`of ${name} jumps`) && t.includes(text));
    if (warned) {
      c.jump++; const e = 1e-3 * Math.max(0.1, Math.abs(v)) * (side ? 1 : -1), [a, b] = [v - e, v + e].map((q) => 2 * (profile(k, q, [at.p]).value - n0));
      if (!(a < 3.8414588 && b > 3.8414588 && b - a > 0.02)) { c.falseJump++; out.push(`${label} ${name} ${text} ${v} "jumps": ${a.toFixed(3)} ${lr.toFixed(3)} ${b.toFixed(3)}`); }
    } else if (lr < 3.8414588 - 1e-3) { c.below++; out.push(`${label} ${name} ${text} ${v} statistic ${lr.toFixed(4)}`); }
    else if (lr > 3.8414588 + 1e-3) { c.above++; if (verbose) out.push(`${label} ${name} ${text} ${v} own search ${lr.toFixed(4)}`); }
    else c.good++;
  }));
}
console.log(JSON.stringify({ ...c, ms: Math.round(c.ms), most: Math.round(c.most) })); console.log(out.join("\n"));
process.exit(0);
