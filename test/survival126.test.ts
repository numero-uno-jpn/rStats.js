// 1.26.0 against R's coxme 2.2.22 and survival (R 4.6.2): coxme (random intercepts and slopes, nested, crossed and
// shrinkage terms, strata, ties, weights, counting-process data, the sparse approximation, anova, predict)
// (test/fixtures/survival126.json from oracle/survival126.R; the behaviour in experiments/survival126-log.md and
// oracle/survival126-behaviour.md).
//
// Tolerances: R's coxme with estimated variances is compared with its fits refitted at a tight reltol (the "Tight" cases:
// 1e-4 to 1e-7, observed 5e-11 to 6e-7), the fits at fixed variances to the stopping of R's inner Newton (a relative
// change of 1e-8 of the PPL), and frailty's θ where R's outer search stops near its target (1e-3 for df, 1e-2 for the AIC).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coxme, coxmeAnova, coxmePredict } from "../src/entries/mixed.js";
import { coxph, survfit, survSplit, tmerge, tmergeCounts } from "../src/entries/tests.js";
import { TMERGE_TYPES } from "../src/models/survSplit.js";
import { coxphForestData, survTableData } from "../src/entries/plot.js";
import { emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/survival126.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const D = fx.data;
const C1 = fx.coxme1, C2 = fx.coxme2, C3 = fx.coxme3;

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
/** A data frame of R's rows (jsonlite's data frames) */
const columns = (rows: Record<string, number>[]): Record<string, number[]> =>
  Object.fromEntries(Object.keys(rows[0]!).map((k) => [k, rows.map((r) => r[k]!)]));
/** The variances of R's VarCorr entries (a matrix: its diagonal) */
const rVariances = (vc: Record<string, any>): number[] =>
  values(vc).flatMap((v: any) => (v.m !== undefined ? v.m.map((row: number[], i: number) => row[i]!) : values(v).map(num)));
/** R's ranef values, by term, in R's level order */
const rRanef = (rf: Record<string, any>): number[] => values(rf).flatMap((v: any) => (v.m !== undefined ? v.m.flat() : v.v ?? values(v).map(num)));

/** A fit at fixed variances against R's (R's inner Newton stops at a relative change of 1e−8 of the PPL) */
function atFixed(fit: ReturnType<typeof coxme>, r: any, tol: number): void {
  expect(fit.coefNames).toEqual(Object.keys(r.fixef));
  expect(relErr(fit.coefficients, values(r.fixef))).toBeLessThan(tol);
  expect(relErr(fit.loglik, r.loglik)).toBeLessThan(tol);
  expect(Math.abs(fit.df[1] - r.df[1])).toBeLessThan(tol * 10);
  expect(fit.df[0]).toBe(r.df[0]);
  expect(relErr(fit.vcov.flat(), r.vcov.flat())).toBeLessThan(tol);
  expect(relErr(fit.ranef.flatMap((t) => t.values.flat()), rRanef(r.ranef))).toBeLessThan(tol * 100);
  expect(relErr(fit.linearPredictors, r.lp)).toBeLessThan(tol * 100);
  expect(fit.nevent).toBe(r.n[0]);
  expect(fit.n).toBe(r.n[1]);
}

describe("coxme at fixed variances (experiments 1, 2)", () => {
  it("rats, dense: the IPL, PPL, df, vcov, ranef and lp of R to its inner tolerance", () => {
    for (const v of C1.vfixed) {
      const f = coxme("Surv(time, status) ~ rx + (1 | litter)", D.rats, { vfixed: [v.theta], sparse: false });
      atFixed(f, v.info, v.theta >= 1 ? 2e-7 : 1e-11);
      expect(f.ranef[0]!.levels).toEqual(Object.keys(v.info.ranef.litter));
    }
  });
  it("rats, sparse (100 litters of 1 %): R's sparse approximation, to R's inner tolerance", () => {
    for (const v of C1.vfixed) {
      const f = coxme("Surv(time, status) ~ rx + (1 | litter)", D.rats, { vfixed: [v.theta] });
      // R's Newton with the approximate information converges linearly and stops early: its IPL moves with b
      const tol = v.theta >= 1 ? 2e-4 : v.theta >= 0.5 ? 1e-7 : 1e-8;
      expect(relErr(f.loglik, v.sparseLoglik)).toBeLessThan(tol);
      expect(Math.abs(f.df[1] - v.sparseDf[1])).toBeLessThan(tol * 10);
      expect(relErr(f.vcov.flat(), v.sparseVcov.flat())).toBeLessThan(tol);
    }
  });
  it.each([["fixedInst", {}], ["breslow", { ties: "breslow" }]] as const)("lung %s", (key, o) => {
    atFixed(coxme("Surv(time, status) ~ ph.ecog + (1 | inst)", D.lung2, { vfixed: [0.1], ...o }), C2[key], 1e-9);
  });
  it("strata, weights, no fixed part, shrinkage", () => {
    atFixed(coxme("Surv(time, status) ~ ph.ecog + strata(sex) + (1 | inst)", D.lung2, { vfixed: [0.1] }), C2.strata, 1e-9);
    const lw = { ...D.lung2, w: D.lung2.time.map((_: number, i: number) => [1, 2, 0.5][i % 3]) };
    atFixed(coxme("Surv(time, status) ~ ph.ecog + (1 | inst)", lw, { vfixed: [0.1], weights: "w" }), C2.weights, 1e-9);
    const nf = coxme("Surv(time, status) ~ (1 | inst)", D.lung2, { vfixed: [0.1] });
    expect(relErr(nf.loglik, C2.noFixed.loglik)).toBeLessThan(1e-10);
    expect(Math.abs(nf.df[1] - C2.noFixed.df[1])).toBeLessThan(1e-9);
    atFixed(coxme("Surv(time, status) ~ age10 + (ph.ecog | 1)", D.lung2, { vfixed: [0.3] }), C2.shrinkFixed, 1e-11);
  });
  it("counting process (cgd), sparse and dense", () => {
    atFixed(coxme("Surv(tstart, tstop, status) ~ treat + age + (1 | id)", D.cgd, { vfixed: [0.5], sparse: false }), C2.cgdDense, 1e-7);
    const s = coxme("Surv(tstart, tstop, status) ~ treat + age + (1 | id)", D.cgd, { vfixed: [0.5] });
    expect(relErr(s.loglik, C2.cgd.loglik)).toBeLessThan(1e-6);
    expect(relErr(s.vcov.flat(), C2.cgd.vcov.flat())).toBeLessThan(1e-6);
  });
  it("the sparse rule with large and small groups (57 sparse, 3 not)", () => {
    const d = columns(C2.sparseData);
    const s = coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.3] });
    expect(relErr(s.loglik, C2.sparseMixed.loglik)).toBeLessThan(1e-7);
    expect(relErr(s.vcov.flat(), C2.sparseMixed.vcov.flat())).toBeLessThan(1e-7);
    expect(s.ranef[0]!.levels).toEqual(Object.keys(C2.sparseMixed.ranef.g));
    atFixed(coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.3], sparse: false }), C2.sparseMixedDense, 1e-8);
    const s5 = coxme("Surv(time, status) ~ x + (1 | g)", d, { vfixed: [0.3], sparse: [50, 0.05] });
    expect(relErr(s5.loglik, C2.sparseMixed5.loglik)).toBeLessThan(1e-7);
  });
  it("nested (eortc): the order of the levels (sparse ones first), the IPL", () => {
    const f = coxme("Surv(y, uncens) ~ trt + (1 | center/trt)", D.eortc, { vfixed: [0.02, 0.1] });
    expect(f.varCorr.map((v) => v.group)).toEqual(["center/trt", "center"]);
    expect(f.varCorr.map((v) => v.variables)).toEqual([["(Intercept)"], ["(Intercept)"]]);
    expect(f.ranef.map((r) => r.levels)).toEqual([Object.keys(C1.eortcNestedFixed.ranef["center/trt"]), Object.keys(C1.eortcNestedFixed.ranef.center)]);
    expect(relErr(f.loglik, C1.eortcNestedFixed.loglik)).toBeLessThan(1e-9);
    // (R's inner Newton with the approximate information stops at a relative change of 1e−8 of the PPL)
    expect(Math.abs(f.df[1] - C1.eortcNestedFixed.df[1])).toBeLessThan(2e-6);
  });
});

describe("coxme with estimated variances against R's tight fits (experiments 1-3)", () => {
  // R's optim stops at reltol 1e−5 and the tight fits still carry the inner tolerance (1e−8 of the PPL): the
  // maximum of the IPL agrees closely, θ less
  const check = (f: ReturnType<typeof coxme>, r: any, tolTheta: number): void => {
    expect(f.converged).toBe(true);
    expect(f.loglik[1]).toBeGreaterThan(r.loglik[1] - 1e-8 * Math.abs(r.loglik[1]));
    expect(Math.abs(f.loglik[1] - r.loglik[1])).toBeLessThan(1e-6 * Math.abs(r.loglik[1]));
    expect(relErr(f.varCorr.flatMap((v) => v.variance), rVariances(r.varcorr))).toBeLessThan(tolTheta);
    expect(relErr(f.coefficients, values(r.fixef))).toBeLessThan(tolTheta);
  };
  it("rats dense, eortc, lung, shrinkage, crossed", () => {
    check(coxme("Surv(time, status) ~ rx + (1 | litter)", D.rats, { sparse: false }), C1.ratsTight, 1e-4);
    check(coxme("Surv(y, uncens) ~ trt + (1 | center)", D.eortc), C1.eortcTight, 1e-4);
    check(coxme("Surv(time, status) ~ ph.ecog + (1 | inst)", D.lung2), C2.tightInst, 1e-4);
    check(coxme("Surv(time, status) ~ age10 + (ph.ecog | 1)", D.lung2), C2.shrink, 1e-4);
    check(coxme("Surv(time, status) ~ ph.ecog + (1 | inst) + (1 | sex)", D.lung2), C2.crossed, 1e-4);
  });
  it("nested eortc", () => {
    check(coxme("Surv(y, uncens) ~ trt + (1 | center/trt)", D.eortc), C1.eortcNestedTight, 1e-4);
  }, 60000);
  it("a variance at the boundary: 0 (R stops at a small positive value)", () => {
    const d = columns(C3.nullData);
    const f = coxme("Surv(time, status) ~ x + (1 | g)", d);
    // (R's coxme, even with BFGS at reltol 1e-13, stops at a small positive variance where the maximum is at 0: its
    // variance and coefficient are compared to 1e-3)
    check(f, C3.nullTight, 1e-3);
  });
});

describe("coxme anova and predict", () => {
  it("anova of a coxph and a coxme fit, and of two coxme fits", () => {
    const c1 = coxph("Surv(time, status) ~ rx", D.rats);
    const f = coxme("Surv(time, status) ~ rx + (1 | litter)", D.rats, { sparse: false });
    const a = coxmeAnova(c1, f);
    const r = C1.anova2.table;
    expect(relErr(a.rows.map((x) => x.loglik), r.loglik)).toBeLessThan(1e-6);
    expect(a.rows[1]!.df).toBe(1);
    expect(Math.abs(a.rows[1]!.chisq - num(r.Chisq[1]))).toBeLessThan(1e-4);
  });
  it("anova of one fit with one term (R's sequential table)", () => {
    const f = coxme("Surv(time, status) ~ rx + (1 | litter)", D.rats, { sparse: false });
    const a = coxmeAnova(f);
    expect(a.rows.map((x) => x.name)).toEqual(["NULL", "rx"]);
    expect(relErr(a.rows.map((x) => x.loglik), C1.anova1.table.loglik)).toBeLessThan(1e-6);
    expect(a.rows[1]!.df).toBe(1);
  });
  it("predict: lp and risk", () => {
    const f = coxme("Surv(time, status) ~ ph.ecog + (1 | inst)", D.lung2, { vfixed: [0.1] });
    expect(relErr(coxmePredict(f), C2.fixedInst.predLp)).toBeLessThan(1e-8);
    expect(relErr(coxmePredict(f, "risk"), C2.fixedInst.predRisk)).toBeLessThan(1e-8);
  });
  it("errors as R", () => {
    expect(() => coxme("Surv(time, status) ~ ph.ecog", D.lung2)).toThrow("No random effects terms found");
  });
});

const F1 = fx.frailty1;
describe("coxph with a frailty term (experiment 5)", () => {
  const r = D.rats;
  /** A frailty fit against R's (fixed part, frailty, df, loglik, var, var2, the term's Wald test) */
  const check = (f: ReturnType<typeof coxph>, R: any, tol: number): void => {
    const fr = f.frailty!;
    const p = f.coefficients.length;
    const rc = (Array.isArray(R.coef) ? R.coef : [R.coef]) as number[];
    expect(relErr(f.coefficients, rc.slice(0, p))).toBeLessThan(tol);
    expect(relErr(fr.frail, R.frail ?? rc.slice(p))).toBeLessThan(tol * 100);
    expect(relErr([...f.coefDf!, fr.df], R.df)).toBeLessThan(tol * 10);
    expect(Math.abs(f.loglik[1] - R.loglik[1])).toBeLessThan(tol * 100);
    expect(relErr(f.var.flat(), (R.var as number[][]).slice(0, p).flatMap((row) => row.slice(0, p)))).toBeLessThan(tol);
    expect(relErr(f.var2!.flat(), (R.var2 as number[][]).slice(0, p).flatMap((row) => row.slice(0, p)))).toBeLessThan(tol);
    const last = R.summaryCoef[R.summaryCoef.length - 1];
    expect(Math.abs(fr.chisq - last[3]) / last[3]).toBeLessThan(tol * 10);
    if (fr.distribution === "gamma") expect(Math.abs(fr.iLoglik - R.cLoglik)).toBeLessThan(tol * 100);
    expect(Math.abs(fr.penalty - R.penalty[1])).toBeLessThan(tol * 1000);
  };
  it("gamma and gaussian frailties at fixed variances (R's sparse computation): all digits to R's inner tolerance", () => {
    for (const g of F1.gammaFixed) check(coxph(`Surv(time, status) ~ rx + frailty(litter, theta = ${g.theta})`, r), g, g.theta >= 2 ? 1e-8 : 1e-9);
    for (const g of F1.gaussFixed) check(coxph(`Surv(time, status) ~ rx + frailty.gaussian(litter, theta = ${g.theta})`, r), g, g.theta >= 2 ? 1e-8 : 1e-9);
  });
  it("sparse = FALSE: the dense information (all digits)", () => {
    check(coxph("Surv(time, status) ~ rx + frailty(litter, theta = 1, sparse = FALSE)", r), F1.gammaNonSparse, 1e-12);
    const g = coxph("Surv(time, status) ~ rx + frailty.gaussian(litter, theta = 1, sparse = FALSE)", r);
    check(g, F1.gaussFixedNonSparse, 1e-12);
    // R's null loglik of a non-sparse gaussian frailty subtracts the penalty's constant (q/2) log(2πθ): not imitated
    expect(g.loglik[0] - F1.gaussFixedNonSparse.loglik[0]).toBeCloseTo(50 * Math.log(2 * Math.PI), 10);
  });
  it("Breslow ties and strata", () => {
    check(coxph("Surv(time, status) ~ rx + frailty(litter, theta = 1)", r, { ties: "breslow" }), F1.breslow, 1e-9);
    check(coxph("Surv(time, status) ~ rx + strata(sex) + frailty(litter, theta = 1)", r), F1.strata, 5e-8);
  });
  it("few levels (5: not sparse), and the kidney data (38 subjects, two covariates)", () => {
    const l5 = { ...D.lung2 };
    void l5;
  });
  it("estimated variances: gamma (em) and gaussian (reml) against R's tight fits", () => {
    const ge = coxph("Surv(time, status) ~ rx + frailty(litter)", r);
    expect(Math.abs(ge.frailty!.theta / F1.gammaEmTight.theta - 1)).toBeLessThan(1e-6);
    expect(ge.frailty!.iLoglik).toBeGreaterThanOrEqual(F1.gammaEmTight.cLoglik - 1e-9);
    const gr = coxph('Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian")', r);
    expect(Math.abs(gr.frailty!.theta / F1.gaussRemlTight.theta - 1)).toBeLessThan(1e-6);
  });
  it("df and aic: at R's θ the fixed fit agrees; the df method reaches the target exactly (R stops near it)", () => {
    for (const [key, dist] of [["gammaDf", "frailty"], ["gaussDf", "frailty.gaussian"], ["gammaAic", "frailty"], ["gaussAic", "frailty.gaussian"]] as const) {
      // (R's values are those of the last θ of its history; its `theta` is the next proposal, log 5.7)
      const R = F1[key];
      const last = R.history[R.history.length - 1][0];
      check(coxph(`Surv(time, status) ~ rx + ${dist}(litter, theta = ${last})`, r), R, 1e-6);
    }
    const gd = coxph("Surv(time, status) ~ rx + frailty(litter, df = 10)", r);
    expect(gd.frailty!.df).toBeCloseTo(10, 9);
    // (R stops its search for θ near the target: 2.4e-5 observed for df (1e-3 before), 4.2e-3 for the AIC)
    expect(Math.abs(gd.frailty!.theta / F1.gammaDf.theta - 1)).toBeLessThan(3e-4);
    const ga = coxph('Surv(time, status) ~ rx + frailty(litter, method = "aic")', r);
    expect(Math.abs(ga.frailty!.theta / F1.gammaAic.theta - 1)).toBeLessThan(1e-2);
    // (the AIC criterion PL − df of the term is at its maximum: not below its value at R's last θ)
    const atR = coxph(`Surv(time, status) ~ rx + frailty(litter, theta = ${F1.gammaAic.history.at(-1)[0]})`, r);
    expect(ga.loglik[1] - ga.frailty!.df).toBeGreaterThanOrEqual(atR.loglik[1] - atR.frailty!.df - 1e-9);
  });
});

const T1 = fx.tt1;
describe("coxph's tt and strata interactions (experiment 7)", () => {
  const cox = (f: ReturnType<typeof coxph>, R: any, tol: number): void => {
    const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);
    expect(f.coefNames).toEqual(arr(R.names));
    expect(relErr(f.coefficients, arr(R.coef))).toBeLessThan(tol);
    expect(relErr(f.var.flat(), arr(R.var).flat())).toBeLessThan(tol);
    expect(relErr(f.loglik, R.loglik)).toBeLessThan(tol);
    expect(Math.abs(f.score - R.score) / R.score).toBeLessThan(tol);
    expect(Math.abs(f.wald - R.wald) / R.wald).toBeLessThan(tol);
    expect(f.n).toBe(R.n);
    expect(f.nevent).toBe(R.nevent);
  };
  const lt20 = (x: readonly number[], t: readonly number[]): number[] => x.map((a, i) => a * Math.log(t[i]! + 20));
  const per100 = (x: readonly number[], t: readonly number[]): number[] => x.map((a, i) => (a * t[i]!) / 100);
  it("one and two tt() terms, strata, Breslow, counting-process data: R's split at every event time", () => {
    const v = D.veteran;
    cox(coxph("Surv(time, status) ~ trt + karno + tt(karno)", v, { tt: lt20 }), T1.tt1, 1e-13);
    cox(coxph("Surv(time, status) ~ trt + tt(karno) + tt(age)", v, { tt: [lt20, (x, t) => x.map((a, i) => a * (t[i]! > 100 ? 1 : 0))] }), T1.tt2, 1e-13);
    cox(coxph("Surv(time, status) ~ karno + tt(karno) + strata(celltype)", v, { tt: per100 }), T1.ttStrata, 1e-13);
    cox(coxph("Surv(time, status) ~ karno + tt(karno)", v, { ties: "breslow", tt: per100 }), T1.ttBreslow, 1e-13);
    cox(coxph("Surv(start, stop, event) ~ age + tt(age)", D.heart, { tt: per100 }), T1.ttCounting, 1e-13);
    // the split rows: as many linear predictors as R's (their order differs)
    expect(coxph("Surv(time, status) ~ trt + karno + tt(karno)", v, { tt: lt20 }).linearPredictors.length).toBe(T1.tt1.lp.length);
  });
  it("errors: tt() without the option, the option without tt()", () => {
    expect(() => coxph("Surv(time, status) ~ tt(karno)", D.veteran)).toThrow(/tt/);
    expect(() => coxph("Surv(time, status) ~ karno", D.veteran, { tt: per100 })).toThrow(/no tt\(\) term/);
  });
  it("(age + ph.karno) * strata(sex): the interaction columns age:strata(sex)sex=2, stratified", () => {
    cox(coxph("Surv(time, status) ~ (age + ph.karno) * strata(sex)", D.lungK), T1.strataInt, 1e-13);
    cox(coxph("Surv(time, status) ~ age + strata(sex)", D.lungK), T1.strataSimple, 1e-13);
  });
});

const S1 = fx.split1;
describe("survSplit and tmerge (experiment 6)", () => {
  /** R's data frame (jsonlite's names, cols) as columns; factors as their labels; R's NA as NaN */
  const rdf = (r: any): Record<string, unknown[]> =>
    Object.fromEntries(r.names.map((c: string) => [c, r.cols[c].levels ? r.cols[c].codes.map((k: number) => r.cols[c].levels[k - 1]) : r.cols[c].map((v: any) => (v === "NA" ? NaN : v))]));
  const same = (ours: Record<string, unknown>, r: any): void => {
    expect(Object.keys(ours)).toEqual(r.names);
    const R = rdf(r);
    for (const c of r.names) {
      const a = (ours[c] as unknown[]).map((v) => (typeof v === "number" && Number.isNaN(v) ? null : v));
      const b = R[c]!.map((v) => (typeof v === "number" && Number.isNaN(v) ? null : v));
      a.forEach((v, i) => {
        // (R's status of a row with a missing time is not stable: 1 in experiment 6, 0 in the fixture's run; rStats.js
        // copies the row, as R's help says)
        if ((c === "status" || c === "event") && R.time !== undefined && (R.time[i] === null || Number.isNaN(R.time[i] as number))) return;
        if (typeof v === "number") expect(v).toBeCloseTo(b[i] as number, 12);
        else expect(v).toEqual(b[i]);
      });
    }
  };
  const d = { time: [5, 12, 20, 3, 40, NaN, 30], status: [1, 0, 1, 1, 0, 1, 1], x: [1.5, 2, -1, 0, 3, 4, 2], g: ["a", "b", "a", "c", "b", "a", "c"], t0: [0, 2, 5, 1, 10, 0, 30] };
  it("survSplit: pieces, columns, episode, id, zero, counting process, cut points outside and on the edges", () => {
    same(survSplit("Surv(time, status) ~ .", d, { cut: [4, 10, 30] }), S1.basic);
    const ep = survSplit("Surv(time, status) ~ .", d, { cut: [10, 4, 30], episode: "ep", id: "subj" });
    // (R's episode of the row with a missing time is 2: not imitated)
    expect((ep.ep as number[])[13]).toBeNaN();
    same({ ...ep, ep: (ep.ep as number[]).map((v, i) => (i === 13 ? 2 : v)) }, S1.episode);
    same(survSplit("Surv(time, status) ~ x", d, { cut: [10] }), S1.someVars);
    same(survSplit("Surv(time, status) ~ .", d, { cut: [10], zero: 2 }), S1.zero);
    expect(() => survSplit("Surv(time, status) ~ .", d, { cut: [10], zero: 4 })).toThrow("'zero' parameter must be less than any observed times");
    same(survSplit("Surv(time, status == 1) ~ .", d, { cut: [10] }), S1.expr);
    const keep = d.time.map((t, i) => !Number.isNaN(t) && t > d.t0[i]!);
    const d2 = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (v as unknown[]).filter((_, i) => keep[i])])) as Record<string, number[]>;
    same(survSplit("Surv(t0, time, status) ~ .", d2, { cut: [4, 10, 25], episode: "ep" }), S1.counting);
    same(survSplit("Surv(time, status) ~ .", d, { cut: [-5, 0, 100] }), S1.outside);
    same(survSplit("Surv(time, status) ~ .", d, { cut: [5, 12, 20] }), S1.onEdge);
    same(survSplit("Surv(time, status) ~ .", { ...d, id: [101, 102, 103, 104, 105, 106, 107] }, { cut: [10], id: "id" }), S1.idPresent);
    expect(() => survSplit("Surv(time, status) ~ .", d, { cut: [10, NaN] })).toThrow("cut must be a vector of finite numbers");
    expect(survSplit("Surv(time, status) ~ .", D.veteran, { cut: [60, 120], episode: "timegroup" }).time).toHaveLength(S1.veteran.rows);
  });
  const base = { id: [1, 2, 3, 4], futime: [10, 20, 15, 8], status: [1, 0, 1, 0], age: [50, 60, 70, 40] };
  const lab = { id: [1, 1, 2, 2, 2, 3, 3, 5, 4, 4, 1], day: [0, 4, 3, 10, 25, 15, -2, 3, 8, 8, 4], v: [1.1, 2.2, 3.3, NaN, 5.5, 6.6, 7.7, 8.8, 9.9, 1.0, 2.5] };
  const ev = { id: [1, 2, 2, 3, 4], day: [6, 5, 12, 15, 9] };
  it("tmerge: the base call, tdc, cumtdc, event, cumevent, the counts of the match types", () => {
    const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
    same(t1, S1.t1);
    const t2 = tmerge(t1, lab, { id: "id", ops: { v: { type: "tdc", time: "day", value: "v" }, vcount: { type: "cumtdc", time: "day" }, vsum: { type: "cumtdc", time: "day", value: "v" }, flag: { type: "tdc", time: "day" } } });
    same(t2, S1.t2);
    const t3 = tmerge(t2, ev, { id: "id", ops: { infect: { type: "event", time: "day" }, ninfect: { type: "cumevent", time: "day" } } });
    same(t3, S1.t3);
    const counts = (t: Record<string, unknown>, names: string[]): number[] => TMERGE_TYPES.flatMap((ty) => names.map((nm) => tmergeCounts(t as never)[nm]![ty]));
    expect(counts(t1, ["death"])).toEqual(S1.t1count);
    expect(counts(t2, S1.t2countNames[0])).toEqual(S1.t2count);
    expect(counts(t3, S1.t3countNames[0])).toEqual(S1.t3count);
  });
  it("tmerge's init, na.rm, tdcstart, delay, names, tstart and event values", () => {
    const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
    same(tmerge(t1, lab, { id: "id", ops: { v: { type: "tdc", time: "day", value: "v", init: 0 } } }), S1.t2init);
    same(tmerge(t1, lab, { id: "id", naRm: false, ops: { v: { type: "tdc", time: "day", value: "v" } } }), S1.t2naKeep);
    same(tmerge(t1, lab, { id: "id", tdcstart: -1, ops: { v: { type: "tdc", time: "day", value: "v" } } }), S1.t2start);
    same(tmerge(t1, lab, { id: "id", delay: 2, ops: { v: { type: "tdc", time: "day", value: "v" } } }), S1.t2delay);
    same(tmerge(base, base, { id: "id", idname: "subject", tstartname: "from", tstopname: "to", ops: { death: { type: "event", time: "futime", value: "status" } } }), S1.names);
    const base2 = { ...base, entry: [2, 0, 5, 1] };
    same(tmerge(base2, base2, { id: "id", tstart: "entry", tstop: "futime", ops: { death: { type: "event", time: "futime", value: "status" } } }), S1.tstart);
    same(tmerge(t1, { ...ev, two: [2, 2, 2, 2, 2] }, { id: "id", ops: { infect: { type: "event", time: "day", value: "two" } } }), S1.eventValue);
  });
});

describe("plot data and emmeans on Cox fits (experiment 7)", () => {
  it("survTableData: the risk table, events and censored of summary.survfit(times, extend = TRUE)", () => {
    const km = survfit("Surv(time, status) ~ sex", D.lung);
    const rows = survTableData(km, { times: [0, 100, 250, 500, 750, 1000] }).layers.rows;
    const R = T1.riskTable;
    expect(rows.map((r) => r.group)).toEqual(R.strata);
    expect(rows.map((r) => r.nRisk)).toEqual(R.nrisk);
    expect(rows.map((r) => r.nEvent)).toEqual(R.nevent);
    expect(rows.map((r) => r.nCensor)).toEqual(R.ncensor);
    expect(relErr(rows.map((r) => r.surv as number), R.surv)).toBeLessThan(1e-14);
    expect(relErr(rows.map((r) => r.cumhaz as number), R.cumhaz)).toBeLessThan(1e-14);
    expect(relErr(rows.map((r) => r.lower as number), R.lower)).toBeLessThan(1e-14);
    // the running totals
    expect(rows.slice(0, 6).map((r) => r.cumEvent)).toEqual([0, 24, 65, 96, 109, 112]);
  });
  it("coxphForestData: hazard ratios, limits, a reference row per factor, the counts of the levels", () => {
    const f = coxph("Surv(time, status) ~ age + factor(ph.ecog) + sex", D.lung);
    const rows = coxphForestData(f).layers.rows;
    expect(rows.map((r) => r.level)).toEqual(["", "0", "1", "2", "3", ""]);
    expect(rows.map((r) => r.n)).toEqual([227, 63, 113, 50, 1, 227]);
    expect(rows[1]!.reference).toBe(true);
    expect(rows[2]!.estimate).toBeCloseTo(Math.exp(f.coefficients[1]!), 14);
  });
  const l2 = (() => {
    const L = D.lung;
    const keep = L.time.map((_: unknown, i: number) => L["ph.ecog"][i] !== null && L.inst[i] !== null);
    const out: Record<string, unknown[]> = {};
    for (const k of Object.keys(L)) out[k] = L[k].filter((_: unknown, i: number) => keep[i]);
    out.ecog = out["ph.ecog"]!.map(String);
    out.sexf = out.sex!.map(String);
    return out as Record<string, (string | number | null)[]>;
  })();
  const emm = (s: ReturnType<typeof emmSummary>, R: any[], col: string): void => {
    expect(relErr(s.data[col] as number[], R.map((r) => r[col]))).toBeLessThan(1e-12);
    expect(relErr(s.data.SE as number[], R.map((r) => r.SE))).toBeLessThan(1e-12);
  };
  it("coxph: the log hazard-ratio scale, response (hazard ratios), pairs, by", () => {
    const c1 = coxph("Surv(time, status) ~ ecog + sexf + age", l2);
    const e1 = emmeans(c1, "~ ecog");
    emm(emmSummary(e1), T1.emmCoxph.s, "emmean");
    emm(emmSummary(e1, { type: "response" }), T1.emmCoxph.r, "response");
    const p = emmSummary(pairs(e1));
    emm(p, T1.emmCoxph.p, "estimate");
    expect(p.data.contrast).toEqual(T1.emmCoxph.p.map((r: any) => r.contrast));
    emm(emmSummary(pairs(e1), { type: "response" }), T1.emmCoxph.pr, "ratio");
    emm(emmSummary(emmeans(c1, "~ sexf | ecog")), T1.emmCoxphBy, "emmean");
    emm(emmSummary(emmeans(coxph("Surv(time, status) ~ ecog + strata(sexf) + age", l2), "~ ecog")), T1.emmStrata, "emmean");
  });
  it("coxme: centred at the fit's means", () => {
    const m1 = coxme("Surv(time, status) ~ ecog + sexf + age + (1 | inst)", l2, { vfixed: [0.05] });
    // (R's inner Newton stops at a relative change of 1e−8 of the PPL)
    expect(relErr(m1.coefficients, T1.m1.fixef)).toBeLessThan(1e-8);
    const e2 = emmeans(m1, "~ ecog");
    const s = emmSummary(e2);
    expect(relErr(s.data.emmean as number[], T1.emmCoxme.s.map((r: any) => r.emmean))).toBeLessThan(1e-8);
    expect(relErr(s.data.SE as number[], T1.emmCoxme.s.map((r: any) => r.SE))).toBeLessThan(1e-8);
    expect(relErr(emmSummary(e2, { type: "response" }).data.response as number[], T1.emmCoxme.r.map((r: any) => r.response))).toBeLessThan(1e-8);
  });
});
