// Faults found by the random comparison with R of 2026-12-25 (1.49.3). The expected values are those of R 4.6.2 (stats,
// MASS, emmeans 2.0.4).
import { describe, expect, it } from "vitest";
import { lm } from "../src/index.js";
import { emmSummary, emmeans } from "../src/models/emmeans.js";
import { lda, ldaPredict } from "../src/multivariate/lda.js";
import { smoothSpline } from "../src/smoothing/smoothSpline.js";

describe("smoothSpline", () => {
  // (with 58, 64, 117, ... distinct x the last knot was the second largest x; n = 300 was right)
  it.each([
    [58, 10.8451840857, 0.375890099504, 0.245018255051, 0.354156955166],
    [64, 11.0780205976, 0.377745577918, 0.893654617057, 1.00245681922],
    [117, 12.6740793811, 0.423781899199, 0.522472659776, 0.641145934256],
    [300, 15.7351252515, 0.806945538088, 1.34884310284, 1.41780408175],
  ])("the last knot is the largest x (%i values)", (n, df, first, before, last) => {
    const x = Array.from({ length: n }, (_, i) => i + 1);
    const f = smoothSpline(x, x.map((v) => Math.sin(v / 9) + ((v * 7) % 5) / 10), { lambda: 1e-4 });
    expect(f.df).toBeCloseTo(df, 8);
    expect(f.y[0]).toBeCloseTo(first, 9);
    expect(f.y[n - 2]).toBeCloseTo(before, 9);
    expect(f.y[n - 1]).toBeCloseTo(last, 9);
  });
});

describe('emmeans with weights "cells"', () => {
  const f = lm("y ~ g + h", {
    g: ["A", "A", "B", "B", "B", "B", "C", "C", "C"],
    h: ["y", "y", "x", "y", "x", "y", "x", "y", "x"],
    y: [5, 6.5, 7, 9, 8, 8.5, 4, 6, 3.5],
  });
  it("gives the mean of a combination without data where nothing is averaged over", () => {
    const s = emmSummary(emmeans(f, "~ g | h", { weights: "cells" })).data;
    // (A, x has no rows)
    [4.1, 7.3, 3.95, 5.75, 8.95, 5.6].forEach((v, i) => expect(s.emmean![i]).toBeCloseTo(v, 10));
    expect(s.SE![0]).toBeCloseTo(0.707460246233, 10);
  });
  it("weights by the cell frequencies where there is an average", () => {
    const s = emmSummary(emmeans(f, "~ g", { weights: "cells" })).data;
    [5.75, 8.125, 4.5].forEach((v, i) => expect(s.emmean![i]).toBeCloseTo(v, 10));
  });
  const d = {
    g: ["a", "a", "a", "b", "b", "b", "c", "c"],
    h: ["p", "q", "p", "p", "q", "q", "p", "p"],
    k: ["u", "v", "v", "u", "v", "u", "u", "v"],
    x1: [1, 2.5, 3, 4, 4.5, 6, 7, 9],
    y: [3, 5, 4, 7, 6, 9, 8, 12],
  };
  // (c, q has no rows)
  it.each(["cells", "flat"] as const)('gives it with a covariate or a factor at one level ("%s")', (weights) => {
    const x = emmSummary(emmeans(lm("y ~ g + h + x1", d), "~ g * h", { weights })).data.emmean!;
    [7.290196078, 7.160784314, 5.552941176, 7.137254902, 7.007843137, 5.4].forEach((v, i) => expect(x[i]).toBeCloseTo(v, 8));
    const k = emmSummary(emmeans(lm("y ~ g + h + k", d), "~ g * h", { at: { k: ["u"] }, weights })).data.emmean!;
    [10 / 3, 20 / 3, 29 / 3, 4, 22 / 3, 31 / 3].forEach((v, i) => expect(k[i]).toBeCloseTo(v, 8));
  });
  it.each(["cells", "flat"] as const)('stays NaN over several combinations without data ("%s")', (weights) => {
    const s = emmSummary(emmeans(lm("y ~ g + h + k", d), "~ g * h", { weights })).data.emmean!;
    expect(s[4]).toBeCloseTo(23 / 3, 8);
    expect(s[5]).toBeNaN();
  });
});

describe("lda of nearly collinear variables", () => {
  const index = Array.from({ length: 24 }, (_, k) => k);
  const g = index.map((v) => "abc"[v % 3]!);
  const x1 = index.map((v) => ((v * 7) % 11) / 3 + (v % 3));
  const x3 = index.map((v) => ((v * 3) % 8) / 2 - (v % 3) / 2);
  const cases: { eps: number; scaling: number[]; svd: number[]; posterior: number[] }[] = [
    {
      eps: 1e-5,
      scaling: [0.427974922352, 0.000427977544926, -0.416070996001, 0.184497056436, 0.00018449768496, 0.709769597766],
      svd: [2.73018473536, 0.442584156047],
      posterior: [0.201000014574, 0.289984309917, 0.509015675509],
    },
    {
      eps: 1e-7,
      scaling: [0.427974898229, 0.000427974924456, -0.416071822322, 0.184497255099, 0.000184497261385, 0.709769142282],
      svd: [2.73017805776, 0.442585437277],
      posterior: [0.201002483112, 0.289986190951, 0.509011325937],
    },
  ];
  // (an error, "appear to be constant within groups", before)
  it.each(cases)("is fitted at the reduced rank with a warning ($eps)", ({ eps, scaling, svd, posterior }) => {
    const X = index.map((v) => [x1[v]!, 1000 * (x1[v]! + eps * (((v * 5) % 7) - 3)), x3[v]!]);
    const f = lda(X, g);
    expect(f.warnings).toEqual(["variables are collinear"]);
    for (const j of [0, 1]) {
      const sign = Math.sign(f.scaling.values[0]![j]! * scaling[3 * j]!);
      for (const r of [0, 1, 2]) expect((sign * f.scaling.values[r]![j]!) / scaling[3 * j + r]!).toBeCloseTo(1, 6);
      expect(f.svd[j]).toBeCloseTo(svd[j]!, 8);
    }
    const p = ldaPredict(f, { newdata: X }).posterior.values[1]!;
    posterior.forEach((v, k) => expect(p[k]).toBeCloseTo(v, 8));
  });
});
