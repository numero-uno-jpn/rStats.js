const S = process.argv[2]; // a folder with n1 (before), n2 (after) and prop (the proposal alone), each a bundle
const M = { now: await import(S + "/n1/fixed.mjs"), four: await import(S + "/n2/fixed.mjs"), two: await import(S + "/prop/fixed.mjs") };
let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const gen = (n) => Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185307 * rnd()) * 3 + 50);
const J = { "mean 1e5": ["mean", 1e5, 1], "variance 1e5": ["variance", 1e5, 1], "cov 1e5": ["cov", 1e5, 1], "cor 1e5": ["cor", 1e5, 1], "tTest 1e5x2": ["tTest", 1e5, 1], "tTest 1e3x2 x100": ["tTest", 1e3, 100], "tTest 100x2 x1000": ["tTest", 100, 1000], "tTest 30x2 x3000": ["tTest", 30, 3000] };
for (const [k, [f, n, rep]] of Object.entries(J)) {
  const x = gen(n), y = gen(n), best = {};
  for (let r = 0; r < 25; r++) for (const v in M) { const g = M[v][f], t = performance.now(); for (let i = 0; i < rep; i++) (f === "mean" || f === "variance") ? g(x) : g(x, y); best[v] = Math.min(best[v] ?? 1e9, performance.now() - t); }
  console.log(k.padEnd(20), Object.entries(best).map(([v, t]) => v + " " + t.toFixed(2)).join("  "), " x" + (best.now / best.four).toFixed(2), "x" + (best.now / best.two).toFixed(2));
}
const kinds = [(i) => rnd() * 10, () => Math.round(rnd() * 9), () => (rnd() - 0.5) * 10 ** (rnd() * 30 - 15), () => 1e9 + rnd(), () => (rnd() - 0.5) * 1e307, () => (rnd() - 0.5) * 1e-307, () => Math.round(rnd() * 100) / 10];
const diff = {}; let c = 0; const T = Date.now();
while (Date.now() - T < 25000) { const kn = c % kinds.length, n = 60 + Math.floor(rnd() * 200), x = Array.from({ length: n }, kinds[kn]), y = Array.from({ length: n }, kinds[kn]); c++;
  for (const f of ["mean", "variance", "sd", "cov", "cor", "tTest"]) { const g = (m) => { try { const o = f === "mean" || f === "variance" || f === "sd" ? m[f](x) : m[f](x, y); return f === "tTest" ? o.statistic : o; } catch (e) { return e.message; } }; const a = g(M.now); for (const v of ["four", "two"]) { const b = g(M[v]); if (!Object.is(a, b)) { const e = (diff[f + " " + v + " kind" + kn] ??= { n: 0, max: 0 }); e.n++; e.max = Math.max(e.max, Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b))); e.ex = [a, b]; } } } }
console.log(c, "data sets", JSON.stringify(diff));
