// The cross term K of coxph_weightit's "asympt", solved from its estimating functions (r2.json: estfun with and without the
// part of the weights), against the residuals with the weights and with every weight 1.  node estfun.mjs
import { readFileSync } from "node:fs";
let src = readFileSync(new URL("cox-forms.mjs", import.meta.url), "utf8");
src = src.replace('new URL(".", import.meta.url).pathname',JSON.stringify(new URL(".", import.meta.url).pathname));
src = src.slice(0, src.indexOf("const R = JSON.parse"));
src += `
const R2 = JSON.parse(readFileSync(here + "r2.json", "utf8"));
const ord = months.map((m, i) => i).sort((a, b) => months[a] - months[b] || a - b); const u = Array(n); ord.forEach((i, k) => (u[i] = k + 1));
const died = d.slice();
for (const [tag, time, all] of [["cox", months], ["tied", months.map((m) => Math.ceil(m / 5))], ["distinct", u], ["uncensored", u, 1]]) for (const e of ["ATE", "ATT"]) {
  for (let i = 0; i < n; i++) d[i] = all ? 1 : died[i];
  const x = t.map((v) => [v]);
  const wt = (g) => ps(g).map(W[e]); const w = wt(gam);
  let b = [0]; for (let it = 0; it < 30; it++) { const { U, I } = pieces(time, x, w, b); b = [b[0] + U[0] / I[0][0]]; }
  const { first, second } = pieces(time, x, w, b);
  const r = R2[e + "_" + tag];
  const dw = jac(wt, gam), p = ps(gam), inf = T(solve(info(p), T(X.map((q, i) => q.map((v) => v * (t[i] - p[i]))))));
  const diff = r.asympt.map((v, i) => [v[0] - r.fixed[i][0]]);
  const KR = solve(mm(T(inf), inf), mm(T(inf), diff)).map((v) => v[0]);
  const resid = Math.max(...diff.map((v, i) => Math.abs(v[0] - dot(KR, inf[i]))));
  const fmax = Math.max(...r.fixed.map((v, i) => Math.abs(v[0] - w[i] * (first[i][0] - second[i][0]))));
  const f = mm(T(first), dw)[0], s = mm(T(second), dw)[0];
  // KR = a f + c s
  const A = [[dot(f, f), dot(f, s)], [dot(f, s), dot(s, s)]]; const ac = solve(A, [[dot(f, KR)], [dot(s, KR)]]).map((v) => v[0]);
  const o = pieces(time, x, w.map(() => 1), b), z = o.first.map((r, i) => [r[0] - o.second[i][0]]);
  const H1 = mm(T(z), dw)[0];
  // the residuals with unweighted risk sets but weighted events, and the reverse
  console.log(" w=1 risk sets:", H1.map((v) => v.toFixed(5)).join(" "), " max |KR - that|", Math.max(...H1.map((v, j) => Math.abs(v - KR[j]))));
  console.log(tag, e, "coef", r.coef, b[0], "bread", r.bread, "fixed-diff", fmax, "resid", resid, "\\n KR", KR.map((v) => v.toFixed(5)).join(" "), "\\n f ", f.map((v) => v.toFixed(5)).join(" "), "\\n s ", s.map((v) => v.toFixed(5)).join(" "), "\\n comb", ac, Math.max(...KR.map((v, j) => Math.abs(v - ac[0] * f[j] - ac[1] * s[j]))));
}`;
await import("data:text/javascript," + encodeURIComponent(src));
