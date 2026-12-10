// 1.42.0 against R (test/fixtures/glmnb142.json, oracle/glmnb142.R): the functions on a fit of glmNb. Residuals,
// predictions and the influence measures are glm's with the dispersion 1; drop1 and add1 hold theta, step refits the
// model it moves to by glmNb, and extractAIC does not count theta; emmeans, the sandwich covariances and coeftest.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  coeftest, glm, svyglm, glmCooksDistance, glmCovratio, glmDfbeta, glmDfbetas, glmDffits, glmHatvalues, glmPredict, glmResiduals, glmRstandard, glmRstudent, vcovHC,
} from "../src/entries/tests.js";
import { add1, drop1, extractAIC, step, stepAIC } from "../src/entries/tests.js";
import { geeglm, glmNb, negativeBinomial } from "../src/entries/regression.js";
import { emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/glmnb142.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === null || v === "NA" || v === "NaN" ? NaN : Number(v));
const nums = (v: unknown): number[] => (Array.isArray(v) ? v : [v]).map(num);
function close(label: string, actual: readonly number[], expected: readonly number[], tol: number): void {
  expect(actual.length, `${label}: length`).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    const [a, e] = [actual[i]!, expected[i]!];
    if (Object.is(a, e) || (Number.isNaN(a) && Number.isNaN(e))) continue;
    const err = Math.abs(a - e) / Math.max(1, Math.abs(e));
    if (!(err <= tol)) throw new Error(`${label}[${i}]: ${a}, R ${e} (${err.toExponential(2)})`);
  }
}
const d = fx.data.d as Record<string, any[]>;
const G = fx.generics;
const tol = 1e-7;
const m0 = glmNb("Days ~ Sex", d);
const m1 = glmNb("Days ~ Sex + Age", d);
const m2 = glmNb("Days ~ Sex * Age", d);
const mf = glmNb("Days ~ Sex + Age + Eth + Lrn", d);

describe("glm's functions on a fit of glmNb", () => {
  const e = fx.nb.m1;
  it("residuals and predictions", () => {
    for (const ty of ["deviance", "pearson", "working", "response"] as const) close(`resid ${ty}`, glmResiduals(m1, ty), nums(e[`resid_${ty}`]), tol);
    const nd = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, (e.predict.rows as number[]).map((r) => v[r - 1])]));
    const pl = glmPredict(m1, { newdata: nd });
    const pr = glmPredict(m1, { newdata: nd, type: "response" });
    close("link", [...pl.fit, ...pl.seFit], nums([...e.predict.link, ...e.predict.link_se]), tol);
    close("response", [...pr.fit, ...pr.seFit], nums([...e.predict.response, ...e.predict.response_se]), tol);
    expect(e.predict.scale).toBe(1);
  });
  it("influence measures (dispersion 1)", () => {
    close("hat", glmHatvalues(m1), nums(e.hat), tol);
    close("rstandard deviance", glmRstandard(m1, { type: "deviance" }), nums(e.rstandard_deviance), tol);
    close("rstandard pearson", glmRstandard(m1, { type: "pearson" }), nums(e.rstandard_pearson), tol);
    close("rstudent", glmRstudent(m1), nums(e.rstudent), tol);
    close("cooks", glmCooksDistance(m1), nums(e.cooks), tol);
    close("dffits", glmDffits(m1), nums(e.dffits), tol);
    close("covratio", glmCovratio(m1), nums(e.covratio), tol);
    close("dfbeta", glmDfbeta(m1).slice(0, 5).flat(), nums((e.dfbeta as number[][]).flat()), tol);
    close("dfbetas", glmDfbetas(m1).slice(0, 5).flat(), nums((e.dfbetas as number[][]).flat()), tol);
  });
});

describe("model selection", () => {
  it("extractAIC does not count theta (aic and logLik do)", () => {
    const e = fx.nb.m1;
    close("extractAIC", extractAIC(m1), nums(e.extractAIC), tol);
    close("extractAIC k = log(n)", extractAIC(m1, { k: Math.log(e.nobs) }), nums(e.extractAIC_bic), tol);
    close("aic", [m1.aic, m1.aic - 2], nums([e.AIC, e.extractAIC[1]]), tol);
  });
  const table = (label: string, t: ReturnType<typeof drop1>, e: Record<string, any>): void => {
    expect(t.term).toEqual(e.rows);
    close(`${label} df`, t.df, nums(e.Df), 0);
    close(`${label} deviance`, t.deviance, nums(e.Deviance), tol);
    close(`${label} aic`, t.aic, nums(e.AIC), tol);
    if (e.LRT !== undefined) {
      close(`${label} LRT`, t.statistic!, nums(e.LRT), 1e-6);
      close(`${label} p`, t.pValue!, nums(e["Pr(>Chi)"]), 1e-6);
    }
  };
  it("drop1 holds theta", () => {
    table("drop1", drop1(m1, d, { test: "Chisq" }), G.drop1);
    table("drop1 no test", drop1(m1, d), G.drop1_none);
    table("drop1 full", drop1(mf, d, { test: "Chisq" }), G.drop1_full);
  });
  it("add1 holds theta", () => {
    table("add1", add1(m0, d, { scope: "~ Sex + Age + Eth + Lrn", test: "Chisq" }), G.add1);
  });
  const path = (label: string, s: ReturnType<typeof step>, e: Record<string, any>): void => {
    expect(s.fit.termLabels.slice().sort()).toEqual([e.terms].flat().sort());
    expect(s.anova.step).toEqual(e.anova.Step);
    close(`${label} theta`, [(s.fit as typeof m1).theta], [num(e.theta)], tol);
    close(`${label} coefficients`, s.fit.coefficients, nums(e.coefficients), tol);
    close(`${label} aic`, s.anova.aic, nums(e.anova.AIC), tol);
    close(`${label} resid dev`, s.anova.residDeviance, nums(e.anova["Resid. Dev"]), tol);
    close(`${label} resid df`, s.anova.residDf, nums(e.anova["Resid. Df"]), 0);
    close(`${label} deviance`, s.anova.deviance, nums(e.anova.Deviance), 1e-6);
  };
  it("step refits the model it moves to by glmNb", () => {
    path("backward", step(mf, d), G.step);
    path("forward", step(glmNb("Days ~ 1", d), d, { scope: "~ Sex + Age + Eth + Lrn", direction: "forward" }), G.step_forward);
    path("BIC", step(mf, d, { k: Math.log(146) }), G.step_bic);
    expect(stepAIC(mf, d).fit.termLabels).toEqual(step(mf, d).fit.termLabels);
  });
});

describe("emmeans, sandwich and coeftest", () => {
  const cols = (s: ReturnType<typeof emmSummary>, e: Record<string, any>, names: string[], label: string): void => {
    // (df: Inf is written as null)
    for (const c of names) close(`${label} ${c}`, s.data[c] as number[], c === "df" ? (e[c] as unknown[]).map((v) => (v === null ? Infinity : Number(v))) : nums(e[c]), 1e-6);
  };
  it("emmeans on the link and the response scale", () => {
    const g = emmeans(m1, "~ Age");
    cols(emmSummary(g, { infer: [true, false] }), G.emmeans, ["emmean", "SE", "df", "asymp.LCL", "asymp.UCL"], "link");
    cols(emmSummary(emmeans(m1, "~ Age", { type: "response" }), { infer: [true, false] }), G.emmeans_response, ["response", "SE", "df", "asymp.LCL", "asymp.UCL"], "response");
    cols(emmSummary(pairs(g)), G.emmeans_pairs, ["estimate", "SE", "df", "z.ratio", "p.value"], "pairs");
    cols(emmSummary(emmeans(m2, "~ Sex | Age", { type: "response" }), { infer: [true, false] }), G.emmeans_by, ["response", "SE", "df", "asymp.LCL", "asymp.UCL"], "by");
  });
  it("vcovHC and coeftest", () => {
    close("HC0", vcovHC(m1, { type: "HC0" }).vcov.flat(), nums((G.vcovHC0 as number[][]).flat()), tol);
    close("HC3", vcovHC(m1, { type: "HC3" }).vcov.flat(), nums((G.vcovHC3 as number[][]).flat()), tol);
    const c = coeftest(m1);
    close("coeftest", [...c.estimate, ...c.stdError, ...c.statistic, ...c.pValue], nums([0, 1, 2, 3].flatMap((j) => (G.coeftest as number[][]).map((r) => r[j]))), 1e-6);
    expect(c.statisticName).toBe("z value");
    const h = coeftest(m1, { vcov: vcovHC(m1, { type: "HC1" }) });
    close("coeftest HC1", [...h.stdError, ...h.statistic, ...h.pValue], nums([1, 2, 3].flatMap((j) => (G.coeftest_HC as number[][]).map((r) => r[j]))), 1e-6);
  });
});

describe("the family with theta known, elsewhere", () => {
  it("emmeans of a glm with negativeBinomial(2): the residual df, as R", () => {
    const g = glm("Days ~ Sex + Age", d, { family: negativeBinomial(2), epsilon: 1e-14, maxit: 500 });
    const s = emmSummary(emmeans(g, "~ Age"), { infer: [true, false] });
    const e = G.emmeans_fixed;
    for (const c of ["emmean", "SE", "df"]) close(c, s.data[c] as number[], (e[c] as unknown[]).map((v) => (v === null ? Infinity : Number(v))), 1e-6);
  });
  it("svyglm and geeglm do not take it", () => {
    expect(() => svyglm([1, 2, 3, 4], [1, 0, 3, 2], { weights: [1, 1, 1, 1], family: negativeBinomial(2) })).toThrow(/not available in svyglm/);
    expect(() => geeglm("Days ~ Sex", d, { id: d.z!, family: negativeBinomial(2) })).toThrow(/not available in geeglm/);
  });
});
