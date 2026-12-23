// 1.49.2, block C1: functions that rebuild a fit's design take the fit's own levels, intercept, weights and so on
// (experiments/review2/stage2/models-lm.md M4-M6, again/lm.md F4-F14, unverified/models1.md)
import { describe, expect, it } from "vitest";
import { add1, drop1 } from "../src/models/step.js";
import { alias, dummyCoef, modelTables, seContrast } from "../src/models/aovTables.js";
import { emmeans, emmSummary } from "../src/models/emmeans.js";
import { glm } from "../src/models/glm.js";
import { glmNb } from "../src/models/glmNb.js";
import { lm, predict, type LmFormulaResult } from "../src/models/lm.js";
import { lmer } from "../src/models/lmer.js";
import { lmerAnova } from "../src/models/lmerAnova.js";
import { lmerSummary } from "../src/models/lmerTest.js";
import { modelMatrix } from "../src/models/modelMatrix.js";
import { simulateGlm, simulateLm } from "../src/models/simulateFit.js";

const close = (a: number, b: number, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1e-300, Math.abs(b)));
const e = { y: [5.1, 4.8, 5.5, 6.2, 6.8, 6.1, 4.1, 3.9, 4.4], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
const mean = (g: string) => e.y.filter((_, i) => e.g[i] === g).reduce((a, b) => a + b, 0) / 3;

describe("dummyCoef and modelTables take the fit's levels and intercept", () => {
  const variants = [
    ["default", {}],
    ["levels", { levels: { g: ["c", "b", "a"] } }],
    ["no intercept", { intercept: false }],
    ["contr.sum", { contrasts: { g: "contr.sum" as const } }],
    ["levels, no intercept", { levels: { g: ["b", "c", "a"] }, intercept: false }],
  ] as const;
  it.each(variants)("dummyCoef: intercept + value is the cell mean (%s)", (_, options) => {
    const d = dummyCoef(lm("y ~ g", e, options as object) as LmFormulaResult, e);
    const b0 = d["(Intercept)"]?.values[0] ?? 0;
    const mu = d.g!.values.map((v) => v + b0);
    // with contr.sum the intercept is the grand mean, else a cell mean or 0
    d.g!.names.forEach((n, i) => close(mu[i]!, mean(n)));
  });
  it("levels that leave rows out", () => {
    const fit = lm("y ~ g", e, { levels: { g: ["a", "b"] } });
    const d = dummyCoef(fit, e);
    close(d.g!.values[1]!, mean("b") - mean("a"));
    const t = modelTables(fit, e, { type: "means" }).tables.g!;
    close(t.values[0]!, mean("a"));
    close(t.values[1]!, mean("b"));
  });
});

describe('"" as a level of a fit without levels (D1488)', () => {
  const d = { y: [1, 2, 3, 4, 5, 7], g: ["", "", "a", "a", "b", "b"] };
  it("predict and emmeans", () => {
    const fit = lm("y ~ g", d);
    const p = predict(fit, { g: ["a", ""] });
    const values = "fit" in (p as object) ? (p as { fit: number[] }).fit : (p as number[]);
    close(values[0]!, 3.5);
    close(values[1]!, 1.5);
    const em = emmSummary(emmeans(fit, "g")).data.emmean!;
    [1.5, 3.5, 6].forEach((v, i) => close(em[i] as number, v));
    close((emmSummary(emmeans(lm("y ~ factor(g)", d), "g")).data.emmean as number[])[0]!, 1.5);
  });
  it('"" given in levels by a caller is still refused', () => {
    expect(() => lm("y ~ g", d, { levels: { g: ["", "a", "b"] } })).toThrow(/missing value/);
  });
});

describe("columns named T and F", () => {
  const d = { y: [2.1, 3.9, 6.2, 7.8, 10.1, 11.8], T: [1, 2, 3, 4, 5, 6] };
  const u = { y: d.y, U: d.T };
  it.each(["y ~ log(T)", "y ~ I(T)", "y ~ I(T^2)", "log(T) ~ y", "y ~ poly(T, 2)"])("%s is as with another name", (f) => {
    const a = lm(f, d).coefficients;
    const b = lm(f.replaceAll("T", "U"), u).coefficients;
    expect(a).toEqual(b);
  });
  it("F", () => {
    expect(lm("y ~ I(F)", { y: d.y, F: d.T }).coefficients).toEqual(lm("y ~ I(U)", u).coefficients);
  });
  it("T and F stay the logical constants without such a column", () => {
    const x = { y: d.y, x: d.T };
    expect(lm("y ~ poly(x, 2, raw = T)", x).coefficients).toEqual(lm("y ~ poly(x, 2, raw = TRUE)", x).coefficients);
    expect(modelMatrix("y ~ I(x > 2 & T)", x).x).toEqual(modelMatrix("y ~ I(x > 2)", x).x);
  });
});

describe("seContrast", () => {
  const g = [e.g.map((v) => v === "a"), e.g.map((v) => v === "b")];
  const se = (w?: number[]) => seContrast(lm("y ~ g", e, w === undefined ? {} : { weights: w }), g) as number;
  it("weights all multiplied by 4 change nothing", () => close(se(e.y.map(() => 4)), se()));
  it("weighted: sigma sqrt(sum over the groups of 1 / sum of weights)", () => {
    const fit = lm("y ~ g", e, { weights: [1, 1, 1, 9, 9, 9, 1, 1, 1] });
    close(seContrast(fit, g) as number, fit.sigma * Math.sqrt(1 / 3 + 1 / 27));
  });
  it("weighted, a group with a weight of 0 in it", () => {
    const fit = lm("y ~ g", e, { weights: [0, 1, 1, 2, 2, 2, 1, 1, 1] });
    // w' yhat is the difference of the two group means of the fit
    close(seContrast(fit, g) as number, fit.sigma * Math.sqrt(1 / 2 + 1 / 6));
  });
  it.each([1e-200, 1e200])("scales with the response (%s)", (s) => {
    close(seContrast(lm("y ~ g", { ...e, y: e.y.map((v) => v * s) }), g) as number, se() * s);
  });
  it("a matrix with another number of rows is an error", () => {
    const m = [[0], ...e.g.map((v) => [v === "a" ? -1 / 3 : v === "b" ? 1 / 3 : 0])];
    const fit = lm("y ~ g", { y: [NaN, ...e.y], g: ["a", ...e.g] });
    expect(() => seContrast(fit, m)).toThrow(/one row for each of the 9 observations/);
  });
});

describe("drop1 and add1 at extreme scales", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9], z: [2, 1, 4, 3, 7, 5, 6, 9, 8], y: [2.1, 3.5, 7, 7.4, 12, 11.1, 13.9, 18, 17.2] };
  it.each([1e-200, 1e200])("F and p are free of the response's unit (%s)", (s) => {
    const big = { ...d, y: d.y.map((v) => v * s) };
    for (const test of ["F", "Chisq"] as const) {
      const a = drop1(lm("y ~ x + z", d), d, { test });
      const b = drop1(lm("y ~ x + z", big), big, { test });
      const c = add1(lm("y ~ 1", big), big, { test, scope: "~ x + z" });
      const cc = add1(lm("y ~ 1", d), d, { test, scope: "~ x + z" });
      for (const i of [1, 2]) {
        close(b.statistic![i]!, a.statistic![i]!, 1e-8);
        close(b.pValue![i]!, a.pValue![i]!, 1e-8);
        close(c.statistic![i]!, cc.statistic![i]!, 1e-8);
      }
    }
  });
});

describe("add1 with an unrelated column of another length", () => {
  const m = { meta: ["a"], y: [3, 8, 9, 20, 15, 30, 28, 50], x: [1, 2, 3, 4, 5, 6, 7, 8], w: [2, NaN, 4, 3, 6, 5, 8, 7] };
  it("refits the current model on the common rows", () => {
    const { meta, ...plain } = m;
    expect(add1(lm("y ~ x", m), m, { scope: "~ x + w" }).deviance).toEqual(add1(lm("y ~ x", plain), plain, { scope: "~ x + w" }).deviance);
  });
});

describe("alias", () => {
  it("a small coefficient that is not rounding", () => {
    const x1 = [1, 2, 3, 4, 5];
    const d = { y: [1, 3, 2, 5, 4], x1, x2: x1.map((v) => v * 1e-13) };
    const a = alias(lm("y ~ x1 + x2", d)).complete!.values[0]!;
    expect(a[0]).toBe(0);
    close(a[1]!, 1e-13);
  });
});

describe("simulation", () => {
  const x = [1, 2, 3, 4];
  const y = [1, 3, 2, 5];
  it.each([1e-200, 1e200])("lm and gaussian glm scale with the response (%s)", (s) => {
    for (const sim of [
      (k: number) => simulateLm(lm("y ~ x", { x, y: y.map((v) => v * k) }), { seed: 1 })[0]!,
      (k: number) => simulateGlm(glm("y ~ x", { x, y: y.map((v) => v * k) }), { seed: 1 })[0]!,
    ]) sim(s).forEach((v, i) => close(v, sim(1)[i]! * s, 1e-9));
  });
  it("glmNb at theta = Infinity draws Poisson counts", () => {
    const nb = glmNb("y ~ x", { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [1, 3, 2, 6, 8, 12, 20, 33] });
    expect(nb.theta).toBe(Infinity);
    const draws = simulateGlm(nb, { seed: 1 })[0]!;
    expect(draws.every((v) => Number.isInteger(v) && v >= 0)).toBe(true);
  });
});

describe("lmerAnova type III with a covariate of a large mean", () => {
  const n = 24;
  const day = Array.from({ length: n }, (_, i) => i % 4);
  const d = {
    f: day.map((_, i) => ["p", "q", "r"][i % 3]!),
    g: day.map((_, i) => `g${Math.floor(i / 4)}`),
    y: day.map((t, i) => 2 + 1.5 * t + (i % 3) * 0.4 + [0, 1, -1, 0.5, -0.5, 0.2][Math.floor(i / 4)]! + Math.sin(7 * i) * 0.6),
  };
  it.each([0, 45000, 1e6])("is the square of t whatever the shift (%s)", (shift) => {
    const fit = lmer("y ~ x + f + (1|g)", { ...d, x: day.map((t) => t + shift) });
    const t = lmerSummary(fit);
    const F = lmerAnova(fit);
    const tx = t.tValue[t.names.indexOf("x")]!;
    close(F.F[F.terms.indexOf("x")]!, tx ** 2, 1e-4);
  });
});
