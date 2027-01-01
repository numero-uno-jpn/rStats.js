// lmerStep with aliased columns: a factor beside its coarsening (the region of a site). 1.52.3: the Type III tests were
// used, which there are not the tests of dropping a term: region had F 5.51 (p 0.023), though the model without it is the
// same one. lmerTest's values from experiments/fuzz-judge-1523/step-nested-factors.R (region + site; for site + region its
// test of site has 3 df, D1803)
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { lmerStep } from "../src/models/lmerStep.js";

const y = [0.833, 1.732, 1.05, 1.372, 0.501, 0.986, 2.106, 2.347, 1.241, 1.808, 2.682, 1.656, 1.954, 3.384, 1.639, 1.513, 2.102, 2.106, 0.758, 4.376, 2.239, 3.888, 1.131, 0.753, 1.6, 1.785, 0.912, 2.823, 0.473, 0.652, 0.112, 0.4, 0.461, -1.769, -1.852, -1.543, -0.064, 0.911, 0.961, -0.811, -0.627, -0.237, 1.867, 3.832, 4.317, 2.5, 1.594, 3.193, 1.671, 4.626, 1.158, 4.041, 0.714, 4.441, -0.361, 0.726, -0.49, 1.547, 0.234, -0.114 ];
const site = y.map((_, i) => "abcdac"[i % 6]!);
const region = site.map((s) => ("ab".includes(s) ? "N" : "S"));
const x = y.map((_, i) => (i % 6) + 1);
const d = { y, id: y.map((_, i) => `s${Math.floor(i / 6) + 1}`), x, x2: x.map((v) => 2 * v), site, region, dup: region.map((v) => (v === "N" ? "p" : "q")) };
const fixed = (rhs: string) => lmerStep(lmer(`y ~ ${rhs} + (1 | id)`, d), { reduceRandom: false });

describe("lmerStep with aliased columns (1.52.3)", () => {
  it("a coarsening has no test, the finer factor the one of the model without it, in any order", () => {
    for (const rhs of ["x + region + site", "x + site + region", "site + x + region"]) {
      const { fixed: t, formula } = fixed(rhs);
      const at = (c: string) => t.terms.indexOf(c);
      expect([t.terms[0], t.eliminated[0]]).toEqual(["x", 1]);
      expect(t.F[0]).toBeCloseTo(0.8745343872, 6);
      expect(t.pValue[0]).toBeCloseTo(0.354586592342, 6);
      expect([t.eliminated[at("region")], t.numDF[at("region")], t.F[at("region")], t.pValue[at("region")]]).toEqual([0, NaN, NaN, NaN]);
      expect([t.eliminated[at("site")], t.numDF[at("site")]]).toEqual([0, 2]);
      expect(t.denDF[at("site")]).toBeCloseTo(47, 4);
      expect(t.F[at("site")]).toBeCloseTo(10.4593990705, 5);
      expect(t.sumSq[at("site")]).toBeCloseTo(17.009005817, 4);
      expect(t.pValue[at("site")]! / 0.0001747973493 - 1).toBeCloseTo(0, 5);
      expect(formula).toContain("region");
    }
  });
  it("two equal factors, and a multiple of a covariate: none of them has a test, and none is eliminated", () => {
    const a = fixed("region + dup").fixed;
    expect([a.terms, a.eliminated, a.pValue]).toEqual([["region", "dup"], [0, 0], [NaN, NaN]]);
    const b = fixed("x + x2 + region").fixed;
    expect([b.terms, b.eliminated]).toEqual([["region", "x", "x2"], [1, 0, 0]]);
    expect(b.F[0]).toBeCloseTo(0.8821478132, 6);
    expect(b.pValue.slice(1)).toEqual([NaN, NaN]);
  });
  it("the interaction of a factor with its coarsening has no test", () => {
    const t = fixed("x + region * site").fixed;
    expect([t.terms, t.eliminated]).toEqual([["x", "region:site"], [1, 0]]);
    expect(t.pValue[1]).toBeNaN();
  });
  it("unbalanced data: the denominator df do not depend on the order of the terms either", () => {
    const keep = y.map((_, i) => i).filter((i) => i % 7 !== 0 && i % 11 !== 3 && !(i > 40 && i % 6 === 1));
    const e = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, keep.map((i) => v[i]!)])) as typeof d;
    const tests = ["x + region + site", "site + region + x", "region + x + site"].map((rhs) => {
      const t = lmerStep(lmer(`y ~ ${rhs} + (1 | id)`, e), { reduceRandom: false, alphaFixed: 1 }).fixed, k = t.terms.indexOf("site");
      return [t.numDF[k]!, t.denDF[k]!, t.F[k]!];
    });
    expect(tests[0]![0]).toBe(2);
    for (const t of tests.slice(1)) t.forEach((v, k) => expect(v / tests[0]![k]! - 1).toBeCloseTo(0, 6));
  });
});
