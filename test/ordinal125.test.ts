// 1.25.0 against R's ordinal 2026.7.26 and emmeans 2.0.4: clm (links, threshold structures, nominal and scale
// effects, weights, offsets, predict, anova, confint, nominal_test, scale_test), clmm (Laplace, quadrature, random
// slopes, crossed and nested terms, weights) and emmeans on clm, clmm and polr fits (test/fixtures/ordinal125.json from
// oracle/ordinal125.R; the behaviour in experiments/ordinal125-log.md and oracle/ordinal-behaviour.md).
//
// Tolerances: clm agrees with R to 1e-9 or better (both solve the score equations to their rounding), but R's profile
// limits (confint) are 1e-5 to 1e-4 from those here; clmm and polr stop where their optimisers stop, 1e-6 to 3e-5 from
// the optimum in the estimates, summaries and emmeans (observed), and the tolerances are about 5 to 10 times that.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { clm, clmAnova, clmConfint, clmNominalTest, clmPredict, clmScaleTest, clmSummary, clmVcov, polr } from "../src/entries/regression.js";
import { clmm, clmmAnova, clmmSummary, clmmVcov } from "../src/entries/mixed.js";
import { emmeans, emmSummary, emtrends, jointTests, pairs, refGrid } from "../src/entries/emmeans.js";
import { __clmmLogLikAt } from "../src/models/clmm.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/ordinal125.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const wine = fx.data.wine as Record<string, any[]>;
const levels = fx.data.wineLevels as Record<string, string[]>;
const E1 = fx.clm1, E2 = fx.clm2, E4 = fx.clm3, E3 = fx.clmm1, E5 = fx.clmm2, E6 = fx.clmm3, E7 = fx.emm1;

/** max |a − b| / max(1, |b|), NaN pairs equal */
function relErr(a: readonly number[], b: readonly unknown[]): number {
  expect(a.length).toBe(b.length);
  return Math.max(0, ...a.map((v, i) => {
    const e = num(b[i]);
    if (Number.isNaN(e) && Number.isNaN(v)) return 0;
    return Math.abs(v - e) / Math.max(1, Math.abs(e));
  }));
}

const values = (o: Record<string, unknown>): unknown[] => Object.values(o);

describe("clm against R (experiments 1, 2)", () => {
  const m1 = clm("rating ~ temp + contact", wine, { levels });
  it("the basic model: coefficients, logLik, standard errors, vcov, condition number", () => {
    expect(m1.coefNames).toEqual(E1.m1tight.names);
    expect(relErr(m1.coefficients, values(E1.m1tight.coef))).toBeLessThan(1e-12);
    expect(Math.abs(m1.logLik - E1.m1tight.logLik)).toBeLessThan(1e-11);
    expect(relErr(clmSummary(m1).values.flat(), E1.m1tight.summary.flat())).toBeLessThan(1e-11);
    expect(relErr(clmVcov(m1).values.flat(), E1.m1tight.vcov.flat())).toBeLessThan(1e-11);
    expect(Math.abs(m1.condH / E1.m1.condH - 1)).toBeLessThan(1e-9);
    expect(m1.convergence.code).toBe(0);
    expect(m1.edf).toBe(6);
    expect(relErr(m1.fittedValues, E1.m1tight.fitted)).toBeLessThan(1e-12);
  });
  it.each(["probit", "cloglog", "loglog"] as const)("link %s", (link) => {
    const f = clm("rating ~ temp + contact", wine, { levels, link });
    expect(relErr(f.coefficients, values(E1[`link_${link}`].coef))).toBeLessThan(1e-12);
    expect(Math.abs(f.logLik - E1[`link_${link}`].logLik)).toBeLessThan(1e-11);
  });
  it("cauchit: R takes the outer thresholds as ±1e5 (log 1.12): the probabilities of the inner categories agree", () => {
    const r = E1.link_cauchit;
    const atR = clm("rating ~ temp + contact", wine, { levels, link: "cauchit", start: values(r.coef) as number[], maxIter: 0 });
    atR.fittedValues.forEach((v, i) => {
      const k = Number(wine.rating![i]);
      const diff = Math.abs(v - r.fitted[i]);
      if (k === 1 || k === 5) expect(Math.abs(diff - Math.atan(1e-5) / Math.PI)).toBeLessThan(1e-9);
      else expect(diff).toBeLessThan(1e-12);
    });
    const f = clm("rating ~ temp + contact", wine, { levels, link: "cauchit" });
    expect(f.logLik).toBeGreaterThan(r.logLik);
    expect(f.maxGradient).toBeLessThan(1e-10);
  });
  it.each(["symmetric", "symmetric2", "equidistant"] as const)("threshold %s for 3, 5 and 6 categories", (th) => {
    const r5 = E1[`th5_${th}`];
    const f5 = clm("rating ~ temp + contact", wine, { levels, threshold: th });
    expect(f5.coefNames).toEqual(r5.names);
    expect(f5.tJac.map((r) => r.map((v) => v + 0))).toEqual(r5.tJac.map((r: number[]) => r.map((v) => v + 0)));
    expect(relErr(f5.coefficients, values(r5.coef))).toBeLessThan(1e-12);
    const w6 = { ...wine, r6: wine.response!.map((v: number) => String([15, 30, 45, 60, 75, 101].findIndex((b) => v <= b))) };
    const f6 = clm("r6 ~ temp + contact", w6, { levels: { ...levels, r6: ["0", "1", "2", "3", "4", "5"] }, threshold: th });
    expect(f6.tJac.map((r) => r.map((v) => v + 0))).toEqual(E1[`th6_${th}`].tJac.map((r: number[]) => r.map((v) => v + 0)));
    expect(relErr(f6.coefficients, values(E1[`th6_${th}`].coef))).toBeLessThan(1e-11);
    const w3 = { ...wine, r3: wine.rating!.map((r: string) => String(Math.min(Number(r), 3))) };
    const f3 = clm("r3 ~ temp + contact", w3, { levels, threshold: th });
    expect(f3.coefNames).toEqual(E2[`three_${th}`].names);
    expect(relErr(f3.coefficients, E2[`three_${th}`].coef)).toBeLessThan(1e-12);
  });
  const compare = (f: ReturnType<typeof clm>, r: any, tol = 1e-11): void => {
    expect(f.coefNames).toEqual(r.names);
    expect(relErr(f.coefficients, Array.isArray(r.coef) ? r.coef : values(r.coef))).toBeLessThan(tol);
    expect(Math.abs(f.logLik - r.logLik)).toBeLessThan(tol * 100);
    const se = clmSummary(f).values.filter((_, i) => !Number.isNaN(f.coefficients[i]!)).map((x) => x[1]!);
    const rse = r.se ?? r.summary.map((x: unknown[]) => x[1]).filter((x: unknown) => x !== "NA");
    expect(relErr(se, rse)).toBeLessThan(tol * 10);
  };
  it("nominal effects (factor, aliased location, structured thresholds), Θ and alpha.mat", () => {
    const nom = clm("rating ~ temp", wine, { levels, nominal: "~ contact" });
    compare(nom, E1.nom);
    expect(relErr(nom.Theta.values.flat(), E1.nom.Theta.flatMap((r: any) => [r["1|2"], r["2|3"], r["3|4"], r["4|5"]]))).toBeLessThan(1e-11);
    expect(nom.Theta.rows).toEqual([["no"], ["yes"]]);
    expect(relErr(nom.alphaMat!.values.flat(), E1.nom.alphaMat.flat())).toBeLessThan(1e-11);
    const both = clm("rating ~ temp + contact", wine, { levels, nominal: "~ contact" });
    compare(both, E1.nomBoth);
    expect(both.aliased.beta).toEqual([false, true]);
    compare(clm("rating ~ temp", wine, { levels, nominal: "~ contact", threshold: "equidistant" }), E1.nomEqui);
  });
  it("scale effects, scale with nominal and symmetric thresholds, offsets in both parts", () => {
    compare(clm("rating ~ temp + contact", wine, { levels, scale: "~ temp" }), E1.sca);
    compare(clm("rating ~ temp", wine, { levels, scale: "~ contact", nominal: "~ contact", threshold: "symmetric" }), E1.scaNomSym);
    const wo = { ...wine, o: wine.rating!.map((_: unknown, i: number) => -1 + (2 * i) / 71) };
    compare(clm("rating ~ temp + contact + offset(o)", wo, { levels }), E1.offset);
    compare(clm("rating ~ temp + contact", wo, { levels, scale: "~ temp + offset(o)" }), E1.scaleOffset, 1e-10);
  });
  it("weights (MASS's housing) and clm = polr", () => {
    const h = clm("Sat ~ Infl + Type + Cont", fx.data.housing, { levels: fx.data.housingLevels, weights: "Freq" });
    compare(h, E1.housing, 1e-10);
    const p = polr("Sat ~ Infl + Type + Cont", fx.data.housing, { levels: fx.data.housingLevels, weights: "Freq" });
    expect(relErr(Object.values(p.coefficients), Object.values(h.beta))).toBeLessThan(1e-7);
  });
  it("two categories (= glm's binomial), empty categories, zero weights, no predictors, -1, start, errors", () => {
    const wb = { ...wine, b: wine.rating!.map((r: string) => (Number(r) >= 3 ? "hi" : "lo")) };
    const bin = clm("b ~ temp + contact", wb, { levels: { ...levels, b: ["lo", "hi"] } });
    compare(bin, E2.bin_flexible);
    for (const th of ["symmetric", "symmetric2", "equidistant"] as const) {
      expect(() => clm("b ~ temp + contact", wb, { levels: { ...levels, b: ["lo", "hi"] }, threshold: th })).toThrow(E2[`bin_${th}`].error);
    }
    const empty = clm("rating ~ temp + contact", wine, { levels: { ...levels, rating: ["0", "1", "2", "3", "4", "5", "6"] } });
    expect(empty.yLevels).toEqual(E2.empty.ylev);
    compare(empty, E2.empty);
    const mid = clm("re ~ temp + contact", { ...wine, re: wine.rating!.map((r: string) => (r === "3" ? "2" : r)) }, { levels: { ...levels, re: ["1", "2", "3", "4", "5"] } });
    compare(mid, E2.emptyMid);
    const zl = clm("rating ~ temp + contact", { ...wine, ww: wine.rating!.map((r: string) => (r === "5" ? 0 : 1)) }, { levels, weights: "ww" });
    compare(zl, E2.zeroWeightLevel);
    expect([zl.nobs, zl.n]).toEqual([65, 72]);
    compare(clm("rating ~ temp + contact", { ...wine, ww: wine.rating!.map((_: unknown, i: number) => (i < 3 ? 0 : 1)) }, { levels, weights: "ww" }), E2.zeroWeights);
    compare(clm("rating ~ 1", wine, { levels }), E2.noPred);
    const ni = clm("rating ~ temp - 1", wine, { levels });
    compare(ni, E2.noIntercept);
    expect(ni.warnings).toContain(E2.warnings[0]);
    compare(clm("rating ~ temp + contact", wine, { levels, start: [-1, 1, 3, 5, 2, 1] }), E2.start);
    expect(() => clm("rating ~ temp + contact", wine, { levels, start: [-1, 1, 3, 5, 2] })).toThrow(E2.startBad.error);
    expect(() => clm("response ~ temp", wine, {})).toThrow(E2.numericResp.error);
  });
  it("predict: types, standard errors, intervals (prob on the logit scale), the response in newdata", () => {
    const nd = { temp: ["cold", "warm", "cold", "warm"], contact: ["no", "no", "yes", "yes"] };
    const p = clmPredict(m1, { newdata: nd, seFit: true, interval: true, level: 0.9 });
    expect(relErr((p.fit as number[][]).flat(), E1.predse_prob.fit.flat())).toBeLessThan(1e-11);
    expect(relErr((p.seFit as number[][]).flat(), E1.predse_prob["se.fit"].flat())).toBeLessThan(1e-11);
    expect(relErr((p.lwr as number[][]).flat(), E1.predse_prob.lwr.flat())).toBeLessThan(1e-11);
    expect(relErr((p.upr as number[][]).flat(), E1.predse_prob.upr.flat())).toBeLessThan(1e-11);
    expect(clmPredict(m1, { newdata: nd, type: "class" }).fit).toEqual(E1.pred_class.fit);
    expect(clmPredict(m1, { type: "class" }).fit).toEqual(E1.predClassNone);
    const c = clmPredict(m1, { newdata: nd, type: "cum.prob", seFit: true });
    expect(relErr((c.cprob1 as number[][]).flat(), E1.predse_cum_prob?.cprob1?.flat() ?? E1["predse_cum.prob"].cprob1.flat())).toBeLessThan(1e-11);
    expect(relErr((c.seCprob1 as number[][]).flat(), E1["predse_cum.prob"]["se.cprob1"].flat())).toBeLessThan(1e-11);
    expect(relErr((c.seCprob2 as number[][]).flat(), E1["predse_cum.prob"]["se.cprob2"].flat())).toBeLessThan(1e-11);
    const lp = clmPredict(m1, { newdata: nd, type: "linear.predictor", seFit: true });
    // (the outer thresholds are ±Infinity, R's ±1e5 − xβ: compare the inner columns)
    const inner = (m: number[][]) => m.map((r) => r.slice(0, 4)).flat();
    expect(relErr(inner(lp.eta1 as number[][]), inner(E1["predse_linear.predictor"].eta1))).toBeLessThan(1e-11);
    expect(relErr(inner(lp.seEta1 as number[][]), inner(E1["predse_linear.predictor"]["se.eta1"]))).toBeLessThan(1e-11);
    expect((lp.eta1 as number[][])[0]![4]).toBe(Infinity);
    const pf = clmPredict(m1, { seFit: true, interval: true });
    expect(relErr(pf.fit as number[], E1.predFitted.fit)).toBeLessThan(1e-11);
    expect(relErr(pf.seFit as number[], E1.predFitted["se.fit"])).toBeLessThan(1e-11);
    // the documented behaviour that R 4.6.2 fails on: the probability of the category given in newdata
    expect(relErr(clmPredict(m1, { newdata: wine }).fit as number[], m1.fittedValues)).toBeLessThan(1e-14);
    const mns = clm("rating ~ temp", wine, { levels, nominal: "~ contact", scale: "~ temp" });
    compare(mns, E2.mns, 1e-10);
    const ps = clmPredict(mns, { newdata: { temp: ["cold", "warm"], contact: ["no", "yes"] }, seFit: true, interval: true });
    expect(relErr((ps.fit as number[][]).flat(), E2.predNS.fit.flat())).toBeLessThan(1e-11);
    expect(relErr((ps.seFit as number[][]).flat(), E2.predNS["se.fit"].flat())).toBeLessThan(1e-10);
    expect(relErr((ps.lwr as number[][]).flat(), E2.predNS.lwr.flat())).toBeLessThan(1e-10);
  });
  it("anova: the Type I, II, III Wald tables (balanced and unbalanced, contr.sum) and likelihood-ratio tests", () => {
    const mi = clm("rating ~ temp * contact", wine, { levels, scale: "~ contact" });
    for (const t of ["I", "II", "III"] as const) expect(relErr(clmAnova(mi, { type: t }).values.flat(), E1[`anova${t}`].v.flat())).toBeLessThan(1e-9);
    const keep = (fx.clm2data.keep as number[]).map((i) => i - 1);
    const wu: Record<string, unknown[]> = Object.fromEntries(Object.entries(wine).map(([k, v]) => [k, keep.map((i) => v[i])]));
    wu.x = fx.clm2data.x;
    const mu = clm("rating ~ temp * contact + x", wu as never, { levels, scale: "~ temp" });
    compare(mu, E2.mu, 1e-10);
    for (const t of ["I", "II", "III"] as const) {
      const a = clmAnova(mu, { type: t });
      expect(a.rows).toEqual(E2[`anova${t}`].rows);
      expect(relErr(a.values.flat(), E2[`anova${t}`].v.flat())).toBeLessThan(1e-9);
    }
    const ms = clm("rating ~ temp * contact + x", wu as never, { levels, contrasts: { temp: "contr.sum", contact: "contr.sum" } });
    for (const t of ["II", "III"] as const) expect(relErr(clmAnova(ms, { type: t }).values.flat(), E2[`anovaSum${t}`].v.flat())).toBeLessThan(1e-9);
    const mb = clm("rating ~ x * temp + contact", wu as never, { levels });
    for (const t of ["I", "II", "III"] as const) expect(relErr(clmAnova(mb, { type: t }).values.flat(), E2[`anovaB${t}`].v.flat())).toBeLessThan(1e-9);
    const m0 = clm("rating ~ temp", wine, { levels });
    const lr = clmAnova(m0, m1);
    expect(relErr(lr.values.flat(), [5, E1.anovaLR.v.AIC[0], E1.anovaLR.v.logLik[0], NaN, NaN, NaN, 6, E1.anovaLR.v.AIC[1], E1.anovaLR.v.logLik[1], E1.anovaLR.v["LR.stat"][1], 1, E1.anovaLR.v["Pr(>Chisq)"][1]])).toBeLessThan(1e-10);
  });
  it("confint: the exact profile limits (R's spline is 1e-5 off), Wald, scale coefficients", () => {
    const ci = clmConfint(m1);
    expect(relErr(ci.values.flat(), E2.profileExact.flat())).toBeLessThan(1e-9);
    expect(relErr(ci.values.flat(), E2.profileR.flat())).toBeLessThan(5e-5);
    expect(ci.columns).toEqual(E1.confint.cols);
    const w = clmConfint(m1, { method: "wald", level: 0.9 });
    expect(w.columns).toEqual(E1.confintWald.cols);
    expect(relErr(w.values.flat(), E1.confintWald.v.flat())).toBeLessThan(1e-11);
    expect(relErr(clmConfint(m1, { level: 0.99 }).values.flat(), E2.profileR99.flat())).toBeLessThan(2e-4);
    const mns = clm("rating ~ temp", wine, { levels, nominal: "~ contact", scale: "~ temp" });
    const cn = clmConfint(mns);
    expect(cn.rows).toEqual(E2.confintNom.rows);
    expect(relErr(cn.values.flat(), E2.confintNom.v.flat())).toBeLessThan(2e-4);
    expect(clmConfint(m1, { parm: "contactyes" }).rows).toEqual(["contactyes"]);
  });
  it("nominal_test and scale_test", () => {
    const nt = clmNominalTest(m1);
    expect(nt.rows).toEqual(E1.nominalTest.rows);
    // (R's refits stop at its default tolerance: 1e-8)
    expect(relErr(nt.values.flat(), E1.nominalTest.rows.flatMap((_: string, i: number) => E1.nominalTest.cols.map((c: string) => E1.nominalTest.v[c][i])))).toBeLessThan(1e-7);
    const st = clmScaleTest(m1);
    expect(relErr(st.values.flat(), E1.scaleTest.rows.flatMap((_: string, i: number) => E1.scaleTest.cols.map((c: string) => E1.scaleTest.v[c][i])))).toBeLessThan(1e-7);
    // R's tables with the default control (experiment 4.1; with a custom control R's refits fail)
    const wz = { ...wine, z: fx.clm3data.z };
    const ntz = clmNominalTest(clm("rating ~ temp + z", wz as never, { levels }));
    expect(relErr(ntz.values.flat(), ntz.rows.flatMap((_, i) => ["Df", "logLik", "AIC", "LRT", "Pr(>Chi)"].map((c) => E4.nomZtestDefault.v[c][i])))).toBeLessThan(1e-7);
    const nte = clmNominalTest(clm("rating ~ temp + contact", wine, { levels, scale: "~ contact" }));
    expect(relErr(nte.values.flat(), nte.rows.flatMap((_, i) => ["Df", "logLik", "AIC", "LRT", "Pr(>Chi)"].map((c) => E4.nomExistingDefault.v[c][i])))).toBeLessThan(1e-7);
    const ntn = clmNominalTest(clm("rating ~ temp", wine, { levels, nominal: "~ contact" }));
    expect(relErr(ntn.values.flat(), ntn.rows.flatMap((_, i) => ["Df", "logLik", "AIC", "LRT", "Pr(>Chi)"].map((c) => E4.nomNomDefault.v[c][i])))).toBeLessThan(1e-8);
  });
});

describe("clmm against R (experiments 3-6)", () => {
  const start = [-1.6, 1.5, 4.2, 6.1, 3, 1.8, Math.log(1.1)];
  it("the Laplace and adaptive quadrature log-likelihoods and conditional modes at given parameters", () => {
    for (const q of [1, 5]) {
      const r = __clmmLogLikAt("rating ~ temp + contact + (1 | judge)", wine, { levels, nAGQ: q, start });
      expect(Math.abs(r.logLik - E4[`obj${q}`].logLik)).toBeLessThan(1e-9);
      expect(relErr(r.u.map((v) => v * 1.1), E4[`obj${q}`].ranef.flat())).toBeLessThan(1e-9);
    }
    for (const q of [2, 3, 7, 20, -2, -3, -5, -7, -10, -20, -50]) {
      const r = __clmmLogLikAt("rating ~ temp + contact + (1 | judge)", wine, { levels, nAGQ: q, start });
      expect(Math.abs(r.logLik - E5[`q${q}`].logLik)).toBeLessThan(1e-9);
    }
    const pe = __clmmLogLikAt("rating ~ temp + contact + (1 | judge)", wine, { levels, link: "probit", threshold: "equidistant", start: [-1, 1.4, 1.7, 1.0, Math.log(0.6)] });
    expect(Math.abs(pe.logLik - E4.objProbitEqui.logLik)).toBeLessThan(1e-9);
  });
  it("weights multiply the rows' log P inside the integral (= the doubled data, experiment 6)", () => {
    const d = { ...wine, w2: wine.rating!.map(() => 2), w05: wine.rating!.map(() => 0.5), wa: wine.rating!.map((_: unknown, i: number) => (i % 2 === 0 ? 1 : 2)) };
    for (const w of ["w2", "w05", "wa"]) {
      expect(Math.abs(__clmmLogLikAt("rating ~ temp + contact + (1 | judge)", d as never, { levels, weights: w, start }).logLik - E6[w].logLik)).toBeLessThan(1e-7);
    }
    expect(Math.abs(__clmmLogLikAt("rating ~ temp + contact + (1 | judge)", d as never, { levels, weights: "wa", nAGQ: 5, start }).logLik - E6.wa5.logLik)).toBeLessThan(1e-7);
  });
  const m1 = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels });
  it("the fit: estimates (R stops near 1e-5), logLik at least R's, ranef, condVar, VarCorr, vcov with ST1", () => {
    expect(m1.coefNames).toEqual(E3.m1tight.names);
    expect(relErr(m1.coefficients, E3.m1tight.coef)).toBeLessThan(1e-5);
    expect(m1.logLik).toBeGreaterThanOrEqual(E3.m1tight.logLik - 1e-9);
    expect(Math.abs(m1.stDev[0]! - E3.m1tight.varCorr.judge.sd)).toBeLessThan(1e-5);
    expect(relErr(m1.ranef[0]!.values.flat(), E3.m1tight.ranef.judge.v.flat())).toBeLessThan(1e-5);
    expect(relErr(m1.ranef[0]!.condVar.flat(), E3.m1tight.condVar.judge.flat())).toBeLessThan(1e-5);
    expect(clmmVcov(m1).rows).toEqual(E3.m1.vcovNames);
    // R's standard errors depend on its stopping point (1 % between its default and tight runs): the default's
    expect(relErr(clmmSummary(m1).values.map((r) => r[1]!), E3.m1.summary.map((r: number[]) => r[1]))).toBeLessThan(2e-4);
    expect(m1.tau[0]).toBeCloseTo(Math.log(m1.stDev[0]!), 14);
  });
  it.each([5, 10, -10])("quadrature nAGQ = %i", (q) => {
    const f = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels, nAGQ: q });
    expect(relErr(f.coefficients, E3[`agq${q}`].coef)).toBeLessThan(2e-5);
    expect(f.logLik).toBeGreaterThanOrEqual(E3[`agq${q}`].logLik - 1e-9);
  });
  it("probit with equidistant thresholds, random slopes, crossed (a variance at 0) and nested terms, weights", () => {
    const pe = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels, link: "probit", threshold: "equidistant" });
    expect(relErr(pe.coefficients, E3.probitEqui.coef)).toBeLessThan(1e-5);
    const sl = clmm("rating ~ temp + contact + (1 + temp | judge)", wine, { levels });
    expect(relErr(sl.coefficients, E3.slope.coef)).toBeLessThan(2e-5);
    expect(relErr(sl.tau, E3.slope.optPar.slice(6))).toBeLessThan(1e-4);
    expect(relErr(sl.varCorr[0]!.covariance.flat(), E3.slope.varCorr.judge.v.flat())).toBeLessThan(1e-4);
    expect(sl.logLik).toBeGreaterThanOrEqual(E3.slope.logLik - 1e-9);
    const cr = clmm("rating ~ temp + contact + (1 | judge) + (1 | bottle)", wine, { levels });
    expect(cr.varCorr.map((v) => v.group)).toEqual(["judge", "bottle"]);
    expect(cr.stDev[1]).toBe(0);
    expect(clmmVcov(cr).rows).toEqual(E3.crossed.vcovNames);
    expect(cr.logLik).toBeGreaterThanOrEqual(E3.crossed.logLik - 1e-9);
    const ne = clmm("rating ~ temp + contact + (1 | judge/bottle)", wine, { levels });
    expect(ne.varCorr.map((v) => v.group)).toEqual(["bottle:judge", "judge"]);
    expect(relErr(ne.stDev, [E3.nested.varCorr["bottle:judge"].sd, E3.nested.varCorr.judge.sd])).toBeLessThan(1e-5);
    expect(ne.logLik).toBeGreaterThanOrEqual(E3.nested.logLik - 1e-9);
    const w = clmm("rating ~ temp + contact + (1 | judge)", { ...wine, w: wine.rating!.map((_: unknown, i: number) => (i % 2 === 0 ? 1 : 2)) } as never, { levels, weights: "w" });
    expect(relErr(w.coefficients, E3.weights.coef)).toBeLessThan(1e-5);
    expect(w.nobs).toBe(108);
  });
  it("anova: the likelihood-ratio table (clmm against clmm and clm)", () => {
    const m0 = clmm("rating ~ temp + (1 | judge)", wine, { levels });
    const a = clmmAnova(m0, m1);
    expect(relErr(a.values[1]!.slice(3), [E3.anova.v["LR.stat"][1], 1, E3.anova.v["Pr(>Chisq)"][1]])).toBeLessThan(1e-5);
    const c0 = clm("rating ~ temp + contact", wine, { levels });
    const b = clmAnova(c0, m1);
    expect(relErr(b.values[1]!.slice(3), [E3.anovaClm.v["LR.stat"][1], 1, E3.anovaClm.v["Pr(>Chisq)"][1]])).toBeLessThan(1e-5);
  });
});

describe("emmeans on ordinal fits against R (experiment 7)", () => {
  const check = (x: Parameters<typeof emmSummary>[0], ref: any, tol: number): void => {
    expect(ref.error).toBeUndefined();
    const s = emmSummary(x);
    const rows = ref.table as Record<string, unknown>[];
    const cols = Object.keys(rows[0]!);
    for (const c of cols) expect(s.columns).toContain(c);
    for (const c of cols) {
      rows.forEach((r, i) => {
        const e = r[c], o = s.data[c]![i];
        if (typeof e === "number") expect(Math.abs(Number(o) - e) / Math.max(1, Math.abs(e)), `${c}[${i}]`).toBeLessThan(tol);
        else if (e === "Inf") expect(o).toBe(Infinity);
        else expect(String(o)).toBe(String(e));
      });
    }
    if (ref.mesg !== null && ref.mesg !== undefined) {
      const mesg = Array.isArray(ref.mesg) ? ref.mesg : [ref.mesg];
      for (const m of mesg) expect(s.messages ?? [], m).toContain(m);
    }
  };
  const m1 = clm("rating ~ temp + contact", wine, { levels });
  it.each(["latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class"] as const)("clm ref_grid mode %s", (mode) => {
    check(refGrid(m1, { mode }), E7[`rg_${mode}`], 1e-11);
  });
  it("clm emmeans, pairs, at = cut, rescale", () => {
    check(emmeans(m1, "temp"), E7.emm_latent, 1e-11);
    check(emmeans(m1, "temp", { mode: "linear.predictor" }), E7.emm_lp, 1e-11);
    check(emmeans(m1, "temp", { by: "cut", mode: "cum.prob" }), E7.emm_cum, 1e-11);
    check(emmeans(m1, "temp", { mode: "exc.prob", at: { cut: ["3|4"] } }), E7.emm_exc34, 1e-11);
    check(emmeans(m1, "rating", { by: "temp", mode: "prob" }), E7.emm_prob, 1e-11);
    check(emmeans(m1, "temp", { mode: "mean.class" }), E7.emm_mean, 1e-11);
    check(pairs(emmeans(m1, "temp")), E7.pairs_latent, 1e-11);
    check(pairs(emmeans(m1, "temp", { mode: "mean.class" })), E7.pairs_mean, 1e-11);
    check(emmeans(m1, "temp", { rescale: [50, 10] }), E7.rescale, 1e-11);
  });
  it("scale and nominal effects, interactions, structured thresholds, covariates and trends", () => {
    const mp = clm("rating ~ temp + contact", wine, { levels, scale: "~ judge", link: "probit" });
    check(emmeans(mp, "temp"), E7.sc_latent, 1e-6);
    check(refGrid(mp, { mode: "scale" }), E7.sc_scale, 1e-6);
    check(emmeans(mp, "rating", { by: "contact", mode: "prob" }), E7.sc_prob, 1e-6);
    check(emmeans(mp, "contact", { mode: "mean.class" }), E7.sc_mean, 1e-6);
    check(emmeans(mp, "contact", { by: "cut", mode: "cum.prob" }), E7.sc_cum, 1e-6);
    const mn = clm("rating ~ temp", wine, { levels, nominal: "~ contact" });
    check(emmeans(mn, "contact"), E7.nom_latent, 1e-9);
    check(emmeans(mn, "contact", { by: "cut", mode: "linear.predictor" }), E7.nom_lp, 1e-9);
    check(emmeans(mn, "rating", { by: "contact", mode: "prob" }), E7.nom_prob, 1e-9);
    const mi = clm("rating ~ temp * contact", wine, { levels });
    check(emmeans(mi, "temp", { by: "contact" }), E7.int_latent, 1e-11);
    check(emmeans(mi, "temp", { mode: "mean.class" }), E7.int_mean, 1e-11);
    const me = clm("rating ~ temp + contact", wine, { levels, threshold: "equidistant", link: "cloglog" });
    check(emmeans(me, "temp"), E7.equi_latent, 1e-9);
    check(emmeans(me, "temp", { by: "cut", mode: "cum.prob" }), E7.equi_cum, 1e-9);
    const mx = clm("rating ~ temp + x", { ...wine, x: E7.cov_data } as never, { levels });
    check(emmeans(mx, "temp"), E7.cov_latent, 1e-11);
    check(emtrends(mx, "temp", { var: "x" }), E7.cov_trend, 1e-6);
  });
  it("clmm and polr (R's own stopping points: 1e-4)", () => {
    const mm = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels });
    check(emmeans(mm, "temp"), E7.clmm_latent, 1e-4);
    check(emmeans(mm, "rating", { by: "temp", mode: "prob" }), E7.clmm_prob, 1e-4);
    check(emmeans(mm, "contact", { mode: "mean.class" }), E7.clmm_mean, 1e-4);
    const po = polr("rating ~ temp + contact", wine, { levels });
    check(emmeans(po, "temp"), E7.polr_latent, 1e-4);
    check(emmeans(po, "temp", { by: "cut", mode: "linear.predictor" }), E7.polr_lp, 1e-4);
    check(emmeans(po, "rating", { by: "temp", mode: "prob" }), E7.polr_prob, 1e-4);
    check(emmeans(po, "temp", { mode: "mean.class" }), E7.polr_mean, 1e-4);
    check(emmeans(po, "contact", { by: "cut", mode: "exc.prob" }), E7.polr_exc, 1e-4);
  });
  it("errors: mode on another fit, scale without a scale model, an unknown level of cut", () => {
    expect(() => refGrid(m1, { mode: "scale" })).toThrow("scale model");
    expect(() => emmeans(m1, "temp", { mode: "cum.prob", at: { cut: ["9|10"] } })).toThrow("not a level of 'cut'");
  });
});

describe("emmeans: rows not estimable from the location design, joint tests (experiment 9)", () => {
  const E9 = JSON.parse(readFileSync(new URL("./fixtures/ordinal125b.json", import.meta.url), "utf8")).emm2;
  const d = { ...wine, g: wine.temp!.map((t: string, i: number) => (t === "cold" && wine.contact![i] === "yes" ? "a" : "b")) };
  const f = clm("rating ~ temp * contact + g", d as never, { levels });
  it("the aliased coefficient and the NA rows of R's grid and means", () => {
    expect(Number.isNaN(f.beta["tempwarm:contactyes"]!)).toBe(true);
    expect(Math.abs(f.beta.gb! - E9.coef[6])).toBeLessThan(1e-9);
    const rg = emmSummary(refGrid(f));
    (E9.rg.table as Record<string, unknown>[]).forEach((r, i) => {
      if (r.prediction === "NA") expect(rg.data.prediction![i]).toBeNaN();
      else expect(Math.abs(Number(rg.data.prediction![i]) - Number(r.prediction))).toBeLessThan(1e-9);
    });
    expect(emmSummary(emmeans(f, "temp", { by: "contact" })).data.emmean!.every((v) => Number.isNaN(Number(v)))).toBe(true);
    expect(emmSummary(emmeans(f, "temp", { mode: "mean.class" })).data["mean.class"]!.every((v) => Number.isNaN(Number(v)))).toBe(true);
  });
  it("joint tests of a clm fit: chi-squared with df2 Inf", () => {
    const jt = jointTests(clm("rating ~ temp * contact", wine, { levels }));
    (E9.joint as Record<string, unknown>[]).forEach((r, i) => {
      expect(Math.abs(Number(jt.data["p.value"]![i]) - Number(r["p.value"])) / Number(r["p.value"])).toBeLessThan(1e-9);
      expect(jt.data.df2![i]).toBe(Infinity);
    });
  });
});
