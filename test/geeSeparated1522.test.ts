// 1.52.2: geeglm on separated data gave an error in one order of the rows and a fit in another (geeglm#4000000921 of the random comparison)
import { describe, expect, it } from "vitest";
import { geeglm } from "../src/entries/regression.js";

describe("geeglm on separated data", () => {
  const g = "drug3 placebo drug3 drug2 drug2 drug3 drug3 placebo drug drug2 drug drug2 placebo drug3 placebo drug drug drug2 placebo drug2 drug drug2 drug drug2 placebo drug drug3 drug placebo drug3 drug2".split(" ");
  const id = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 7];
  const y = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0];
  const fitOf = (o: number[]) => geeglm("y ~ g", { g: o.map((i) => g[i]!), id: o.map((i) => id[i]!), y: o.map((i) => y[i]!) }, { id: "id", family: "binomial" });
  const rows = y.map((_, i) => i);
  it("gives the last point reached with a warning, in either order of the rows", () => {
    // the finite coefficients are logits of the proportions of the groups, as geepack's; that of drug3 (all 0) goes to -Inf
    const logit = (l: string): number => { const v = y.filter((_, i) => g[i] === l), m = v.reduce((a, b) => a + b, 0) / v.length; return Math.log(m / (1 - m)); };
    for (const fit of [fitOf(rows), fitOf(rows.slice().reverse())]) {
      expect(fit.converged).toBe(false);
      expect(fit.warnings.some((w) => /^geeglm did not converge in \d+ iterations$/.test(w))).toBe(true);
      const at = (n: string): number => fit.coefficients[fit.columnNames.indexOf(n)]!;
      expect(at("(Intercept)")).toBeCloseTo(logit("drug"), 8);
      expect(at("gdrug2")).toBeCloseTo(logit("drug2") - logit("drug"), 8);
      expect(at("gplacebo")).toBeCloseTo(logit("placebo") - logit("drug"), 8);
      expect(at("gdrug3")).toBeLessThan(-20);
      expect(fit.covariance.every((r, i) => r[i]! >= 0)).toBe(true);
    }
  });
});
