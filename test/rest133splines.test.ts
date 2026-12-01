// 1.33.0: the splines package against R (experiments/rest133-splines.json, -splines2.json, -splines3.json,
// rest133-shove.json, rest133-log.md 3; Decisions 6-12).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { backSpline, bs, interpSpline, ns, periodicSpline, polySpline, predictBasis, predictSpline, splineDesign, splineKnots, splineOrder, type PolySpline, type BSpline } from "../src/models/splines.js";

const load = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const S = load("rest133-splines"), S3 = load("rest133-splines3"), SH = load("rest133-shove"), BE = load("rest133-backends");
const num = (v: unknown): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : (v as number));
const close = (a: number[], b0: unknown, tol = 1e-12, what = ""): void => {
  const b = ([b0].flat() as unknown[]).map(num);
  expect(a.length, what).toBe(b.length);
  a.forEach((v, i) => (Number.isNaN(b[i]!) ? expect(v, `${what}[${i}]`).toBeNaN() : expect(Math.abs(v - b[i]!), `${what}[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!)))));
};
const colMajor = (rows: number[][]): number[] => (rows.length === 0 ? [] : rows[0]!.flatMap((_, j) => rows.map((r) => r[j]!)));
const x = [1, 2, 2, 3, 5, 8, 9, 12, 14, 15, 17, 20];
const xo = (S.bs_pred.dim[0] === 7 ? [-3, 0, 5, 10, 20, 22, 30] : []);

describe("bs and ns", () => {
  const basisCase = (b: ReturnType<typeof bs>, e: any, what: string): void => {
    close(colMajor(b.basis), e.values, 1e-12, what);
    close(b.knots, e.attrs.knots.values, 1e-13, `${what} knots`);
    close(b.boundaryKnots, e.attrs["Boundary.knots"].values, 0, `${what} boundary`);
    expect(b.warnings, what).toEqual([e.warnings].flat());
  };
  it("bs as R", () => {
    basisCase(bs(x), S.bs_default, "default");
    basisCase(bs(x, { df: 5 }), S.bs_df5, "df5");
    basisCase(bs(x, { df: 6, intercept: true }), S.bs_df6_intercept, "intercept");
    basisCase(bs(x, { knots: [5, 12] }), S.bs_knots, "knots");
    basisCase(bs(x, { df: 4, degree: 1 }), S.bs_degree1, "degree1");
    basisCase(bs(x, { df: 5, degree: 2 }), S.bs_degree2, "degree2");
    basisCase(bs(x, { df: 8, degree: 5 }), S.bs_degree5, "degree5");
    basisCase(bs(x, { df: 7, knots: [5, 12] }), S.bs_df_and_knots, "df and knots");
    basisCase(bs(x, { df: 2 }), S.bs_df_small, "df small");
    basisCase(bs([1, 1, 1, 2, 2, 3, 9, 10], { df: 6 }), S.bs_ties_quantile, "ties");
    basisCase(bs(x, { df: 4.5 }), S.bs_df_nonint, "df 4.5");
    basisCase(bs([3, 3, 3, 3, 3, 3]), S.bs_constant, "constant");
    basisCase(bs(x.map((v) => v * 1e8), { df: 5 }), S.bs_scale_1e8, "scale");
    expect(() => bs(x, { degree: 0 })).toThrow("'degree' must be integer >= 1");
    const fit = bs(x, { df: 5 });
    const p = predictBasis(fit, [-3, 0, 5, 10, 20, 22, 30].length === S.bs_pred.dim[0] ? [-3, 0, 5, 10, 20, 22, 30] : xo);
    expect(p.basis.length).toBe(S.bs_pred.dim[0]);
  });
  it("ns as R", () => {
    basisCase(ns(x), S.ns_default, "default");
    basisCase(ns(x, { df: 2 }), S.ns_df2, "df2");
    basisCase(ns(x, { df: 4 }), S.ns_df4, "df4");
    basisCase(ns(x, { df: 5, intercept: true }), S.ns_df5_intercept, "intercept");
    basisCase(ns(x, { knots: [5, 12] }), S.ns_knots, "knots");
    basisCase(ns([1, 1, 1, 2, 2, 3, 9, 10], { df: 5 }), S.ns_ties_quantile, "ties");
    basisCase(ns(x, { df: 3.5 }), S.ns_df_nonint, "df 3.5");
    basisCase(ns(x.map((v) => v * 1e-8), { df: 4 }), S.ns_scale_1e_8, "scale");
    expect(() => ns([3, 3, 3, 3, 3])).toThrow("all interior knots match left boundary knot");
    expect(() => ns(x, { knots: [25] })).toThrow("the interior knots must lie within the boundary knots");
  });
  it("the shoving rule (designed probes)", () => {
    const cases: [string, "b" | "n", number[], number, boolean][] = [];
    for (const g of [1, 2, 5, 10, 100]) {
      cases.push([`left_gap${g}`, "b", [0, 0, 0, 0, g, g + 1, g + 2, g + 3], 5, false]);
      cases.push([`right_gap${g}`, "b", [0, 0, 0, 0, g, g + 1, g + 2, g + 3].map((v) => -v), 5, false]);
    }
    cases.push(["both", "b", [0, 0, 0, 0, 1, 2, 3, 3, 3, 3], 6, false], ["two_left", "b", [0, 0, 0, 0, 0, 0, 0, 4, 6, 9], 6, false],
      ["ns_left", "n", [0, 0, 0, 0, 2, 3, 5, 8], 3, false], ["ns_right", "n", [1, 2, 4, 7, 9, 9, 9, 9], 3, false], ["intercept", "b", [0, 0, 0, 0, 3, 4, 7, 8], 6, true]);
    for (const [k, kind, xx, df, ic] of cases) {
      const b = kind === "b" ? bs(xx, { df, intercept: ic }) : ns(xx, { df, intercept: ic });
      close(b.knots, SH[k].knots, 1e-14, k);
    }
  });
});

describe("splineDesign", () => {
  it("as R", () => {
    const kn = [1, 1.8, 3, 4, 5, 6.5, 7, 8.1, 9.2, 10];
    const r = (k: string): number[] => S[k].values;
    const seq = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4, 5, 6, 7])), r("sd_basic"));
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4, 5, 6, 7], { derivs: [0, 1, 2, 3] })), r("sd_derivs_vec"));
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4, 5, 6, 7], { derivs: [0, 1] })), r("sd_derivs_recycled"));
    close(colMajor(splineDesign(kn, seq(4, 7, 7))), r("sd_nonuniform"));
    const xx = seq(0, 11, 21);
    close(colMajor(splineDesign(kn, xx, { outerOk: true })), r("sd_outer_ok"), 1e-12, "outer");
    close(colMajor(splineDesign(kn, xx, { outerOk: true, derivs: 1 })), r("sd_outer_ok_derivs"), 1e-12, "outer d1");
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8], [2.5, 3.5, 4.5], { ord: 2 })), r("sd_ord2"));
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8], [2, 3, 8], { ord: 1, outerOk: true })), r("sd_ord1_at_knot"));
    close(colMajor(splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [5.5, 6, 7.2], { ord: 5 })), r("sd_ord5"));
    close(colMajor(splineDesign([0, 0, 0, 0, 1, 2, 3, 3, 3, 3], [0, 0.5, 1.5, 3])), r("sd_repeated_boundary"));
    close(colMajor(splineDesign([0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 3, 3], [0.5, 1, 1.5, 3])), r("sd_repeated_interior"));
    close(colMajor(splineDesign([0, 0, 0, 0, 1, 1, 1, 2, 3, 3, 3, 3], [0.5, 1, 1.5, 2.9], { derivs: 1 })), r("sd_repeated_interior_derivs"));
    expect(() => splineDesign([1, 2, 3, 4], [4])).toThrow("need at least 2*ord -1 (=7) knots");
    expect(() => splineDesign([1, 2, 3], [3])).toThrow("'ord' must be positive integer, at most the number of knots");
    expect(() => splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4], { derivs: -1 })).toThrow("'derivs' must be non-negative integers");
    expect(() => splineDesign([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [4], { derivs: 4 })).toThrow("derivs = 4 >= ord = 4");
    expect(() => splineDesign(kn, [0])).toThrow("the 'x' data must be in the range 4 to 7 unless you set 'outer.ok = TRUE'");
  });
});

describe("interpSpline, periodicSpline, polySpline, predict", () => {
  const xi = [1, 2, 4, 5, 7, 8, 10], yi = [1, 3, 2, 6, 5, 8, 9];
  const xp = [0, 1, 1.5, 3, 4, 5.5, 10, 11, 14];
  it("the natural spline in both forms", () => {
    const ip = interpSpline(xi, yi) as PolySpline;
    close(colMajor(ip.coefficients), S.ip_default.value.coefficients.values, 1e-12, "poly");
    const ib = interpSpline(xi, yi, { bSpline: true }) as BSpline;
    close(ib.knots, S.ip_bspline.value.knots.values, 0, "b knots");
    close(ib.coefficients, S.ip_bspline.value.coefficients.values, 1e-12, "b coef");
    close(colMajor(polySpline(ib).coefficients), S.ip_polyspline_of_b.value.coefficients.values, 1e-12, "polySpline");
    for (const [k, dv] of [["ip_pred", 0], ["ip_pred_deriv1", 1], ["ip_pred_deriv2", 2], ["ip_pred_deriv3", 3]] as const) close(predictSpline(ip, xp, { deriv: dv }).y, S[k].value.y, 1e-12, k);
    for (const [k, dv] of [["ipb_pred", 0], ["ipb_pred_deriv1", 1], ["ipb_pred_deriv2", 2], ["ipb_pred_deriv3", 3]] as const) close(predictSpline(ib, xp, { deriv: dv }).y, S[k].value.y, 1e-11, k);
    expect(splineKnots(ip)).toEqual(xi);
    expect(splineOrder(ip)).toBe(4);
    close(predictSpline(interpSpline(xi.map((v) => v * 1e8), yi), [3e8, 4.5e8]).y, predictSpline(ip, [3, 4.5]).y, 1e-12, "scale (R fails)");
    expect(() => interpSpline([1, 2, 3], [1, 2, 3])).toThrow("must have at least 'ord'=4 points");
    expect(() => interpSpline([1, 2, 2, 4], [1, 2, 3, 4])).toThrow("values of 'x' must be distinct");
    expect(() => interpSpline([1, 2, NaN, 4], [1, 2, 3, 4])).toThrow("missing values in object");
    expect(() => predictSpline(ip, [1], { deriv: 4 })).toThrow("'deriv' must be between 0 and 3");
  });
  it("the periodic spline", () => {
    const xs = Array.from({ length: 15 }, (_, i) => -Math.PI + ((i + 1) * 2 * Math.PI) / 15);
    const ps = periodicSpline(xs, xs.map(Math.sin), { period: 2 * Math.PI });
    close(ps.knots, S.ps_dump.value.knots.values, 1e-14, "knots");
    close(ps.coefficients, S.ps_dump.value.coefficients.values, 1e-12, "coef");
    const xq = [-3 * Math.PI, -Math.PI, -2, 0, 1, Math.PI, 5, 3 * Math.PI];
    for (const [k, dv] of [["ps_pred", 0], ["ps_pred_deriv1", 1], ["ps_pred_deriv2", 2], ["ps_pred_deriv3", 3]] as const) close(predictSpline(ps, xq, { deriv: dv }).y, S[k].value.y, 1e-12, k);
    const pp = polySpline(ps);
    close(pp.knots, S.ps_poly.value.knots.values, 1e-14, "ppoly knots");
    close(colMajor(pp.coefficients), S.ps_poly.value.coefficients.values, 1e-12, "ppoly");
    close(predictSpline(pp, xq).y, S.ps_poly_pred.value.y, 1e-12, "ppoly pred");
    const xp2 = [0.5, 1.7, 2.4, 4.1, 5.0], yp2 = [1, 2.5, 0.5, -1, 0];
    close(periodicSpline(xp2, yp2, { period: 5.5 }).coefficients, S.ps_period5.value.coefficients.values, 1e-12, "period 5.5");
    close(predictSpline(periodicSpline(xp2, yp2, { period: 5.5 }), [0, 1, 3, 5.5, 6, 11, -1]).y, S.ps_period5_pred.value.y, 1e-12, "period pred");
    close(periodicSpline(xp2, yp2, { period: 5.5, ord: 3 }).coefficients, S.ps_ord3.value.coefficients.values, 1e-12, "ord3");
    close(periodicSpline(xp2, yp2, { period: 5.5, ord: 5 }).coefficients, S.ps_ord5.value.coefficients.values, 1e-12, "ord5");
    close(periodicSpline(xp2, yp2, { period: 5.5, ord: 2 }).coefficients, S.ps_ord2.value.coefficients.values, 1e-12, "ord2");
    expect(() => periodicSpline(xp2, yp2, { period: 5.5, ord: 1 })).toThrow("'ord' must be >= 2");
    expect(() => periodicSpline([1, 2, 3, 7], [1, 2, 3, 4], { period: 5 })).toThrow("the range of 'x' values exceeds one period");
  });
  it("backSpline: R's pieces; the end rule on 12 datasets; a decreasing spline inverted correctly (Decisions 12)", () => {
    const xb = [1, 2, 3, 5, 8], yb = [1, 2.5, 3, 6, 9];
    const b = backSpline(interpSpline(xb, yb));
    close(b.knots, S.back_dump.value.knots.values, 0, "knots");
    close(colMajor(b.coefficients), S.back_dump.value.coefficients.values, 1e-12, "coef");
    close(predictSpline(b, [0, 1, 2, 3.5, 6, 9, 12]).y, S.back_pred.value.y, 1e-12, "pred");
    close(colMajor(backSpline(interpSpline(xb, yb, { bSpline: true })).coefficients), S.back_b.value.coefficients.values, 1e-12, "from b");
    for (const [k, e] of Object.entries(S3) as [string, any][]) {
      // five_dec is decreasing: R's result is garbage there (Decisions 12)
      if (k === "version" || k === "five_dec" || e.coef === undefined) continue;
      const n = e.n;
      const fwd = e.forward_c;
      const xs = fwd.slice(0, n), ys = e.coef.slice(0, n);
      const back = backSpline(interpSpline(ys, xs));
      close(colMajor(back.coefficients), e.coef, 1e-9, `S3 ${k}`);
    }
    // the end rule on 40 new designed data sets (rest133-backends.json)
    for (const [i, c] of (BE as any[]).entries()) close(colMajor(backSpline(interpSpline(c.x, c.y)).coefficients), c.coef, 1e-9, `backends ${i}`);
    // decreasing: the inverse of the inverse at the data
    const dec = backSpline(interpSpline(xb, [9, 6, 3, 2.5, 1]));
    close(predictSpline(dec, [9, 6, 3, 2.5, 1]).y, xb, 1e-12, "decreasing at the knots");
    const mid = predictSpline(dec, [4]).y[0]!;
    expect(mid > 2 && mid < 3).toBe(true);
    expect(() => backSpline(interpSpline(xb, [1, 3, 2, 6, 9]))).toThrow("spline must be monotone");
  });
});
