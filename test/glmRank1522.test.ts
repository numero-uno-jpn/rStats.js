// 1.52.2: the rank of a glm fit on separated data, and the analysis of deviance with a column that the fit leaves out
import { describe, expect, it } from "vitest";
import { glm, glmAnova } from "../src/index.js";

describe("glm: columns that only rows on their way to a mean of 0 determine", () => {
  // R 4.6.2: rank 5, df.residual 4, deviance 3.88420545817598 (glm#2600205239 of the random comparison)
  const d = {
    x1: [0.81, 1.06, 0.82, 0.68, 10000.91, 0.97, 0.71, 0.78, 1.02],
    x2: [2, 2, 1, 2, 2, 2, 2, 2, 3],
    g: ["yes", "unknown", "no", "yes", "no", "unknown", "yes", "yes", "no"],
    y: [0, 1, 0, 0, 1, 0, 1, 1, 0],
  };
  const fit = glm("y ~ x1 + x2 + g", d, { family: "poisson" });
  it("keeps the column and its degree of freedom", () => {
    expect(fit.rank).toBe(5);
    expect(fit.dfResidual).toBe(4);
    expect(fit.coefficients.every(Number.isFinite)).toBe(true);
    expect(fit.deviance).toBeCloseTo(3.88420545817598, 7);
  });
  it("gives the table of R's anova", () => {
    const a = glmAnova(fit);
    expect(a.table.slice(1).map((r) => r[0])).toEqual([1, 1, 2]);
    expect(a.table[3]![4]).toBeCloseTo(0.3677, 4);
  });
});

describe("glmAnova: a column that is a combination of those before it", () => {
  const x1 = [100009.1, 100009.3, 100010.7, 100011, 100008, 100008.9, 100009.1, 100006.6, 100007.2, 100007.1, 100006.9, 100007.1, 100007.6, 100009.1, 100004.5, 100008.1, 100006, 100007.7, 100008, 100007.5, 100010, 100007.7, 100008.5, 100007, 100004, 100007.1, 100010.1, 100011.8, 100010.7, 100008.2, 100008.1, 100003];
  const x2 = [100009.4, 100010.2, 100010, 100007.1, 100008.3, 100008.8, 100009.1, 100008.8, 100007.4, 100009.4, 100007.3, 100006.6, 100007.2, 100007.2, 100005.4, 100007.4, 100006.6, 100008.5, 100006.8, 100007.2, 100008.5, 100008.9, 100009.2, 100005.8, 100005, 100007.8, 100010.7, 100010.6, 100010.9, 100007.9, 100007.6, 100003.6];
  const y = [7, 11, 8, 11, 6, 12, 13, 5, 12, 7, 9, 15, 5, 15, 3, 7, 4, 9, 17, 13, 23, 14, 20, 17, 9, 13, 24, 34, 28, 14, 10, 8];
  const d = { x1, x2, x3: x2.map((v, i) => v - x1[i]!), g: y.map((_, i) => (i < 17 ? "low" : "control")), y };
  const fit = glm("y ~ x1 + x2 + x3 + g", d, { family: "poisson" });
  it("has no degree of freedom and no test where the fit leaves it out", () => {
    expect(fit.coefficients[3]).toBeNaN();
    // R 4.6.2: Df 1 1 0 1, Deviance 45.095 0.010 0.000 38.687
    const a = glmAnova(fit);
    expect(a.table.slice(1).map((r) => r[0])).toEqual([1, 1, 0, 1]);
    expect(a.table[3]![1]).toBe(0);
    expect(a.table[3]![4]).toBeNaN();
    expect(a.table[4]![1]).toBeCloseTo(38.687, 3);
  });
  it("in the score test too", () => {
    const a = glmAnova(fit, { test: "Rao" });
    expect(a.table[3]![0]).toBe(0);
    expect(a.table[4]![0]).toBe(1);
    expect(a.table[4]!.every(Number.isFinite)).toBe(true);
  });
});
