// How large the interpolant's rows are beside the direct ones, by kind of x: node ratio.mjs PURE.mjs SEEDS
// PURE.mjs: the bundle with both bounds set to Infinity and interpolantRow, localFit, growth exported
setTimeout(() => process.exit(1), 100e3).unref();
const P = await import(process.argv[2]), seeds = +process.argv[3] || 60;
const { kinds: more } = await import(new URL("../../review4/round6/loess/u.mjs", import.meta.url)).catch(() => ({ kinds: {} }));
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const nor = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r());
const own = {
  uniform: (r) => 10 * r(), normal: nor, exponential: (r) => -Math.log(1 - r()), "integers 0-9": (r) => Math.floor(10 * r()), "integers 0-29": (r) => Math.floor(30 * r()), ages: (r) => 18 + Math.floor(60 * r()), years: (r) => 2000 + Math.floor(20 * r()),
  "lognormal .5": (r) => Math.exp(0.5 * nor(r)), "lognormal 1": (r) => Math.exp(nor(r)), "lognormal 2": (r) => Math.exp(2 * nor(r)), "likert": (r) => 1 + Math.floor(5 * r()), "counts": (r) => Math.floor(Math.exp(1.2 * nor(r) + 1)), "doses": (r) => [1, 2, 4, 8, 16][Math.floor(5 * r())], "log doses": (r) => [0.01, 0.1, 1, 10, 100][Math.floor(5 * r())],
  "doses 1% jitter": (r) => [1, 2, 4, 8, 16][Math.floor(5 * r())] * (1 + 0.01 * nor(r)), "doses 1e-5": (r) => Math.floor(6 * r()) + 1e-5 * r(), "two groups": (r) => (r() < 0.5 ? 0 : 20) + nor(r), "two groups 1000": (r) => (r() < 0.5 ? 0 : 1000) + nor(r), "one outlier": (r, i) => (i ? nor(r) : 50), "70% one value": (r) => (r() < 0.7 ? 5 : 10 * r()), "40% zeros": (r) => (r() < 0.4 ? 0 : -3 * Math.log(1 - r())), visits: (r) => [0, 7, 14, 28, 56, 84][Math.floor(6 * r())] + Math.round(1.5 * nor(r)),
};
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))], f = (v) => (v < 100 ? v.toFixed(2) : v.toExponential(1));
console.log("kind | empty | at the data: 50% 90% 99% max | between: 50% 90% 99% max | share over 2 3 5 10 (data) | over 10 25 50 100 (between)");
for (const [name, draw] of Object.entries(own)) {
  const A = [], B = []; let empty = 0;
  for (let seed = 1; seed <= seeds; seed++) for (const degree of [1, 2]) for (const span of (process.argv[5] ?? "0.3,0.5,0.6666667,0.75").split(",").map(Number)) {
    const r = rng(seed * 977 + degree), n = (process.argv[4] ?? "10,20,40,80").split(",").map(Number)[seed % (process.argv[4] ?? "1,1,1,1").split(",").length], x = Array.from({ length: n }, (_, i) => draw(r, i)), distinct = [...new Set(x)];
    if (distinct.length < 3) continue;
    const st = P.loess(x, x, { span, degree, statistics: "none" }).loessState;
    if (st.vertices === undefined) { empty++; continue; }
    const m = { ...st.model, dropSquare: new Set() }, ex = m.w, ratio = (t) => { const g = P.growth(P.interpolantRow(st.vertices, t)); return g < 1.5 ? 1 : g / P.growth(P.localFit(m, [t], ex).value); };
    const v = st.vertices.v;
    A.push(Math.max(...new Set(m.x.map((c) => c[0])).values().map(ratio)));
    B.push(Math.max(...v.slice(1).flatMap((b, c) => [1, 2, 3, 4, 5, 6, 7].map((k) => ratio(v[c] + ((b - v[c]) * k) / 8)))));
  }
  const over = (a, b) => ((100 * a.filter((v) => v > b).length) / a.length).toFixed(1);
  console.log([name, empty, [0.5, 0.9, 0.99, 1].map((p) => f(q(A, p))).join(" "), [0.5, 0.9, 0.99, 1].map((p) => f(q(B, p))).join(" "), [2, 3, 5, 10].map((b) => over(A, b)).join(" "), [10, 25, 50, 100].map((b) => over(B, b)).join(" ")].join(" | "));
}
