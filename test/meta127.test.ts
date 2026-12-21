// 1.27.0 against R's metafor 5.2.1 (R 4.6.2): rma.mh, rma.peto, rma.mv (the structures, ML and REML, fixed
// components, profile, confint, robust, predict, vcalc), rma.glmm (UM.FS, UM.RS, CM.AL, CM.EL; IRR, PLO, IRLN),
// ranktest, labbe, baujat, forest weights, emmprep and meta's level.hetstat (test/fixtures/meta127.json from
// oracle/meta127.R; the behaviour in experiments/meta127-log.md and oracle/meta127-behaviour.md).
//
// Tolerances: rma.mv's REML and ML (nlminb) and rma.glmm's likelihoods stop near the optimum, 1e-8 to 4e-5 from it in
// the estimates (observed), so those comparisons allow 5e-6 to 2e-3 (the profiles, intervals and tests follow the fit);
// the closed forms (rma.mh, rma.peto, vcalc, ranktest) are compared to 1e-12 or below.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  confintRmaMv, escalc, metabin, metagen, predictRmaMv, profileRmaMv, ranktest, rma, rmaGlmm, rmaMh, rmaMv, rmaPeto,
  robustRma, vcalc,
} from "../src/entries/tests.js";
import { baujatPlotData, forestPlotData, labbePlotData } from "../src/entries/plot.js";
import { emmeans, emmprep, emmSummary, pairs } from "../src/entries/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/meta127.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const arr = (v: unknown): number[] => ([] as unknown[]).concat(v as unknown[]).flat(3).map(num);
/** max |a - b| / max(floor, |b|), NaN pairs equal */
function rel(a: number | readonly number[], b: unknown, floor = 1e-300): number {
  const x = ([] as number[]).concat(a as number[]), y = arr(b);
  expect(x.length).toBe(y.length);
  return Math.max(0, ...x.map((v, i) => (Number.isNaN(v) && Number.isNaN(y[i]!) ? 0 : Math.abs(v - y[i]!) / Math.max(floor, Math.abs(y[i]!)))));
}
const rows = (d: Record<string, unknown>[]): Record<string, any> => Object.fromEntries(Object.keys(d[0]!).map((k) => [k, d.map((r) => r[k])]));

describe("rma.mh and rma.peto (experiment 1)", () => {
  const M = fx.mh1;
  const z = rows(M.zData), B = M.bcgData, H = M.hartData;
  const bd = { ai: B.a, bi: B.b, ci: B.c, di: B.d }, zd = { ai: z.ai, bi: z.bi, ci: z.ci, di: z.di };
  const hd = { x1i: H.x1i, t1i: H.t1i, x2i: H.x2i, t2i: H.t2i };
  const check = (name: string, f: ReturnType<typeof rmaMh>): void => {
    const r = M[name];
    for (const k of ["beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "I2", "H2", "k"] as const) expect(rel(f[k] as number, r[k], 1), `${name} ${k}`).toBeLessThan(1e-11);
    for (const k of ["MH", "MHp", "TA", "TAp", "BD", "BDp", "CO", "COp"] as const) if (r[k] !== null && r[k] !== undefined) expect(rel(f[k], r[k], 1e-300), `${name} ${k}`).toBeLessThan(5e-11);
    const s = f["fit.stats"];
    expect(rel([s.ll, s.dev, s.AIC, s.BIC, s.AICc], r.fitstats, 1)).toBeLessThan(1e-12);
    expect(rel(f.yi, r.yi, 1)).toBeLessThan(1e-13);
    expect(rel(f.vi, r.vi, 1)).toBeLessThan(1e-13);
  };
  it("dat.bcg: OR, RR, RD, correct = FALSE, level 90", () => {
    check("bcgOR", rmaMh({ measure: "OR", ...bd }));
    check("bcgRR", rmaMh({ measure: "RR", ...bd }));
    check("bcgRD", rmaMh({ measure: "RD", ...bd }));
    check("bcgORnc", rmaMh({ measure: "OR", ...bd, correct: false, level: 90 }));
  });
  it("person-time: IRR and IRD", () => {
    check("hartIRR", rmaMh({ measure: "IRR", ...hd }));
    check("hartIRD", rmaMh({ measure: "IRD", ...hd }));
  });
  it("zero cells and the corrections in pairs", () => {
    for (const m of ["OR", "RR", "RD"] as const) {
      check(`z${m}`, rmaMh({ measure: m, ...zd }));
      check(`z${m}add2`, rmaMh({ measure: m, ...zd, add: [0.5, 0.5], to: ["only0", "only0"], drop00: [true, true] }));
      check(`z${m}all`, rmaMh({ measure: m, ...zd, add: [0.5, 0.5], to: ["all", "all"], drop00: [false, false] }));
      check(`z${m}if0`, rmaMh({ measure: m, ...zd, add: [0.1, 0.25], to: ["if0all", "if0all"], drop00: [false, true] }));
      check(`z${m}none`, rmaMh({ measure: m, ...zd, to: "none" }));
    }
  });
  it("rma.peto", () => {
    check("zPeto", rmaPeto(zd));
    check("zPeto2", rmaPeto({ ...zd, add: [0.5, 0.5], to: ["all", "all"], drop00: [false, false] }));
    check("bcgPeto", rmaPeto({ ...bd, level: 99 }));
  });
  it("escalc's new measures", () => {
    for (const m of ["OR", "RR", "RD", "PETO"] as const) {
      const e = escalc(m, zd), r = M[`escZ${m}`];
      expect(rel(e.yi, r.yi, 1)).toBeLessThan(1e-13);
      expect(rel(e.vi, r.vi, 1)).toBeLessThan(1e-13);
    }
    for (const m of ["IRR", "IRD"] as const) {
      const e = escalc(m, hd), r = M[`escHart${m}`];
      expect(rel(e.yi, r.yi, 1)).toBeLessThan(1e-13);
      expect(rel(e.vi, r.vi, 1)).toBeLessThan(1e-13);
    }
  });
});

describe("rma.mv (experiment 2)", () => {
  const O = fx.mv1;
  const K = O.konst, kd = { district: K.district, school: K.school, year: K.year, study: K.study };
  const B = O.berkey, bd = { outcome: B.outcome, trial: B.trial, year: B.year };
  const I = O.ishak, id = { study: I.study, time: I.time };
  const A = O.assink, ad = { study: A.study, esid: A.esid, deltype: A.deltype };
  /** R's fit stops near the optimum (nlminb): ours is at least as high and close to it */
  const fitted = (name: string, f: ReturnType<typeof rmaMv>, tol = 2e-5): void => {
    const r = O[name];
    const ll = f["fit.stats"][f.method].ll, rll = num(r.fitstats[0]);
    expect(ll, name).toBeGreaterThanOrEqual(rll - 1e-10 * Math.abs(rll));
    expect(ll - rll, name).toBeLessThan(1e-6);
    expect(rel(f.beta, r.beta, 1e-2), `${name} beta`).toBeLessThan(tol);
    expect(rel(f.se, r.se, 1e-3), `${name} se`).toBeLessThan(tol * 5);
    for (const g of ["sigma2", "tau2", "rho", "gamma2"] as const) if (f[g].length > 0) expect(Math.max(...f[g].map((v, i) => Math.abs(v - arr(r[g])[i]!) / Math.max(1e-3, Math.abs(arr(r[g])[i]!)))), `${name} ${g}`).toBeLessThan(tol * 10);
    expect(rel(f.QE, r.QE, 1)).toBeLessThan(1e-12);
  };
  it("the objective at fixed components: ML and REML to all digits", () => {
    for (const x of O.konstFixed) {
      const s2 = arr(x.s2);
      const f = rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd, sigma2: s2 });
      const g = rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd, sigma2: s2, method: "ML" });
      expect(rel(f["fit.stats"].REML.ll, x.reml.fitstatsR[0], 1)).toBeLessThan(1e-13);
      expect(rel(g["fit.stats"].ML.ll, x.ml.fitstats[0], 1)).toBeLessThan(1e-13);
      expect(rel(f.beta, x.reml.beta, 1)).toBeLessThan(1e-12);
      expect(rel(f.se, x.reml.se, 1)).toBeLessThan(1e-12);
      const s = f["fit.stats"].REML;
      expect(rel([s.ll, s.dev, s.AIC, s.BIC, s.AICc], x.reml.fitstatsR, 1)).toBeLessThan(1e-12);
      const t = g["fit.stats"].ML;
      expect(rel([t.ll, t.dev, t.AIC, t.BIC, t.AICc], x.ml.fitstats, 1)).toBeLessThan(1e-12);
    }
    const f = rmaMv(B.yi, B.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", data: bd, tau2: [0.02, 0.01], rho: 0.5 });
    expect(rel(f["fit.stats"].REML.ll, O.berkeyFixed.fitstats[0], 1)).toBeLessThan(1e-13);
    expect(rel(f.beta, O.berkeyFixed.beta, 1)).toBeLessThan(1e-13);
    const g = rmaMv(I.yi, I.vi, { mods: "~ factor(time) - 1", random: "~ time | study", struct: "AR", data: id, tau2: 30, rho: 0.7 });
    expect(rel(g["fit.stats"].REML.ll, O.ishakARfixed.fitstats[0], 1)).toBeLessThan(1e-13);
    const e = rmaMv(B.yi, B.V, { mods: "~ outcome - 1", data: bd });
    expect(rel(e.beta, O.berkeyFE.beta, 1)).toBeLessThan(1e-13);
    expect(rel(e.QM, O.berkeyFE.QM, 1)).toBeLessThan(1e-13);
  });
  it("nested and listed sigma2 terms, moderators, t and contain df", () => {
    fitted("konstREML", rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd }));
    fitted("konstML", rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd, method: "ML" }));
    fitted("konstHalf", rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd, sigma2: [null, 0.03] }));
    fitted("konstMods", rmaMv(K.yi, K.vi, { mods: "~ year", random: "~ 1 | district/school", data: kd }));
    const t = rmaMv(K.yi, K.vi, { mods: "~ year", random: "~ 1 | district/school", data: kd, test: "t" });
    fitted("konstModsT", t);
    expect(t.ddf).toEqual(arr(O.konstModsT.ddf));
    const c = rmaMv(K.yi, K.vi, { mods: "~ year", random: "~ 1 | district/school", data: kd, dfs: "contain" });
    fitted("konstModsC", c);
    expect(c.ddf).toEqual(arr(O.konstModsC.ddf));
    fitted("konstList", rmaMv(K.yi, K.vi, { random: ["~ 1 | district", "~ 1 | study"], data: kd }));
    fitted("konstInner", rmaMv(K.yi, K.vi, { random: "~ school | district", data: kd }));
  });
  it("the structures of ~ inner | outer", () => {
    for (const s of ["UN", "CS", "HCS", "ID", "DIAG"] as const) fitted(`berkey${s}`, rmaMv(B.yi, B.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: s, data: bd }));
    fitted("berkeyUNml", rmaMv(B.yi, B.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", data: bd, method: "ML" }));
    fitted("berkeyFixedRho", rmaMv(B.yi, B.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", data: bd, rho: 0.9 }));
    fitted("berkeyYear", rmaMv(B.yi, B.V, { mods: "~ outcome + outcome:I(year - 1983) - 1", random: "~ outcome | trial", struct: "UN", data: bd, btt: [3, 4] }));
    for (const s of ["AR", "HAR", "CS", "HCS", "UN"] as const) fitted(`ishak${s}`, rmaMv(I.yi, I.vi, { mods: "~ factor(time) - 1", random: "~ time | study", struct: s, data: id }));
    fitted("ishakARml", rmaMv(I.yi, I.vi, { mods: "~ factor(time) - 1", random: "~ time | study", struct: "AR", data: id, method: "ML" }));
    fitted("assink3", rmaMv(A.yi, A.vi, { random: "~ 1 | study/esid", data: ad }));
    fitted("assinkTwo", rmaMv(A.yi, A.vi, { random: ["~ deltype | study", "~ esid | study"], struct: ["CS", "ID"], data: ad }));
    const d = rmaMv(A.yi, A.vi, { mods: "~ deltype", random: "~ 1 | study/esid", data: ad, dfs: "contain" });
    fitted("assinkDel", d);
    expect(d.ddf).toEqual(arr(O.assinkDel.ddf));
  });
});

describe("profile, confint, robust, predict, vcalc (experiment 3)", () => {
  const O = fx.mv1, P = fx.mv2;
  const K = O.konst, kd = { district: K.district, school: K.school, year: K.year, study: K.study };
  const B = O.berkey, bd = { outcome: B.outcome, trial: B.trial };
  const f = rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: kd });
  const fm = rmaMv(K.yi, K.vi, { mods: "~ year", random: "~ 1 | district/school", data: kd });
  const g = rmaMv(B.yi, B.V, { mods: "~ outcome - 1", random: "~ outcome | trial", struct: "UN", data: bd });
  it("robust: CR1 and CR0, rma.mv and rma", () => {
    const chk = (name: string, r: ReturnType<typeof robustRma>, tol: number): void => {
      const R = P[name];
      for (const k of ["beta", "se", "pval", "ci.lb", "ci.ub", "QM", "QMp"] as const) expect(rel(r[k] as number[], R[k], 1e-3), `${name} ${k}`).toBeLessThan(tol);
      expect(r.ddf.every((d) => d === arr(R.ddf)[0])).toBe(true);
    };
    chk("robMv", robustRma(f, K.district), 1e-6);
    chk("robMvMods", robustRma(fm, K.district), 1e-6);
    chk("robMvMods0", robustRma(fm, K.district, { adjust: false }), 1e-6);
    chk("robMvSchool", robustRma(fm, K.study), 1e-6);
    chk("robUN", robustRma(g, B.trial), 1e-6);
    const C = P.bcg;
    chk("robUni", robustRma(rma(C.yi, C.vi, { mods: "~ ablat", data: { ablat: C.ablat } }), C.alloc), 1e-12);
  });
  it("predict", () => {
    const chk = (name: string, r: ReturnType<typeof predictRmaMv>): void => {
      for (const k of ["pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub"] as const) expect(rel(r[k], P[name][k], 1e-2), `${name} ${k}`).toBeLessThan(5e-6);
    };
    chk("predMv", predictRmaMv(f));
    chk("predMvMods", predictRmaMv(fm, { newmods: [1980, 1990] }));
    chk("predUN", predictRmaMv(g, { newmods: [[1, 0], [0, 1]] }));
    chk("predUNtau", predictRmaMv(g, { newmods: [[1, 0], [0, 1]], tau2Levels: [1, 2] }));
    chk("predRob", predictRmaMv(fm, { newmods: [1985], robust: robustRma(fm, K.district) }));
  });
  it("confint: profile-likelihood intervals at the cut (R's root search is looser)", () => {
    const ci = confintRmaMv(f);
    ci.random.forEach((r, i) => expect(rel([r.estimate, r["ci.lb"], r["ci.ub"]], P.ciS[String(i + 1)].random[0], 1)).toBeLessThan(1e-3));
    const c1 = confintRmaMv(f, { sigma2: 1, level: 90 });
    expect(rel([c1.random[0]!["ci.lb"], c1.random[0]!["ci.ub"]], arr(P.ciS1.random[0]).slice(1), 1)).toBeLessThan(2e-3);
    // the limits are where the profile is qchisq(level, 1) / 2 below the maximum
    const ll0 = f["fit.stats"].REML.ll;
    for (const lim of [ci.random[0]!["ci.lb"], ci.random[0]!["ci.ub"]]) {
      const p = profileRmaMv(f, { sigma2: 1, steps: [lim, lim * 1.0000001] });
      expect(Math.abs(p.ll[0]! - (ll0 - 3.841458820694124 / 2))).toBeLessThan(1e-7);
    }
    const cu = confintRmaMv(g);
    expect(cu.random[2]!["ci.ub"]).toBe(1);
    expect(rel(cu.random.map((r) => r["ci.ub"]), [0, 1, 2].map((i) => arr(P.ciUN[String(i + 1)].random[0])[2]), 1)).toBeLessThan(1e-4);
  });
  it("profile: the default range and the values", () => {
    const p1 = profileRmaMv(f, { sigma2: 1 });
    expect(rel(p1.x, P.profS1.x, 1e-3)).toBeLessThan(1e-6);
    expect(rel(p1.ll, P.profS1.ll, 1)).toBeLessThan(1e-7);
    const p2 = profileRmaMv(f, { sigma2: 2, steps: 7, xlim: [0.01, 0.08] });
    expect(rel(p2.ll, P.profS2.ll, 1)).toBeLessThan(1e-9);
    const pr = profileRmaMv(g, { rho: 1 });
    expect(rel(pr.x, P.profRho.x, 1e-2)).toBeLessThan(1e-5);
    expect(rel(pr.ll, P.profRho.ll, 1)).toBeLessThan(1e-7);
    const pt = profileRmaMv(g, { tau2: 2 });
    expect(rel(pt.x, P.profTau.x, 1e-3)).toBeLessThan(1e-5);
    const E = fx.edge1;
    expect(rel(profileRmaMv(g, { tau2: 1, steps: 3 }).x, E.profT1.x, 1e-3)).toBeLessThan(1e-5);
    expect(rel(profileRmaMv(g, { tau2: 2, steps: 3 }).x, E.profT2.x, 1e-3)).toBeLessThan(1e-5);
  });
  it("vcalc: the products of the correlations, and the warnings", () => {
    const D = rows(P.vdata), vi = D.vi as number[];
    const base = { cluster: D.study as number[] };
    const V = (name: string, opt: Record<string, unknown>, warn: string[]): void => {
      const r = vcalc(vi, { ...base, ...opt });
      expect(rel(r.V.flat(), P[name], 1), name).toBeLessThan(1e-14);
      expect(r.warnings, name).toEqual(warn);
    };
    const w = (c: string): string => `The var-cov matrix appears to be not positive definite in cluster ${c}.`;
    V("vObs", { obs: D.obs, rho: 0.6 }, [w("3")]);
    V("vType", { type: D.type, rho: 0.4 }, [w("1"), w("3")]);
    V("vTypeObs", { type: D.type, obs: D.obs, rho: [0.6, 0.3] }, []);
    V("vTime", { time1: D.time, phi: 0.8 }, [w("1"), w("3")]);
    V("vTimeObs", { obs: D.obs, time1: D.time, rho: 0.5, phi: 0.9 }, []);
    V("vGrp", { grp1: D.grp1, grp2: D.grp2 }, [w("1"), w("3")]);
    V("vGrpW", { grp1: D.grp1, grp2: D.grp2, w1: D.w1, w2: D.w2 }, [w("1"), w("3")]);
    V("vSub", { subgroup: D.sub, obs: D.obs, rho: 0.6 }, [w("3.1")]);
    V("vObsType2", { obs: D.obs, type: D.type, time1: D.time, rho: [0.7, 0.2], phi: 0.5 }, []);
    V("vGrpObs", { obs: D.obs, grp1: D.grp1, grp2: D.grp2, w1: D.w1, w2: D.w2, rho: 0.5 }, [w("3")]);
  });
});

describe("rma.glmm (experiment 4)", () => {
  const O = fx.glmm1;
  const B = O.bcg, bd = { ai: B.ai, bi: B.bi, ci: B.ci, di: B.di };
  /** R's glmer (and nlminb) stop near the optimum: the tolerances are those of the case */
  const chk = (name: string, f: ReturnType<typeof rmaGlmm>, tol: number, tolSe = tol, tolW = tol): void => {
    const r = O[name];
    expect(rel(f.beta, r.beta, 1e-2), `${name} beta`).toBeLessThan(tol);
    expect(rel(f.se, r.se, 1e-2), `${name} se`).toBeLessThan(tolSe);
    expect(Math.abs(f.tau2 - num(r.tau2)) / Math.max(1e-3, num(r.tau2)), `${name} tau2`).toBeLessThan(tol * 10);
    if (r.sigma2 !== null) expect(rel(f.sigma2, r.sigma2, 1e-3), `${name} sigma2`).toBeLessThan(tol * 10);
    expect(rel(f["QE.LRT"], r["QE.LRT"], 1), `${name} LRT`).toBeLessThan(tol);
    expect(rel(f["QE.Wld"], r["QE.Wld"], 1), `${name} Wld`).toBeLessThan(tolW);
    expect(rel([f.I2, f.H2], [r.I2, r.H2], 1), `${name} I2`).toBeLessThan(tol * 10);
    const s = f["fit.stats"];
    expect(rel([s.ll, s.dev, s.AIC, s.BIC, s.AICc], r.fitstats, 1), `${name} fit.stats`).toBeLessThan(tol * 10);
    expect(f.k).toBe(num(r.k));
  };
  it("OR: the four models, ML and EE", () => {
    chk("bcgUM.FSML", rmaGlmm({ measure: "OR", ...bd }), 5e-5);
    chk("bcgUM.FSEE", rmaGlmm({ measure: "OR", ...bd, method: "EE" }), 1e-10, 5e-6);
    chk("bcgUM.RSML", rmaGlmm({ measure: "OR", ...bd, model: "UM.RS" }), 2e-4, 1e-2, 1e-2);
    chk("bcgUM.RSEE", rmaGlmm({ measure: "OR", ...bd, model: "UM.RS", method: "EE" }), 5e-5);
    chk("bcgCM.ALML", rmaGlmm({ measure: "OR", ...bd, model: "CM.AL" }), 5e-5);
    chk("bcgCM.ALEE", rmaGlmm({ measure: "OR", ...bd, model: "CM.AL", method: "EE" }), 1e-10, 1e-10, 1e-7);
    // CM.EL: R's QE.Wld depends on its optimizer (experiment 6): the exact value 163.089 is R's own computation
    const ml = rmaGlmm({ measure: "OR", ...bd, model: "CM.EL" });
    chk("bcgCM.ELML", ml, 5e-5, 5e-4, Infinity);
    // (R's uniroot on BiasedUrn's mean has its own tolerance)
    expect(rel(ml["QE.Wld"], fx.edge1.cmelWald, 1)).toBeLessThan(2e-6);
    chk("bcgCM.ELEE", rmaGlmm({ measure: "OR", ...bd, model: "CM.EL", method: "EE" }), 1e-5, 1e-3, Infinity);
  });
  it("UM.RS with cor, nAGQ 1, coding 1, a moderator, test t", () => {
    const c = rmaGlmm({ measure: "OR", ...bd, model: "UM.RS", cor: true });
    // AIC counts the correlation (R does not: Choice 6)
    expect(c["fit.stats"].AIC - (-2 * num(O.bcgUMRScor.fitstats[0]) + 8)).toBeGreaterThan(1.99);
    expect(rel(c.beta, O.bcgUMRScor.beta, 1)).toBeLessThan(2e-4);
    chk("bcgUMFSagq1", rmaGlmm({ measure: "OR", ...bd, nAGQ: 1 }), 3e-4);
    chk("bcgUMFScod1", rmaGlmm({ measure: "OR", ...bd, coding: 1 }), 2e-5);
    chk("bcgUMFSmod", rmaGlmm({ measure: "OR", ...bd, mods: B.ablat }), 1e-10);
    chk("bcgUMFSt", rmaGlmm({ measure: "OR", ...bd, test: "t" }), 5e-5);
  });
  it("IRR, PLO, IRLN", () => {
    const H = O.hart;
    chk("hartUM.FS", rmaGlmm({ measure: "IRR", ...H }), 1e-10);
    chk("hartUM.RS", rmaGlmm({ measure: "IRR", ...H, model: "UM.RS" }), 5e-5, 5e-5, 5e-2);
    chk("hartCM.EL", rmaGlmm({ measure: "IRR", ...H, model: "CM.EL" }), 1e-9, 1e-9, 1e-5);
    chk("pritzPLO", rmaGlmm({ measure: "PLO", ...O.pritz }), 5e-5);
    chk("pritzPLOee", rmaGlmm({ measure: "PLO", ...O.pritz, method: "EE" }), 1e-10, 5e-6, 1e-7);
    chk("hartIRLN", rmaGlmm({ measure: "IRLN", xi: H.x1i, ti: H.t1i }), 5e-5);
  });
  it("zero tables, drop00 TRUE and FALSE", () => {
    const z = rows(O.zData), zd = { ai: z.ai, bi: z.bi, ci: z.ci, di: z.di };
    chk("zUM.FS", rmaGlmm({ measure: "OR", ...zd }), 5e-5);
    chk("zUM.FSkeep", rmaGlmm({ measure: "OR", ...zd, drop00: false }), 2e-4, 1e-2, 1e-6);
    chk("zCM.EL", rmaGlmm({ measure: "OR", ...zd, model: "CM.EL" }), 1e-5, 5e-2, 1e-3);
    chk("zCM.AL", rmaGlmm({ measure: "OR", ...zd, model: "CM.AL" }), 5e-5);
    chk("zCM.ALkeep", rmaGlmm({ measure: "OR", ...zd, model: "CM.AL", drop00: false }), 5e-4);
  });
});

describe("ranktest, labbe, baujat, weights, emmprep, level.hetstat (experiment 5)", () => {
  const O = fx.misc1, C = O.bcg;
  const bd = { ai: C.ai, bi: C.bi, ci: C.ci, di: C.di };
  it("ranktest: exact without ties (also k = 60), normal with ties", () => {
    for (const [k, y, v] of [["rank", C.yi, C.vi], ["rankTies", O.tieData.yi, O.tieData.vi], ["rankBig", O.bigData.yi, O.bigData.vi]] as const) {
      const r = ranktest(y, { vi: v });
      expect(rel([r.tau, r.pval], [O[k].tau, O[k].pval], 1e-300), k).toBeLessThan(1e-12);
      expect(r.pValue, k).toBe(r.pval);
    }
    const s = ranktest(C.yi, { sei: (C.vi as number[]).map(Math.sqrt) });
    expect(rel(s.pval, O.rankSei.pval)).toBeLessThan(1e-12);
    expect(rel(ranktest(rma(C.yi, C.vi)).pval, O.rankFit.pval)).toBeLessThan(1e-12);
    expect(rel([ranktest([0.1, 0.3, 0.2], { vi: [0.01, 0.02, 0.03] }).tau, ranktest([0.1, 0.3], { vi: [0.01, 0.02] }).pval], [fx.edge1.rank3.tau, fx.edge1.rank2.pval], 1)).toBeLessThan(1e-14);
  });
  it("labbe and baujat", () => {
    const fm = rmaMh({ measure: "OR", ...bd });
    const lb = (r: ReturnType<typeof labbePlotData>, R: any): void => {
      expect(rel(r.layers.studies.map((s) => s.x), R.x, 1)).toBeLessThan(1e-14);
      expect(rel(r.layers.studies.map((s) => s.y), R.y, 1)).toBeLessThan(1e-14);
    };
    lb(labbePlotData(fm), O.labbeMH);
    lb(labbePlotData(fm, { flip: true }), O.labbeMHflip);
    const H = { x1i: [9, 8, 3, 6, 7, 20], t1i: [413, 263, 487, 237, 489, 507], x2i: [19, 19, 13, 9, 23, 50], t2i: [398, 245, 435, 241, 483, 405] };
    const li = labbePlotData(rmaMh({ measure: "IRR", ...H }));
    lb(li, O.labbeIRR);
    expect(rel(li.layers.studies.map((s) => s.size), O.labbeIRR.cex, 1)).toBeLessThan(1e-14);
    const bj = (r: ReturnType<typeof baujatPlotData>, R: any): void => {
      expect(rel(r.layers.studies.map((s) => s.x), R.x, 1e-6)).toBeLessThan(1e-11);
      expect(rel(r.layers.studies.map((s) => s.y), R.y, 1e-6)).toBeLessThan(1e-9);
    };
    bj(baujatPlotData(fm), O.baujatMH);
    bj(baujatPlotData(rmaPeto(bd)), O.baujatPeto);
    bj(baujatPlotData(rma(C.yi, C.vi)), O.baujatUni);
    bj(baujatPlotData(rma(C.yi, C.vi, { mods: C.ablat })), O.baujatUniMods);
  });
  it("the forest weights", () => {
    const w = (f: Parameters<typeof forestPlotData>[0]): number[] => forestPlotData(f).layers.studies.map((s) => s.weight);
    expect(rel(w(rmaMh({ measure: "OR", ...bd })), O.wMH, 1)).toBeLessThan(1e-13);
    expect(rel(w(rmaMh({ measure: "RD", ...bd })), O.wMH2, 1)).toBeLessThan(1e-13);
    expect(rel(w(rmaPeto(bd)), O.wPeto, 1)).toBeLessThan(1e-13);
    const K = fx.mv1.konst;
    expect(rel(w(rmaMv(K.yi, K.vi, { random: "~ 1 | district/school", data: { district: K.district, school: K.school } })), O.wMv, 1)).toBeLessThan(1e-6);
  });
  it("emmprep", () => {
    const data = { alloc: C.alloc, ablat: C.ablat };
    const sm = (s: ReturnType<typeof emmSummary>, R: any, cols: string[]): void => {
      for (const c of cols) expect(rel(s.data[c] as number[], R[c], 1), c).toBeLessThan(5e-11);
    };
    const f1 = rma(C.yi, C.vi, { mods: "~ alloc", data });
    sm(emmSummary(emmeans(emmprep(f1), "alloc")), O.emmAlloc, ["emmean", "SE", "asymp.LCL", "asymp.UCL"]);
    sm(emmSummary(emmeans(emmprep(f1, { measure: "RR" }), "alloc"), { type: "response" }), O.emmAllocResp, ["response", "SE", "asymp.LCL", "asymp.UCL"]);
    const f2 = rma(C.yi, C.vi, { mods: "~ alloc + ablat", data, test: "knha" });
    sm(emmSummary(emmeans(emmprep(f2), "alloc")), O.emmKnha, ["emmean", "SE", "df", "lower.CL", "upper.CL"]);
    sm(emmSummary(pairs(emmeans(emmprep(f2), "alloc"))), O.emmKnhaPairs, ["estimate", "SE", "t.ratio", "p.value"]);
    const f3 = rma(escalc("RR", bd), { mods: "~ alloc", data });
    sm(emmSummary(emmeans(emmprep(f3), "alloc"), { type: "response" }), O.emmMeasure, ["response", "SE", "asymp.LCL", "asymp.UCL"]);
  });
  it("meta's heterogeneity intervals at level.hetstat, whatever level is", () => {
    const se = (C.vi as number[]).map(Math.sqrt);
    const keys = ["lower.tau2", "upper.tau2", "lower.H", "upper.H", "lower.I2", "upper.I2"] as const;
    const m0 = metagen(C.yi, se), m1 = metagen(C.yi, se, { level: 0.8 }), m2 = metagen(C.yi, se, { levelHetstat: 0.8 });
    // (tau2's Q-profile limits: R's root search, 1e-4)
    for (const [m, R] of [[m0, O.het.default], [m1, O.het.level], [m2, O.het.hetstat]] as const) expect(rel(keys.map((k) => m[k]), keys.map((k) => R[k]), 1)).toBeLessThan(1e-4);
    expect(rel([m1["lower.I2"], m1["upper.I2"]], [m0["lower.I2"], m0["upper.I2"]], 1)).toBe(0);
    const mb = metabin(C.ai, (C.ai as number[]).map((a, i) => a + C.bi[i]), C.ci, (C.ci as number[]).map((c, i) => c + C.di[i]), { level: 0.8 });
    expect(rel(keys.map((k) => mb[k]), keys.map((k) => O.hetBin[k]), 1)).toBeLessThan(1e-4);
  });
});
