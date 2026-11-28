// The examples of docs/formulas.md and docs/ja/formulas.md (1.22.0), as they are written there.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coxph, glm, lm, predict, survfit } from "../src/index.js";

const data = { y: [2, 4, 16, 10, 18, 17, 24, 34, 26, 20], x: [4, 7, 8, 9, 10, 11, 12, 13, 14, 15] };

describe("docs/formulas.md", () => {
  it("poly() and its predictions", () => {
    const fit = lm("y ~ poly(x, 2)", data);
    expect(fit.coefNames).toEqual(["(Intercept)", "poly(x, 2)1", "poly(x, 2)2"]);
    // the same column space as the raw powers: the same predictions
    const raw = lm("y ~ x + I(x^2)", data);
    const p = predict(fit, { x: [5, 16] }).fit;
    predict(raw, { x: [5, 16] }).fit.forEach((v, i) => expect(p[i]).toBeCloseTo(v, 10));
  });
  it("scale() reuses the fitted centre and scale", () => {
    const s = lm("y ~ scale(x)", data);
    const m = data.x.reduce((a, b) => a + b, 0) / data.x.length;
    const sd = Math.sqrt(data.x.reduce((a, b) => a + (b - m) ** 2, 0) / (data.x.length - 1));
    expect(predict(s, { x: [5] }).fit[0]).toBeCloseTo(s.coefficients[0]! + s.coefficients[1]! * ((5 - m) / sd), 12);
  });
  it("the errors and warnings it shows", () => {
    expect(() => lm("y ~ foo(x)", data)).toThrow("invalid formula: the function foo() is not supported in a formula");
    expect(() => lm("y ~ log(x)", { ...data, x: data.x.map((v, i) => (i === 0 ? 0 : v)) })).toThrow(
      "NA/NaN/Inf in 'x': the variable 'log(x)' has infinite values",
    );
    expect(lm("y ~ log(x)", { ...data, x: data.x.map((v, i) => (i === 0 ? -1 : v)) }).warnings).toContain("NaNs produced");
    expect(() => predict(lm("y ~ factor(x)", data), { x: [5] })).toThrow("factor factor(x) has new level 5");
    expect(lm("y ~ I(x > 6)", data).coefNames).toEqual(["(Intercept)", "I(x > 6)TRUE"]);
    expect(lm("y ~ x^2", data).coefNames).toEqual(["(Intercept)", "x"]);
    expect(glm("y ~ offset(log(x))", data, { family: "poisson" }).coefNames).toEqual(["(Intercept)"]);
  });
  it("the survival example", () => {
    const d = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [2, 2, 1, 2, 1, 2, 1, 2], age: [61, 70, 55, 74, 58, 66, 60, 72], sex: [1, 1, 1, 2, 2, 2, 1, 2] };
    expect(coxph("Surv(time, status) ~ age + strata(sex)", d).strataNames).toEqual(["sex=1", "sex=2"]);
    expect(survfit("Surv(time, status) ~ sex", d).table.rowNames).toEqual(["sex=1", "sex=2"]);
  });
  it("the English and Japanese pages show the same code", () => {
    const code = (path: string): string[] =>
      [...readFileSync(new URL(path, import.meta.url), "utf8").matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]!.replace(/\/\/.*$/gm, "").trim());
    expect(code("../docs/ja/formulas.md")).toEqual(code("../docs/formulas.md"));
  });
});
