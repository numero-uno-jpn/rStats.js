// Faults of review2 (causal): moderatedMediation's Monte Carlo form with a boolean moderator, with a term it does not
// use and with a logistic model; balance weights of an extreme unit; trimWeights with a missing weight; mediate with
// intercept: false; negative weights in balTab; a missing group in tableOneSmd.
import { describe, expect, it } from "vitest";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import { setSeed } from "../src/random/rng.js";
import { balTab, mediate, moderatedMediation, simSlopes, tableOneSmd, trimWeights, weightSummary } from "../src/entries/causal.js";

const n = 80;
const X = Array.from({ length: n }, (_, i) => i % 2);
const Wn = Array.from({ length: n }, (_, i) => (i % 4 < 2 ? 0 : 1));
const C = Array.from({ length: n }, (_, i) => Math.sin(3 * i + 1) / 2);
const M = X.map((x, i) => 1 + x + 0.5 * Wn[i]! + x * Wn[i]! + C[i]! + Math.sin(17 * i) / 3);
const Y = M.map((m, i) => 2 + 0.7 * m + 0.4 * X[i]! + 0.6 * m * Wn[i]! + 0.3 * C[i]! + Math.cos(11 * i) / 3);
const o = { treat: "X", mediator: "M", moderator: "W", nmc: 500 };

const run = (W: unknown[], fm = "M ~ X*W", fy = "Y ~ X*W + M*W", options: object = {}) => {
  const data = { X, M, Y, C, W } as never;
  setSeed(1);
  return moderatedMediation(lm(fm, data), lm(fy, data), data, { ...o, ...options });
};

describe("moderatedMediation, method monteCarlo", () => {
  it("a boolean moderator is the 0/1 one", () => {
    const a = run(Wn), b = run(Wn.map((w) => w === 1));
    expect(Math.abs(a.index.estimate)).toBeGreaterThan(0.5);
    expect(b.index.estimate).toBeCloseTo(a.index.estimate, 10);
    expect(b.indirectHigh.estimate).toBeCloseTo(a.indirectHigh.estimate, 10);
  });

  it("an offset of the treatment in a model without the moderator: a missing moderator does not matter there", () => {
    const W: (number | null)[] = Wn.map((w, i) => w + (i % 5) / 10), all = run(W, "M ~ X + offset(0.2*X)", "Y ~ X + M*W", { wLow: 0, wHigh: 1 });
    W[0] = null;
    const one = run(W, "M ~ X + offset(0.2*X)", "Y ~ X + M*W", { wLow: 0, wHigh: 1 });
    expect(Math.abs(all.indirectHigh.estimate)).toBeGreaterThan(0.3);
    expect(Math.abs(one.indirectHigh.estimate - all.indirectHigh.estimate)).toBeLessThan(0.1);
  });

  it("a term the formulas of the form leave out is an error", () => {
    expect(() => run(Wn, "M ~ X*W", "Y ~ X*M + M*W + X*W")).toThrow(/X:M.*method "mediate"/);
    expect(() => run(Wn, "M ~ X*W", "Y ~ X*W + M*W + I(M^2)")).toThrow(/I\(M\^2\)/);
    expect(() => run(Wn, "M ~ X*W + X*C", "Y ~ X*W + M*W")).toThrow(/X:C/);
    expect(() => run(Wn, "M ~ X*W + C", "Y ~ X*W + M*W + W*C")).not.toThrow();
  });

  it("a logistic model is an error", () => {
    const data = { X, M, W: Wn, Y: Y.map((y) => (y > 4 ? 1 : 0)) };
    expect(() => moderatedMediation(lm("M ~ X*W", data), glm("Y ~ X*W + M*W", data, { family: "binomial" }), data, { ...o, method: "monteCarlo" })).toThrow(/linear/);
  });
});

describe("mediate", () => {
  it("a mediator model fitted with intercept: false", () => {
    const data = { X, M, Y, C };
    const fit = (fm: string, options: object) => {
      setSeed(2);
      return mediate(lm(fm, data, options), lm("Y ~ X + M + C", data), data, { treat: "X", mediator: "M", sims: 50 });
    };
    expect(fit("M ~ X + C", { intercept: false }).d0.estimate).toBeCloseTo(fit("M ~ 0 + X + C", {}).d0.estimate, 10);
  });
});

describe("balance and weights", () => {
  const tr = [1, 0, 1, 0, 0, 1, 0, 0];
  const a = [52, 40, 61, 58, 33, 47, 50, 45];
  const w = [1, 2, 1.5, 0.5, 1, 2.5, 1, 3];

  it("the unit of the weights does not matter", () => {
    const base = balTab(tr, { a }, { weights: w });
    const ess = weightSummary({ weights: w, treat: tr, warnings: [] } as never);
    for (const k of [1e-200, 1e160, 1e200]) {
      const b = balTab(tr, { a }, { weights: w.map((v) => v * k) });
      expect(b.vRatioAdj[0]).toBeCloseTo(base.vRatioAdj[0]!, 10);
      expect(b.diffAdj[0]).toBeCloseTo(base.diffAdj[0]!, 10);
      expect(b.observations.treated[1]).toBeCloseTo(base.observations.treated[1]!, 10);
      const s = weightSummary({ weights: w.map((v) => v * k), treat: tr, warnings: [] } as never);
      expect(s.treated.ess).toBeCloseTo(ess.treated.ess, 10);
      expect(s.control.coefOfVar).toBeCloseTo(ess.control.coefOfVar, 10);
    }
  });

  it("negative and missing weights are errors", () => {
    expect(() => balTab(tr, { a }, { weights: w.map((v, i) => (i === 3 ? -v : v)) })).toThrow(RangeError);
    expect(() => balTab(tr, { a }, { weights: w.map((v, i) => (i === 3 ? null : v)) as number[] })).toThrow(RangeError);
  });

  it("tableOneSmd leaves out a unit with a missing group", () => {
    expect(tableOneSmd([1, 2, 3, 4, 5, 6], [0, 0, 0, 1, 1, NaN])).toBe(tableOneSmd([1, 2, 3, 4, 5], [0, 0, 0, 1, 1]));
  });
});

// Values: interactions::sim_slopes in R (experiments/fix1492/C3/01-trim-simslopes.txt)
describe("simSlopes: covariates that interact with the predictor are held at their means", () => {
  const q = Array.from({ length: 60 }, (_, i) => i + 1);
  const d = {
    X: q.map((i) => Math.sin(i * 1.7)), W: q.map((i) => Math.cos(i * 2.3)), C: q.map((i) => Math.sin(i * 0.9) + 5),
    F: q.map((_, k) => ["a", "b", "c"][k % 3]!), Y: [] as number[],
  };
  d.Y = q.map((i, k) => 1 + d.X[k]! + 0.5 * d.W[k]! + 0.7 * d.X[k]! * d.W[k]! + 0.3 * d.C[k]! + 0.4 * d.X[k]! * d.C[k]! + ((k % 3) + 1) * d.X[k]! * 0.5 + Math.sin(i * 5.1) / 3);
  for (const [formula, estimate, se] of [
    ["Y ~ X*W + X*C", [3.50584581456, 4.00887124459, 4.51189667463], [0.1081536277155, 0.0723453680754, 0.103915579]],
    ["Y ~ X*W*C", [3.50574681544, 4.00906169347, 4.51237657149], [0.110279783160, 0.0737943715594, 0.1059538931626]],
    ["Y ~ X*W + X*F", [3.02814733427, 3.51105431655, 3.99396129883], [0.148017644, 0.126255360726, 0.150609337278]],
  ] as const) {
    it(formula, () => {
      const r = simSlopes(lm(formula, d), d, { pred: "X", modx: "W" });
      r.estimate.forEach((v, i) => expect(v).toBeCloseTo(estimate[i]!, 8));
      r.se.forEach((v, i) => expect(v).toBeCloseTo(se[i]!, 8));
    });
  }
  it("a weighted fit: the moderator's weighted mean and SD", () => {
    const wt = q.map((_, k) => (k % 2 ? 3 : 1));
    const r = simSlopes(lm("Y ~ X*W + X*C", { ...d, wt }, { weights: "wt" }), { ...d, wt }, { pred: "X", modx: "W" });
    // the weighted mean is R's (02-simslopes-weighted.txt and 01); the SD of weights normalised to mean 1, by hand
    r.values.forEach((v, i) => expect(v).toBeCloseTo(0.000943371682804 + (i - 1) * 0.713050361885261, 10));
  });
  it("a change of origin of a covariate changes nothing", () => {
    const moved = { ...d, C: d.C.map((c) => c + 100) };
    const a = simSlopes(lm("Y ~ X*W + X*C", d), d, { pred: "X", modx: "W" });
    const b = simSlopes(lm("Y ~ X*W + X*C", moved), moved, { pred: "X", modx: "W" });
    b.estimate.forEach((v, i) => expect(v).toBeCloseTo(a.estimate[i]!, 7));
    b.se.forEach((v, i) => expect(v).toBeCloseTo(a.se[i]!, 7));
  });
});

describe("trimWeights with a count and a missing weight", () => {
  // R: WeightIt::trim (01-trim-simslopes.txt)
  it("does not depend on where the NaN stands", () => {
    expect(trimWeights([5, NaN, 3, 9, 1], { at: 2 })).toEqual([5, NaN, 3, 5, 1]);
    expect(trimWeights([5, NaN, 3, 9, 1], { at: 1 })).toEqual([5, NaN, 3, 9, 1]);
    expect(trimWeights([NaN, 9, 1, 5, 3], { at: 2 })).toEqual([NaN, 5, 1, 5, 3]);
  });
});
