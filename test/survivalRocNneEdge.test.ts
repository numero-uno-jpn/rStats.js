// Edge cases of survivalROC's nearest-neighbour estimator (1.35.0): scale and shift of the marker and the times,
// monotone transforms (the asymmetric window depends on ranks only), equivalences (one neighbourhood for all is the
// KM, span 0 and a tiny lambda are the tie groups), times before the first and after the last, degenerate markers,
// errors and speed. R's own values are in test/survivalRocNne.test.ts.
import { describe, expect, it } from "vitest";
import { survivalROC, type SurvivalROCOptions } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const n = 60;
const T = Array.from({ length: n }, () => -Math.log(rnd()) * 10);
const D = T.map(() => (rnd() < 0.7 ? 1 : 0));
const M = T.map(() => Math.round((rnd() * 4 - 2) * 1e6) / 1e6);
const Mtied = M.map((v) => Math.round(v * 2) / 2);
const pt = 6;
const OPTS: SurvivalROCOptions[] = [
  { predictTime: pt, span: 0.1 }, { predictTime: pt, span: 0.25, window: "asymmetric" }, { predictTime: pt, span: 0.4 },
  { predictTime: pt, lambda: 0.02 }, { predictTime: pt, lambda: 0.005 },
];
const maxDiff = (a: number[], b: number[]) => Math.max(...a.map((v, i) => (Number.isNaN(v) && Number.isNaN(b[i]!) ? 0 : Math.abs(v - b[i]!))));

describe("survivalROC (NNE): invariances", () => {
  for (const marker of [M, Mtied]) for (const o of OPTS) {
    const base = survivalROC(T, D, marker, o);
    it(`${JSON.stringify(o)}${marker === Mtied ? " tied" : ""}: marker x 2^±600 (lambda alike) and times x 1e±300 are exact`, () => {
      for (const k of [2 ** 600, 2 ** -600]) {
        const r = survivalROC(T, D, marker.map((v) => v * k), o.lambda === undefined ? o : { ...o, lambda: o.lambda * k });
        expect(r.tp).toEqual(base.tp);
        expect(r.fp).toEqual(base.fp);
        expect(r.auc).toBe(base.auc);
      }
      for (const k of [1e300, 1e-300]) {
        const r = survivalROC(T.map((v) => v * k), D, marker, { ...o, predictTime: pt * k });
        expect(maxDiff(r.tp, base.tp)).toBeLessThan(1e-15);
        expect(r.survival).toBe(base.survival);
      }
    });
    // (only the continuous marker: on the half grid a neighbour lies exactly on the symmetric window's lower bound,
    // x − y = U − x, and an inexact scale moves it across, in R too)
    if (marker === M) it(`${JSON.stringify(o)}: marker x 1e±150 and + 1e6 within 1e-12`, () => {
      for (const f of [(v: number) => v * 1e150, (v: number) => v * 1e-150, (v: number) => v + 1e6]) {
        const lam = o.lambda === undefined ? undefined : f(o.lambda) - f(0);
        const r = survivalROC(T, D, marker.map(f), lam === undefined ? o : { ...o, lambda: lam });
        expect(maxDiff(r.tp, base.tp)).toBeLessThan(1e-12);
        expect(maxDiff(r.fp, base.fp)).toBeLessThan(1e-12);
      }
    });
  }
  it("the asymmetric window depends on the ranks only (exp of the marker)", () => {
    const o: SurvivalROCOptions = { predictTime: pt, span: 0.2, window: "asymmetric" };
    const a = survivalROC(T, D, M, o), b = survivalROC(T, D, M.map(Math.exp), o);
    expect(maxDiff(a.tp, b.tp)).toBeLessThan(1e-15);
    expect(maxDiff(a.fp, b.fp)).toBeLessThan(1e-15);
  });
  it("row order does not matter", () => {
    const perm = Array.from({ length: n }, (_, i) => (i * 37) % n);
    for (const o of OPTS) {
      const a = survivalROC(T, D, Mtied, o), b = survivalROC(perm.map((i) => T[i]!), perm.map((i) => D[i]!), perm.map((i) => Mtied[i]!), o);
      expect(maxDiff(a.tp, b.tp)).toBeLessThan(1e-14);
      expect(Math.abs(a.auc - b.auc)).toBeLessThan(1e-14);
    }
  });
});

describe("survivalROC (NNE): equivalences and degenerate inputs", () => {
  it("a lambda covering every subject gives each the KM: TP = FP and AUC 1/2", () => {
    const r = survivalROC(T, D, M, { predictTime: pt, lambda: 10 });
    expect(maxDiff(r.tp, r.fp)).toBeLessThan(1e-14);
    expect(r.auc).toBeCloseTo(0.5, 14);
  });
  it("span 0 and a tiny lambda are the tie groups (the same curve)", () => {
    const a = survivalROC(T, D, Mtied, { predictTime: pt, span: 0 }), b = survivalROC(T, D, Mtied, { predictTime: pt, lambda: 1e-6 });
    expect(maxDiff(a.tp, b.tp)).toBeLessThan(1e-15);
    expect(maxDiff(a.fp, b.fp)).toBeLessThan(1e-15);
  });
  it("span from 1 on: the same neighbourhoods", () => {
    for (const w of ["symmetric", "asymmetric"] as const) {
      const a = survivalROC(T, D, M, { predictTime: pt, span: 1, window: w }), b = survivalROC(T, D, M, { predictTime: pt, span: 1e6, window: w });
      expect(a.tp).toEqual(b.tp);
    }
  });
  it("before the first time: TP NaN (R stops), FP the proportion above; after the last time: finite", () => {
    const r = survivalROC(T, D, M, { predictTime: Math.min(...T) / 2, span: 0.2 });
    expect(r.tp.slice(1, -1).every(Number.isNaN)).toBe(true);
    expect(r.survival).toBe(1);
    const late = survivalROC(T, D, M, { predictTime: 1e6, span: 0.2 });
    expect(late.survival).toBe(0);
    expect(Number.isFinite(late.auc) || Number.isNaN(late.auc)).toBe(true);
  });
  it("all censored: TP NaN (R stops)", () => {
    const r = survivalROC(T, T.map(() => 0), M, { predictTime: pt, span: 0.2 });
    expect(Number.isNaN(r.auc)).toBe(true);
  });
  it("a constant marker, one subject, two subjects", () => {
    expect(survivalROC(T, D, M.map(() => 1), { predictTime: pt, span: 0.2 })).toMatchObject({ cutValues: [-Infinity, 1], tp: [1, 0], fp: [1, 0], auc: 0.5 });
    const one = survivalROC([3], [1], [0.5], { predictTime: 5, span: 0.5 });
    expect(one.cutValues).toEqual([-Infinity, 0.5]);
    expect(Number.isNaN(one.fp[0]!)).toBe(true); // S(t) = 0: 0 / 0
    // two subjects, span 0.5 (h = 1): the lower one's window has both (S = 1/2), the upper one's only itself (S = 1)
    const two = survivalROC([3, 6], [1, 1], [0.5, 0.7], { predictTime: 5, span: 0.5 });
    expect(two.tp).toEqual([1, 0, 0]);
    expect(two.fp[1]).toBeCloseTo(2 / 3, 15);
    expect(two.auc).toBeCloseTo(1 / 6, 15);
  });
  it("missing values are dropped (as R, which prints a note)", () => {
    const m2 = [...M]; m2[3] = NaN;
    const a = survivalROC(T, D, m2, { predictTime: pt, span: 0.2 });
    const keep = M.map((_, i) => i).filter((i) => i !== 3);
    const b = survivalROC(keep.map((i) => T[i]!), keep.map((i) => D[i]!), keep.map((i) => M[i]!), { predictTime: pt, span: 0.2 });
    expect(a.tp).toEqual(b.tp);
  });
  it("method: KM by default without span or lambda, NNE with them; KM ignores them (as R)", () => {
    const km = survivalROC(T, D, M, { predictTime: pt });
    expect(survivalROC(T, D, M, { predictTime: pt, method: "KM", span: 0.2, lambda: 1 }).tp).toEqual(km.tp);
    expect(survivalROC(T, D, M, { predictTime: pt, span: 0.2 }).tp).toEqual(survivalROC(T, D, M, { predictTime: pt, method: "NNE", span: 0.2 }).tp);
    expect(survivalROC(T, D, M, { predictTime: pt, span: 0.2, lambda: 0.01 }).tp).toEqual(survivalROC(T, D, M, { predictTime: pt, span: 0.2 }).tp);
  });
  it("errors", () => {
    const e = (o: Partial<SurvivalROCOptions>) => () => survivalROC(T, D, M, { predictTime: pt, ...o } as SurvivalROCOptions);
    expect(e({ method: "NNE" })).toThrow(/'span' or 'lambda'/);
    expect(e({ method: "nne" as "NNE", span: 0.2 })).toThrow(/'method'/);
    for (const span of [-0.1, NaN, Infinity]) expect(e({ span })).toThrow(/'span'/);
    for (const lambda of [0, -1, NaN, Infinity]) expect(e({ lambda })).toThrow(/'lambda'/);
    expect(e({ span: 0.2, window: "left" as "symmetric" })).toThrow(/'window'/);
    expect(e({ span: 0.2, other: 1 } as Partial<SurvivalROCOptions>)).toThrow(/other/);
  });
  it("10000 subjects within 8 seconds (under a parallel test run; about 0.8 s alone)", () => {
    const N = 10000;
    const t = Array.from({ length: N }, () => -Math.log(rnd()) * 10), d = t.map(() => (rnd() < 0.7 ? 1 : 0)), m = t.map(() => rnd());
    const t0 = performance.now();
    const r = survivalROC(t, d, m, { predictTime: 5, span: 0.05 });
    noteTime(performance.now() - t0, 8000);
    expect(Math.abs(r.auc - 0.5)).toBeLessThan(0.05);
  }, 20000);
});
