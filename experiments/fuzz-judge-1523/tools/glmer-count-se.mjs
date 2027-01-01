// The standard errors of glmer(y ~ x1 + g + (1 | id), poisson) from scratch: the Laplace log-likelihood written here,
// its Hessian in (log sd or sd, beta) by central differences, beside rStats.js's and the glm's (sd 0).
//   node glmer-count-se.mjs <bundle.mjs> <file with the lines "x1: [...]," "g:" "id:" "y:">
import { readFileSync } from "node:fs";
const R = await import(process.argv[2]); R.setWarningHandler?.(() => {});
const d = Function("return {" + readFileSync(process.argv[3], "utf8") + "}")();
const fit = R.glmer("y ~ x1 + g + (1 | id)", d, { family: "poisson" }), s = R.glmerSummary(fit);
const lev = [...new Set(d.g)].sort(), ids = [...new Set(d.id)], n = d.y.length;
const X = d.y.map((_, i) => [1, d.x1[i], ...lev.slice(1).map((l) => +(d.g[i] === l))]), p = X[0].length;
const lf = (k) => { let v = 0; for (let i = 2; i <= k; i++) v += Math.log(i); return v; };
function ll(beta, sd) {
  let out = 0;
  for (const g of ids) {
    const rows = d.id.flatMap((v, i) => (v === g ? [i] : [])), eta = rows.map((i) => X[i].reduce((a, x, j) => a + x * beta[j], 0));
    let u = 0, H = 1;
    for (let k = 0; k < 200; k++) { let gr = -u; H = 1; rows.forEach((i, r) => { const m = Math.exp(eta[r] + sd * u); gr += sd * (d.y[i] - m); H += sd * sd * m; }); const st = gr / H; u += st; if (Math.abs(st) < 1e-15) break; }
    let l = -u * u / 2; H = 1; rows.forEach((i, r) => { const e = eta[r] + sd * u, m = Math.exp(e); l += d.y[i] * e - m - lf(d.y[i]); H += sd * sd * m; });
    out += l - Math.log(H) / 2;
  }
  return out;
}
const inv = (A) => { const m = A.length, M = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let c = 0; c < m; c++) { let q = c; for (let r = c; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[q][c])) q = r; [M[c], M[q]] = [M[q], M[c]]; const v = M[c][c]; M[c] = M[c].map((e) => e / v); for (let r = 0; r < m; r++) if (r !== c) { const f = M[r][c]; M[r] = M[r].map((e, j) => e - f * M[c][j]); } } return M.map((r) => r.slice(m)); };
const hess = (f, at, h) => at.map((_, a) => at.map((_, b) => { const e = (sa, sb) => { const v = at.slice(); v[a] += sa * h; v[b] += sb * h; return f(v); }; return -(e(1, 1) - e(1, -1) - e(-1, 1) + e(-1, -1)) / (4 * h * h); }));
const beta = s.estimate, sd = fit.theta[0];
console.log("sd", sd, "logLik rStats.js", fit.logLik, "here", ll(beta, sd), "sd 0", ll(beta, 0));
console.log("rStats.js se     ", s.stdError.map((v) => v.toFixed(7)).join(" "));
for (const h of [1e-3, 3e-4]) {
  console.log("joint (sd, beta) ", inv(hess((v) => ll(v.slice(1), v[0]), [sd, ...beta], h)).map((r, i) => Math.sqrt(r[i])).slice(1).map((v) => v.toFixed(7)).join(" "), "h", h);
  console.log("beta, sd fixed   ", inv(hess((v) => ll(v, sd), beta, h)).map((r, i) => Math.sqrt(r[i])).map((v) => v.toFixed(7)).join(" "), "h", h);
}
