import { describe, expect, it } from "vitest";
import { metabias, metamean, regtest } from "../src/index.js";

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
