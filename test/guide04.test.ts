// The examples of the analysis guide's fourth chapter (docs/guide/04-survival.md and its Japanese version, 1.26.0)
// against R (test/fixtures/guide04.json from oracle/guide04.R): every number the chapter shows.
//
// Tolerances: the Cox fits converge fully on both sides (1e-10 and below); coxme's REML iteration in R stops 2e-5 short,
// so its values are compared to 1e-4 (observed 5e-6 to 2e-5).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coxph, coxZph, survdiff, survfit, survSplit, tmerge } from "../src/entries/tests.js";
import { coxme, coxmeAnova } from "../src/entries/mixed.js";
import { emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";
import { survTableData } from "../src/entries/plot.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide04.json", import.meta.url), "utf8")) as Record<string, any>;
const D = JSON.parse(readFileSync(new URL("./fixtures/survival126.json", import.meta.url), "utf8")).data as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" ? NaN : Number(v));
const close = (a: readonly number[], b: readonly unknown[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => {
    const e = num(b[i]);
    if (Number.isNaN(e)) expect(v).toBeNaN();
    else expect(Math.abs(v - e) / Math.max(1, Math.abs(e)), `[${i}] ${v} vs ${e}`).toBeLessThan(tol);
  });
};

describe("analysis guide 4: survival, continued", () => {
  const lung = D.lung;
  it("1. Kaplan-Meier curves, the risk table and the log-rank test", () => {
    const km = survfit("Surv(time, status) ~ sex", lung);
    const rows = survTableData(km, { times: [0, 180, 365, 730] }).layers.rows;
    expect(rows.map((x) => x.nRisk)).toEqual(r.km.nrisk);
    expect(rows.map((x) => x.nEvent)).toEqual(r.km.nevent);
    expect(rows.map((x) => x.nCensor)).toEqual(r.km.ncensor);
    close(rows.map((x) => x.surv as number), r.km.surv, 1e-14);
    close(km.median.map((m) => m[0]!), r.km.median, 1e-14);
    const sd = survdiff(lung.time, lung.status.map((s: number) => s - 1), lung.sex);
    close([sd.chisq, sd.pValue], [r.logrank.chisq, r.logrank.p], 1e-12);
    // the guide's call: lung's 1/2 status as it is (Surv()'s coding in the array forms since 1.45.1)
    expect(survdiff(lung.time, lung.status, lung.sex)).toEqual(sd);
  });
  const keep = lung.time.map((_: unknown, i: number) => lung["ph.ecog"][i] !== null);
  const l: Record<string, unknown[]> = {};
  for (const k of Object.keys(lung)) l[k] = lung[k].filter((_: unknown, i: number) => keep[i]);
  l.ecog = l["ph.ecog"]!.map(String);
  l.sexf = l.sex!.map(String);
  const fit = coxph("Surv(time, status) ~ age + sexf + ecog", l as never);
  it("2. hazard ratios and their estimated marginal means", () => {
    expect(fit.coefNames).toEqual(r.cox.names);
    close(fit.coefficients, r.cox.coef, 1e-12);
    close(fit.se, r.cox.se, 1e-12);
    close(fit.lower, r.cox.lower, 1e-12);
    close(fit.p, r.cox.p, 1e-10);
    const e = emmeans(fit, "~ ecog");
    close(emmSummary(e, { type: "response" }).data.response as number[], r.emm.map((x: any) => x.response), 1e-12);
    close(emmSummary(pairs(e), { type: "response" }).data.ratio as number[], r.emmPairs.map((x: any) => x.ratio), 1e-12);
    // (the Tukey p values: 8.6e-13 observed; 1e-6 before)
    close(emmSummary(pairs(e), { type: "response" }).data["p.value"] as number[], r.emmPairs.map((x: any) => x["p.value"]), 1e-10);
  });
  it("3. effects that change over time: cox.zph, tt and survSplit", () => {
    const v = D.veteran;
    const fv = coxph("Surv(time, status) ~ karno + age + trt", v);
    const z = coxZph(fv);
    expect(z.rowNames).toEqual(r.zph.rows);
    close(z.rowNames.flatMap((_, i) => [z.chisq[i]!, z.df[i]!, z.p[i]!]), r.zph.table.flat(), 1e-10);
    const ft = coxph("Surv(time, status) ~ karno + tt(karno) + age + trt", v, { tt: (x, t) => x.map((a, i) => a * Math.log(t[i]! + 20)) });
    close(ft.coefficients, r.tt.coef, 1e-12);
    close(ft.se, r.tt.se, 1e-12);
    const v2 = survSplit("Surv(time, status) ~ .", v, { cut: [60, 120], episode: "timegroup" });
    expect(v2.time).toHaveLength(r.split.nrow);
    const fs = coxph("Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt", v2);
    expect(fs.coefNames).toEqual(r.splitFit.names);
    close(fs.coefficients, r.splitFit.coef, 1e-12);
    close(fs.se, r.splitFit.se, 1e-12);
  });
  it("4. clustered data: frailty terms and coxme", () => {
    const rats = D.rats;
    const fg = coxph("Surv(time, status) ~ rx + frailty(litter)", rats);
    close([fg.frailty!.theta], [r.gammaFrailty.theta], 1e-4);
    close(fg.coefficients, [r.gammaFrailty.coef], 1e-4);
    const fn = coxph('Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian")', rats);
    // (R's REML iteration stops 2e−5 short)
    close([fn.frailty!.theta], [r.gaussFrailty.theta], 1e-4);
    const fm = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { sparse: false });
    close(fm.coefficients, [r.coxme.fixef], 1e-5);
    close(fm.varCorr[0]!.variance, [r.coxme.varcorr], 1e-4);
    close(fm.loglik, r.coxme.loglik, 1e-6);
    const a = coxmeAnova(coxph("Surv(time, status) ~ rx", rats), fm);
    // (the likelihood is flat at the optimum, so R's early stop hardly moves the statistic: 8.5e-12 observed; 1e-5 before)
    close([a.rows[1]!.chisq], [r.anova.Chisq[1]], 1e-9);
  });
  it("5. a time-dependent covariate with tmerge", () => {
    const base = { id: [1, 2, 3, 4], futime: [10, 20, 15, 8], status: [1, 0, 1, 0] };
    const lab = { id: [1, 2, 2, 3], day: [4, 3, 12, 6], dose: [1, 2, 3, 1] };
    const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
    const t2 = tmerge(t1, lab, { id: "id", ops: { dose: { type: "tdc", time: "day", value: "dose", init: 0 } } });
    for (const c of ["tstart", "tstop", "death", "dose"]) expect(t2[c]).toEqual(r.tmerge[c]);
  });
});
