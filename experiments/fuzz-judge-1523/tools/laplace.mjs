// laplace.mjs <ids...>: the standard errors of glmer (one random intercept, Laplace) from the second derivatives of a
// log-likelihood written here from its definition, at its own maximum; beside those of the bundle $T/next.mjs.
const F = "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/", { caseOf } = await import(F + "cases.mjs"), R = await import(process.env.T + "/next.mjs");
const lf = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
const inv = (A) => { const n = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; M[c] = M[c].map((v) => v / d); for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; M[r] = M[r].map((v, k) => v - f * M[c][k]); } } return M.map((r) => r.slice(n)); };
for (const id of process.argv.slice(2)) {
  const c = caseOf(id), pois = c.args.kind === "glmerCount", d0 = c.frames.d, keys = ["x1", "id", "y", ...(pois && d0.g ? ["g"] : [])];
  const rows = d0.y.map((_, i) => i).filter((i) => keys.every((k) => d0[k][i] !== null && !Number.isNaN(d0[k][i])));
  const fit = R.glmer(`y ~ x1${keys.includes("g") ? " + g" : ""} + (1 | id)`, d0, { family: pois ? "poisson" : "binomial" }), s = R.glmerSummary(fit);
  const y = rows.map((i) => d0.y[i]), levels = s.names.slice(2).map((n) => n.slice(1));
  const mx = rows.reduce((a, i) => a + d0.x1[i], 0) / rows.length, sx = Math.sqrt(rows.reduce((a, i) => a + (d0.x1[i] - mx) ** 2, 0) / rows.length);
  const X = rows.map((i) => [1, (d0.x1[i] - mx) / sx, ...levels.map((l) => +(d0.g[i] === l))]), groups = Object.values(Object.groupBy(rows.map((_, k) => k), (k) => d0.id[rows[k]]));
  const ll = (p) => { // p: theta, then the coefficients in the centred and scaled columns
    const [t, ...b] = p; let total = 0;
    for (const g of groups) {
      const e0 = g.map((k) => X[k].reduce((a, v, j) => a + v * b[j], 0));
      const at = (u) => { let l = -u * u / 2, q = -u, w = 1; g.forEach((k, m) => { const e = e0[m] + t * u, mu = pois ? Math.exp(e) : 1 / (1 + Math.exp(-e)); l += pois ? y[k] * e - mu - lf(y[k]) : y[k] * e - (e > 0 ? e + Math.log1p(Math.exp(-e)) : Math.log1p(Math.exp(e))); q += t * (y[k] - mu); w += t * t * (pois ? mu : mu * (1 - mu)); }); return [l, q, w]; };
      let u = 0, now = at(0); for (let i = 0; i < 200; i++) { let st = now[1] / now[2], nx = at(u + st); while (nx[0] < now[0] - 1e-13 && Math.abs(st) > 1e-15) { st /= 2; nx = at(u + st); } u += st; now = nx; if (Math.abs(st) < 1e-14) break; }
      total += now[0] - Math.log(now[2]) / 2;
    } return total; };
  const at = [fit.theta[0], s.estimate[0] + s.estimate[1] * mx, s.estimate[1] * sx, ...s.estimate.slice(2)], n = at.length;
  const V = (p, h) => { const H = p.map(() => Array(n).fill(0)), f = (i, a, j, b) => { const q = [...p]; q[i] += a; q[j] += b; return ll(q); };
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const D = (k) => i === j ? (-f(i, 2 * k, i, 0) + 16 * f(i, k, i, 0) - 30 * ll(p) + 16 * f(i, -k, i, 0) - f(i, -2 * k, i, 0)) / (12 * k * k) : (4 * ((f(i, k / 2, j, k / 2) - f(i, k / 2, j, -k / 2) - f(i, -k / 2, j, k / 2) + f(i, -k / 2, j, -k / 2)) / (k * k)) - (f(i, k, j, k) - f(i, k, j, -k) - f(i, -k, j, k) + f(i, -k, j, -k)) / (4 * k * k)) / 3; H[i][j] = H[j][i] = -D(h); } return inv(H); };
  const grad = (p, h) => p.map((_, i) => { const f = (a) => { const q = [...p]; q[i] += a; return ll(q); }; return (8 * (f(h) - f(-h)) - f(2 * h) + f(-2 * h)) / (12 * h); });
  let p = at; for (let i = 0; i < 8; i++) { const g = grad(p, 1e-3), v = V(p, 1e-2), q = p.map((a, j) => a + v[j].reduce((z, w, k) => z + w * g[k], 0)); if (ll(q) >= ll(p)) p = q; else break; }
  const se = (v) => [Math.sqrt(v[1][1] + (mx / sx) ** 2 * v[2][2] - 2 * mx / sx * v[1][2]), Math.sqrt(v[2][2]) / sx, ...levels.map((_, k) => Math.sqrt(v[3 + k][3 + k]))].map((a) => +a.toPrecision(7)).join(" ");
  console.log(`== ${id} theta ${fit.theta[0]} -> ${p[0]} logLik js ${fit.logLik} here ${ll(at)} -> ${ll(p)}`);
  for (const h of [3e-2, 1e-2, 3e-3]) console.log(`   here, step ${h}: ${se(V(p, h))}`); console.log(`   rStats.js        : ${s.stdError.map((a) => +a.toPrecision(7)).join(" ")}`);
}
