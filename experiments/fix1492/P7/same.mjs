// Ordinary results: the same bits as the build before (OLD)?
const N = await import(process.env.NEW), O = await import(process.env.OLD);
let s = 9; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, r = (n, d = 2) => Array.from({ length: n }, () => +(10 * u()).toFixed(d));
const st = {};
const cmp = (name, f) => { const g = L => { try { return JSON.stringify(f(L)); } catch (e) { return "ERR " + e.message; } }; st[name] ??= [0, 0]; st[name][0]++; if (g(N) !== g(O)) { if (!st[name][1]++) console.log(name, g(N)?.slice(0, 160), "|", g(O)?.slice(0, 160)); } };
for (let t = 0; t < 400; t++) {
  const x = r(30), y = r(30), g = x.map((_, i) => "abc"[i % 3]), k = 2 + t % 5, X = x.map((v, i) => [v, y[i], u()]);
  cmp("ckmeans", L => L.ckmeans(x, k)); cmp("ckmeans range", L => L.ckmeans(x, [1, 9])); cmp("ckmeans weighted", L => L.ckmeans(x, [1, 9], { y: y.map(v => v + .1) }));
  cmp("classIntervals", L => L.classIntervals(x, k, { style: t % 2 ? "fisher" : "jenks" }));
  cmp("naiveBayes", L => L.naiveBayesPredict(L.naiveBayes("g ~ x + y", { g, x, y }), { x, y }, { type: "raw" }));
  const D = X.map(a => X.map(b => Math.hypot(...a.map((v, i) => v - b[i]))));
  if (t < 30) { cmp("isoMDS", L => L.isoMDS(D)); cmp("sammon", L => L.sammon(D)); }
  cmp("nlminb", L => L.nlminb([1, 1], p => (p[0] - x[0]) ** 2 + (p[1] * p[0] - x[1]) ** 2 + p[1] ** 4, { lower: [0, 0], upper: [5, 5] }));
  cmp("L-BFGS-B", L => L.optim([1, 1], p => (p[0] - x[0]) ** 2 + (p[1] * p[0] - x[1]) ** 2 + p[1] ** 4, { method: "L-BFGS-B", lower: [0, 0], upper: [5, 5] }));
  const m = +(30 * u()).toFixed(1) + 1, n = +(1e3 * u()).toFixed(1) + 1, q = x[0];
  cmp("pf qf", L => [L.pf(q, m, n), L.pf(q, m, n, { ncp: y[0] }), L.qf(u.p = .37, m, n), L.pf(q, 1e12, n), L.pf(q, m, 1e30)]);
  cmp("lowess", L => L.lowess(x, y, { f: [.3, .5, 2 / 3][t % 3] })); cmp("rank", L => L.rank(x));
  const roc = L => L.roc({ controls: x.slice(0, 15), cases: x.slice(15).map(v => v + 1) }, { direction: "<" });
  cmp("smoothRoc", L => L.smoothRoc(roc(L))); cmp("varRoc", L => L.varRoc(roc(L), { method: "obuchowski" }));
  cmp("mqcc", L => L.mqcc(X, { newdata: X.slice(0, 5) }));
  const d = { X: x, M: y, W: r(30), Y: x.map((v, i) => v + y[i] + u()), id: x.map((_, i) => i), a: x, b: y };
  cmp("sobelTest", L => L.sobelTest(L.lm("M ~ X", d), L.lm("Y ~ X + M", d), { treat: "X", mediator: "M" })); cmp("simSlopes", L => L.simSlopes(L.lm("Y ~ X * W", d), d, { pred: "X", modx: "W" }));
  const rows = x.map((v, i) => ({ v, g: g[i], w: i % 4 ? y[i] : null }));
  cmp("fromRows", L => L.fromRows(rows)); cmp("pivotLonger", L => L.pivotLonger({ id: d.id, a: x, b: y }, { cols: ["a", "b"] }));
  cmp("pivotWider", L => L.pivotWider({ id: d.id.map(i => i >> 1), name: d.id.map(i => "ab"[i % 2]), value: x }));
}
console.log(st);
