// As bits2.mjs, for the sorts (median, quantile, tieCounts and what uses them), blandAltman, leveneTest and chisqTest:
// node bits3.mjs <bundle> <out>. Lengths on both sides of the switch of sortNumbers (64), ties, -0, infinities, subnormals
import { writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL(process.argv[2]).href);
let s = 90210; const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()), int = (a, b) => a + Math.floor(u() * (b - a + 1)), pick = (a) => a[int(0, a.length - 1)], seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const enc = (k, v) => typeof v === "number" ? (Number.isFinite(v) && !Object.is(v, -0) ? v : `#${Object.is(v, -0) ? "-0" : v}`) : ArrayBuffer.isView(v) ? Array.from(v) : v;
const out = [], err = {}, count = {};
const run = (n, f) => { let r; try { r = JSON.stringify(f(), enc); } catch (e) { r = `E:${e?.message}`; (err[n] ??= [0, r.slice(0, 80)])[0]++; } count[n] = (count[n] ?? 0) + 1; out.push(`${n} ${r}`); };
const kinds = [() => g(), () => Math.round(2 * g()), () => pick([-0, 0, 0, 1, -1]), () => pick([-0, 0]), () => g() * 2 ** -1070, () => g() * 1e300, () => (u() < 0.02 ? pick([Infinity, -Infinity]) : g()), () => 5 + Math.round(10 * u()) / 10, () => (u() < 0.03 ? NaN : g()), () => (u() < 0.6 ? 0 : g() / 1e9)];
for (let i = 0; i < 1500; i++) {
  const f = kinds[i % kinds.length], n = pick([1, 2, 3, 7, 20, 62, 63, 64, 65, 66, 100, 101, 257]), x = seq(n, f), y = seq(n, f), X = i % 4 ? x : Float64Array.from(x), before = JSON.stringify(x, enc);
  for (const naRm of [false, true]) { run("median", () => m.median(X, { naRm })); for (const trim of [0.1, 0.25]) run("mean", () => m.mean(X, { trim, naRm })); for (let type = 1; type <= 9; type++) run("quantile", () => m.quantile(X, [0, 0.013, 0.1, 0.25, 1 / 3, 0.5, 0.75, 0.9, 1], { type, naRm })); }
  for (const h of ["IQR", "mad", "fivenum", "boxplotStats", "summary", "bwNrd0"]) if (m[h]) run(h, () => m[h](X));
  const gr = seq(n, (j) => "abc"[j % 3]);
  for (const h of ["kruskalTest", "leveneTest", "flignerTest", "moodMedianTest", "ansariTest", "dunnTest"]) /* (ansariTest takes two samples of numbers: with the labels as y its ranks were those of strings) */ if (m[h]) run(h, () => m[h](x, h === "ansariTest" ? x.map((v, i) => (i % 2 ? v : -v)) : gr));
  run("leveneMean", () => m.leveneTest(x, gr, { center: "mean" }));
  for (const [h, o] of [["wilcoxTest", {}], ["wilcoxTest", { exact: false, confInt: true }], ["wilcoxTest", { paired: true, exact: false }], ["corTest", { method: "kendall", exact: false }], ["corTest", { method: "spearman", exact: false }], ["ansariTest", { exact: false }], ["moodTest", {}], ["ksTest", {}]]) if (m[h] && (n < 110 || !o.confInt)) run(h + JSON.stringify(o), () => m[h](x, y, o));
  const K = pick([1, 1, 1e-300, 1e300, 1e8, 2 ** -1060]), a = x.map((v) => v * K), b = y.map((v) => v * K);
  for (const o of [{}, { mode: 2, confLevel: 0.9 }, { two: 2, ciMethod: "package" }]) run("blandAltman", () => m.blandAltman(a, b, o));
  const big = pick([1, 1, 1, 3e305, 1e-300]), c = seq(int(2, 90), () => Math.floor(-30 * Math.log(u())) * big), p = c.map(() => u());
  run("chisqTest", () => m.chisqTest(c)); run("chisqP", () => m.chisqTest(c, { p, rescaleP: true })); run("chisqP2", () => m.chisqTest(c, { p: p.map((v) => v * 1.7e308 / (i % 2 ? 1 : 1e4)), rescaleP: true }));
  const far = [...x.slice(0, n >> 1).map((v) => v * 1e-310), ...x.slice(n >> 1).map((v) => v * 1e5)]; run("leveneFar", () => m.leveneTest(far, seq(n, (j) => (j < n >> 1 ? "a" : "b"))));
  if (JSON.stringify(x, enc) !== before) out.push(`INPUT CHANGED ${i}`);
}
writeFileSync(process.argv[3], out.join("\n") + "\n");
console.log(out.length, JSON.stringify(count)); console.log("errors", JSON.stringify(err).slice(0, 2500)); console.log("input changed:", out.filter((l) => l.startsWith("INPUT")).length);
