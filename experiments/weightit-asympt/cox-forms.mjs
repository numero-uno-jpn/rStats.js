// The variance of coxph_weightit(vcov = "asympt") (r1.json) against forms of the cross derivative dU/dgamma, from the
// formulas (Breslow's partial likelihood; glm weights), independent of rStats.js's code.  node cox-forms.mjs
import { readFileSync } from "node:fs";
const here = new URL(".", import.meta.url).pathname;
const [head, ...lines] = readFileSync(here + "data.csv", "utf8").trim().split("\n").map((l) => l.split(","));
const raw = (k) => lines.map((l) => l[head.indexOf(k)]);
const num = (k) => raw(k).map(Number);
const std = (c) => { const m = c.reduce((a, v) => a + v, 0) / c.length, s = Math.sqrt(c.reduce((a, v) => a + (v - m) ** 2, 0) / c.length); return c.map((v) => (v - m) / s); };
const t = num("treat"), n = t.length, age = num("age"), bmi = num("bmi"), d = num("died"), months = num("months");
const Z = [std(age), std(raw("sex").map((v) => +(v === "male"))), std(bmi), std(raw("diabetes").map((v) => +(v === "yes"))), std(num("systolic"))];
const X = t.map((_, i) => [1, ...Z.map((c) => c[i])]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
const mm = (A, B) => { const C = T(B); return A.map((r) => C.map((c) => dot(r, c))); };
function solve(A, B) { // A Z = B (matrix)
  const p = A.length, M = A.map((r, i) => [...r, ...B[i]]);
  for (let k = 0; k < p; k++) {
    let v = k; for (let i = k; i < p; i++) if (Math.abs(M[i][k]) > Math.abs(M[v][k])) v = i;
    [M[k], M[v]] = [M[v], M[k]]; const q = M[k][k]; M[k] = M[k].map((a) => a / q);
    for (let i = 0; i < p; i++) if (i !== k) { const f = M[i][k]; M[i] = M[i].map((a, j) => a - f * M[k][j]); }
  }
  return M.map((r) => r.slice(p));
}
const ps = (g) => X.map((x) => 1 / (1 + Math.exp(-dot(x, g))));
const info = (p) => mm(T(X), X.map((x, i) => x.map((v) => v * p[i] * (1 - p[i]))));
let gam = X[0].map(() => 0);
for (let it = 0; it < 50; it++) { const p = ps(gam); const s = solve(info(p), mm(T(X), t.map((v, i) => [v - p[i]]))); gam = gam.map((v, j) => v + s[j][0]); }
const W = { ATE: (p, i) => (t[i] ? 1 / p : 1 / (1 - p)), ATT: (p, i) => (t[i] ? 1 : p / (1 - p)), ATC: (p, i) => (t[i] ? (1 - p) / p : 1), ATO: (p, i) => (t[i] ? 1 - p : p) };
function pieces(time, x, w, b) {
  const q = b.length, r = x.map((v) => Math.exp(dot(v, b)));
  const U = Array(q).fill(0), I = U.map(() => Array(q).fill(0)), first = x.map(() => Array(q).fill(0)), second = x.map(() => Array(q).fill(0));
  for (let k = 0; k < n; k++) if (d[k]) {
    let S0 = 0; const S1 = Array(q).fill(0);
    for (let j = 0; j < n; j++) if (time[j] >= time[k]) { S0 += w[j] * r[j]; for (let a = 0; a < q; a++) S1[a] += w[j] * r[j] * x[j][a]; }
    const xb = S1.map((v) => v / S0);
    for (let a = 0; a < q; a++) { first[k][a] = x[k][a] - xb[a]; U[a] += w[k] * first[k][a]; }
    for (let j = 0; j < n; j++) if (time[j] >= time[k]) for (let a = 0; a < q; a++) {
      second[j][a] += w[k] * r[j] * (x[j][a] - xb[a]) / S0;
      for (let c = 0; c < q; c++) I[a][c] += w[k] * w[j] * r[j] * (x[j][a] - xb[a]) * (x[j][c] - xb[c]) / S0;
    }
  }
  return { U, I, first, second };
}
const jac = (f, z, e = 1e-5) => T(z.map((_, j) => { const u = z.slice(), l = z.slice(); u[j] += e; l[j] -= e; const a = f(u), b = f(l); return a.map((v, i) => (v - b[i]) / (2 * e)); }));
const R = JSON.parse(readFileSync(here + "r1.json", "utf8"));
const m5 = months.map((m) => Math.ceil(m / 5));
for (const [tag, time, x] of [["cox", months, t.map((v) => [v])], ["cox3", months, t.map((v, i) => [v, age[i], bmi[i]])], ["coxtied", m5, t.map((v) => [v])]]) for (const e of ["ATE", "ATT", "ATC", "ATO"]) {
  const wt = (g) => ps(g).map(W[e]); const w = wt(gam);
  let b = x[0].map(() => 0);
  for (let it = 0; it < 30; it++) { const { U, I } = pieces(time, x, w, b); const s = solve(I, U.map((v) => [v])); b = b.map((v, j) => v + s[j][0]); }
  const { I, first, second } = pieces(time, x, w, b), s = first.map((r, i) => r.map((v, a) => v - second[i][a]));
  const dw = jac(wt, gam), p = ps(gam);
  const inf = T(solve(info(p), T(X.map((r, i) => r.map((v) => v * (t[i] - p[i]))))));
  const se = (K) => { const u = s.map((r, i) => r.map((v, a) => w[i] * v + dot(K[a], inf[i]))); const B = mm(T(u), u); return solve(I, T(solve(I, B))).map((r, j) => Math.sqrt(r[j])); };
  const forms = { "sum s_i dw_i'": mm(T(s), dw), "numerical dU/dgamma": jac((g) => pieces(time, x, wt(g), b).U, gam), "first term of s only": mm(T(first), dw), "none (HC0)": b.map(() => gam.map(() => 0)),
    "opposite sign of 2nd": mm(T(first.map((r, i) => r.map((v, a) => v + second[i][a]))), dw), "second only": mm(T(second.map((r) => r.map((v) => -v))), dw) };
  const rse = R[`glm_${e}_${tag}_asympt`].value.table.map((r) => r[1]);
  console.log(tag, e, "R".padEnd(22), rse.join(" "));
  for (const [k, K] of Object.entries(forms)) { const v = se(K); console.log("   ", k.padEnd(24), v.join(" "), " rel", Math.max(...v.map((a, i) => Math.abs(a / rse[i] - 1))).toExponential(2)); }
}
