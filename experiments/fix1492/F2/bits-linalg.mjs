// Random matrices through eigen, schur, expm, prcomp, chol (pivot), kappa, svd, polyroot: the build given first against
// 1.49.1. usage: node bits-linalg.mjs <new.mjs> <base.mjs>
const [a, b] = await Promise.all(process.argv.slice(2, 4).map((p) => import(p)));
let seed = 1;
const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const count = {}, diff = {};
for (let t = 0; t < 4000; t++) {
  const n = 1 + Math.floor(u() * 7), kind = Math.floor(u() * 5);
  const scale = 10 ** (Math.floor(u() * 5 - 2) * [1, 30, 100][Math.floor(u() * 3)]);
  const entry = (i, j) => {
    const v = (kind === 1 ? Math.floor(u() * 5 - 2) : kind === 2 && u() < 0.6 ? 0 : u() - 0.5) * scale;
    return kind === 3 ? v * 10 ** (-(i + j)) : v;
  };
  const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => entry(i, j)));
  if (kind === 4) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) A[i][j] = A[j][i];
  const G = A.map((r, i) => A.map((s, j) => r.reduce((v, x, k) => v + x * s[k], 0)));
  const X = Array.from({ length: n + 2 }, () => Array.from({ length: n }, (_, j) => entry(0, j)));
  const calls = {
    eigen: (m) => m.eigen(A), schur: (m) => m.schur(A), expm: (m) => m.expm(A), prcomp: (m) => m.prcomp(X),
    prcompS: (m) => m.prcomp(X, { scale: true }), chol: (m) => m.chol(G, { pivot: true }), kappa: (m) => m.kappa(A, { exact: true }),
    svd: (m) => m.svd(A), roots: (m) => m.polyroot(A[0].concat(1)),
  };
  for (const [name, call] of Object.entries(calls)) {
    const [x, y] = [a, b].map((m) => { try { return JSON.stringify(call(m)); } catch (e) { return String(e); } });
    count[name] = (count[name] ?? 0) + 1;
    if (x !== y) {
      diff[name] = (diff[name] ?? 0) + 1;
      if (diff[name] <= 2) console.log(name, t, n, kind, scale, "\n  new ", x.slice(0, 250), "\n  base", y.slice(0, 250));
    }
  }
}
console.log(count, diff);
