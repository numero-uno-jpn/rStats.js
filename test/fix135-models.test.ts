// Regression tests of the fixes of 1.35.0 to lm and glm (BUG-models-1 to 7 of briefs/check-1.35/models-done.ja.md;
// experiments/check135-fix-log.md). R's values from experiments/check135-fix-oracle.R (its output
// experiments/check135-fix-oracle.json); the inputs are the reports' reproductions.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { anova, glm, glmAnova, glmConfint, glmSummary, lm, predict, type GlmResult } from "../src/entries/tests.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = JSON.parse(readFileSync(new URL("../experiments/check135-fix-oracle.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: string): number => (v === "NA" || v === "NaN" ? NaN : v === "Inf" ? Infinity : v === "-Inf" ? -Infinity : Number(v));
const nums = (v: unknown): number[] => [v].flat(2).map((x) => num(String(x)));
/** Each value within tol relative (absolute below 1), NaN where R has NA or NaN */
function close(actual: readonly number[], expected: readonly number[], tol: number, what: string): void {
  expect(actual.length, what).toBe(expected.length);
  actual.forEach((a, i) => {
    const e = expected[i]!;
    if (Number.isNaN(e)) expect(a, `${what}[${i}]`).toBeNaN();
    else expect(Math.abs(a - e), `${what}[${i}]: ${a} vs R ${e}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(e)));
  });
}
/** An anova table of R's (rows, columns) against rStats.js's */
function sameTable(t: { rowNames: string[]; colNames: string[]; table: number[][] }, r: { rows: string[]; cols: string[]; values: string[][] }, tol = 1e-8): void {
  expect(t.rowNames).toEqual(r.rows);
  expect(t.colNames).toEqual(r.cols);
  r.cols.forEach((c, k) => close(t.table.map((row) => row[k]!), nums(r.values[k]), tol, c));
}

describe("glmAnova of a fit from a formula adds its terms (BUG-models-1)", () => {
  it("one row per term, named by the term, as R's anova.glm", () => {
    const d = { y: [1, 3, 2, 5, 4, 6, 8, 7, 9, 6], g: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a"], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
    sameTable(glmAnova(glm("y ~ g + x", d, { family: "poisson" }), { test: "Chisq" }), R.m1.value);
  });
  it("a fit from a matrix keeps one row per column", () => {
    const a = glmAnova(glm([[1, 0], [2, 1], [3, 0], [4, 1], [5, 0], [6, 1]], [1, 3, 2, 5, 4, 6], { family: "poisson" }));
    expect(a.rowNames).toEqual(["NULL", "x1", "x2"]);
  });
});

describe("glmAnova's refits of smaller models (BUG-models-7)", () => {
  const d = {
    y: [0.14, 0.661, 5.542, 0.068, 2.681, 0.271],
    x1: [100000000.995, 99999999.645, 100000000.483, 99999998.231, 100000000.181, 99999999.702],
    x2: [-2.304, -1.481, -0.969, -1.67, -0.203, 1.135],
  };
  const fit = glm("y ~ poly(x1, 2) + x2", d, { family: "Gamma", epsilon: 1e-6, maxit: 50 });
  it("poly(x1, 2) + x2 with Gamma: R's table", () => {
    sameTable(glmAnova(fit, { test: "Chisq" }), R.m7.value, 1e-6);
  });
  it("the same columns one at a time: the first column's refit no longer throws (R's fails, D1013)", () => {
    expect(R.m7columns.error).toMatch(/no valid set of coefficients/);
    const X = (fit as GlmResult).model.x.map((r) => r.slice(1));
    const a = glmAnova(glm(X, d.y, { family: "Gamma", epsilon: 1e-6, maxit: 50 }), { test: "Chisq" });
    expect(a.rowNames).toEqual(["NULL", "x1", "x2", "x3"]);
    // after both columns of poly() and after x2: R's residual deviances of the formula's table
    const dev = a.colNames.indexOf("Resid. Dev");
    close([a.table[2]![dev]!, a.table[3]![dev]!], nums(R.m7.value.values[3]).slice(1), 1e-6, "Resid. Dev");
    expect(a.table[1]![dev]!).toBeGreaterThanOrEqual(a.table[2]![dev]!);
  });
});

describe("anova of two lm fits, the larger without residual degrees of freedom (BUG-models-2)", () => {
  it("F and p NaN, no warning, as R", () => {
    const d = { y: [0.517, -0.723, 1.087, 2.452, 2.082], x1: [17500000, 6900000.000000001, 157100000, -32100000, 54600000.00000001], g: ["a", "c", "d", "b", "d"] };
    const a = anova(lm("y ~ x1", d), lm("y ~ x1 + g", d));
    sameTable(a, R.m2.value, 1e-8);
    expect(a.warnings).toEqual(R.m2.warnings);
  });
});

describe("predict of a weighted lm with prediction intervals (BUG-models-3)", () => {
  it("R's warning and intervals", () => {
    const p = predict(lm("y ~ x", { y: [1, 2, 4, 3, 6], x: [1, 2, 3, 4, 5] }, { weights: [1, 2, 1, 2, 1] }), { x: [6] }, { interval: "prediction" });
    expect(p.warnings).toEqual(R.m3.warnings);
    close(p.fit, nums(R.m3.value.fit), 1e-10, "fit");
    close(p.lwr!, nums(R.m3.value.lwr), 1e-10, "lwr");
    close(p.upr!, nums(R.m3.value.upr), 1e-10, "upr");
  });
});

/** The limits in standard errors from the estimate (R's spline is about 5e-4 of them from the profile's limits, D0514) */
function zLimits(coef: readonly number[], se: readonly number[], lower: readonly number[], upper: readonly number[]): number[] {
  return [...lower.map((v, j) => (v - coef[j]!) / se[j]!), ...upper.map((v, j) => (v - coef[j]!) / se[j]!)];
}
describe("glmConfint where profile refits failed (BUG-models-4 and 5)", () => {
  for (const [name, formula, data, link] of [
    ["m4", "y ~ x1 + x3", {
      y: [0, 0, 1, 0, 1, 1, 1, 1, 1, 1],
      x1: [-5.73e-9, -5.56e-9, -1.154e-8, -4.11e-9, 1.125e-8, 1.662e-8, -3.02e-9, -4.6e-10, 1.037e-8, 5.19e-9],
      x3: [-0.00100000573, 0.00099999444, -1.154e-8, -4.11e-9, 0.00100001125, 0.00100001662, -0.00100000302, 0.00099999954, 1.037e-8, 0.00100000519],
    }, "cloglog"],
    ["m5", "y ~ log(z) + x2", {
      y: [1, 1, 0, 0, 1, 1, 1, 1, 1, 0],
      x2: [1.843, -0.904, -1.231, 0.937, 1.057, 1.543, 0.485, 0.596, 0.025, 0.79],
      z: [1.292, 2.548, 4.68, 0.738, 0.271, 0.337, 3.73, 3.886, 2.029, 0.851],
    }, "probit"],
  ] as const) {
    it(`${name}: the limits (threw or NaN before), within 1e-3 standard errors of R's`, () => {
      const f = glm(formula, data, { family: "binomial", link, maxit: 50 });
      const ci = glmConfint(f);
      const se = glmSummary(f).stdError;
      const r = R[name].value;
      close(zLimits(f.coefficients, se, ci.lower, ci.upper), zLimits(nums(r.coef), nums(r.se), nums(r.lower), nums(r.upper)), 1e-3, "z");
    });
  }
});

describe("glm with a response near 1e-8 and the log link (BUG-models-6)", () => {
  it("the maximum likelihood fit (R's rule stopped R after one iteration)", () => {
    const g = ["a", "b", "b", "a", "b", "a", "b", "b", "a", "a", "a", "c", "c", "c", "b", "c", "b", "a", "a", "b", "c", "a", "b", "a", "b",
      "b", "a", "c", "c", "b", "a", "c", "c", "a", "c", "a", "a", "c", "a", "b"];
    const y = [8.96e-09, 1.358e-08, 1.669e-08, 8.7e-09, 9.28e-09, 1.24e-08, 9.68e-09, 2.256e-08, 2.641e-08, 2.686e-08,
      1.321e-08, 1.684e-08, 3.645e-08, 1.154e-08, 1.901e-08, 2.406e-08, 2.195e-08, 8.65e-09, 1.25e-08, 1.472e-08, 9.42e-09, 1.51e-08,
      3.844e-08, 9.54e-09, 2.086e-08, 1.486e-08, 1.633e-08, 1.407e-08, 2.066e-08, 2.333e-08, 2.278e-08, 1.213e-08, 2.366e-08, 1.635e-08,
      1.797e-08, 2.638e-08, 1.462e-08, 1.047e-08, 1.671e-08, 5e-08];
    const f = glm("y ~ g", { y, g }, { family: "gaussian", link: "log", epsilon: 1e-10, maxit: 50 });
    const r = R.m6.value;
    expect(r.rIter).toBe(1);
    close(f.coefficients, nums(r.maxCoef), 1e-7, "coef");
    close([f.deviance / 2.8284147218531468e-15], [num(r.maxDeviance) / 2.8284147218531468e-15], 1e-8, "deviance");
    expect(f.converged).toBe(true);
    expect(f.iter).toBeGreaterThan(1);
  });
});
