// 1.33.0: free1way's nbins and MPL_Jeffreys against R (experiments/rest133-free1way-nbins*.json, -options.json;
// session 52: the bins are R's type-7 quantiles at k / (nbins + 1); the penalty 0.5 c log det I of all the parameters).
//
// Tolerances: free1way's estimates where R's optimiser stops, 2e-6 to 2e-5 off (observed), compared to 1e-4.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { free1way, free1wayConfint, free1waySummary } from "../src/entries/tests.js";

const R = JSON.parse(readFileSync(new URL("../experiments/rest133-free1way-nbins.json", import.meta.url), "utf8"));
const rel = (a: number, b: number): number => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));

describe("nbins: the response coarsened into nbins + 1 classes", () => {
  const g = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "a" : "b"));
  for (const nm of ["lin", "skew", "ties"]) {
    it(`${nm}: R's coefficients for nbins 1 to 25 (only the order of y matters)`, () => {
      for (const nb of [1, 2, 3, 4, 5, 7, 19, 25]) {
        const c = free1way(R[nm].v, g, { nbins: nb }).coefficients[0]!, r = R[nm][`nb${nb}`].coef as number;
        if (Math.abs(r) < 1e-12) expect(Math.abs(c)).toBeLessThan(1e-12);
        else expect(rel(c, r), `${nm} ${nb}`).toBeLessThan(1e-9);
      }
    });
  }
  // 1.35.1 P3t changed these from errors to R's behaviour (experiments/check1351-p3t-nbins1.txt): nbins 0 coarsens
  // nothing, and a response with `event` is not coarsened (R gives the fits without nbins); a negative nbins stays an error
  it("nbins 0, nbins with event, and a negative nbins", () => {
    const y = [1, 2, 3, 4, 5, 6], g = ["a", "a", "b", "a", "b", "b"];
    expect(free1way(y, g, { nbins: 0 }).coefficients).toEqual(free1way(y, g).coefficients);
    const event = [true, false, true, true, true, true];
    expect(free1way(y, g, { nbins: 2, event }).coefficients).toEqual(free1way(y, g, { event }).coefficients);
    expect(() => free1way(y, g, { nbins: -1 })).toThrow(/non-negative/);
  });
});

describe("MPL_Jeffreys", () => {
  const x = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1], y2 = [2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
  const v2 = [...x, ...y2], g2 = [...x.map(() => "x"), ...y2.map(() => "y")];
  const v3 = [3, 5, 1, 8, 7, 2, 9, 4, 6, 12, 10, 11, 15, 13, 14], g3 = ["a", "b", "c"].flatMap((g) => [g, g, g, g, g]);
  it("c = 0.5 (well defined): R's coefficients, penalised logLik and vcov", () => {
    for (const [nm, v, g] of [["d2", v2, g2], ["d3", v3, g3]] as const) {
      const f = free1way(v as number[], g as string[], { MPL_Jeffreys: 0.5 }), r = R[nm]["J0.5"];
      f.coefficients.forEach((c, i) => expect(rel(c, [r.coef].flat()[i]), nm).toBeLessThan(1e-5));
      expect(rel(f.logLik, r.logLik)).toBeLessThan(1e-9);
      f.vcov.flat().forEach((c, i) => expect(rel(c, [r.vcov].flat()[i]), nm).toBeLessThan(1e-4));
    }
  });
  it("UCBAdmissions (large counts): R's logLik; the estimate to R's optimiser's tolerance (rStats.js's logLik is higher)", () => {
    const ucb = [[512, 313, 89, 19], [353, 207, 17, 8], [120, 205, 202, 391], [138, 279, 131, 244], [53, 138, 94, 299], [22, 351, 24, 317]];
    const y: number[] = [], gg: number[] = [], b: number[] = [], w: number[] = [];
    ucb.forEach((r, k) => [[1, 1], [2, 1], [1, 2], [2, 2]].forEach(([adm, sex], q) => { y.push(adm!); gg.push(sex!); b.push(k); w.push(r[q]!); }));
    const f = free1way(y, gg, { blocks: b, weights: w, MPL_Jeffreys: true });
    expect(rel(f.coefficients[0]!, -0.0993912871951496)).toBeLessThan(1e-4);
    expect(f.logLik).toBeGreaterThanOrEqual(-2576.59541916917);
    expect(rel(f.logLik, -2576.59541916917)).toBeLessThan(1e-11);
    expect(rel(f.vcov[0]![0]!, 0.00652855756406302)).toBeLessThan(1e-4);
    expect(f.method).toBe("Stratified 2-sample Wilcoxon test against proportional odds alternatives, with Jeffreys prior penalisation");
    // only Wald: R's summary and confint
    const ci = free1wayConfint(f);
    expect(Math.abs(ci[0]![0]! - -0.257755377319392)).toBeLessThan(1e-4);
    expect(Math.abs(ci[0]![1]! - 0.058972802929093)).toBeLessThan(1e-4);
    expect(free1waySummary(f, { test: "Wald" }).test!.name).toBe("Wald chi-squared");
    expect(() => free1waySummary(f, { test: "Permutation" })).toThrow(/Wald/);
    expect(() => free1wayConfint(f, { test: "LRT" })).toThrow(/Wald/);
  });
  it("c >= 1 with sparse classes: a warning (flat or unbounded where steps meet), and an error where unbounded", () => {
    const f = free1way(v2, g2, { MPL_Jeffreys: true });
    expect(f.warnings.some((s) => /flat or unbounded/.test(s))).toBe(true);
    expect(f.logLik).toBeGreaterThan(R.d2.JTRUE.logLik);
    expect(() => free1way(v3, g3, { MPL_Jeffreys: 2 })).toThrow(/unbounded/);
    expect(R.d3.J2.error).toBe("error computing the Hessian determinant in free1way");
  });
});
