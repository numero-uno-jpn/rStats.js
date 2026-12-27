// The functions that use quickMoments, before and after: the whole result with the same bits.
// node moments-same.mjs <bundle before> <bundle after> [seconds] [seed]
import { pathToFileURL } from "node:url";
const [, , a, b, seconds = "25", seed = "5"] = process.argv;
const A = await import(pathToFileURL(a).href), B = await import(pathToFileURL(b).href);
let u = +seed; const r = () => { u = (Math.imul(u, 1664525) + 1013904223) >>> 0; return u / 2 ** 32; }, pick = (v) => v[Math.floor(r() * v.length)];
const fine = () => r() + r() * 2 ** -32, g = () => Math.sqrt(-2 * Math.log(fine() + 1e-12)) * Math.cos(6.283185307 * fine());
const K = {
  integers: () => Math.floor(r() * 100), normal: g, "mean 50": () => 50 + 3 * g(), "mean -3": () => -3 + g(), "1 decimal": () => Math.round(500 + 30 * g()) / 10, lognormal: () => Math.exp(2 * g()), "one huge": () => r() < 0.003 ? 1e8 * g() : g(),
  "+1e9": () => 1e9 + g(), "wide range": () => g() * 10 ** (r() * 30 - 15), "near constant": () => 1 + Math.floor(r() * 3) * 2 ** -52, "two values": () => r() < 0.5 ? 0.1 : 0.3, constant: () => 0.1, "all exponents": () => g() * 2 ** (r() * 2000 - 1000), tiny: () => g() * 1e-300, huge: () => g() * 1e307, subnormal: () => Math.floor(r() * 9) * 5e-324,
  missing: () => r() < 0.01 ? NaN : g(), infinite: () => r() < 0.003 ? Infinity : g(),
};
const str = (v) => JSON.stringify(v, (k, x) => typeof x === "number" ? (Object.is(x, -0) ? "-0" : Number.isFinite(x) ? x : String(x)) : ArrayBuffer.isView(x) ? Array.from(x) : x);
const F = {
  variance: (M, x) => M.variance(x), "variance naRm": (M, x) => M.variance(x, { naRm: true }), sd: (M, x) => M.sd(x), scale: (M, x) => M.scale?.(x),
  cov: (M, x, y) => M.cov(x, y), cor: (M, x, y) => M.cor(x, y), "cor near 1": (M, x, y) => M.cor(x, x.map((v, i) => v + 1e-7 * y[i])), "cor itself": (M, x) => M.cor(x, x.map((v) => -2 * v)), spearman: (M, x, y) => M.cor(x, y, { method: "spearman" }), "cov matrix": (M, x, y, z) => M.cov(x.map((v, i) => [v, y[i], z[i]])), "cor pairs": (M, x, y, z) => M.cor(x.map((v, i) => [v, y[i], z[i]]), { use: "pairwise.complete.obs" }),
  tTest: (M, x, y) => M.tTest(x, y), "tTest equal": (M, x, y) => M.tTest(x, y, { varEqual: true }), "tTest one": (M, x) => M.tTest(x, { mu: 1 }), "tTest paired": (M, x, y) => M.tTest(x, y, { paired: true }), "tTest unequal n": (M, x, y) => M.tTest(x, y.slice(0, 5 + Math.floor(y.length / 3))),
  onewayTest: (M, x, y, z) => M.onewayTest([x, y, z]), "onewayTest equal": (M, x, y, z) => M.onewayTest([x, y, z.slice(3)], { varEqual: true }), "same groups": (M, x) => M.onewayTest([x, x.slice(), x.slice()], { varEqual: true }), "aov": (M, x, y, z) => M.aov("y ~ g", { y: [...x, ...y, ...z], g: [...x.map(() => "a"), ...y.map(() => "b"), ...z.map(() => "c")] }),
  varTest: (M, x, y) => M.varTest(x, y), bartlettTest: (M, x, y, z) => M.bartlettTest([x, y, z]), leveneTest: (M, x, y, z) => M.leveneTest([...x, ...y, ...z], [x, y, z].flatMap((v, i) => v.map(() => "abc"[i])), { center: "mean" }), tukeyTest: (M, x, y, z) => M.tukeyTest([x, y, z]), gamesHowellTest: (M, x, y, z) => M.gamesHowellTest([x, y, z]), cohensD: (M, x, y) => M.cohensD(x, y), corTest: (M, x, y) => M.corTest(x, y),
};
const T = Date.now(), c = {}; let sets = 0, bad = 0, errors = 0;
while (Date.now() - T < seconds * 1000) for (const k in K) {
  const n = r() < 0.1 ? 40 + Math.floor(r() * 40) : 64 + Math.floor(r() ** 4 * 4000), at = pick([0, 0, 0.05, 1]); sets++;
  const [x, y, z] = [0, at, -at].map((d) => Array.from({ length: n }, () => K[k]() * (1 + 0) + (d === 0 ? 0 : d)));
  for (const f in F) { if (f.startsWith("aov") && r() < 0.7) continue; const get = (M) => { try { return str(F[f](M, x, y, z)); } catch (e) { return `error ${e.message}`; } }; const p = get(A), q = get(B); (c[f] ??= [0, 0])[0]++; if (p?.startsWith("error")) { c[f][1]++; errors++; } if (p !== q) { if (bad++ < 6) { let i = 0; while (p[i] === q[i]) i++; console.log("DIFFERENT", f, k, n, at, "\n  ", p.slice(Math.max(0, i - 50), i + 40), "\n  ", q.slice(Math.max(0, i - 50), i + 40)); } } }
}
console.log(`${sets} data sets, ${Object.values(c).reduce((s, v) => s + v[0], 0)} results, ${bad} different`); if (seed === "1") console.log("results / errors in both:", Object.entries(c).map(([f, v]) => `${f} ${v[0]}/${v[1]}`).join(", "));
