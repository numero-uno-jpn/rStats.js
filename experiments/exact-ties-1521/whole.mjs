// The comparisons in whole numbers, against sums over all outcomes in BigInt; and tables whose opposite outcome is within
// 1e-11 of the observed one without being as likely. node experiments/exact-ties-1521/whole.mjs <part> [seconds] [wide]
// (wide: every pair within 1e-6 goes to the whole numbers, so that they decide much oftener)
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const out = join(tmpdir(), `whole-${process.pid}.mjs`);
await build({ stdin: { contents: `export * from "./src/htest/core/exactTies.ts"; export { fisherTest, OddsRatioDistribution, twoSidedPValueUnimodal } from "./src/htest/fisherTest.ts"; export { mantelhaenTest } from "./src/htest/mantelhaenTest.ts";`, resolveDir: resolve(import.meta.dirname, "../.."), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error",
  plugins: process.argv[4] !== "wide" ? [] : [{ name: "wide", setup: (b) => b.onLoad({ filter: /(exactTies|fisherTest)\.ts$/ }, ({ path }) => {
    const s = readFileSync(path, "utf8"), w = s.replace("TIE_SLACK = 1e-11;", "TIE_SLACK = 1e-6;").replace("RESOLUTION = 1e-20;", "RESOLUTION = 1e-6;");
    if (w === s) throw new Error(path); return { contents: w, loader: "ts" };
  }) }] });
const M = await import(pathToFileURL(out).href), [part, seconds = "30"] = process.argv.slice(2), end = Date.now() + 1000 * Number(seconds);
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const F = [1n]; for (let i = 1; i < 2000; i++) F.push(F[i - 1] * BigInt(i));
const C = (n, r) => F[n] / (F[r] * F[n - r]);
const weights = ({ m, n, k }) => Array.from({ length: Math.min(k, m) - Math.max(0, k - n) + 1 }, (_, i) => { const x = Math.max(0, k - n) + i; return C(m, x) * C(n, k - x); });
const table = (top) => { const m = int(1, top), n = Math.random() < 0.3 ? m : int(1, top); return { m, n, k: int(1, m + n - 1) }; };
const share = (w, j) => { let a = 0n, b = 0n; for (const v of w) { b += v; if (v <= w[j]) a += v; } const z = b.toString(2).length - a.toString(2).length; return (Number((a << BigInt(z + 80)) / b) / 2 ** 80) * 2 ** -z; };
let n = 0, wrong = 0, worst = 0, at = "";
const see = (p, exact, what) => { const d = Math.abs(p / exact - 1); if (d > worst) { worst = d; at = what() + ` ${p} ${exact}`; } };
if (part === "four") {
  console.log(M.fisherTest([[82, 83], [177, 260]]).pValue - 0.04304007443998108, M.twoSidedPValueUnimodal(82, 259, 343, 165) - 0.04304007443998108, M.mantelhaenTest([[[15, 41], [20, 26]], [[10, 26], [9, 13]]], { exact: true }).pValue - 0.04502110205819155);
  for (const h of [150, 300, 600, 1200]) { const t = [{ m: h, n: h + 1, k: h - 3 }, { m: h + 5, n: h, k: h }, { m: h, n: h + 7, k: h + 2 }], s = performance.now(), f = M.sumWeights(t); const w = f && f(Math.floor(h / 2)); console.log(`three strata of ${2 * h}: ${w === undefined ? "too much work" : "done"}, ${Math.round(performance.now() - s)} ms`); }
  for (const h of [2000, 8000, 30000]) { const t = [{ m: h, n: h + 1, k: h - 3 }, { m: h + 5, n: h, k: h }], s = performance.now(), f = M.sumWeights(t); const w = f && f(Math.floor(h / 2)); console.log(`two strata of ${2 * h}: ${w === undefined ? "too much work" : "done"}, ${Math.round(performance.now() - s)} ms`); }
  for (const h of [1e6, 1e8, 1e9]) { const g = Math.round(3 * Math.sqrt(h)), s = performance.now(); M.isHyperAtMost(h / 2 - g, h / 2 + g, h, h + 1, h); console.log(`2 x 2, columns ${h}, ${2 * g} apart: ${Math.round(performance.now() - s)} ms`); }
} else if (part === "two") {
  while (Date.now() < end) {
    const t = table(150), w = weights(t), lo = Math.max(0, t.k - t.n), j = int(0, w.length - 1), i = int(0, w.length - 1), x = lo + j; n++;
    if (M.isHyperAtMost(lo + i, x, t.m, t.n, t.k) !== (w[i] <= w[j])) wrong++;
    const cells = [[x, t.k - x], [t.m - x, t.n - t.k + x]], e = share(w, j);
    see(M.fisherTest(cells, { confInt: false }).pValue, e, () => JSON.stringify(cells)); see(M.twoSidedPValueUnimodal(x, t.m, t.n, t.k), e, () => "unimodal " + JSON.stringify(cells));
  }
} else if (part === "sums") {
  while (Date.now() < end) {
    const t = Array.from({ length: int(2, 5) }, () => table(40)), all = t.map(weights); let w = [1n]; n++;
    for (const q of all) { const o = new Array(w.length + q.length - 1).fill(0n); w.forEach((a, i) => q.forEach((b, j) => { o[i + j] += a * b; })); w = o; }
    const f = M.sumWeights(t), i = int(0, w.length - 1), j = int(0, w.length - 1);
    if (f(i) * w[j] !== f(j) * w[i]) wrong++;
    const cells = t.map((v) => { const x = int(Math.max(0, v.k - v.n), Math.min(v.k, v.m)); return [[x, v.k - x], [v.m - x, v.n - v.k + x]]; });
    const s = cells.reduce((a, c, h) => a + c[0][0] - Math.max(0, t[h].k - t[h].n), 0);
    see(M.mantelhaenTest(cells, { exact: true }).pValue, share(w, s), () => JSON.stringify(cells));
  }
} else if (part === "rxc") {
  // two or three rows: every table with the margins
  const prod = (v) => v.reduce((a, c) => a * F[c], 1n);
  while (Date.now() < end) {
    const nr = int(2, 3), nc = int(3, nr === 2 ? 5 : 3), t = Array.from({ length: nr }, () => Array.from({ length: nc }, () => int(0, nr === 2 ? 14 : 5)));
    const R = t.map((r) => r.reduce((a, b) => a + b, 0)), K = t[0].map((_, j) => t.reduce((a, r) => a + r[j], 0)), N = F[R.reduce((a, b) => a + b, 0)], w = [];
    if (R.includes(0) || K.includes(0)) continue;
    const col = (j, left, q) => { if (j === nc) { w.push(N / q); return; } const cell = (i, rest, L, z) => { if (i === nr - 1) { if (rest <= L[i]) { const Q = L.slice(); Q[i] -= rest; if (j < nc - 1 || Q.every((v) => v === 0)) col(j + 1, Q, z * F[rest]); } return; } for (let x = 0; x <= Math.min(rest, L[i]); x++) { const Q = L.slice(); Q[i] -= x; cell(i + 1, rest - x, Q, z * F[x]); } }; cell(0, K[j], left, q); };
    col(0, R, 1n); n++; see(M.fisherTest(t).pValue, (() => { const own = N / prod(t.flat()); return share(w, w.indexOf(own)); })(), () => JSON.stringify(t));
  }
} else {
  // near: the two tails walked against one another
  let pairs = 0, ties = 0; const found = [];
  while (Date.now() < end) {
    const m = int(200, 3000), q = int(200, 3000), k = int(100, m + q - 100), d = new M.OddsRatioDistribution(m, q, k).density(1), lo = Math.max(0, k - q);
    let a = 0, b = d.length - 1; while (d[a] < 1e-6) a++; while (d[b] < 1e-6) b--;
    while (a < b) {
      const r = d[a] / d[b] - 1; pairs++;
      if (Math.abs(r) < 1e-11) { const u = M.isHyperAtMost(lo + a, lo + b, m, q, k), v = M.isHyperAtMost(lo + b, lo + a, m, q, k); if (u && v) ties++; else { const x = lo + (u ? a : b); found.push([[x, k - x], [m - x, q - k + x]]); } }
      if (r <= 0) a++; else b--;
    }
    n++;
  }
  console.log(`${pairs} pairs, ${ties} ties, ${found.length} within 1e-11 and not as likely`, JSON.stringify(found.slice(0, 5)));
}
console.log(`${part}: ${n} tables, ${wrong} comparisons wrong, largest relative difference of the p-value ${worst.toExponential(2)} ${at.slice(0, 160)}`);
