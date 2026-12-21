// W3 batch 2, UNRESOLVED-meta-4: rStats.js's QE without intercept on 20c-rema-qe.R's designed data
import { rma } from "../../../src/entries/tests.js";
const run = (y: number[], v: number[], z: number[], label: string) => {
  const f = rma(y, v, { mods: z, intercept: false, method: "EE" } as never);
  console.log(label, "QE", f.QE, "beta", f.beta.rows.map((r) => r[0]));
};
run([1, 2, 3], [1, 1, 1], [1, 1, 2], "simple 3");
run([1, 2, 3, 10], [1, 1, 1, 1], [1, -1, 2, 1], "simple 4");
run([1, 2, 3, 10], [0.1, 0.2, 0.3, 0.4], [1, -1, 2, 1], "simple 4, unequal vi");
const yi = [0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372];
const vi = [0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723];
const x = [-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7];
run(yi, vi, x, "case 18");
const y5 = yi.slice(); y5[3] = 0.5; run(y5, vi, x, "outlier 0.5");
// the hypothesis: R's QE = sum w (y - ybar_w)^2 - (sum w z (y - ybar_w))^2 / sum w z^2 (y centred, z not)
const hyp = (y: number[], v: number[], z: number[], t = 0) => {
  const w = v.map((a) => 1 / (a + t)), sw = w.reduce((s, a) => s + a, 0);
  const yb = y.reduce((s, a, i) => s + w[i]! * a, 0) / sw;
  const yc = y.map((a) => a - yb);
  const szy = z.reduce((s, a, i) => s + w[i]! * a * yc[i]!, 0), szz = z.reduce((s, a, i) => s + w[i]! * a * a, 0);
  return { Q: yc.reduce((s, a, i) => s + w[i]! * a * a, 0) - szy * szy / szz, w, e: yc.map((a, i) => a - (szy / szz) * z[i]!) };
};
console.log("hyp simple 3", hyp([1, 2, 3], [1, 1, 1], [1, 1, 2]).Q, "simple 4 unequal", hyp([1, 2, 3, 10], [0.1, 0.2, 0.3, 0.4], [1, -1, 2, 1]).Q, "case 18", hyp(yi, vi, x).Q, "outlier 0.5", hyp(y5, vi, x).Q);
// REML-type roots with those residuals: tr(P) of z alone, and of [1, z]
const root = (f: (t: number) => number) => { let a = 1, b = 1e5; for (let i = 0; i < 200; i++) { const c = (a + b) / 2; if (f(a) * f(c) <= 0) b = c; else a = c; } return (a + b) / 2; };
console.log("ML-type root", root((t) => { const { w, e } = hyp(yi, vi, x, t); return e.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) - w.reduce((s, a) => s + a, 0); }));
console.log("REML-type root, P of z", root((t) => { const { w, e } = hyp(yi, vi, x, t); const szz = x.reduce((s, a, i) => s + w[i]! * a * a, 0); return e.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) - (w.reduce((s, a) => s + a, 0) - x.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) / szz); }));
// y centred by its unweighted mean
const hypU = (y: number[], v: number[], z: number[], t = 0) => {
  const w = v.map((a) => 1 / (a + t));
  const yb = y.reduce((s, a) => s + a, 0) / y.length;
  const yc = y.map((a) => a - yb);
  const szy = z.reduce((s, a, i) => s + w[i]! * a * yc[i]!, 0), szz = z.reduce((s, a, i) => s + w[i]! * a * a, 0);
  return { Q: yc.reduce((s, a, i) => s + w[i]! * (a - (szy / szz) * z[i]!) ** 2, 0), w, e: yc.map((a, i) => a - (szy / szz) * z[i]!) };
};
console.log("hypU simple 4 unequal", hypU([1, 2, 3, 10], [0.1, 0.2, 0.3, 0.4], [1, -1, 2, 1]).Q, "case 18", hypU(yi, vi, x).Q, "outlier 0.5", hypU(y5, vi, x).Q);
console.log("U ML-type root", root((t) => { const { w, e } = hypU(yi, vi, x, t); return e.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) - w.reduce((s, a) => s + a, 0); }));
console.log("U REML-type root", root((t) => { const { w, e } = hypU(yi, vi, x, t); const szz = x.reduce((s, a, i) => s + w[i]! * a * a, 0); return e.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) - (w.reduce((s, a) => s + a, 0) - x.reduce((s, a, i) => s + w[i]! ** 2 * a * a, 0) / szz); }));
