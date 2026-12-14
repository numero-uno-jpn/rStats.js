const T = Object.assign({}, ...(await Promise.all(["../../dist/causal.js","../../dist/descriptive.js","../../dist/distributions.js","../../dist/emmeans.js","../../dist/format.js","../../dist/index.js","../../dist/io.js","../../dist/linalg.js","../../dist/mixed.js","../../dist/multivariate.js","../../dist/numerics.js","../../dist/plot.js","../../dist/regression.js","../../dist/rstats.js","../../dist/smoothing.js","../../dist/special.js","../../dist/tests.js","../../dist/timeseries.js"].map((f) => import(f)))));
// 1.44.4: the same designed inputs as probe1.R / probe2.R, through rStats.js (dist), for the nine held findings.
const p = (tag, v) => console.log(tag, ":", JSON.stringify(v, (k, x) => (typeof x === "number" && !Number.isFinite(x) ? String(x) : x)));
const tryp = (tag, f) => { try { p(tag, f()); } catch (e) { p(tag, "THROWN " + e.message); } };
console.log("== smoothing G4");
for (const x of [[5, 1, 1], [4, 1, 3], [1, 1, 5], [5, 1, 1, 1], [105, 101, 101], [5, 2, 2], [2, 2, 5], [1, 5, 1], [5, 1, 5], [-5, 1, 1], [1, 1, -5], [3, 2, 1], [1, 2, 3], [0, 1, 1]])
  for (const kind of ["3", "3R"]) tryp(`tukeySmooth(${x}, ${kind})`, () => { const r = T.tukeySmooth(x, { kind }); return [r.y, r.iter]; });
console.log("== distributions1 G3");
for (const [a, b] of [[0, 2], [2, 0], [0, 0], [Infinity, 2], [2, Infinity], [Infinity, Infinity]])
  for (const q of [-1, 0, 0.5, 1, 2]) tryp(`pbeta(${q}, ${a}, ${b})`, () => [T.pbeta(q, a, b), T.pbeta(q, a, b, { lowerTail: false }), T.pbeta(q, a, b, { logP: true })]);
console.log("== multivariate G2");
const d = { x1: [1, 2, 3, 7, 8, 9], x2: [5, 4, 6, 1, 2, 0], y: ["a", "a", "a", "b", "b", "b"] };
const m = T.naiveBayes("y ~ x1 + x2", d);
tryp("missing x2 class", () => T.naiveBayesPredict(m, { x1: [2, 8] }));
tryp("missing x2 raw", () => T.naiveBayesPredict(m, { x1: [2, 8] }, { type: "raw" }));
tryp("both raw", () => T.naiveBayesPredict(m, { x1: [2, 8], x2: [5, 1] }, { type: "raw" }));
console.log("== multivariate H3");
const tab4 = { rows: ["r1", "r2", "r3", "r4"], cols: ["c1", "c2", "c3", "c4"], values: [[20, 4, 2, 6], [5, 18, 7, 1], [3, 6, 25, 4], [4, 2, 3, 19]] };
for (const nd of [2, 3]) tryp(`caSummary nd ${nd}`, () => { const s = T.caSummary(T.ca(tab4, { nd })); return { cols: s.rows.cols, values: s.rows.values }; });
console.log("== multivariate G5");
const rowsOf = (cols) => cols[0].map((_, i) => cols.map((c) => c[i]));
const A = ["x", "x", "y", "y", "x", "y", "x", "y"], B = ["p", "q", "p", "q", "p", "p", "q", "q"], C = ["u", "u", "v", "v", "u", "v", "v", "u"];
tryp("Burt 2 vars", () => { const f = T.mjca({ rows: null, cols: ["a", "b"], values: rowsOf([A, B]) }, { lambda: "Burt" }); return { sv: f.sv, inertiaT: f.inertiaT, inertiaE: f.inertiaE }; });
tryp("Burt 3 vars", () => { const f = T.mjca({ rows: null, cols: ["a", "b", "c"], values: rowsOf([A, B, C]) }, { lambda: "Burt" }); return { sv: f.sv, inertiaT: f.inertiaT, inertiaE: f.inertiaE }; });
console.log("== multivariate-deep H1");
tryp("indicator supcol 3", () => { const f = T.mjca({ rows: null, cols: ["a", "b", "c"], values: rowsOf([A, B, C]) }, { lambda: "indicator", supcol: 3 }); return { sv: f.sv, colsup: f.colsup, colcoord: f.colcoord.map((r) => r.slice(0, 2)), colpcoord: f.colpcoord.map((r) => r.slice(0, 2)) }; });
console.log("== optim G2");
const fn = (x) => (x[0] > 3 ? NaN : (x[0] - 4) ** 2);
tryp("nlminb(0)", () => { const r = T.nlminb([0], fn); return { par: r.par, objective: r.objective, message: r.message, warnings: r.warnings }; });
tryp("nlminb(5)", () => { const r = T.nlminb([5], fn); return { par: r.par, objective: r.objective, message: r.message, warnings: r.warnings }; });
console.log("== optim H1");
const fq = (x) => (x[0] - 2) ** 2 + 0.6, gq = (x) => [2 * (x[0] - 2)];
tryp("1 outer", () => { const r = T.constrOptim([0.5], fq, [[-1]], [-1.5], { grad: gq, outerIterations: 1 }); return { par: r.par, value: r.value, fpar: fq(r.par), barrierValue: r.barrierValue }; });
tryp("full", () => { const r = T.constrOptim([0.5], fq, [[-1]], [-1.5], { grad: gq }); return { par: r.par, value: r.value, fpar: fq(r.par), barrierValue: r.barrierValue }; });
console.log("== linalg H2");
const X = [[1, 2, 1], [2, 4, 0], [3, 6, 1], [4, 8, 5]];
tryp("qr", () => { const q = T.qr(X); return { rank: q.rank, pivot: q.pivot, X: T.qrX(q), qty: T.qrQty(q, [1, 2, 0, 3]), qy: T.qrQy(q, [1, 2, 0, 3]), Q: T.qrQ(q) }; });
