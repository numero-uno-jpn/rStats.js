const T = Object.assign({}, ...(await Promise.all(["../../dist/causal.js","../../dist/descriptive.js","../../dist/distributions.js","../../dist/emmeans.js","../../dist/format.js","../../dist/index.js","../../dist/io.js","../../dist/linalg.js","../../dist/mixed.js","../../dist/multivariate.js","../../dist/numerics.js","../../dist/plot.js","../../dist/regression.js","../../dist/rstats.js","../../dist/smoothing.js","../../dist/special.js","../../dist/tests.js","../../dist/timeseries.js"].map((f) => import(f)))));
// 1.44.4: probe3.R (linalg H2) and the mjca supplementary coordinates (multivariate-deep H1) through rStats.js.
const p = (tag, v) => console.log(tag, ":", JSON.stringify(v));
const q = T.qr([[1, 1], [1, 1 + 1e-8], [1, 1]]);
p("rank pivot", [q.rank, q.pivot]); p("qrX", T.qrX(q)); p("qty", T.qrQty(q, [1, 2, 3])); p("qy", T.qrQy(q, [1, 2, 3])); p("Q", T.qrQ(q)); p("R", T.qrR(q)); p("coef", T.qrCoef(q, [1, 2, 3]));
const rowsOf = (cols) => cols[0].map((_, i) => cols.map((c) => c[i]));
const A = ["x", "x", "y", "y", "x", "y", "x", "y"], B = ["p", "q", "p", "q", "p", "p", "q", "q"], C = ["u", "u", "v", "v", "u", "v", "v", "u"];
const f = T.mjca({ rows: null, cols: ["a", "b", "c"], values: rowsOf([A, B, C]) }, { lambda: "indicator", supcol: 3 });
p("keys", Object.keys(f)); p("sv", f.sv); p("colsup", f.colsup); p("colcoord", f.colcoord); p("colpcoord", f.colpcoord);
