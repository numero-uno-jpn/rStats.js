// Smoothing on degenerate data against R (1.34.0, X3c; experiments/degenerate134c-smooth.R,
// experiments/check134-X3c-log.md): nknotsSmspl at n = 0 to 2; predictSmoothSpline of constant and exactly linear
// fits (derivatives, extrapolation); splineDesign with repeated knots, boundary x, order 1, derivatives of order ord,
// x outside; bs and ns on constant x, knots at the boundary, prediction outside; periodicSpline, backSpline and
// splineKnots on minimal data; loess with degree 0 or the symmetric family on constant and exact data; supsmu, runmed,
// isoreg and ppr on constant, tied and short data.
import { describe, it } from "vitest";
import {
  backSpline,
  bs,
  interpSpline,
  isoreg,
  loess,
  nknotsSmspl,
  ns,
  periodicSpline,
  ppr,
  predictBasis,
  predictLoess,
  predictSmoothSpline,
  predictSpline,
  runmed,
  smoothSpline,
  splineDesign,
  splineKnots,
  supsmu,
} from "../src/entries/smoothing.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-smooth";
const cases: DegenerateCase[] = [];
const add = (path: string, call: () => Fields, options?: DegenerateCase["options"]): void => {
  cases.push({ path, call, ...(options === undefined ? {} : { options }) });
};
const NOW = { warnings: false } as const;
const vec = (v: number[] | number[][] | number): Fields => [v].flat(2) as unknown as Fields;
const XS = [1, 2, 3, 4, 5, 6, 7, 8];
const YS = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1];
const rep = (v: number, n: number): number[] => new Array<number>(n).fill(v);

add("nknots.n0", () => vec(nknotsSmspl(0)), NOW);
add("nknots.n1", () => vec(nknotsSmspl(1)), NOW);
add("nknots.n2", () => vec(nknotsSmspl(2)), NOW);
const SS = (): ReturnType<typeof smoothSpline> => smoothSpline(XS, rep(3, 8), { df: 3 });
const SL = (): ReturnType<typeof smoothSpline> => smoothSpline(XS, XS.map((v) => 2 * v + 1), { df: 4 });
// the fits are exact to rounding: R's values are rounding residue of about 1e-14 around 3, 0 or 2
const RES = { warnings: false, tol: 1e-12 } as const;
add("ssp.const_d0", () => vec(predictSmoothSpline(SS(), [0, 4.5, 9])), RES);
add("ssp.const_d1", () => vec(predictSmoothSpline(SS(), [0, 4.5, 9], { deriv: 1 })), RES);
add("ssp.const_d2", () => vec(predictSmoothSpline(SS(), [0, 4.5, 9], { deriv: 2 })), RES);
add("ssp.line_d1", () => vec(predictSmoothSpline(SL(), [0, 4.5, 9], { deriv: 1 })), RES);
add("ssp.line_d3", () => vec(predictSmoothSpline(SL(), [0, 4.5, 9], { deriv: 3 })), RES);
add("ssp.line_fit", () => vec(predictSmoothSpline(SL(), [0, 4.5, 9])), RES);
const KN = [0, 0, 0, 0, 1, 2, 3, 3, 3, 3];
add("sdesign.boundary", () => vec(splineDesign(KN, [0, 3])), NOW);
add("sdesign.ord1", () => vec(splineDesign([0, 1, 2, 3], [0, 0.5, 2.5, 3], { ord: 1 })), NOW);
add("sdesign.derivs_ge_ord", () => vec(splineDesign(KN, [0.5, 1.5], { derivs: 4 })), NOW);
add("sdesign.outside", () => vec(splineDesign(KN, [-1, 1])), NOW);
add("sdesign.outside_ok", () => vec(splineDesign(KN, [-1, 1, 4], { outerOk: true })), { warnings: false, tol: 1e-14 });
add("sdesign.repeated_inner", () => vec(splineDesign([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2], [0.5, 1, 1.5])), { warnings: false, tol: 1e-14 });
add("sdesign.too_few_knots", () => vec(splineDesign([0, 1, 2], [0.5])), NOW);
add("sdesign.all_knots_equal", () => vec(splineDesign([1, 1, 1, 1, 1, 1, 1, 1], [1])), NOW);
const basis = (b: { basis: number[][]; warnings: string[] }): Fields => ({ ...vec(b.basis), warnings: b.warnings });
add("basis.bs_const", () => basis(bs(rep(2, 5), { df: 4 })));
add("basis.ns_const", () => basis(ns(rep(2, 5), { df: 3 })));
add("basis.bs_two_values", () => basis(bs([1, 1, 1, 2, 2], { df: 3 })));
add("basis.bs_knot_at_boundary", () => basis(bs(XS, { knots: [1, 4] })), { tol: 1e-12 });
add("basis.bs_predict_outside", () => basis(predictBasis(bs(XS, { df: 4 }), [0, 4.5, 9])), { tol: 1e-12 });
add("basis.ns_predict_outside", () => basis(predictBasis(ns(XS, { df: 3 }), [0, 4.5, 9])), { tol: 1e-12 });
add("basis.bs_degree1_noknots", () => basis(bs(XS, { degree: 1 })), { tol: 1e-14 });
add("basis.ns_df1", () => basis(ns(XS, { df: 1 })), { tol: 1e-14 });
add("isp.periodic_three", () => vec(predictSpline(periodicSpline([0, 1, 2], [1, 2, 1], { period: 3 }), [0.5, 1.5, 2.5]).y), NOW);
add("isp.periodic_const", () => vec(predictSpline(periodicSpline([0, 1, 2, 3], [2, 2, 2, 2], { period: 4 }), [0.5, 3.5]).y), RES);
add("isp.backspline_line", () => vec(predictSpline(backSpline(interpSpline(XS, XS.map((v) => 2 * v))), [4, 7]).y), RES);
add("isp.knots_two", () => vec(splineKnots(interpSpline([1, 2], [3, 4]))), NOW);
add("isp.interp_dup_x", () => vec(predictSpline(interpSpline([1, 2, 2, 3], [1, 2, 3, 4]), [1.5]).y), NOW);
const lo = (f: ReturnType<typeof loess>): Fields => ({ fitted: f.fitted, enp: f.enp, s: f.s, warnings: f.warnings });
// s of an exact fit is rounding residue (R 1e-15)
add("loess.degree0", () => lo(loess(XS, YS, { degree: 0 })), { tol: 1e-10 });
add("loess.symmetric_const", () => lo(loess(XS, rep(3, 8), { family: "symmetric" })), { tol: 1e-10, skip: ["s"] });
add("loess.symmetric_line", () => lo(loess(XS, XS.map((v) => 2 * v + 1), { family: "symmetric" })), { tol: 1e-10 });
add("loess.symmetric_spike", () => lo(loess(XS, XS.map((_, i) => (i === 3 ? 9 : 3)), { family: "symmetric" })), { tol: 1e-10 });
add("loess.exact_line", () => lo(loess(XS, XS.map((v) => 2 * v + 1))), { tol: 1e-10, skip: ["s"] });
add("loess.predict_outside", () => vec(predictLoess(loess(XS, YS), [0, 4.5, 9]).fit), { warnings: false, tol: 1e-10 });
add("loess.predict_se_line", () => {
  const p = predictLoess(loess(XS, XS.map((v) => 2 * v + 1)), [2.5, 4.5], { se: true });
  return { fit: p.fit, se: p.se, df: p.df };
}, { warnings: false, tol: 1e-10, skip: ["se"] });
const sm = (s: { x: number[]; y: number[] }): Fields => ({ x: s.x, y: s.y });
add("supsmu.const_y", () => sm(supsmu(XS, rep(3, 8))), NOW);
add("supsmu.five_cv", () => sm(supsmu(XS.slice(0, 5), YS.slice(0, 5), { span: "cv" })), { warnings: false, tol: 1e-12 });
add("supsmu.line", () => sm(supsmu(XS, XS.map((v) => 2 * v + 1))), { warnings: false, tol: 1e-12 });
add("supsmu.ties_x", () => sm(supsmu([1, 1, 2, 2, 3, 3, 4, 4], YS)), { warnings: false, tol: 1e-12 });
add("supsmu.bass10_const", () => sm(supsmu(XS, rep(3, 8), { bass: 10 })), NOW);
const rmv = (r: ReturnType<typeof runmed>): Fields => ({ ...vec(r.y), warnings: r.warnings });
add("runmed.k1", () => rmv(runmed(YS, 1)));
add("runmed.equal", () => rmv(runmed(rep(3, 7), 3)));
add("runmed.constant_short", () => rmv(runmed([1, 5, 2], 5, { endrule: "constant" })));
add("runmed.keep_short", () => rmv(runmed([1, 5, 2], 5, { endrule: "keep" })));
add("runmed.two_values", () => rmv(runmed([1, 2], 3)));
add("runmed.one_value", () => rmv(runmed([4], 1)));
add("isoreg.decreasing", () => vec(isoreg(XS, [...YS].reverse()).yf), { warnings: false, tol: 1e-14 });
add("isoreg.increasing", () => vec(isoreg(XS, YS).yf), { warnings: false, tol: 1e-14 });
add("isoreg.ties_x", () => vec(isoreg([1, 1, 2, 2, 3], [3, 1, 2, 0, 4]).yf), NOW);
add("isoreg.one", () => vec(isoreg([1], [5]).yf), NOW);
add("isoreg.const", () => vec(isoreg([2, 2, 2, 2]).yf), NOW);
const X2 = Array.from({ length: 30 }, (_, i) => [Math.sin(i + 1), Math.cos(1.7 * (i + 1))]);
const pp = (f: ReturnType<typeof ppr>): Fields => ({ alpha: f.alpha, beta: f.beta, gof: f.gof, fitted: f.fitted, warnings: f.warnings });
add("ppr.const_y", () => pp(ppr(X2, rep(3, 30), { nterms: 1 })));
add("ppr.const_x", () => pp(ppr(X2.map((r) => [r[0]!, 2]), X2.map((r) => r[0]! ** 2), { nterms: 1 })), { tol: 1e-6 });
add("ppr.linear_y", () => pp(ppr(X2, X2.map((r) => r[0]! + 2 * r[1]!), { nterms: 1 })), { tol: 1e-6, skip: ["gof"] });
add("ppr.five_obs", () => pp(ppr(X2.slice(0, 5), X2.slice(0, 5).map((r) => r[0]! + r[1]!), { nterms: 1 })), { tol: 1e-6, skip: ["gof"] });

const D0902 = "loess's statistics are exact (D0902): R's default approximates one.delta and two.delta, 3% off at n = 8 (the fitted values agree)";
const D0946 = "ppr's search is rStats.js's own (D0946): both fit (the fitted values agree), the projection's scale and the direction along a constant column differ";
const known: Record<string, string> = {
  "sdesign.all_knots_equal": "knots all equal leave no interval, and the basis is not defined there: R gives the first function 1, rStats.js throws (design rule 1, the owner's decision of 2026-12-02; proposed difference)",
  "loess.degree0": D0902,
  "loess.symmetric_const": D0902,
  "loess.symmetric_line": D0902,
  "loess.symmetric_spike": D0902,
  "loess.exact_line": D0902,
  "loess.predict_se_line": D0902,
  "supsmu.ties_x": "tied x with the default span \"cv\": R's cross-validated residuals of the tweeter differ (D0909, unresolved)",
  "ppr.const_x": D0946,
  "ppr.linear_y": D0946,
  "ppr.five_obs": D0946,
};

describe("smoothing on degenerate data against R (degenerate134c-smooth)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
