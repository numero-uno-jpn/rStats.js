import { describe, expect, it } from "vitest";
import { metabias, metagen, metamean, metaSubgroup, regtest } from "../src/index.js";

// Studies that all have the same effect: no scatter about the funnel, so Egger's regression has no residuals and its
// test is 0 / 0, as for effects of 0. Before 1.52.3 the rounding of effect / standard error was tested.
const n = [572, 188, 1305, 1703, 688, 591, 866, 1222];
const one = n.map(() => 1);

describe("funnel tests of equal effects (1.52.3)", () => {
  for (const effect of [5, 5.3, 0.1, 1e6, 0]) {
    it(`Egger has no test for effects of ${effect}`, () => {
      const b = metabias(metamean(n, n.map(() => effect), one), { method: "Egger" });
      expect(b.statistic).toBeNaN();
      expect(b.pValue).toBeNaN();
    });
    it(`regtest's lm has no test for effects of ${effect}, its limit is the effect`, () => {
      for (const predictor of ["sei", "sqrtninv"] as const) {
        const t = regtest(n.map(() => effect), n.map((k) => 1 / k), { model: "lm", predictor, ni: n });
        expect(t.zval).toBeNaN();
        expect(t.pval).toBeNaN();
        expect(t.est).toBe(effect);
      }
    });
  }
  it("Begg has no test of equal effects, in any order of the studies", () => {
    for (const effect of [5, 5.3, 0.1, 7.7]) for (let k = 0; k < n.length; k++) {
      const turned = [...n.slice(k), ...n.slice(0, k)], b = metabias(metamean(turned, n.map(() => effect), one), { method: "Begg" });
      expect(b.estimate[0]).toBe(0);
      expect(b.statistic).toBeNaN();
    }
  });
  it("the order of the studies does not matter", () => {
    const back = [...n].reverse();
    expect(metabias(metamean(back, n.map(() => 5.3), one), { method: "Egger" }).pValue).toBeNaN();
  });
  it("effects that differ are tested as before", () => {
    const m = metamean(n, n.map((k, i) => 5 + (i % 3) / 10), one);
    expect(metabias(m, { method: "Egger" }).pValue).toBeGreaterThan(0);
    expect(metabias(m, { method: "Egger" }).pValue).toBeCloseTo(regtest(m.TE, m.seTE.map((s) => s * s), { model: "lm" }).pval, 12);
  });
});

// A subgroup of equal effects has the Hartung-Knapp standard error 0, or its rounding (1e-16): the test between the subgroups
// was NaN or a value as the rounding fell (rstats-fuzz pooled#12200022654, pooled#12200088488)
describe("metaSubgroup with a standard error of 0", () => {
  const between = (te: number[], se: number[], g: string[]): [number, number] => {
    const fit = (k: number[]) => metagen(k.map((i) => te[i]!), k.map((i) => se[i]!), { methodRandomCi: "HK" });
    const s = metaSubgroup(fit(te.map((_, i) => i)), g, fit);
    return [s["Q.b.random"], s["pval.Q.b.random"]];
  };
  it("tests the other subgroups against that estimate", () => {
    expect(between([1, 2, 2], [0.5, 0.25, 0.25], ["a", "b", "b"])[0]).toBeCloseTo(4, 12); // (1 / 0.5)^2
    expect(between([1, 2, 2], [0.5, 0.25, 0.25], ["a", "b", "b"])[1]).toBeCloseTo(0.0455002639, 9);
    expect(between([1, 2, 2, 2.5], [0.5, 0.25, 0.25, 0.5], ["a", "b", "b", "c"])[0]).toBeCloseTo(5, 12);
    // a rounding of 1.1e-16 is left: meta 8.5-0 gives 96.979295 too
    expect(between([-1.9, -0.8, -0.8], [0.1117, 0.1822, 0.2149], ["a", "b", "b"])[0]).toBeCloseTo((1.1 / 0.1117) ** 2, 9);
  });
  it("is NaN for two of them, and as before for none", () => {
    expect(between([1, 1, 2, 2], [0.5, 0.5, 0.25, 0.25], ["a", "a", "b", "b"])).toEqual([NaN, NaN]);
    expect(between([1, 2, 2.2], [0.5, 0.25, 0.25], ["a", "b", "b"])[0]).toBeCloseTo(4.6538462, 7);
  });
});
