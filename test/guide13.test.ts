// The examples of the analysis guide's thirteenth chapter (docs/guide/13-counts-negative-binomial.md and its Japanese
// version, 1.42.0) against R (test/fixtures/guide13.json from oracle/guide13.R): every number the chapter shows.
//
// Tolerances: R's glm fits with epsilon 1e-14 to 1e-10; glm.nb's theta stops within theta.ml's default eps (about
// 1e-7, D1411), so the negative binomial fit to 1e-6; the profile intervals are R's spline interpolation (1e-4).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { DataFrame } from "../src/index.js";
import { drop1, glm, glmConfint, glmResiduals, glmSummary } from "../src/index.js";
import { glmNb, glmNbAnova, thetaMd, thetaMl, thetaMm } from "../src/entries/regression.js";
import { emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide13.json", import.meta.url), "utf8")) as Record<string, any>;
/** R's data frame (written by rows) as columns */
const quine = Object.fromEntries(Object.keys(r.quine[0]).map((k) => [k, r.quine.map((x: Record<string, unknown>) => x[k])])) as DataFrame;
const num = (v: unknown): number => (v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));
const close = (a: readonly number[], b: readonly unknown[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => {
    const e = num(b[i]);
    if (Number.isNaN(e)) expect(v).toBeNaN();
    else expect(Math.abs(v - e) / Math.max(1, Math.abs(e)), `[${i}] ${v} vs ${e}`).toBeLessThan(tol);
  });
};
const F = "Days ~ Eth + Sex + Age + Lrn";
const table = (s: ReturnType<typeof glmSummary>): number[][] => s.estimate.map((_, k) => [s.estimate[k]!, s.stdError[k]!, s.statistic[k]!, s.pValue[k]!]);

describe("analysis guide 13: counts, overdispersion and negative binomial regression", () => {
  const p = glm(F, quine, { family: "poisson", epsilon: 1e-14, maxit: 500 });
  const nb = glmNb(F, quine);
  it("1. the Poisson model and its overdispersion", () => {
    expect(p.coefNames).toEqual(r.names);
    close(p.coefficients, r.pCoef, 1e-12);
    close([p.deviance, p.dfResidual, p.aic], [r.pDeviance, r.pDfResidual, r.pAic], 1e-12);
    const pearson = glmResiduals(p, { type: "pearson" }).reduce((s, v) => s + v * v, 1e-12);
    close([pearson], [r.pPearson], 1e-12);
  });
  it("2. quasi-Poisson", () => {
    const qp = glmSummary(glm(F, quine, { family: "quasipoisson", epsilon: 1e-14, maxit: 500 }));
    close([qp.dispersion], [r.qpDispersion], 1e-12);
    close(table(qp).flat(), r.qpSummary.flat(), 1e-10);
  });
  it("3. the negative binomial model", () => {
    close(nb.coefficients, r.nbCoef, 1e-6);
    close([nb.theta, nb.twoLogLik, nb.aic, nb.deviance, nb.dfResidual], [r.nbTheta, r.nbTwoLogLik, r.nbAic, r.nbDeviance, r.nbDfResidual], 1e-6);
    // (R's SE.theta is that of theta one Newton step before its last: D1411)
    close([nb.seTheta], [r.nbSeTheta], 2e-5);
    close(table(glmSummary(nb)).flat(), r.nbSummary.flat(), 1e-6);
    close(nb.coefficients.map(Math.exp), r.rateRatios, 1e-6);
    const ci = glmConfint(nb);
    close(ci.lower.map(Math.exp), r.confint.map((x: number[]) => x[0]), 1e-4);
    close(ci.upper.map(Math.exp), r.confint.map((x: number[]) => x[1]), 1e-4);
  });
  it("4. tests of the terms", () => {
    const a = glmNbAnova(glmNb("Days ~ Eth + Sex + Age", quine), nb).rows;
    close(a.map((x) => x.theta), r.anova.theta, 1e-6);
    close(a.map((x) => x.dfResidual), r.anova.dfResidual, 1e-12);
    close(a.map((x) => x.twoLogLik), r.anova.twoLogLik, 1e-6);
    close(a.map((x) => x.df), r.anova.df, 1e-12);
    close(a.map((x) => x.lrStatistic), r.anova.lr, 1e-5);
    close(a.map((x) => x.pValue), r.anova.p, 1e-5);
    const d = drop1(nb, quine, { test: "Chisq" });
    expect(d.term).toEqual(r.drop1.terms);
    close(d.df, r.drop1.df, 1e-12);
    close(d.deviance, r.drop1.deviance, 1e-6);
    close(d.aic, r.drop1.aic, 1e-6);
    close(d.statistic!, r.drop1.lrt, 1e-5);
    close(d.pValue!, r.drop1.p, 1e-5);
  });
  it("5. rates and their ratios", () => {
    const emm = emmeans(nb, "Eth");
    const s = emmSummary(emm, { type: "response" }).data;
    const rates = r.emmRates as Record<string, number>[];
    close(s.response as number[], rates.map((x) => x.response), 1e-6);
    close(s.SE as number[], rates.map((x) => x.SE), 1e-6);
    close(s["asymp.LCL"] as number[], rates.map((x) => x["asymp.LCL"]), 1e-6);
    close(s["asymp.UCL"] as number[], rates.map((x) => x["asymp.UCL"]), 1e-6);
    const q = emmSummary(pairs(emm), { type: "response" }).data;
    const ratio = (r.emmRatio as Record<string, number>[])[0]!;
    close([q.ratio![0] as number, q.SE![0] as number, q["z.ratio"]![0] as number, q["p.value"]![0] as number], [ratio.ratio, ratio.SE, ratio["z.ratio"], ratio["p.value"]], 1e-6);
  });
  it("6. theta at the Poisson fit's means", () => {
    const days = quine.Days as number[];
    const ml = thetaMl(days, p.fittedValues);
    close([ml.theta, ml.se], [r.thetaMl, r.thetaMlSe], 1e-9);
    close([thetaMd(days, p.fittedValues, p.dfResidual).theta, thetaMm(days, p.fittedValues, p.dfResidual).theta], [r.thetaMd, r.thetaMm], 1e-9);
  });
});
