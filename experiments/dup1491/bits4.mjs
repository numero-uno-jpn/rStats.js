// Bits of what Issues 5 to 11 touch: ranks and ties, order statistics, mean / center, ksTest, lm / aov / glm.
// node bits4.mjs bundle.mjs out.txt [part/parts]; then cmp the files of two bundles (a part has some of the kinds of data)
import fs from "node:fs";
const m = await import(process.argv[2]);
const out = [];
const buf = new DataView(new ArrayBuffer(8));
const hex = (v) => { buf.setFloat64(0, v); return buf.getBigUint64(0).toString(16); };
const ser = (v, d = 0) => {
  if (typeof v === "number") return Number.isNaN(v) ? "NaN" : hex(v);
  if (v === null || v === undefined || typeof v !== "object") return typeof v === "function" ? "fn" : String(v);
  if (d > 9) return "...";
  if (v instanceof Map) return ser([...v], d + 1);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return `[${Array.from(v, (t) => ser(t, d + 1)).join()}]`;
  return `{${Object.keys(v).map((k) => `${k}:${ser(v[k], d + 1)}`).join()}}`;
};
const [part, parts] = (process.argv[4] ?? "0/1").split("/").map(Number);
const cost = {};
let errors = 0;
const ok = {};
const run = (name, f) => {
  let r;
  const t0 = performance.now();
  try { r = ser(f()); ok[name] = (ok[name] ?? 0) + 1; } catch (e) { r = `E ${e?.message}`; errors++; ok[name] ??= 0; }
  out.push(`${name} ${r}`);
  const c = name.split(" ")[0];
  cost[c] = (cost[c] ?? 0) + performance.now() - t0;
};
let s = 12345;
const u = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s + 0.5) / 2 ** 32; };
const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const gens = {
  norm: () => g(), int: () => Math.floor(u() * 7), coarse: () => Math.round(g() * 4) / 4, big: () => g() * 1e300, tiny: () => g() * 1e-310,
  wide: () => g() * 10 ** Math.floor(u() * 40 - 20), offset: () => 1e9 + u(), zeros: () => (u() < 0.4 ? (u() < 0.5 ? -0 : 0) : g()),
  one: () => 3, huge: () => (u() < 0.5 ? -1 : 1) * 1.7e308 * (0.9 + u() / 10), inf: () => (u() < 0.05 ? (u() < 0.7 ? Infinity : -Infinity) : g()),
  nan: () => (u() < 0.1 ? NaN : g()), cancel: () => (u() < 0.3 ? 1e20 : u() < 0.5 ? -1e20 : u()),
};
// values that cancel to a mean near the subnormals (the review of 5c2f66980 found the mean of meanVariance there)
const cancelling = () => {
  const x = [];
  for (let i = 0; i < 1 + Math.floor(u() * 3); i++) { const v = g() * 10 ** Math.floor(u() * 600 - 300); x.push(v, -v); }
  for (let i = 0; i < 1 + Math.floor(u() * 3); i++) x.push(g() * 10 ** -Math.floor(u() * 323));
  return x.map((v) => [u(), v]).sort((a, b) => a[0] - b[0]).map((t) => t[1]);
};
const sizes = [1, 2, 3, 5, 9, 20, 63, 64, 65, 130, 500, 3000];
const vec = (k, n) => Array.from({ length: n }, gens[k]);
const shapes = { asc: (x) => x.slice().sort((a, b) => a - b), desc: (x) => x.slice().sort((a, b) => b - a), organ: (x) => { const y = x.slice().sort((a, b) => a - b); return [...y.filter((_, i) => i % 2 === 0), ...y.filter((_, i) => i % 2).reverse()]; } };
const P = [[0.5], [0.25, 0.5, 0.75], [0, 1], [0.025, 0.975], [0.9, 0.1, 0.5, 0.1], [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]];
const mine = (i) => i % parts === part;
const seed = (i) => { s = 12345 + 7919 * i; };
for (const [ki, k] of Object.keys(gens).entries()) if (mine(ki)) for (const n of (seed(ki), sizes)) for (let rep = 0; rep < (n > 1000 ? 2 : 6); rep++) {
  const x = vec(k, n), y = vec(k, Math.max(1, Math.floor(n * (0.5 + u()))));
  for (const f of ["mean", "variance", "sd", "median", "mad", "IQR", "fivenum", "skewness", "kurtosis"]) if (m[f]) run(f, () => m[f](x));
  for (const p of P) for (const type of p.length === 3 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [7, 2]) run("quantile", () => m.quantile(x, p, { type }));
  for (const [q, h] of Object.entries(shapes)) { const z = h(x); run(`median-${q}`, () => m.median(z)); run(`quantile-${q}`, () => m.quantile(z, [0.3, 0.01, 0.99])); }
  for (const tiesMethod of ["average", "min", "max", "first", "last"]) run("rank", () => m.rank(x, { tiesMethod }));
  run("tTest", () => m.tTest(x, y)); run("varTest", () => m.varTest(x, y));
  if (n <= 500) for (const alternative of ["two.sided", "less", "greater"]) { run("ksTest", () => m.ksTest(x, y, { alternative })); run("ksTest1", () => m.ksTest(x, (q) => m.pnorm(q), { alternative })); }
  else run("ksTest", () => m.ksTest(x, y));
  if (n <= 130 || rep < 2) {
    run("wilcoxTest", () => m.wilcoxTest(x, y, { exact: n < 30 })); run("wilcoxTest1", () => m.wilcoxTest(x, { exact: n < 30 }));
    if (n <= 20) { run("wilcoxTestCI", () => m.wilcoxTest(x, y, { confInt: true })); run("wilcoxTestCI1", () => m.wilcoxTest(x, { confInt: true })); run("wilcoxDigits", () => m.wilcoxTest(x, y, { digitsRank: 3 })); }
    const w = vec(k, n);
    for (const method of ["spearman", "kendall", "pearson"]) if (n <= 500) run(`corTest-${method}`, () => m.corTest(x, w, { method, exact: false }));
    const gr = x.map((_, i) => i % 4);
    if (n <= 20 || rep < 2) for (const f of ["kruskalTest", "dunnTest", "conoverTest", "kwAllPairsConoverTest", "kwAllPairsNemenyiTest", "dscfAllPairsTest", "steelTest", "steelDwassTest", "williamsTest", "flignerTest", "moodTest", "ansariTest", "brunnerMunzelTest", "leveneTest", "aov"])
      if (m[f]) run(f, () => (["moodTest", "ansariTest", "brunnerMunzelTest"].includes(f) ? m[f](x, y) : m[f](x, gr)));
    // (a permutation test: seconds from 65 values on)
    if (n === 9 || (n === 20 && rep === 0)) run("shirleyWilliamsTest", () => { m.setSeed(1); return m.shirleyWilliamsTest(x, gr); });
    if (n >= 9 && n <= 130) {
      const M = Array.from({ length: Math.floor(n / 3) }, (_, i) => x.slice(3 * i, 3 * i + 3));
      for (const f of ["friedmanTest", "quadeTest", "kendallW", "frdAllPairsConoverTest", "frdAllPairsNemenyiTest"]) if (m[f]) run(f, () => m[f](M));
    }
  }
}
// values that are not numbers (untyped callers): strings rank by comparison
if (part === 0) for (let rep = 0; rep < 200; rep++) {
  seed(400 + rep);
  const n = 1 + Math.floor(u() * 100), w = Array.from({ length: n }, () => (rep % 2 ? "abcdef"[Math.floor(u() * 6)] : String(Math.floor(u() * 30)))), v = vec("int", n);
  for (const f of ["rank", "mean", "median", "variance", "quantile"]) run(`${f}-str`, () => m[f](w));
  for (const tiesMethod of ["min", "max", "first", "last"]) run("rank-str", () => m.rank(w, { tiesMethod }));
  for (const f of ["ksTest", ...(rep % 2 ? [] : ["wilcoxTest"]), "ansariTest", "brunnerMunzelTest", "tTest", "moodTest"]) { run(`${f}-str`, () => m[f](v, w)); run(`${f}-str2`, () => m[f](w, v)); }
  run("ksTest-str3", () => m.ksTest(w, w.slice(0, 1 + (n >> 1)).reverse(), { exact: rep % 3 === 0 }));
  const mix = w.map((t, i) => (i % 3 ? t : i % 2 ? Number(t) : i % 5 === 0));
  run("ksTest-mix", () => m.ksTest(mix, w)); run("ksTest-mix2", () => m.ksTest(v, mix)); run("ksTest-mix1", () => m.ksTest(mix, (q) => m.pnorm(Number(q) || 0)));
  for (const f of ["kruskalTest", "dunnTest", "kwAllPairsConoverTest"]) run(`${f}-str`, () => m[f](w, v));
  run("corTest-str", () => m.corTest(w, v, { method: "spearman", exact: false })); run("friedmanTest-str", () => m.friedmanTest([w, w.slice().reverse()]));
}
// linear models: scales, weights, missing values, aliased columns, factors, no intercept
const N = [6, 12, 40, 200];
for (const [ki, k] of ["norm", "int", "coarse", "big", "tiny", "wide", "offset", "zeros", "huge", "inf", "nan"].entries()) if (mine(ki)) for (const n of (seed(100 + ki), N)) for (let rep = 0; rep < 5; rep++) {
  const a = vec(k, n), b = vec(rep % 2 ? "norm" : k, n), y = a.map((v, i) => (rep < 2 ? v : 0) + gens[k]() + (i % 3)), h = a.map((_, i) => "pqr"[i % 3]);
  const d = { y, a, b, c: a.map((v, i) => 2 * v + b[i]), h, z: a.map((_, i) => (i % 9 === 4 ? null : i % 5)), t: a.map((_, i) => i % 2 === 0) };
  const W = { none: undefined, w: a.map(() => u() * 3), w0: a.map(() => (u() < 0.2 ? 0 : u())), wx: a.map(() => 10 ** (u() * 600 - 300)) };
  for (const f of ["y ~ a", "y ~ a + b", "y ~ a + b + c", "y ~ a * h", "y ~ h", "y ~ 0 + a + b", "y ~ 1", "y ~ z + t", "y ~ poly(a, 2)", "y ~ 0"])
    for (const [wn, w] of Object.entries(W)) {
      run(`lm ${f} ${wn}`, () => m.lm(f, d, w === undefined ? {} : { weights: w }));
      if (wn !== "wx") run(`aov ${f} ${wn}`, () => { const q = m.aov(f, d, w === undefined ? {} : { weights: w }); return [q, m.aovSummary(q)]; });
    }
  const X = a.map((v, i) => [v, b[i], i % 3]);
  for (const w of Object.values(W)) for (const intercept of [true, false]) run("lmMatrix", () => m.lm(X, y, { intercept, ...(w === undefined ? {} : { weights: w }) }));
  run("Anova", () => m.Anova(m.lm("y ~ a + h", d), { type: 2 })); run("anova", () => m.anova(m.lm("y ~ a + h", d)));
  run("aovErr", () => m.aov("y ~ h + Error(z)", { ...d, z: a.map((_, i) => `s${i % 4}`) }));
  run("TukeyHSD", () => m.TukeyHSD(y, h)); run("predict", () => m.predict(m.lm("y ~ a + h", d), d));
  run("glm", () => m.glm("t ~ b + h", { ...d, t: a.map((_, i) => (i * 7) % 5 > 2 ? 1 : 0) }, { family: "binomial" }));
}
seed(300 + part);
for (let rep = 0; rep < 6000; rep++) {
  const x = cancelling(), y = cancelling();
  run("c-mean", () => m.mean(x)); run("c-tTest1", () => m.tTest(x)); run("c-tTest", () => m.tTest(x, y)); run("c-tTestEq", () => m.tTest(x, y, { varEqual: true }));
  run("c-cv", () => m.cv(x)); run("c-cohensD", () => m.cohensD(x, y)); run("c-tTOST", () => m.tTOST(x, y, { eqb: 1 })); run("c-variance", () => m.variance(x)); run("c-median", () => m.median(x));
  if (rep < 1500) { const n = Math.min(x.length, y.length); run("c-ba", () => m.blandAltman(x.slice(0, n), y.slice(0, n))); run("c-lm", () => m.lm("y ~ x", { x: x.slice(0, n), y: y.slice(0, n) })); }
}
for (let rep = 0; rep < 40; rep++) {
  const n = 20, a = vec("norm", n), b = vec("norm", n), c = vec("norm", n), y = a.map((v, i) => v + b[i] / 2 + g()), t = y.map((v) => (v + g() > 0 ? 1 : 0)), h = a.map((_, i) => "pqr"[i % 3]);
  const w = a.map(() => 0.5 + u()), am = a.map((v, i) => (i === 3 ? null : v));
  for (const [fn, lhs, o] of [["lm", "y", {}], ["lm", "y", { weights: w }], ["glm", "t", { family: "binomial" }], ["glm", "y", { weights: w, offset: c }]])
    for (const d of [{ y, t, a, b, c, h }, { y, t, a: am, b, c, h }, { junk: a.slice(1), y, t, a: am, b, c, h }]) for (const direction of ["both", "forward"])
      run(`step ${fn}`, () => { const o2 = { ...o, ...(o.weights ? { weights: w.slice() } : {}) }; const q = m.step(m[fn](`${lhs} ~ 1`, d, o2), d, { scope: "~ a + b + c + h", direction, k: 0.5 }); if (o2.weights) o2.weights[0] = 9; const fi = q.fit.formulaInfo; return [q, m.drop1(q.fit, d), String(fi?.data === d), String(fi?.rows === (q.fit.rows ?? q.fit.model?.rows)), String(q.fit.fitOptions?.weights === o2.weights)]; });
}
// causal and ROC resampling with a fixed seed
if (part === 0) for (let rep = 0; rep < 3; rep++) {
  seed(200 + rep);
  const n = 60, t = Array.from({ length: n }, () => (u() > 0.5 ? 1 : 0)), M = t.map((v) => v + g()), y = M.map((v, i) => v + t[i] + g()), d = { t, M, y };
  for (const boot of [false, true]) run("mediate", () => { m.setSeed(5); return m.mediate(m.lm("M ~ t", d), m.lm("y ~ t + M", d), d, { treat: "t", mediator: "M", sims: 100, boot }); });
}
fs.writeFileSync(process.argv[3], `${out.join("\n")}\n`);
console.log(out.length, "cases,", errors, "errors; never ran:", Object.keys(ok).filter((k) => ok[k] === 0).join("; ") || "none", "| ms:", Object.entries(cost).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", "));
