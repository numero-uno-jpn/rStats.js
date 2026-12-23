// The findings of the independent review of 1.49.2 on the meta-analysis, series and display functions
// (experiments/fix1492/R/log.md)
import { describe, expect, it } from "vitest";
import { mean } from "../src/descriptive/basic.js";
import { scale } from "../src/descriptive/moments.js";
import { metacum } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";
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

  it("D3: an empty cell is missing in a row or vector of nothing else", () => {
    expect(mean(["", ""] as never)).toBeNaN();
    expect(() => rma([1, 2, 3, 4], [1, 1, 1, 1], { mods: [[1], [""], [3], [4]] as never })).toThrow();
    expect(scale([[1], [""], [3]] as never)).toEqual(scale([[1], [null], [3]] as never));
  });

  it("D5: an option given as undefined is the fit's own setting", () => {
    const m = metagen(TE, seTE, { methodTau: "DL", methodRandomCi: "HK", levelMa: 0.9 });
    expect(metacum(m, { pooled: "random", methodTau: undefined, levelMa: undefined, methodRandomCi: undefined } as never).lower).toEqual(metacum(m, { pooled: "random" }).lower);
  });

  it("D6: hw without a period names the problem", () => {
    expect(() => hw([1, 2, 3, 4, 5, 6, 7, 8], { h: 2 } as never)).toThrow("non-seasonal data");
  });
});
