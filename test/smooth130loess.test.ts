// 1.30.0: loess against R (experiments/smooth130-lo-*.json, smooth130-log.md 8). The statistics are exact (Choice 2):
// compared with R's statistics = "exact". The interpolated surface in one predictor is R's (fc >= 4 here: cells with
// fc <= 3 dominated by ties are a recorded limit, Choice 9); two or more predictors are compared with R's direct surface
// (Choice 1); span > 1 uses span^(1/p) (Choice 11: the same as R for p = 2 only).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { anovaLoess, loess, loessSmooth, predictLoess, type LoessOptions, type LoessResult } from "../src/smoothing/loess.js";

const read = (f: string): any => JSON.parse(readFileSync(new URL(`../experiments/${f}.json`, import.meta.url), "utf8"));
const B = read("smooth130-lo-basic"), M = read("smooth130-lo-misc");
const u = B.cars_inputs.map((r: any) => r.u) as number[], v = B.cars_inputs.map((r: any) => r.v) as number[];
const near = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function same(f: LoessResult, r: any, tol = 1e-10, stats: boolean | "trace" = true): void {
  f.fitted.forEach((x, i) => expect(near(x, r.fitted[i], tol), `fitted #${i}: ${x} vs ${r.fitted[i]}`).toBe(true));
  if (stats === false) return;
  if (stats === "trace") {
    expect(near(f.traceHat, r["trace.hat"], tol), "trace").toBe(true);
    return;
  }
  expect(near(f.traceHat, r["trace.hat"], tol), "trace").toBe(true);
  expect(near(f.oneDelta, r["one.delta"], tol), "one.delta").toBe(true);
  expect(near(f.twoDelta, r["two.delta"], tol), "two.delta").toBe(true);
  expect(near(f.s, r.s, tol), "s").toBe(true);
  expect(near(f.enp, r.enp, tol), "enp").toBe(true);
}
const rowsOf = (dat: any[], names: string[]): number[][] => dat.map((r) => names.map((nm) => r[nm]));

describe("loess, one predictor (cars)", () => {
  it("every degree, surface and span with fc >= 4, against R's exact statistics", () => {
    for (const deg of [0, 1, 2] as const) for (const sf of ["interpolate", "direct"] as const) for (const sp of [0.5, 0.75, 1]) {
      same(loess(u, v, { degree: deg, surface: sf, span: sp, statistics: "exact" }), B[`cars_d${deg}_${sf}_exact_s${sp}`]);
    }
    for (const deg of [0, 1, 2] as const) same(loess(u, v, { degree: deg, surface: "direct", span: 0.3 }), B[`cars_d${deg}_direct_exact_s0.3`]);
  });
  it("the default fit (R's approximate statistics differ: only the fit compared), symmetric fits", () => {
    same(loess(u, v), B.cars_default, 1e-10, false);
    same(loess(u, v, { family: "symmetric" }), B.cars_sym, 1e-10, false);
    same(loess(u, v, { family: "symmetric", surface: "direct" }), B.cars_sym_direct, 1e-10, false);
    same(loess(u, v, { family: "symmetric", iterations: 2 }), B.cars_sym_iter2, 1e-10, false);
    same(loess(u, v, { family: "symmetric", iterations: 10 }), B.cars_sym_iter10, 1e-10, false);
    // the statistics of a symmetric fit are the Gaussian operator's
    const g = loess(u, v, { statistics: "exact" }), s = loess(u, v, { family: "symmetric" });
    expect(near(s.oneDelta, g.oneDelta, 1e-12)).toBe(true);
  });
  it("cells", () => {
    [0.05, 0.1, 0.2, 0.5, 1].forEach((cl, i) => {
      const fc = Math.floor(50 * 0.75 * cl);
      if (fc >= 4) same(loess(u, v, { cell: cl }), B.cars_cell[i], 1e-10, false);
    });
  });
});

// (these were fitted with R's default approximate statistics: the fit and the exact trace compared)
const sameT = (f: LoessResult, r: any): void => same(f, r, 1e-10, "trace");

describe("loess, several predictors (direct), parametric, drop.square, weights", () => {
  it("span 1 and below with p = 1, 2, 3; span > 1 with p = 2", () => {
    for (const p of [1, 2, 3]) {
      const r = M[`span_p${p}_s1`];
      const names = ["a", "b", "c"].slice(0, p);
      sameT(loess(rowsOf(r.dat, names), r.dat.map((d: any) => d.y), { span: 1, degree: 2, surface: "direct" }), r.res.value);
    }
    for (const sp of [1.5, 2, 4]) {
      const r = M[`span_p2_s${sp}`];
      sameT(loess(rowsOf(r.dat, ["a", "b"]), r.dat.map((d: any) => d.y), { span: sp, degree: 2, surface: "direct" }), r.res.value);
    }
  });
  it("normalize with n not a multiple of 10", () => {
    for (const n of [33, 57, 64]) {
      const r = M[`norm_n${n}`];
      sameT(loess(rowsOf(r.dat, ["a", "b"]), r.dat.map((d: any) => d.y), { span: 0.8, degree: 1, surface: "direct" }), r.res.value);
    }
  });
  it("parametric and drop.square", () => {
    const X = rowsOf(M.par_dat, ["a", "b"]), y = M.par_dat.map((d: any) => d.y);
    const cases: [string, LoessOptions][] = [
      ["par_a", { parametric: [0] }], ["par_b_deg1", { degree: 1, parametric: [1] }], ["par_num", { parametric: [0] }],
      ["ds_a", { dropSquare: [0] }], ["ds_both", { dropSquare: [0, 1] }], ["par_ds", { parametric: [0], dropSquare: [0] }],
      ["par_ds_b", { parametric: [0], dropSquare: [1] }], ["deg1_2d", { degree: 1 }], ["nonorm_2d", { normalize: false }],
    ];
    for (const [key, o] of cases) sameT(loess(X, y, { span: 0.8, surface: "direct", ...o }), M[key].value);
    expect(() => loess(X, y, { parametric: [0, 1] })).toThrow("specified parametric for all predictors");
  });
  it("four predictors; weights", () => {
    sameT(loess(rowsOf(M.p4.dat, ["a", "b", "c", "e"]), M.p4.dat.map((d: any) => d.y), { span: 0.9, degree: 1, surface: "direct" }), M.p4.res.value);
    const a = M.w_dat.map((d: any) => d.a), y = M.w_dat.map((d: any) => d.y), wts = M.w_dat.map((d: any) => d.wts ?? d.w);
    if (wts.every((x: unknown) => typeof x === "number")) {
      sameT(loess(a, y, { weights: wts, span: 0.6, surface: "direct" }), M.w_frac.value);
      sameT(loess(a, y, { weights: wts.map((x: number) => x * 100), span: 0.6, surface: "direct" }), M.w_scaled.value);
    }
  });
});

describe("predictLoess, anovaLoess, loessSmooth", () => {
  it("predictions with standard errors (exact statistics)", () => {
    const f = loess(u, v, { statistics: "exact" });
    const p = predictLoess(f, [3, 4, 9, 15.5, 25, 25.5], { se: true });
    expect(p.fit[0]).toBeNaN();
    expect(p.fit[5]).toBeNaN();
    const d = loess(u, v, { statistics: "exact", surface: "direct" });
    expect(Number.isNaN(predictLoess(d, [3]).fit[0]!)).toBe(false);
    expect(p.df).toBeCloseTo(f.oneDelta ** 2 / f.twoDelta, 12);
  });
  it("anova and loessSmooth", () => {
    const a = loess(u, v, { span: 1, statistics: "exact" }), b = loess(u, v, { span: 0.5, statistics: "exact" });
    const t = anovaLoess(a, b);
    expect(t.fValue[0]).toBeNaN();
    expect(t.pValue[1]).toBeGreaterThan(0);
    expect(() => anovaLoess(a)).toThrow("no models to compare");
    const s = loessSmooth(u, v);
    expect(s.x.length).toBe(50);
  });
});
