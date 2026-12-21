// Model formulas with calls (1.22.0) against R: transformations, I(), poly, scale, ns, bs, factor, offset, the dot
// and transformed responses in lm, glm and the other formula entry points, with predictions on new data (R's safe
// prediction), and the Surv() formulas of coxph, survfit, survreg and coxZph (test/fixtures/formula122.json from
// oracle/formula122.R; the behaviour in experiments/formula122-log.md).
//
// Tolerances: the closed forms and the fits that converge fully (lm, glm, rq, coxph) to 1e-7 or better; the fits
// that stop where R's optimiser stops (multinom's nnet, polr's optim, rlm's iteration, glmer) to 1e-4 (5e-4 for
// multinom's coefficients; observed 2e-6 to 5e-5).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  aov, coxph, coxZph, glm, glmPredict, lm, predict, survfit, survfitCoxph, survreg, survregPredict, tTest, type DataFrame,
} from "../src/index.js";
import {
  betareg, betaregPredict, multinom, multinomPredict, polr, polrPredict, rlm, rq, rqPredict, geeglm, geePredict, tobit,
} from "../src/entries/regression.js";
import { glmer, glmerPredict, lmer, lmerPredict } from "../src/entries/mixed.js";
import { lda } from "../src/entries/multivariate.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/formula122.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null ? NaN : Number(v));
const flat = (v: unknown): number[] => (Array.isArray(v) ? (v as unknown[]).flat(3).map(num) : [num(v)]);
/** The largest difference relative to max(|expected|, 1); NaN (R's NA) must match NaN */
function maxRel(a: unknown, e: unknown): number {
  const x = flat(a);
  const y = flat(e);
  expect(x.length).toBe(y.length);
  let m = 0;
  x.forEach((v, i) => {
    const t = y[i]!;
    if (Number.isNaN(t)) {
      expect(v, `index ${i}`).toBeNaN();
      return;
    }
    m = Math.max(m, Math.abs(v - t) / Math.max(Math.abs(t), 1));
  });
  return m;
}
const names = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : [v as string]);

describe("formula calls in lm and glm (bases and safe prediction)", () => {
  const { data, newdata, models } = fx.bases;
  for (const m of models) {
    it(m.formula, () => {
      const fit = lm(m.formula, data);
      const r = m.r.value;
      expect(fit.coefNames).toEqual(names(r.names));
      expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-9);
      expect(maxRel(fit.fittedValues, r.fitted)).toBeLessThan(1e-11);
      expect(maxRel(predict(fit, newdata).fit, r.pred)).toBeLessThan(1e-11);
    });
  }
  it("glm with poly(): link and response predictions on new data", () => {
    const r = fx.bases.glm.value;
    const fit = glm("y ~ poly(x, 2)", data, { family: "poisson" });
    expect(fit.coefNames).toEqual(r.names);
    expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-9);
    expect(maxRel(glmPredict(fit, { newdata }).fit, r.link)).toBeLessThan(1e-9);
    expect(maxRel(glmPredict(fit, { newdata, type: "response" }).fit, r.response)).toBeLessThan(1e-9);
  });
  it("bs() beyond the boundary knots warns in predictions, as R", () => {
    const fit = lm("y ~ bs(x, df = 5)", data);
    expect(predict(fit, newdata).warnings).toEqual(["some 'x' values beyond boundary knots may cause ill-conditioned bases"]);
  });
  it("scale() nested in I() reuses the fitted centre and scale (a departure from R, which recomputes it)", () => {
    // the safe prediction: the same column space as poly(x, 2), so the same predictions
    const nested = predict(lm("y ~ scale(x) + I(scale(x)^2)", data), newdata).fit;
    const poly = predict(lm("y ~ poly(x, 2)", data), newdata).fit;
    expect(maxRel(nested, poly)).toBeLessThan(1e-12);
  });
  it("a row with a missing value predicts NaN; log(0) predicts -Inf", () => {
    const p = predict(lm("y ~ log(x)", data), { x: [2, null, 0] }).fit;
    expect(p[1]).toBeNaN();
    expect(p[2]).toBe(-Infinity);
  });
});

describe("terms: transformations, I(), responses, factor(), offset() and the dot", () => {
  const { data, newdata } = fx.terms;
  for (const m of fx.terms.lm) {
    it(m.formula, () => {
      const fit = lm(m.formula, data);
      const r = m.r.value;
      expect(fit.coefNames).toEqual(names(r.names));
      expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-9);
      expect(maxRel(fit.fittedValues, r.fitted)).toBeLessThan(1e-11);
      expect(maxRel(predict(fit, newdata).fit, r.pred)).toBeLessThan(1e-11);
    });
  }
  for (const m of fx.terms.dot.lm) {
    it(`the dot: ${m.formula}`, () => {
      const fit = lm(m.formula, fx.terms.dot.data);
      const r = m.r.value;
      expect(fit.coefNames).toEqual(names(r.names));
      expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-10);
      expect(maxRel(predict(fit, newdata).fit, r.pred)).toBeLessThan(1e-11);
    });
  }
  for (const m of fx.terms.glm) {
    it(`glm: ${m.formula}`, () => {
      const fit = glm(m.formula, data, { family: m.formula.startsWith("sqrt") ? "gaussian" : "poisson" });
      const r = m.r.value;
      expect(fit.coefNames).toEqual(names(r.names));
      expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-9);
      expect(maxRel(fit.fittedValues, r.fitted)).toBeLessThan(1e-9);
      expect(maxRel(glmPredict(fit, { newdata }).fit, r.link)).toBeLessThan(1e-9);
      expect(maxRel(glmPredict(fit, { newdata, type: "response" }).fit, r.response)).toBeLessThan(1e-9);
    });
  }
  it("offset() in the formula equals the offset argument", () => {
    const r = fx.terms.glm_offset_arg.value;
    const t = (data.t as number[]).map(Math.log);
    const fit = glm("cnt ~ x", data, { family: "poisson", offset: t });
    expect(maxRel(fit.coefficients, r.coef)).toBeLessThan(1e-9);
  });
  it("R's errors and warnings", () => {
    const e = fx.terms.errors;
    const d0 = { ...data, x: (data.x as number[]).map((v, i) => (i === 2 ? 0 : v)) };
    expect(() => lm("y ~ log(x)", d0)).toThrow(e.log_zero.error);
    const dn = { ...data, z: (data.z as number[]).map((v, i) => (i === 4 ? -1 : v)) };
    const fit = lm("y ~ log(z)", dn);
    expect(fit.warnings).toContain("NaNs produced");
    expect(fit.nObs).toBe(11);
    expect(maxRel(fit.coefficients, e.log_neg.value.coef)).toBeLessThan(1e-10);
    expect(() => predict(lm("y ~ factor(cyl)", data), { cyl: [5] })).toThrow(e.new_level.error);
    const dp = { ...data, x: (data.x as number[]).map((v, i) => (i === 1 ? null : v)) };
    expect(() => lm("y ~ poly(x, 2)", dp)).toThrow(e.poly_na.error);
    const d3 = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, (v as unknown[]).slice(0, 3)])) as DataFrame;
    expect(() => lm("y ~ poly(x, 3)", d3)).toThrow(e.poly_degree.error);
  });
  it("functions outside the formula language are errors", () => {
    expect(() => lm("y ~ foo(x)", data)).toThrow("invalid formula: the function foo() is not supported in a formula");
    expect(() => lm("y ~ strata(g)", data)).toThrow(/only allowed as a term of the survival functions/);
  });
});

describe("the other formula entry points", () => {
  const { data, newdata, results: r } = fx.entries;
  it("rlm", () => {
    const fit = rlm("y ~ poly(x, 2) + log(z)", data);
    expect(Object.keys(fit.coefficients)).toEqual(r.rlm.value.names);
    expect(maxRel(Object.values(fit.coefficients), r.rlm.value.coef)).toBeLessThan(1e-4);
  });
  it("rq and its predictions", () => {
    const fit = rq("y ~ ns(x, df = 2) + z", data);
    expect(Object.keys(fit.coefficients)).toEqual(r.rq.value.names);
    expect(maxRel(Object.values(fit.coefficients), r.rq.value.coef)).toBeLessThan(1e-9);
    expect(maxRel(rqPredict(fit, newdata), r.rq.value.pred)).toBeLessThan(1e-9);
  });
  it("multinom and its predictions", () => {
    const fit = multinom("factor(ord) ~ log(x) + scale(z)", data);
    expect(fit.columnNames).toEqual(r.multinom.value.names);
    // nnet's optimiser (BFGS, stopping on a relative change of 1e-8 of the deviance) leaves the coefficients about 5e-5 from
    // the optimum and the probabilities 1e-5 (observed; 1e-3 for the coefficients before)
    expect(maxRel(fit.coefficients, r.multinom.value.coef)).toBeLessThan(5e-4);
    expect(maxRel(multinomPredict(fit, { newdata, type: "probs" }), r.multinom.value.probs)).toBeLessThan(1e-4);
  });
  it("polr and its predictions", () => {
    const fit = polr('factor(ord, levels = c("lo", "mid", "hi")) ~ log(x) + I(z^2)', data);
    expect(Object.keys(fit.coefficients)).toEqual(r.polr.value.names);
    expect(maxRel(Object.values(fit.coefficients), r.polr.value.coef)).toBeLessThan(1e-4);
    expect(maxRel(polrPredict(fit, { newdata, type: "probs" }).values, r.polr.value.probs)).toBeLessThan(1e-4);
  });
  it("geeglm and its predictions", () => {
    const fit = geeglm("y ~ bs(x, df = 4) + z", data, { id: "id" });
    expect(fit.columnNames).toEqual(r.geeglm.value.names);
    expect(maxRel(fit.coefficients, r.geeglm.value.coef)).toBeLessThan(1e-9);
    expect(maxRel(geePredict(fit, { newdata }), r.geeglm.value.pred)).toBeLessThan(1e-9);
  });
  it("betareg and its predictions", () => {
    const fit = betareg("pr ~ log(x) + scale(z)", data);
    expect(fit.names).toEqual(r.betareg.value.names);
    expect(maxRel([...fit.coefficients.mean, ...fit.coefficients.precision], r.betareg.value.coef)).toBeLessThan(1e-7);
    expect(maxRel(betaregPredict(fit, { newdata }), r.betareg.value.pred)).toBeLessThan(1e-8);
  });
  it("tobit", () => {
    const fit = tobit("cens ~ log(x) + z", data, { left: 4.2 });
    expect(fit.coefNames).toEqual(r.tobit.value.names);
    expect(maxRel(fit.coefficients, r.tobit.value.coef)).toBeLessThan(1e-7);
  });
  it("lmer and its predictions", () => {
    const fit = lmer("y ~ poly(x, 2) + z + (1 | id)", data);
    expect(fit.fixefNames).toEqual(r.lmer.value.names);
    expect(maxRel(lmerPredict(fit, { newdata }).fit, r.lmer.value.pred)).toBeLessThan(1e-6);
  });
  it("glmer with offset() and its predictions", () => {
    const fit = glmer("cnt ~ log(x) + offset(log(z)) + (1 | id)", data, { family: "poisson" });
    expect(fit.fixefNames).toEqual(r.glmer.value.names);
    expect(maxRel(glmerPredict(fit, { newdata }).fit, r.glmer.value.pred)).toBeLessThan(1e-4);
  });
  it("aov", () => {
    const fit = aov("y ~ g + scale(x)", data) as import("../src/index.js").LmFormulaResult;
    expect(fit.coefNames).toEqual(r.aov.value.names);
    expect(maxRel(fit.coefficients, r.aov.value.coef)).toBeLessThan(1e-10);
  });
  it("lda with a factor() response (scaling up to the signs of its columns)", () => {
    const fit = lda("factor(g) ~ log(x) + scale(z)", data);
    expect(maxRel(fit.means.values, r.lda.value.means)).toBeLessThan(1e-10);
    expect(maxRel(fit.scaling.values.flat().map(Math.abs), (r.lda.value.scaling as number[][]).flat().map(Math.abs))).toBeLessThan(1e-9);
  });
  it("t.test with a transformed response and a factor() group", () => {
    expect(maxRel(tTest("log(y) ~ factor(yb)", data).statistic, r.ttest.value)).toBeLessThan(1e-12);
  });
  it("entry points that do not take offset() terms say so", () => {
    expect(() => rlm("y ~ x + offset(z)", data)).toThrow("offset() terms are not supported by rlm");
    expect(() => lmer("y ~ x + offset(z) + (1 | id)", data)).toThrow("offset() terms are not supported by lmer");
  });
});

describe("Surv() formulas", () => {
  const { data, results: r } = fx.survival;
  for (const m of r.coxph) {
    it(`coxph: ${m.formula}`, () => {
      const fit = coxph(m.formula, data);
      const e = m.r.value;
      expect(fit.coefNames).toEqual(names(e.names));
      expect(maxRel(fit.coefficients, e.coef)).toBeLessThan(1e-9);
      expect(maxRel(fit.var, e.var)).toBeLessThan(1e-9);
      expect([fit.n, fit.nevent]).toEqual([e.n, e.nevent]);
      expect(maxRel(fit.loglik, e.loglik)).toBeLessThan(1e-12);
    });
  }
  it("coxph: strata names, counting-process data, ties and the dot", () => {
    expect(coxph("Surv(time, status) ~ age + strata(sex, ph.ecog)", data).strataNames).toEqual([
      "sex=1, ph.ecog=0", "sex=1, ph.ecog=1", "sex=1, ph.ecog=2", "sex=1, ph.ecog=3", "sex=2, ph.ecog=0", "sex=2, ph.ecog=1", "sex=2, ph.ecog=2",
    ]);
    const c = coxph("Surv(tstart, time, status) ~ age + sex", r.counting.data);
    expect(maxRel(c.coefficients, r.counting.r.value.coef)).toBeLessThan(1e-9);
    expect(maxRel(coxph("Surv(time, status) ~ age", data, { ties: "breslow" }).coefficients, r.coxph_breslow.value.coef)).toBeLessThan(1e-9);
    const sub = Object.fromEntries(["time", "status", "age", "sex"].map((k) => [k, data[k]])) as DataFrame;
    expect(coxph("Surv(time, status) ~ .", sub).coefNames).toEqual(r.coxph_dot.value.names);
  });
  for (const m of r.survfit) {
    it(`survfit: ${m.formula}`, () => {
      const f = survfit(m.formula, data);
      const e = m.r.value;
      expect([...new Set(f.strata)]).toEqual(e.strata === null ? [f.strata[0]] : names(e.strata));
      expect(maxRel(f.surv, e.surv)).toBeLessThan(1e-12);
      expect(f.n).toEqual(flat(e.n));
    });
  }
  it("survfit on a Cox fit with new data (survfitCoxph)", () => {
    const fit = coxph("Surv(time, status) ~ age + sex", data);
    const e = r.survfit_cox.value;
    const s = survfit(fit, { newdata: { age: [50, 70], sex: [1, 2] } });
    expect(s.time).toEqual(e.time);
    const byCurve = [0, 1].map((k) => (e.surv as number[][]).map((row) => row[k]!));
    expect(maxRel(s.surv, byCurve)).toBeLessThan(1e-12);
    expect(survfitCoxph(fit, { newdata: { age: [50, 70], sex: [1, 2] } }).surv).toEqual(s.surv);
  });
  for (const m of r.survreg) {
    it(`survreg: ${m.formula}`, () => {
      const f = survreg(m.formula, data);
      const e = m.r.value;
      expect(f.coefNames).toEqual(names(e.names));
      expect(maxRel(f.coefficients, e.coef)).toBeLessThan(1e-8);
      expect(maxRel(f.scale, e.scale)).toBeLessThan(1e-8);
      if (e.scale_names !== null) expect(f.strataLevels).toEqual(names(e.scale_names));
    });
  }
  it("survreg: lognormal and predictions on new data", () => {
    expect(maxRel(survreg("Surv(time, status) ~ log(age) + sex", data, { dist: "lognormal" }).coefficients, r.survreg_lognormal.value.coef)).toBeLessThan(1e-8);
    const f = survreg("Surv(time, status) ~ poly(age, 2) + sex", data);
    expect(maxRel(survregPredict(f, { newdata: { age: [50, 70], sex: [1, 2] }, type: "response" }), r.survreg_pred.value)).toBeLessThan(1e-9);
    expect(() => survreg("Surv(time, status) ~ age + cluster(inst)", data)).toThrow("cluster() is not allowed here");
  });
  for (const m of r.coxzph) {
    it(`coxZph: ${m.formula}`, () => {
      const z = coxZph(coxph(m.formula, data));
      const e = m.r.value;
      expect(z.rowNames).toEqual(e.rows);
      expect(maxRel(z.chisq, (e.table as number[][]).map((row) => row[0]!))).toBeLessThan(1e-9);
      expect(z.df).toEqual((e.table as number[][]).map((row) => row[1]!));
    });
  }
  it("coxZph with terms: false names the coefficients", () => {
    const z = coxZph(coxph("Surv(time, status) ~ age + factor(ph.ecog)", data), { terms: false });
    expect(z.rowNames).toEqual(r.coxzph_terms_false.value.rows);
  });
});

describe("edge cases (test/fixtures/formula122edge.json from oracle/formula122edge.R; log 5)", () => {
  const ed = (JSON.parse(readFileSync(new URL("./fixtures/formula122edge.json", import.meta.url), "utf8")) as Record<string, any>).edge;
  const x = [4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25];
  const y = [2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85];
  const nd = [2, 13, 30];
  const same = (fit: { coefNames: string[]; coefficients: number[]; fittedValues: number[] }, r: any, pred?: number[]): void => {
    expect(fit.coefNames).toEqual(names(r.value.names));
    expect(maxRel(fit.coefficients, r.value.coef)).toBeLessThan(1e-9);
    expect(maxRel(fit.fittedValues, r.value.fitted)).toBeLessThan(1e-11);
    if (pred !== undefined) expect(maxRel(pred, r.value.pred)).toBeLessThan(1e-11);
  };
  it("the bases do not depend on the scale of x (1e±300, R fails or loses accuracy) or on a common value 1e15", () => {
    for (const f of ["y ~ poly(x, 2)", "y ~ ns(x, df = 3)", "y ~ bs(x, df = 4)", "y ~ scale(x)"]) {
      const base = lm(f, { x, y });
      const pBase = predict(base, { x: nd }).fit;
      for (const s of [1e300, 1e-300]) {
        const fit = lm(f, { x: x.map((v) => v * s), y });
        expect(maxRel(fit.coefficients, base.coefficients), `${f} at ${s}`).toBeLessThan(1e-12);
        expect(maxRel(predict(fit, { x: nd.map((v) => v * s) }).fit, pBase), `${f} at ${s}`).toBeLessThan(1e-12);
      }
      const c = lm(f, { x: x.map((v) => 1e15 + v), y });
      expect(maxRel(c.fittedValues, base.fittedValues), `${f} at 1e15`).toBeLessThan(1e-12);
      expect(maxRel(predict(c, { x: nd.map((v) => 1e15 + v) }).fit, pBase), `${f} at 1e15`).toBeLessThan(1e-12);
    }
    // where R is right, the same values
    same(lm("y ~ poly(x, 2, raw = TRUE)", { x: x.map((v) => v * 1e-300), y }), ed["scale_1e-300_raw"]);
    expect(() => lm("y ~ poly(x, 2, raw = TRUE)", { x: x.map((v) => v * 1e300), y })).toThrow(/NA\/NaN\/Inf in 'x'/);
  });
  it("ties, few unique values, small and constant samples, df too small, collinear bases", () => {
    const dt = { x: [1, 1, 1, 2, 2, 3, 3, 3], y: [1, 2, 1.5, 3, 3.2, 5, 4.8, 5.1] };
    same(lm("y ~ poly(x, 2)", dt), ed.ties_poly2);
    expect(() => lm("y ~ poly(x, 3)", dt)).toThrow(ed.ties_poly3.error);
    same(lm("y ~ bs(x, df = 5)", dt), ed.ties_bs);
    same(lm("y ~ ns(x, df = 3)", dt), ed.ties_ns);
    const nsSmall = lm("y ~ ns(x, df = 0)", { x, y });
    same(nsSmall, ed.ns_df_small);
    expect(nsSmall.warnings).toContain(ed.ns_df_small.warnings);
    same(lm("y ~ bs(x, df = 2)", { x, y }), ed.bs_df_small);
    same(lm("y ~ poly(x, 1)", { x: [1, 2], y: [3, 5] }), ed.n2_poly1);
    expect(() => lm("y ~ scale(x)", { x: [3], y: [1] })).toThrow(ed.n1_scale.error);
    expect(() => lm("y ~ scale(x)", { x: [2, 2, 2, 2, 2], y: [1, 2, 3, 4, 5] })).toThrow(ed.const_scale.error);
    expect(() => lm("y ~ poly(x, 1)", { x: [2, 2, 2, 2, 2], y: [1, 2, 3, 4, 5] })).toThrow(ed.const_poly.error);
    same(lm("y ~ poly(x, 2) + x + I(x^2)", { x, y }), ed.collinear);
    // a knot beyond the boundary knots: R's fitted values (the coefficients are of another basis of the same space)
    expect(maxRel(lm("y ~ bs(x, knots = c(10, 40))", { x, y }).fittedValues, ed.bs_knot_outside.value.fitted)).toBeLessThan(1e-11);
  });
  it("missing values: the calls learn from every row with x (also those dropped for the response), as R", () => {
    const xm: (number | null)[] = x.slice();
    xm[2] = null;
    same(lm("y ~ scale(x)", { x: xm, y }), ed.na_x_scale, predict(lm("y ~ scale(x)", { x: xm, y }), { x: nd }).fit);
    same(lm("y ~ ns(x, df = 3)", { x: xm, y }), ed.na_x_ns, predict(lm("y ~ ns(x, df = 3)", { x: xm, y }), { x: nd }).fit);
    const ym: (number | null)[] = y.slice();
    ym[0] = null;
    ym[18] = null;
    for (const [f, k] of [["y ~ poly(x, 2)", "na_y_poly"], ["y ~ scale(x)", "na_y_scale"], ["y ~ ns(x, df = 3)", "na_y_ns"]] as const) {
      const fit = lm(f, { x, y: ym });
      same(fit, ed[k], predict(fit, { x: nd }).fit);
    }
    const w = x.map((_, i) => [1, 2, 3][i % 3]!);
    const fw = lm("y ~ poly(x, 2)", { x, y }, { weights: w });
    same(fw, ed.weights_poly, predict(fw, { x: nd }).fit);
  });
  it("new data with a missing column is an error (R takes the fit's variable from the environment)", () => {
    const fit = lm("y ~ poly(x, 2) + log(x)", { x, y });
    expect(() => predict(fit, { z: [1] })).toThrow("object 'x' not found");
    expect(maxRel(predict(fit, { x: [5, null] }).fit, ed.new_na.value)).toBeLessThan(1e-11);
  });
  it("the dot with nothing left, offsets of log(0) and of a missing value", () => {
    same(lm("y ~ .", { y }), ed.dot_nothing);
    same(lm("log(y) ~ . - x", { x, y }), ed.dot_all_used);
    expect(() => glm("cnt ~ x + offset(log(t))", { cnt: [1, 3, 2, 5, 4], t: [0, 1, 2, 3, 4], x: [1, 2, 3, 4, 5] }, { family: "poisson" })).toThrow(/NA\/NaN\/Inf/);
    const f = glm("cnt ~ x + offset(log(t))", { cnt: [1, 3, 2, 5, 4], t: [null, 1, 2, 3, 4], x: [1, 2, 3, 4, 5] }, { family: "poisson" });
    expect(maxRel(f.coefficients, ed.offset_na.value.coef)).toBeLessThan(1e-9);
  });
  it("Surv: all censored, one event, a stratum of one row, clusters, status codes", () => {
    const sd = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [1, 1, 0, 1, 0, 1, 0, 1], x: [1.2, 0.3, -0.5, 2, 0.7, 0.1, 1.1, -0.2], g: ["a", "a", "a", "a", "b", "b", "b", "c"], id: [1, 1, 2, 2, 3, 3, 4, 5] };
    const cx = (f: string, d: DataFrame, k: string, tol = 1e-9): void => {
      const fit = coxph(f, d);
      const e = ed[k].value;
      expect(maxRel(fit.coefficients, e.coef), k).toBeLessThan(tol);
      expect([fit.n, fit.nevent]).toEqual([e.n, e.nevent]);
      for (const w of [ed[k].warnings].flat()) expect(fit.warnings).toContain(w);
    };
    cx("Surv(time, s) ~ x", { ...sd, s: [0, 0, 0, 0, 0, 0, 0, 0] }, "surv_all_censored");
    cx("Surv(time, s) ~ x", { ...sd, s: [1, 0, 0, 0, 0, 0, 0, 0] }, "surv_one_event", 1e-6);
    cx("Surv(time, status) ~ x + strata(g)", sd, "surv_stratum_one");
    cx("Surv(time, status) ~ x + cluster(id)", sd, "surv_cluster");
    cx("Surv(time, s) ~ x", { ...sd, s: [1, 2, 3, 1, 2, 3, 1, 2] }, "surv_status3", 1e-6);
    cx("Surv(time, s) ~ x", { ...sd, s: [1, 1, 1, 1, 1, 1, 1, 1] }, "surv_status_all1");
    cx("Surv(time, status + 1) ~ x", sd, "surv_status_12");
    expect(survfit("Surv(time, s) ~ 1", { ...sd, s: [0, 0, 0, 0, 0, 0, 0, 0] }).surv).toEqual(ed.survfit_all_censored.value.surv);
    expect(maxRel(survfit("Surv(time, status) ~ g", sd).surv, ed.survfit_one_group_row.value.surv)).toBeLessThan(1e-12);
    const sr = survreg("Surv(time, status) ~ x + strata(g)", sd);
    expect(maxRel(sr.scale, ed.survreg_stratum_one.value.scale)).toBeLessThan(1e-7);
  });
});
