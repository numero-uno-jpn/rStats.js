// Regression tests of the fixes of 1.35.1 P1 in emmeans and the mixed models (experiments/check1351-p1-emmixed-log.md;
// the cases themselves are in test/fuzz1351-emmeans-new.test.ts and test/fuzz1351-mixed-new.test.ts against R).
import { describe, expect, it } from "vitest";
import { glm, lm } from "../src/entries/tests.js";
import { emmConfint, emmeans, emmSummary, emmTest, pairs, refGrid, regrid } from "../src/entries/emmeans.js";
import { bootMerLmer, glmer, lmer, simulateGlmer, simulateLmer } from "../src/entries/mixed.js";

describe("emmeans: a constant covariate aliased with the intercept", () => {
  // The standard errors of a grid row were scaled by the row's largest entry over all columns, the aliased covariate's
  // too (covariance 0): a constant x of 1e294 scaled the intercept's entry to 0 and every SE was 0 (R: the SEs of the
  // model without x; fuzz1351-emmeans-new case 181).
  const A = ["a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1"];
  const y = [1, 3, 2, 4, 3, 5, 2, 6, 4, 3];
  const without = emmConfint(emmeans(lm("y ~ A", { y, A }), "A")).data.SE as number[];
  it.each([5, 1e8, 1e294, 1e-300])("lm with x constant at %s", (v) => {
    const se = emmConfint(emmeans(lm("y ~ A + x", { y, A, x: A.map(() => v) }), "A")).data.SE as number[];
    se.forEach((s, i) => expect(s).toBeCloseTo(without[i]!, 12));
  });
  it("poisson glm with x constant at 1e294", () => {
    const glmWithout = emmConfint(emmeans(glm("y ~ A", { y, A }, { family: { family: "poisson" } }), "A")).data.SE as number[];
    const se = emmConfint(emmeans(glm("y ~ A + x", { y, A, x: A.map(() => 1e294) }, { family: { family: "poisson" } }), "A")).data.SE as number[];
    se.forEach((s, i) => expect(s / glmWithout[i]!).toBeCloseTo(1, 10));
  });
});

describe("emmeans: the summary of a reference grid", () => {
  // R's summary(ref_grid(fit)) shows neither intervals nor tests (also of a regridded reference grid); emmeans of it
  // shows intervals, pairs of it tests (experiments/check1351-emmixed-refinfer1.R)
  const d = {
    A: ["a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3"], B: ["b1", "b1", "b1", "b1", "b1", "b1", "b2", "b2", "b2", "b2", "b2", "b2"],
    x: [1.2, 2.3, 3.1, 1.8, 2.9, 3.6, 1.1, 2.0, 3.3, 1.5, 2.6, 3.9], y: [2, 4, 3, 5, 6, 4, 3, 5, 7, 4, 6, 8],
  };
  const f = lm("log(y) ~ A + B + x", d);
  const g = glm("y ~ A + x", d, { family: { family: "poisson" } });
  it.each([
    ["ref_grid lm", () => refGrid(f), ["A", "B", "x", "prediction", "SE", "df"]],
    ["ref_grid glm", () => refGrid(g), ["A", "x", "prediction", "SE", "df"]],
    ["ref_grid regrid option", () => refGrid(g, { regrid: "response" }), ["A", "x", "rate", "SE", "df"]],
    ["regrid(ref_grid)", () => regrid(refGrid(g)), ["A", "x", "rate", "SE", "df"]],
    ["ref_grid counterfactuals", () => refGrid(g, { counterfactuals: "A" }), ["actual_A", "A", "rate", "SE", "df"]],
    ["emmeans(ref_grid)", () => emmeans(refGrid(f), "A"), ["A", "emmean", "SE", "df", "lower.CL", "upper.CL"]],
    ["pairs(ref_grid)", () => pairs(refGrid(g)), ["contrast", "estimate", "SE", "df", "z.ratio", "p.value"]],
  ] as const)("%s", (_label, grid, columns) => {
    expect(emmSummary(grid()).columns).toEqual(columns);
  });
  it("infer given", () => {
    expect(emmSummary(refGrid(f), { infer: true }).columns).toEqual(["A", "B", "x", "prediction", "SE", "df", "lower.CL", "upper.CL", "t.ratio", "p.value"]);
  });
});

describe("emmeans: the sqrt transformation below 0 and the null column", () => {
  // R's inverse of sqrt is max(0, x)^2: the response, SE and limits below 0 are 0, bias-adjusted too; the null column
  // shows only a null that is not 0 on the scale shown (experiments/check1351-emmixed-sqrtneg1.R, -null1.R, -refinfer1.R)
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [9.1, 7.2, 6.3, 4.1, 3.2, 2.4, 1.1, 0.6] };
  const e = emmeans(lm("sqrt(y) ~ x", d), "x", { at: { x: [2, 12, 14] } });
  it("type response", () => {
    const s = emmSummary(e, { type: "response" });
    expect(s.data.response![0]).toBeCloseTo(7.440043, 5);
    for (const k of ["response", "SE", "lower.CL", "upper.CL"]) expect(s.data[k]!.slice(1)).toEqual([0, 0]);
    const b = emmSummary(e, { type: "response", biasAdjust: true, sigma: 0.4 });
    expect(b.data.response![0]).toBeCloseTo(7.600043, 5);
    expect(b.data.response!.slice(1)).toEqual([0, 0]);
    expect(regrid(e).grid).toBeDefined();
  });
  it("the null column", () => {
    expect(emmTest(e, { null: -0.5, type: "response" }).columns).not.toContain("null");
    expect(emmTest(e, { null: 0, type: "response" }).columns).not.toContain("null");
    expect(emmTest(e, { null: 0, type: "link" }).columns).not.toContain("null");
    const t = emmTest(e, { null: 0.5, type: "response" });
    expect(t.data.null).toEqual([0.25, 0.25, 0.25]);
    expect(t.data["t.ratio"]![1]).toBeCloseTo(-10.615, 2);
  });
  it("a bias-adjusted null of 0 is sigma^2 / 2 (R's second derivative at the kink)", () => {
    const f = lm("sqrt(y) ~ A", { A: ["a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3"], y: [1.2, 2.3, 3.1, 1.8, 2.9, 3.6, 1.1, 2.0, 3.3, 1.5, 2.6, 3.9] });
    const s = emmSummary(emmeans(f, "A"), { type: "response", biasAdjust: true, sigma: 0.4, infer: true });
    s.data.null!.forEach((v) => expect(v).toBeCloseTo(0.08, 14));
    expect(s.data.response![0]).toBeCloseTo(1.54688285247579, 13);
  });
});

describe("bootMerLmer: re.form given with use.u", () => {
  // R's bootMer simulates by re.form and ignores use.u (fuzz1351-mixed-new cases 4, 10, 42); rStats.js threw
  const d = {
    y: [5.1, 6.2, 4.8, 7.1, 6.6, 5.9, 4.2, 5.5, 6.8, 7.4, 5.0, 6.1], x: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4],
    S: ["s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3"],
  };
  const f = lmer("y ~ x + (1 | S)", d);
  const stat = (m: typeof f): number[] => [...m.fixef];
  it.each([["NA", true], ["~0", true], [null, false]] as const)("reForm %s with useU %s", (reForm, useU) => {
    expect(bootMerLmer(f, stat, { nsim: 2, seed: 3, reForm, useU }).t).toEqual(bootMerLmer(f, stat, { nsim: 2, seed: 3, reForm }).t);
  });
});

describe("simulateLmer and simulateGlmer: newparams.sigma", () => {
  // A negative sigma gave NaN simulations (R simulates as with its absolute value, the residuals' signs flipped): now
  // an error (D0401; the owner's decision of 2026-12-04). sigma given for a binomial or poisson glmer fit stays R's error.
  const d = {
    z: [1.2, 2.3, 1.1, 3.4, 2.2, 4.1, 3.3, 2.8, 1.9, 4.4, 3.1, 2.5], y: [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1],
    k: [2, 0, 1, 3, 1, 0, 4, 2, 1, 3, 2, 5], S: ["s1", "s1", "s1", "s2", "s2", "s2", "s3", "s3", "s3", "s4", "s4", "s4"],
  };
  const m = lmer("z ~ 1 + (1 | S)", d);
  it.each([-1, -1e-300, -Infinity])("lmer: sigma %s", (sigma) => {
    expect(() => simulateLmer(m, { seed: 1, newparams: { theta: [0.5], beta: [2], sigma } })).toThrow("newparams.sigma must be non-negative");
  });
  it("lmer: sigma 0 is the linear predictor", () => {
    const s = simulateLmer(m, { seed: 1, useU: true, newparams: { theta: [0.5], beta: [2], sigma: 0 } });
    expect((s[0] as number[]).every(Number.isFinite)).toBe(true);
  });
  it.each([["binomial", "y"], ["poisson", "k"]])("glmer %s: sigma given is R's error", (family, y) => {
    const f = glmer(`${y} ~ 1 + (1 | S)`, d, { family: family as "binomial" });
    expect(() => simulateGlmer(f, { seed: 1, newparams: { sigma: 1 } })).toThrow("params should be specifed as a list");
    expect(() => simulateGlmer(f, { seed: 1, newparams: { sigma: -1 } })).toThrow("params should be specifed as a list");
  });
});

describe("lmer: a minimiser that stepped back and forth at the optimum", () => {
  // y ~ 1 + (1 | S) by ML on 5 rows with one far out: θ about 124 (R 124.3816001268475, deviance 34.603805915386936),
  // where the Newton steps were the smallest trust radius (or the gradient's noise over the curvature) and the
  // minimisation went back and forth between two points 1e-13 apart until its limit ("did not converge";
  // fuzz1351-mixed-new cases 47 and its refit, 174, 207, 273, 665; and D1000's within-group differences of 0.001)
  const S = ["s01", "s01", "s02", "s02", "s03"];
  it.each([
    [[5.537, 6.278, 5.977, 6.02, 103.879], 124.3816001268475, 34.603805915386936],
    [[6.725220101230262, 5.634230898974562, 6.197153606750627, 6.340987786490126, 104.02965141284054], 83.788624, NaN],
  ])("y %j", (y, theta, deviance) => {
    const f = lmer("y ~ 1 + (1 | S)", { y, S }, { REML: false });
    expect(f.theta[0]! / theta).toBeCloseTo(1, 7);
    if (!Number.isNaN(deviance)) expect(f.deviance).toBeCloseTo(deviance, 9);
  });
  it("D1000's response nearly fitted by the random effects (R: theta 1826 with convergence warnings)", () => {
    const g = ["a", "a", "b", "b", "c", "c", "d", "d"];
    const f = lmer("y ~ 1 + (1 | g)", { y: [1, 1.001, 3, 3.001, 2, 2.002, 5, 5.001], g });
    expect(f.theta[0]).toBeGreaterThan(1800);
    expect(f.theta[0]).toBeLessThan(1850);
  });
});

describe("simulateLmer: newparams without sigma", () => {
  // R warns "some parameters not specified in setParams()" for theta or beta left out, not for sigma
  // (experiments/check1351-emmixed-mixedprobe1.txt P1); 1.35.0 warned for an lmer fit without sigma
  const d = { z: [1.2, 2.3, 1.1, 3.4, 2.2, 4.1, 3.3, 2.8, 1.9, 4.4, 3.1, 2.5], S: ["s1", "s1", "s1", "s2", "s2", "s2", "s3", "s3", "s3", "s4", "s4", "s4"] };
  const m = lmer("z ~ 1 + (1 | S)", d);
  it.each([
    [{ theta: [0.1], beta: [2] }, []],
    [{ theta: [0.1], beta: [2], sigma: 1 }, []],
    [{ theta: [0.1] }, ["some parameters not specified in setParams()"]],
    [{ beta: [2], sigma: 1 }, ["some parameters not specified in setParams()"]],
  ])("newparams %j", (newparams, warnings) => {
    expect(simulateLmer(m, { seed: 1, newparams }).warnings).toEqual(warnings);
  });
});
