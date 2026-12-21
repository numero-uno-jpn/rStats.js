// The second set of edge cases of the formula calls (1.22.0): every entry point at the scales 1e±300 and with a
// common value 1e15, arithmetic in I(), predictions far outside the data, extreme weights, survival times and
// covariates at extreme scales, near factor levels and a missing response (test/fixtures/formula122edge2.json from
// oracle/formula122edge2.R; experiment 6 of experiments/formula122-log.md).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coxph, glm, glmPredict, lm, predict, survfit, survreg, survregPredict, type DataFrame } from "../src/index.js";
import {
  betareg, betaregPredict, geeglm, geePredict, multinom, multinomPredict, polr, polrPredict, rlm, rq, rqPredict, tobit,
} from "../src/entries/regression.js";
import { glmer, glmerPredict, lmer, lmerPredict } from "../src/entries/mixed.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/formula122edge2.json", import.meta.url), "utf8")) as Record<string, any>;
const e = fx.data as Record<string, any[]>;
const nd = fx.newdata as Record<string, any[]>;
const num = (v: unknown): number =>
  v === null || v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v);
const flat = (v: unknown): number[] =>
  Array.isArray(v) ? (v as unknown[]).flat(3).map(num) : v !== null && typeof v === "object" ? Object.values(v).flatMap(flat) : [num(v)];
/** The largest difference relative to max(|expected|, 1); NaN and infinities must match */
function maxRel(a: unknown, b: unknown): number {
  const x = flat(a);
  const y = flat(b);
  expect(x.length).toBe(y.length);
  let m = 0;
  x.forEach((v, i) => {
    const t = y[i]!;
    if (!Number.isFinite(t)) {
      expect(Object.is(v, t) || (Number.isNaN(v) && Number.isNaN(t)), `index ${i}: ${v} vs ${t}`).toBe(true);
      return;
    }
    m = Math.max(m, Math.abs(v - t) / Math.max(Math.abs(t), 1));
  });
  return m;
}

type Fit = (d: DataFrame) => any;
type Pred = ((f: any, n: DataFrame) => unknown) | undefined;
const coefOf = (f: any): number[] => {
  const c = f.fixef ?? f.coefficients;
  return c?.mean !== undefined ? [...c.mean, ...c.precision] : Array.isArray(c) ? c.flat() : (Object.values(c) as number[]);
};
/** Each entry point with its R tolerance at scale 1 (optimisers stop at R's own tolerances) */
const ENTRIES: [string, Fit, Pred, number][] = [
  ["k_glm", (d) => glm("cnt ~ poly(x, 2) + z", d, { family: "poisson" }), (f, n) => glmPredict(f, { newdata: n }).fit, 1e-9],
  ["k_mnom", (d) => multinom("factor(ord) ~ ns(x, df = 2) + z", d), (f, n) => multinomPredict(f, { newdata: n, type: "probs" }), 5e-3],
  ["k_ordl", (d) => polr('factor(ord, levels = c("lo", "mid", "hi")) ~ scale(x) + z', d), (f, n) => polrPredict(f, { newdata: n, type: "probs" }).values, 1e-4],
  ["k_rlmf", (d) => rlm("y ~ poly(x, 2) + z", d), undefined, 1e-4],
  ["k_rqf", (d) => rq("y ~ bs(x, df = 4) + z", d), (f, n) => rqPredict(f, n), 1e-9],
  ["k_gee", (d) => geeglm("y ~ ns(x, df = 2) + z", d, { id: "id" }), (f, n) => geePredict(f, { newdata: n }), 1e-9],
  ["k_beta", (d) => betareg("pr ~ poly(x, 2) + z", d), (f, n) => betaregPredict(f, { newdata: n }), 1e-8],
  ["k_tob", (d) => tobit("cens ~ scale(x) + z", d, { left: 4.2 }), undefined, 1e-9],
  ["k_lmix", (d) => lmer("y ~ poly(x, 2) + z + (1 | id)", d), (f, n) => lmerPredict(f, { newdata: n }).fit, 1e-7],
  ["k_gmix", (d) => glmer("yb ~ scale(x) + (1 | id)", d, { family: "binomial" }), (f, n) => glmerPredict(f, { newdata: n }).fit, 1e-5],
  ["k_cox", (d) => coxph("Surv(time, status) ~ poly(x, 2) + z + strata(sex)", d), undefined, 1e-9],
  ["k_sreg", (d) => survreg("Surv(time, status) ~ ns(x, df = 2) + z", d), (f, n) => survregPredict(f, { newdata: n, type: "response" }), 1e-9],
];
const withX = (d: Record<string, any[]>, f: (v: number) => number): DataFrame => ({ ...d, x: d.x!.map(f) }) as DataFrame;

describe("A. every entry point with calls of x: R at scale 1, the same answer at 1e±300 and 1e15 + x", () => {
  for (const [key, fit, pred, tol] of ENTRIES) {
    it(key, () => {
      const r = fx.A[`${key}_s1`].value;
      const base = fit(e as DataFrame);
      expect(maxRel(coefOf(base), r.coef), "R").toBeLessThan(tol);
      const pBase = pred?.(base, nd as DataFrame);
      if (pred !== undefined) expect(maxRel(pBase, r.pred), "R pred").toBeLessThan(tol);
      for (const s of [1e300, 1e-300]) {
        const f = fit(withX(e, (v) => v * s));
        expect(maxRel(coefOf(f), coefOf(base)), `scale ${s}`).toBeLessThan(1e-12);
        if (pred !== undefined) expect(maxRel(pred(f, withX(nd, (v) => v * s)), pBase), `pred at ${s}`).toBeLessThan(1e-12);
      }
      // 1e15 + x rounds x to the spacing of 1e15 (0.125): the answer is that of the rounded x at scale 1
      const round = (v: number): number => 1e15 + v - 1e15;
      const c = fit(withX(e, (v) => 1e15 + v));
      const c0 = fit(withX(e, round));
      expect(maxRel(coefOf(c), coefOf(c0)), "1e15").toBeLessThan(1e-12);
      if (pred !== undefined) expect(maxRel(pred(c, withX(nd, (v) => 1e15 + v)), pred(c0, withX(nd, round))), "pred at 1e15").toBeLessThan(1e-12);
    });
  }
});

describe("B. arithmetic in I()", () => {
  const d1 = { y: [1, 3, 2, 5, 4, 6], x: [1, 2, 3, 4, 5, 6] };
  const sx = (f: (v: number) => number): DataFrame => ({ ...d1, x: d1.x.map(f) });
  it("overflow is R's error; cancellation, log1p and expm1 of tiny values are exact", () => {
    expect(() => lm("y ~ I(x^2)", sx((v) => v * 1e200))).toThrow(/NA\/NaN\/Inf in 'x'/);
    expect(() => lm("y ~ exp(x)", sx((v) => v * 200))).toThrow(/NA\/NaN\/Inf in 'x'/);
    expect(maxRel(lm("y ~ I(x - 1e15)", sx((v) => 1e15 + v)).coefficients, fx.B.cancel.value)).toBeLessThan(1e-12);
    expect(maxRel(predict(lm("y ~ I(x - 1e15)", sx((v) => 1e15 + v)), { x: [1e15 + 7] }).fit, fx.B.cancel_pred.value)).toBeLessThan(1e-12);
    expect(maxRel(lm("y ~ log1p(x)", sx((v) => v * 1e-20)).coefficients, fx.B.log1p_tiny.value)).toBeLessThan(1e-12);
    expect(maxRel(lm("y ~ expm1(x)", sx((v) => v * 1e-20)).coefficients, fx.B.expm1_tiny.value)).toBeLessThan(1e-12);
  });
  it("a comparison at the boundary, NaN powers, the modulus of huge values", () => {
    const f = lm("y ~ I(x > 0.3)", { y: [1, 2, 3, 4], x: [0.1 + 0.2, 0.3, 0.2, 0.4] });
    expect(f.coefNames).toEqual(fx.B.compare_boundary.value.names);
    expect(maxRel(f.coefficients, fx.B.compare_boundary.value.coef)).toBeLessThan(1e-12);
    expect(() => lm("y ~ I(x^-1) + I((-x)^0.5)", d1)).toThrow(fx.B.pow_neg.error);
    const m = lm("y ~ I(x %% 2) + I(x %/% 2)", sx((v) => v * 1e300));
    expect(maxRel(m.coefficients, fx.B.mod.value)).toBeLessThan(1e-12);
    expect(m.warnings).toContain("probable complete loss of accuracy in modulus");
  });
});

describe("C, D. predictions far outside the data and extreme weights", () => {
  const xb = [4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25];
  const yb = [2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85];
  it("predictions at ±1e300, 1e150 and 1e-300 are R's (Inf and NaN where R's are)", () => {
    // (the fixture writes R's Inf and NaN as null; experiments/formula122-edge2.json has them: poly Inf, bs NaN, log of
    // a negative NaN)
    const nonFinite = { "y ~ poly(x, 2)": [Infinity, Infinity], "y ~ bs(x, df = 4)": [NaN, NaN, NaN], "y ~ log(x)": [28639.72918813968, NaN] } as Record<string, number[]>;
    for (const f of Object.keys(fx.C)) {
      const p = predict(lm(f, { x: xb, y: yb }), { x: [1e300, -1e300, 1e150, 1e-300] }).fit;
      const expected = (fx.C[f].value as (number | null)[]).map((v, i) => (v === null ? nonFinite[f]![i]! : v));
      expect(maxRel(p, expected), f).toBeLessThan(1e-12);
    }
  });
  it("weights of 1e300 and 1e-300", () => {
    const w = xb.map((_, i) => [1, 2, 3][i % 3]!);
    for (const [k, s] of [["w1e300", 1e300], ["w1e_300", 1e-300]] as const) {
      const f = lm("y ~ poly(x, 2)", { x: xb, y: yb }, { weights: w.map((v) => v * s) });
      expect(maxRel(f.coefficients, fx.D[k].value.coef), k).toBeLessThan(1e-12);
      expect(maxRel(predict(f, { x: [5, 30] }).fit, fx.D[k].value.pred), k).toBeLessThan(1e-12);
    }
    expect(maxRel(glm("y ~ ns(x, df = 2)", { x: xb, y: yb }, { weights: w.map((v) => v * 1e300) }).coefficients, fx.D.glm_w1e300.value)).toBeLessThan(1e-12);
  });
});

describe("E, F, G. survival at extreme scales, near factor levels, a missing response", () => {
  it("times at 1, 1e300 and 1e-300 (as R: times near 1e-300 are merged by timefix's absolute tolerance)", () => {
    for (const [k, s] of [["1", 1], ["1e+300", 1e300], ["1e-300", 1e-300]] as const) {
      const d = { ...e, time: e.time!.map((t: number) => t * s) } as DataFrame;
      expect(maxRel(coxph("Surv(time, status) ~ poly(x, 2) + strata(sex)", d).coefficients, fx.E[`coxph_time_${k}`].value), k).toBeLessThan(1e-12);
      const sr = survreg("Surv(time, status) ~ log(x) + z", d);
      expect(maxRel([...sr.coefficients, ...sr.scale], fx.E[`survreg_time_${k}`].value), k).toBeLessThan(1e-9);
      expect(maxRel(survfit("Surv(time, status) ~ sex", d).surv, fx.E[`survfit_time_${k}`].value), k).toBeLessThan(1e-12);
    }
  });
  it("covariates at 1e300 in coxph and survreg (R fails): the answer at scale 1", () => {
    const d = withX(e, (v) => v * 1e300);
    expect(maxRel(coxph("Surv(time, status) ~ poly(x, 2) + z", d).coefficients, coxph("Surv(time, status) ~ poly(x, 2) + z", e as DataFrame).coefficients)).toBeLessThan(1e-12);
    expect(maxRel(survreg("Surv(time, status) ~ poly(x, 2) + z", d).coefficients, survreg("Surv(time, status) ~ poly(x, 2) + z", e as DataFrame).coefficients)).toBeLessThan(1e-12);
    expect(fx.E.coxph_poly_1e300.error).toBeDefined();
  });
  it("survfit groups 1e15 and 1e15 + 1 are one level, as R's factor", () => {
    const f = survfit("Surv(time, status) ~ g", { time: [5, 3, 8, 1, 9, 4], status: [1, 1, 0, 1, 0, 1], g: [1e15, 1e15 + 1, 1e15, 1e15 + 1, 2, 2] });
    expect([...new Set(f.strata)]).toEqual(fx.E.survfit_near_groups.value.strata);
    expect(maxRel(f.surv, fx.E.survfit_near_groups.value.surv)).toBeLessThan(1e-12);
  });
  it("a missing time: the calls learn from every row, as R", () => {
    const de = { ...e, time: e.time!.map((t: number, i: number) => (i === 1 || i === 4 ? null : t)) } as DataFrame;
    expect(maxRel(coxph("Surv(time, status) ~ poly(x, 2) + z", de).coefficients, fx.E.coxph_na_time.value)).toBeLessThan(1e-12);
  });
  it("factor() of near numbers: 0.1 + 0.2 and 0.3, -0 and 0, 1e15 and 1e15 + 1 are one level each", () => {
    const f = lm("y ~ factor(v)", { y: [1, 2, 3, 4, 5, 6], v: [0.1 + 0.2, 0.3, -0, 0, 1e15, 1e15 + 1] });
    expect(f.coefNames).toEqual(fx.F.near.value.names);
    expect(maxRel(f.coefficients, fx.F.near.value.coef)).toBeLessThan(1e-12);
  });
  it("a missing response: the calls learn from every row", () => {
    const na = (col: any[]): any[] => col.map((v, i) => (i === 0 || i === 6 ? null : v));
    const dm = { ...e, y: na(e.y!), cnt: na(e.cnt!), ord: na(e.ord!) } as DataFrame;
    expect(maxRel(glm("cnt ~ poly(x, 2) + z", dm, { family: "poisson" }).coefficients, fx.G.glm.value)).toBeLessThan(1e-9);
    // (multinom: nnet's optimiser stops early (relative change 1e-8 of the deviance), so its coefficients are a few 1e-4 from
    // the optimum)
    expect(maxRel(multinom("factor(ord) ~ ns(x, df = 2) + z", dm).coefficients, fx.G.multinom.value)).toBeLessThan(5e-3);
    expect(maxRel(Object.values(rq("y ~ bs(x, df = 4) + z", dm).coefficients), fx.G.rq.value)).toBeLessThan(1e-9);
    expect(maxRel(lmer("y ~ poly(x, 2) + z + (1 | id)", dm).fixef, fx.G.lmer.value)).toBeLessThan(1e-7);
  });
});
