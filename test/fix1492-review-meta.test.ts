// The findings of the independent review of 1.49.2 on the meta-analysis, series and display functions
// (experiments/fix1492/R/log.md)
import { describe, expect, it } from "vitest";
import { scale } from "../src/descriptive/moments.js";
import { metacum } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";
import { naNumbers } from "../src/internal/missing.js";
import { aggregate } from "../src/data/grouping.js";
import { loglm } from "../src/models/loglin.js";
import { cohensD } from "../src/htest/effectSize.js";
import { corTest } from "../src/htest/cor.js";
import { brunnerMunzelTest } from "../src/htest/brunnerMunzelTest.js";
import { pairwiseWilcoxTest } from "../src/htest/pairwise.js";
import { rma } from "../src/models/metaAnalysis.js";
import { hw } from "../src/timeseries/forecastSimple.js";

const TE = [0.16, 0.2, -0.03, 0.25, 0.63, 0.09], seTE = [0.41, 0.31, 0.37, 0.5, 0.12, 0.4];
/** The restricted log-likelihood from its definition */
const reml = (y: readonly number[], v: readonly number[], t: number): number => {
  const w = v.map((x) => 1 / (x + t)), sw = w.reduce((a, b) => a + b, 0), mu = w.reduce((a, b, i) => a + b * y[i]!, 0) / sw;
  return 0.5 * (w.reduce((a, b) => a + Math.log(b), 0) - Math.log(sw) - w.reduce((a, b, i) => a + b * (y[i]! - mu) ** 2, 0));
};

describe("review of 1.49.2: meta-analysis", () => {
  it("D1, D2: tau2 at the maximum where the scoring steps cycle", () => {
    const m = metagen(TE, seTE), v = seTE.map((s) => s * s);
    expect(m.tau2).toBeCloseTo(0.0452972, 6);
    expect(m["pval.random"]).toBeCloseTo(0.0333, 3);
    expect(rma(TE, v).tau2).toBeCloseTo(m.tau2, 5);
    expect(() => rma(TE, v, { control: { maxiter: 50 } })).toThrow("did not converge");
  });

  it("D1: a local maximum of the restricted likelihood on random small data", () => {
    let state = 9;
    const uniform = (): number => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return (state + 0.5) / 2 ** 32; };
    const normal = (): number => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
    for (let r = 0; r < 3000; r++) {
      const s = Array.from({ length: 6 }, () => 0.1 + 0.4 * uniform()), y = s.map((x) => 0.2 + x * normal()), v = s.map((x) => x * x);
      const t = rma(y, v).tau2, at = reml(y, v, t);
      for (const u of [t * 0.9, t * 1.1 + 1e-3]) expect(reml(y, v, u)).toBeLessThan(at + 1e-7);
    }
  });

  it("D3: an empty cell is missing in a row of nothing else", () => {
    expect(() => rma([1, 2, 3, 4], [1, 1, 1, 1], { mods: [[1], [""], [3], [4]] as never })).toThrow();
    expect(scale([[1], [""], [3]] as never)).toEqual(scale([[1], [null], [3]] as never));
  });

  it("E4: the largest of two maxima where the scoring steps cycle", () => {
    const y = [0.228, -4.606, 0.189, 0.699, 4.784], v = [5.163, 4.095, 0.402, 0.178, 6.86], t = rma(y, v).tau2;
    for (const u of [0, 0.1, 0.5, 1, 1.8312, 3, 6, 12]) expect(reml(y, v, u)).toBeLessThan(reml(y, v, t) + 1e-9);
  });

  it("E2: a label column with many empty cells first is read in one pass", () => {
    const x = [...new Array<string>(50000).fill(""), ...new Array<string>(50000).fill("b")], started = performance.now();
    expect(naNumbers(x)).toBe(x);
    const rows = [...Array.from({ length: 20000 }, () => [""]), ["a"]];
    expect(naNumbers(rows)).toBe(rows);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("E5, E6, E10: typed columns, and labels in the place of a sample", () => {
    expect(aggregate("y ~ g", { y: Int32Array.from([1, 2, 3, 4]), g: ["a", "a", "b", "b"] } as never, (u) => u.reduce((a, b) => a + b, 0) / u.length)["y"]).toEqual([1.5, 3.5]);
    expect(loglm("~ 1 + 2", [Float64Array.of(10, 20), Float64Array.of(30, 45)] as never).lrt).toBe(loglm("~ 1 + 2", [[10, 20], [30, 45]]).lrt);
    for (const f of [cohensD, corTest, brunnerMunzelTest]) expect(() => (f as (...a: unknown[]) => unknown)([1, 2, 3, 4], ["a", "a", "b", "b"])).toThrow("must be an array of numbers");
    expect(() => (pairwiseWilcoxTest as (...a: unknown[]) => unknown)([1, 2, 3])).toThrow("'g' is required");
  });

  it("D5: an option given as undefined is the fit's own setting", () => {
    const m = metagen(TE, seTE, { methodTau: "DL", methodRandomCi: "HK", levelMa: 0.9 });
    expect(metacum(m, { pooled: "random", methodTau: undefined, levelMa: undefined, methodRandomCi: undefined } as never).lower).toEqual(metacum(m, { pooled: "random" }).lower);
  });

  it("D6: hw without a period names the problem", () => {
    expect(() => hw([1, 2, 3, 4, 5, 6, 7, 8], { h: 2 } as never)).toThrow("non-seasonal data");
  });
});
