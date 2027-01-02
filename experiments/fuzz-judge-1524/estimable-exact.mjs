// The estimability of the cells and of the differences of means, against exact arithmetic (the rank over the integers).
// node estimable-exact.mjs <bundle> [<bundle>]: random designs of whole numbers with empty cells, for 20 seconds.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const libs = await Promise.all(process.argv.slice(2).map((p) => import(pathToFileURL(resolve(p)).href)));
libs.forEach((R) => R.setWarningHandler?.(() => {}));
let s = 7;
const u = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, pick = (a) => a[Math.floor(u() * a.length)];
// rank by fraction-free elimination
const rank = (rows) => {
  const m = rows.map((r) => r.map(BigInt));
  let k = 0;
  for (let c = 0; c < m[0].length && k < m.length; c++) {
    const p = m.findIndex((r, i) => i >= k && r[c] !== 0n);
    if (p < 0) continue;
    [m[k], m[p]] = [m[p], m[k]];
    for (let i = k + 1; i < m.length; i++) if (m[i][c] !== 0n) { const f = m[i][c], g = m[k][c]; m[i] = m[i].map((v, j) => v * g - f * m[k][j]); }
    k++;
  }
  return k;
};
const G = ["a", "b", "c"], H = ["p", "q", "r"];
const count = libs.map(() => ({ nearNumber: 0, nearNaN: 0, farNumber: 0, farNaN: 0, pairNumber: 0, pairNaN: 0 }));
let designs = 0, cells = 0, empty = 0;
const shown = new Map();
for (const t0 = Date.now(); Date.now() - t0 < 20000; ) {
  const n = 10 + Math.floor(u() * 15), o = pick([0, 0, 50, 2000, 1000000]), unit = pick([1, 1, 1000]), withZ = u() < 0.5;
  const g = Array.from({ length: n }, () => pick(G)), h = Array.from({ length: n }, () => pick(H));
  if (new Set(g).size < 3 || new Set(h).size < 3) continue;
  const x = g.map(() => o + unit * Math.round(u() * 100)), z = g.map(() => Math.round(u() * 100)), y = g.map(() => Math.round(u() * 100) / 10);
  const row = (a, b, xx, zz) => { const d = [0, 1, 2], i = G.indexOf(a), j = H.indexOf(b); return [1, +(i === 1), +(i === 2), +(j === 1), +(j === 2), xx, ...(withZ ? [zz] : []), ...[1, 2].flatMap((q) => [1, 2].map((p) => +(i === p && j === q)))]; };
  const X = g.map((a, i) => row(a, h[i], x[i], z[i])), r0 = rank(X);
  designs++;
  const fits = libs.map((R) => R.lm(withZ ? "y ~ g * h + x + z" : "y ~ g * h + x", { g, h, x, z, y }));
  for (const [where, at] of [["near", x[0]], ["far", o + unit * 1e10]]) {
    const exact = new Map(H.flatMap((b) => G.map((a) => [a + b, rank([...X, row(a, b, at, z[0])]) > r0])));
    cells += 9; empty += [...exact.values()].filter(Boolean).length;
    libs.forEach((R, l) => {
      const t = R.emmSummary(R.refGrid(fits[l], { at: { x: [at], ...(withZ ? { z: [z[0]] } : {}) } })).data;
      t.prediction.forEach((v, i) => {
        const want = exact.get(t.g[i] + t.h[i]), got = Number.isNaN(v);
        if (want !== got) { count[l][where + (got ? "NaN" : "Number")]++; if (!shown.has(l + where) ) shown.set(l + where, { o, unit, n, withZ, cell: t.g[i] + t.h[i], got: v }); }
      });
    });
  }
  // differences of the means of g: 3 times the difference of the averages over h (the covariates cancel)
  const mean = (a) => H.map((b) => row(a, b, 0, 0)).reduce((p, q) => p.map((v, i) => v + q[i]));
  const wants = [["a", "b"], ["a", "c"], ["b", "c"]].map(([a, b]) => rank([...X, mean(a).map((v, i) => v - mean(b)[i])]) > r0);
  libs.forEach((R, l) => R.emmSummary(R.contrast(R.emmeans(fits[l], "g"), "pairwise")).data.estimate.forEach((v, i) => { if (wants[i] !== Number.isNaN(v)) { count[l][Number.isNaN(v) ? "pairNaN" : "pairNumber"]++; if (!shown.has(l + "pair")) shown.set(l + "pair", { o, unit, n, withZ, i, got: v }); } }));
}
console.log({ designs, cells, notEstimable: empty });
libs.forEach((_, l) => console.log(process.argv[2 + l], count[l]));
console.log(Object.fromEntries(shown));
process.exit(0);
