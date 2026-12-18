// W3 batch 2, UNRESOLVED-meta-4: rStats.js's REML and ML without intercept on 20-rema-outlier.R's data, and which
// equation R's estimates solve
import { rma } from "../../../src/entries/tests.js";
const yi0 = [0.547, 0.298, 0.16, 132.33429, 0.558, 0.174, -0.229, 0.155, 0.639, -0.372];
const vi = [0.0773, 0.18, 0.1441, 0.0508, 0.0355, 0.1892, 0.0878, 0.0193, 0.0906, 0.0723];
const x = [-0.11, 0.25, -0.5, -0.43, -0.14, 1, 0.4, -0.67, 0.5, -1.7];
for (const o of [5, 13.2, 30, 60, 132.33429]) {
  const yi = yi0.slice(); yi[3] = o;
  const r = rma(yi, vi, { mods: x, intercept: false } as never), m = rma(yi, vi, { mods: x, intercept: false, method: "ML" } as never);
  console.log("outlier", o, "REML", r.tau2, "ML", m.tau2);
}
// candidate equations at R's estimates: the ML score with the residuals of the fit, and with others
const yi = yi0;
const at = (t: number) => {
  const w = vi.map((v) => 1 / (v + t));
  const b = x.reduce((s, v, i) => s + w[i]! * v * yi[i]!, 0) / x.reduce((s, v, i) => s + w[i]! * v * v, 0);
  const e = yi.map((y, i) => y - b * x[i]!);
  const sw = w.reduce((s, v) => s + v, 0), sw2e2 = e.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0);
  const sxw = x.reduce((s, v, i) => s + w[i]! * v * v, 0);
  const trP = sw - x.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) / sxw;
  // (ML score: sum w^2 e^2 - sum w; REML: e'PPe - tr(P) with Pe = W e)
  return { ml: sw2e2 - sw, reml: sw2e2 - trP };
};
for (const t of [1544.70174733, 1691.699, 1716.33689473, 1879.6665776]) console.log(t, JSON.stringify(at(t)));
const root = (f: (t: number) => number) => { let a = 1, b = 1e5; for (let i = 0; i < 200; i++) { const c = (a + b) / 2; if (f(a) * f(c) <= 0) b = c; else a = c; } return (a + b) / 2; };
// beta = 0 (no fixed effects at all): ML score
console.log("beta 0 ML", root((t) => { const w = vi.map((v) => 1 / (v + t)); return yi.reduce((s, y, i) => s + w[i]! ** 2 * y * y, 0) - w.reduce((s, v) => s + v, 0); }));
// intercept only: ML and REML
console.log("intercept-only ML", root((t) => { const w = vi.map((v) => 1 / (v + t)); const sw = w.reduce((s, v) => s + v, 0); const b = yi.reduce((s, y, i) => s + w[i]! * y, 0) / sw; return yi.reduce((s, y, i) => s + w[i]! ** 2 * (y - b) ** 2, 0) - sw; }));
console.log("intercept-only REML", root((t) => { const w = vi.map((v) => 1 / (v + t)); const sw = w.reduce((s, v) => s + v, 0); const b = yi.reduce((s, y, i) => s + w[i]! * y, 0) / sw; return yi.reduce((s, y, i) => s + w[i]! ** 2 * (y - b) ** 2, 0) - (sw - w.reduce((s, v) => s + v * v, 0) / sw); }));
// x unweighted least squares residuals (the OLS beta) with ML / REML
const bO = x.reduce((s, v, i) => s + v * yi[i]!, 0) / x.reduce((s, v) => s + v * v, 0);
console.log("OLS-residual ML", root((t) => { const w = vi.map((v) => 1 / (v + t)); return yi.reduce((s, y, i) => s + w[i]! ** 2 * (y - bO * x[i]!) ** 2, 0) - w.reduce((s, v) => s + v, 0); }));
// residuals of the fit with intercept [1, x] (weighted at t): ML score, and the REML-type score with tr(P) of x alone
const resid1 = (t: number) => {
  const w = vi.map((v) => 1 / (v + t));
  const s0 = w.reduce((s, v) => s + v, 0), s1 = x.reduce((s, v, i) => s + w[i]! * v, 0), s2 = x.reduce((s, v, i) => s + w[i]! * v * v, 0);
  const r0 = yi.reduce((s, y, i) => s + w[i]! * y, 0), r1 = yi.reduce((s, y, i) => s + w[i]! * y * x[i]!, 0);
  const det = s0 * s2 - s1 * s1, b0 = (s2 * r0 - s1 * r1) / det, b1 = (s0 * r1 - s1 * r0) / det;
  return { w, e: yi.map((y, i) => y - b0 - b1 * x[i]!) };
};
console.log("[1,x] ML", root((t) => { const { w, e } = resid1(t); return e.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) - w.reduce((s, v) => s + v, 0); }));
console.log("[1,x] resid, tr(P) of x", root((t) => { const { w, e } = resid1(t); const sxw = x.reduce((s, v, i) => s + w[i]! * v * v, 0); return e.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) - (w.reduce((s, v) => s + v, 0) - x.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) / sxw); }));
// the residuals of the fit with other fixed weights (1/vi: equal effects; 1: OLS) in the ML and REML scores
for (const [nm, wf] of [["1/vi", vi.map((v) => 1 / v)], ["1", vi.map(() => 1)]] as const) {
  const b = x.reduce((s, v, i) => s + wf[i]! * v * yi[i]!, 0) / x.reduce((s, v, i) => s + wf[i]! * v * v, 0);
  const e = yi.map((y, i) => y - b * x[i]!);
  console.log("fixed b from", nm, b, "ML", root((t) => { const w = vi.map((v) => 1 / (v + t)); return e.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) - w.reduce((s, v) => s + v, 0); }),
    "REML", root((t) => { const w = vi.map((v) => 1 / (v + t)); const sxw = x.reduce((s, v, i) => s + w[i]! * v * v, 0); return e.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) - (w.reduce((s, v) => s + v, 0) - x.reduce((s, v, i) => s + w[i]! ** 2 * v * v, 0) / sxw); }));
}
// QE (equal-effects weights) for x alone and for [1, x]
{
  const w = vi.map((v) => 1 / v);
  const b = x.reduce((s, v, i) => s + w[i]! * v * yi[i]!, 0) / x.reduce((s, v, i) => s + w[i]! * v * v, 0);
  console.log("QE x", yi.reduce((s, y, i) => s + w[i]! * (y - b * x[i]!) ** 2, 0));
  const s0 = w.reduce((s, v) => s + v, 0), s1 = x.reduce((s, v, i) => s + w[i]! * v, 0), s2 = x.reduce((s, v, i) => s + w[i]! * v * v, 0);
  const r0 = yi.reduce((s, y, i) => s + w[i]! * y, 0), r1 = yi.reduce((s, y, i) => s + w[i]! * y * x[i]!, 0);
  const det = s0 * s2 - s1 * s1, b0 = (s2 * r0 - s1 * r1) / det, b1 = (s0 * r1 - s1 * r0) / det;
  console.log("QE 1+x", yi.reduce((s, y, i) => s + w[i]! * (y - b0 - b1 * x[i]!) ** 2, 0));
  console.log("sum w y^2", yi.reduce((s, y, i) => s + w[i]! * y * y, 0));
}
