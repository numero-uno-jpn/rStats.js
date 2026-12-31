// How far apart rounding puts probabilities that are equal: the outcomes of the exact tests that are ties by whole-number
// arithmetic or by symmetry, and the largest relative difference of the values that the tests compare. The slack of the
// two-sided p-values is chosen from it (1.52.1). node experiments/exact-ties-1521/ties.mjs <part> [seconds]
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const root = resolve(import.meta.dirname, "../.."), out = join(tmpdir(), `ties-${process.pid}.mjs`);
const extra = { "boschlooTest.ts": "rejectionStatistics", "sampleSize.ts": "binomialMasses" };
await build({
  stdin: { contents: `export { OddsRatioDistribution } from "./src/htest/fisherTest.ts"; export { ConvolvedNoncentralHyper } from "./src/htest/core/mantelhaen.ts";
export * as bos from "./src/htest/boschlooTest.ts"; export * as size from "./src/htest/sampleSize.ts"; export { dbinom, dpois, dhyper } from "./src/entries/distributions.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error",
  plugins: [{ name: "internals", setup: (b) => b.onLoad({ filter: /(boschlooTest|sampleSize)\.ts$/ }, ({ path }) => {
    let s = readFileSync(path, "utf8"); const name = path.split("/").at(-1);
    // (the statistics of all tables, before the cut)
    if (name === "boschlooTest.ts" && !s.includes("function rejectionStatistics")) s = s.replace("function rejectionRegion(", "function rejectionStatistics(").replace(/  const cut = T\[x1 \* w1 \+ x2\]! \* SLACK;/, "  return T as never;\n  const cut = T[x1 * w1 + x2]! * SLACK;");
    return { contents: s + (s.includes(`export function ${extra[name]}`) || s.includes(`export { ${extra[name]}`) ? "" : `\nexport { ${extra[name]} };`), loader: "ts" };
  }) }],
});
const M = await import(pathToFileURL(out).href);
const [part, seconds = "45"] = process.argv.slice(2), end = Date.now() + 1000 * Number(seconds);
let seed = 20261230; const u = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const int = (a, b) => a + Math.floor(u() * (b - a + 1)), logInt = (a, b) => Math.round(Math.exp(Math.log(a) + u() * Math.log(b / a)));
const stats = new Map();
const pair = (kind, a, b, what) => {
  if (!(a > 1e-300 && b > 1e-300)) return;
  const d = Math.abs(a - b) / Math.min(a, b), s = stats.get(kind) ?? { n: 0, max: 0, over14: 0, over13: 0, over12: 0, at: "" };
  s.n++; if (d > 1e-14) s.over14++; if (d > 1e-13) s.over13++; if (d > 1e-12) s.over12++; if (d > s.max) { s.max = d; s.at = what(); } stats.set(kind, s);
};
const binomials = (n) => { const w = [1n]; for (let i = 0; i < n; i++) w.push((w[i] * BigInt(n - i)) / BigInt(i + 1)); return w; };
/** The pairs of equal weights, with their values */
const equal = (kind, weights, value, what) => {
  const seen = new Map();
  weights.forEach((w, i) => { const j = seen.get(w); if (j === undefined) seen.set(w, i); else pair(kind, value(i), value(j), () => `${what()} ${j},${i}`); });
};
const parts = {
  fisher() {
    { // whole numbers: every tie of a table
      const m = int(1, 300), n = int(1, 300), k = int(1, m + n - 1), A = binomials(m), B = binomials(n), lo = Math.max(0, k - n), hi = Math.min(k, m);
      const f = new M.OddsRatioDistribution(m, n, k), w = Array.from({ length: hi - lo + 1 }, (_, i) => A[lo + i] * B[k - lo - i]);
      const d = f.density(1); equal("2 x 2, or = 1, whole numbers", w, (i) => d[i], () => `m ${m} n ${n} k ${k}`);
      const [a, b] = [[2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [5, 4], [1, 10]][int(0, 6)], e = f.density(a / b);
      equal("2 x 2, or = a/b, whole numbers", w.map((v, i) => v * BigInt(a) ** BigInt(i) * BigInt(b) ** BigInt(w.length - 1 - i)), (i) => e[i], () => `m ${m} n ${n} k ${k} or ${a}/${b}`);
    }
    const m = logInt(300, 3e5), k = logInt(2, 2 * m - 2), f = new M.OddsRatioDistribution(m, m, k), d = f.density(1); // symmetric: i and k - i
    { // half of all in row 1: x and m - x, by the density alone (oddsRatio of large tables)
      const p = logInt(10, 1e9), q = p + 2 * int(0, Math.floor(p / 2)), h = (p + q) / 2, x = Math.floor(p / 2 - 9 * u() * Math.sqrt(p / 8));
      if (x >= 0) pair("hypergeometric density, column totals to 2e9", M.dhyper(x, p, q, h), M.dhyper(p - x, p, q, h), () => `m ${p} n ${q} x ${x}`); }
    for (let i = 0; i < d.length >> 1; i++) pair("2 x 2, or = 1, symmetric, column totals to 3e5", d[i], d[d.length - 1 - i], () => `m ${m} k ${k} i ${i}`);
  },
  binom() {
    { const n = int(1, 700), [a, b] = [[1, 1], [1, 2], [2, 1], [1, 3], [1, 4], [2, 3], [1, 5], [3, 7], [1, 9], [13, 27], [1, 99]][int(0, 10)], C = binomials(n);
      equal("binomial, p = a/(a + b), whole numbers", C.map((v, i) => v * BigInt(a) ** BigInt(i) * BigInt(b) ** BigInt(n - i)), (i) => M.dbinom(i, n, a / (a + b)), () => `n ${n} p ${a}/${a + b}`); }
    const n = logInt(700, 1e12), x = Math.max(0, Math.floor(n / 2 - u() * 19 * Math.sqrt(n)));
    pair("binomial, p = 1/2, n to 1e12", M.dbinom(x, n, 0.5), M.dbinom(n - x, n, 0.5), () => `n ${n} x ${x}`);
    // next to the mode: C(n, i) a^i b^(n - i) is that of i + 1 for i = (n a - b)/(a + b)
    const [a, b] = [[1, 2], [1, 3], [2, 3], [1, 9], [13, 27], [1, 99]][int(0, 5)], i = logInt(1, 1e8) * a - 1, q = ((i + 1) * (a + b)) / a - 1;
    if (Number.isInteger(q) && i >= 0) pair("binomial, next to the mode, n to 1e10", M.dbinom(i, q, a / (a + b)), M.dbinom(i + 1, q, a / (a + b)), () => `n ${q} i ${i} p ${a}/${a + b}`);
  },
  poisson() {
    const m = logInt(1, 1e12); pair("Poisson, m whole, next to the mode", M.dpois(m - 1, m), M.dpois(m, m), () => `m ${m}`);
    // m = ((x + 1) ... j)^(1/(j - x)): the mean itself rounded
    const x = logInt(1, 1e8), g = logInt(2, Math.max(3, Math.min(3000, 12 * Math.sqrt(x)))); let s = 0, c = 0;
    for (let i = 1; i <= g; i++) { const v = Math.log1p(i / x) - c, t = s + v; c = t - s - v; s = t; }
    const mean = x * Math.exp(s / g); // (its own error, times g, is part of the difference)
    pair(g <= 20 ? "Poisson, m = a root, gap to 20" : "Poisson, m = a root, gap to 3000", M.dpois(x, mean), M.dpois(x + g, mean), () => `x ${x} gap ${g}`);
  },
  mantel() {
    const strata = [], n = int(2, 5); let W = [1n]; const big = u() < 0.3;
    for (let s = 0; s < n; s++) {
      const m = int(1, 60), q = u() < 0.5 ? m : int(1, 60), k = int(1, m + q - 1), lo = Math.max(0, k - q), hi = Math.min(k, m), a = int(lo, hi);
      const A = binomials(m), B = binomials(q), w = Array.from({ length: hi - lo + 1 }, (_, i) => A[lo + i] * B[k - lo - i]);
      const next = new Array(W.length + w.length - 1).fill(0n); W.forEach((v, i) => w.forEach((z, j) => { next[i + j] += v * z; })); W = next;
      strata.push([[a, k - a], [m - a, q - k + a]]);
    }
    const d = new M.ConvolvedNoncentralHyper(strata).density(1);
    equal("2 x 2 x K, whole numbers", W, (i) => d[i], () => JSON.stringify(strata));
    if (big) { // symmetric strata: equal column totals
      const t = Array.from({ length: int(2, 4) }, () => { const m = logInt(60, 3000), k = logInt(2, 2 * m - 2), a = Math.floor(k / 2 < m ? k / 2 : m); return [[a, k - a], [m - a, m - k + a]]; }).filter((z) => z.flat().every((v) => v >= 0));
      if (t.length === 0) return;
      const e = new M.ConvolvedNoncentralHyper(t).density(1);
      for (let i = 0; i < e.length >> 1; i++) pair("2 x 2 x K, symmetric, column totals to 3000", e[i], e[e.length - 1 - i], () => JSON.stringify(t));
    }
  },
  boschloo() {
    const n = logInt(3, 2000), kind = ["square", "less"][int(0, 1)], T = M.bos.rejectionStatistics(n, n, 0, 0, kind), w = n + 1;
    // groups of one size: (i, j), (n - j, n - i) and for "square" also (j, i)
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      if (n > 200 && u() > 0.02) continue;
      const a = T[i * w + j], at = () => `n ${n} ${kind} ${i},${j}`;
      pair(`boschloo ${kind}, groups to 2000`, a, T[(n - j) * w + n - i], at);
      if (kind === "square") pair("boschloo square, groups to 2000", a, T[j * w + i], at);
    }
    const q = logInt(1000, 60000), S = M.bos.rejectionStatistics(3, q, 0, 0, "square"); // (i, j) and (3 - i, q - j)
    for (let i = 0; i <= 3; i++) for (let z = 0; z < 200; z++) { const j = int(0, q); pair("boschloo square, 3 against up to 60000", S[i * (q + 1) + j], S[(3 - i) * (q + 1) + q - j], () => `n2 ${q} ${i},${j}`); }
  },
  size() {
    const n = int(1, 600), [a, b] = [[1, 1], [1, 2], [2, 1], [1, 3], [2, 3], [1, 9]][int(0, 5)], C = binomials(n), d = M.size.binomialMasses(n, a / (a + b));
    equal("mcnemar power, minlike", C.map((v, i) => v * BigInt(a) ** BigInt(i) * BigInt(b) ** BigInt(n - i)), (i) => d[i], () => `n ${n} p ${a}/${a + b}`);
    if (a === b) { let lo = 0, hi = 0; const L = [], H = []; for (let i = 0; i <= n; i++) L.push((lo += d[i])); for (let i = n; i >= 0; i--) H[i] = hi += d[i];
      for (let i = 0; i <= n >> 1; i++) pair("mcnemar power, blaker, p = 1/2", Math.min(L[i], H[i]), Math.min(L[n - i], H[n - i]), () => `n ${n} ${i}`); }
  },
};
let sets = 0; while (Date.now() < end) { parts[part](); sets++; }
for (const [kind, s] of stats) console.log(`${kind}: ${s.n} pairs, largest ${s.max.toExponential(2)} (${s.at.slice(0, 90)}), > 1e-14 ${s.over14}, > 1e-13 ${s.over13}, > 1e-12 ${s.over12}`);
console.log(`(${part}: ${sets} data sets)`);
