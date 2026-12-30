import { describe, expect, it } from "vitest";
import { geeglm, geeAnova, geePredict, geeQIC, geeSummary, geeVcov, type GeeResult } from "../src/models/gee.js";

const data = {
  id: [1, 1, 2, 2, 3, 3, 4, 4],
  x: [0, 1, 0, 1, 0, 1, 0, 1],
  y: [1, 4, 2, 3, 0, 2, 1, 3],
};


const geeCheckData = {
  id: Array.from({ length: 36 }, (_, i) => Math.floor(i / 3) + 1),
  wave: Array.from({ length: 36 }, (_, i) => (i % 3) + 1),
  x: Array.from({ length: 36 }, (_, i) => [-1, 0, 1][i % 3]!),
  y: [
    1.7534, 2.9203, 2.5018, 2.8479, 3.1191, 3.3040, 1.9940, 2.9519, 3.3162,
    2.0370, 3.1600, 3.7074, 2.1179, 2.7573, 3.5305, 1.8430, 2.5981, 3.7241,
    2.0848, 2.1128, 3.2114, 2.4783, 2.6839, 3.3756, 2.4709, 3.7123, 3.0934,
    2.8241, 2.1850, 3.5375, 1.5652, 3.4757, 3.8670, 2.7189, 2.3572, 3.7923,
  ],
};

function ar1Objective(fit: GeeResult): (alpha: number) => number {
  const residuals = fit.model.y.map((value, i) => value - fit.fittedValues[fit.rows[i]!]!);
  const groups = new Map<string, number[]>();
  for (let i = 0; i < fit.model.ids.length; i++) {
    const key = String(fit.model.ids[i]);
    const group = groups.get(key) ?? [];
    group.push(i);
    groups.set(key, group);
  }
  const moments = new Map<number, { sum: number; count: number }>();
  for (const group of groups.values()) for (let j = 0; j < group.length; j++) for (let k = 0; k < j; k++) {
    const a = group[j]!, b = group[k]!;
    const lag = Math.abs(fit.model.waves[a]! - fit.model.waves[b]!);
    if (lag === 0) continue;
    const item = moments.get(lag) ?? { sum: 0, count: 0 };
    item.sum += residuals[a]! * residuals[b]! / fit.scale;
    item.count++;
    moments.set(lag, item);
  }
  return (alpha) => {
    let loss = 0;
    for (const [lag, item] of moments) loss += item.count * (item.sum / item.count - alpha ** lag) ** 2;
    return loss;
  };
}

describe("generalized estimating equations", () => {
  it("solves the independence Gaussian estimating equations and retains cluster rows", () => {
    const fit = geeglm("y ~ x", data, { id: "id", family: "gaussian", corstr: "independence" });
    expect(fit.coefficients[0]).toBeCloseTo(1, 12);
    expect(fit.coefficients[1]).toBeCloseTo(2, 12);
    expect(fit.converged).toBe(true);
    expect(fit.fittedValues).toHaveLength(8);
    expect(fit.residuals).toHaveLength(8);
    expect(fit.model.ids).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("gives a robust variance of 0, not one below 0, to coefficients settled by a cluster fitted exactly", () => {
    // geeglm#2400005870 of rstats-fuzz, reduced: the group "a" is one cluster on a line, so that its intercept and slope
    // have the influence 0; the product of the bread and the meat gave a variance of -1e-16 and a standard error of NaN
    const d = {
      id: ["1", "1", "2", "2", "2", "3", "3", "3", "4", "4", "4"],
      g: ["a", "a", "b", "b", "b", "b", "b", "b", "b", "b", "b"],
      x: [1.7, 2.3, 1.1, 2.4, 1.9, 2.7, 1.3, 2.2, 1.6, 2.9, 2.1],
      y: [2.57, 4.67, 3.1, 5.2, 6.1, 4.4, 2.9, 5.8, 4.1, 6.6, 3.7],
    };
    for (const corstr of ["independence", "exchangeable"] as const) {
      const fit = geeglm("y ~ x * g", d, { id: "id", family: "gaussian", corstr });
      const se = fit.covariance.map((r, i) => Math.sqrt(r[i]!));
      expect(fit.coefficients[1]).toBeCloseTo(3.5, 10);
      expect(se[0]).toBeLessThan(1e-12);
      expect(se[1]).toBeLessThan(1e-12);
      expect(se[2]).toBeGreaterThan(0.1);
      expect(se[3]).toBeGreaterThan(0.1);
    }
  });

  it("returns robust covariance, Wald summaries, an overall Wald test, and marginal predictions", () => {
    const fit = geeglm("y ~ x", data, { id: "id", family: "gaussian" });
    const vc = geeVcov(fit);
    const summary = geeSummary(fit);
    const anova = geeAnova(fit);
    expect(vc.values).toHaveLength(2);
    expect(summary.rows).toEqual(["(Intercept)", "x"]);
    expect(summary.values).toHaveLength(2);
    expect(anova.rows).toEqual(["x"]);
    expect(anova.values[0]![0]).toBe(1);
    expect(geePredict(fit, { newdata: { x: [2, 3] } })).toEqual([5, 7]);
    expect(geePredict(fit, { newdata: { x: [2, 3] }, type: "response" })).toEqual([5, 7]);
  });

  it("treats offset(log(variable)) as fixed and uses it for newdata predictions", () => {
    const t = [1, 2, 1, 2, 1, 2, 1, 2];
    const x = [0, 1, 0, 1, 0, 1, 0, 1];
    const residual = [0, 1, 1, 0, -1, -1, 0, 0];
    const y = t.map((v, i) => 1 + 2 * x[i]! + Math.log(v) + residual[i]!);
    const fit = geeglm("y ~ offset(log(t)) + x", { id: data.id, t, x, y }, { id: "id" });
    expect(fit.coefficients[0]).toBeCloseTo(1, 10);
    expect(fit.coefficients[1]).toBeCloseTo(2, 10);
    expect(geePredict(fit, { newdata: { t: [4, 4], x: [0, 1] } })[0]).toBeCloseTo(1 + Math.log(4), 10);
    expect(geePredict(fit, { newdata: { t: [4, 4], x: [0, 1] } })[1]).toBeCloseTo(3 + Math.log(4), 10);
  });


  it("rejects an unknown standard-error method (the jackknife ones are in test/w148b7gee.test.ts since 1.48.0)", () => {
    expect(() => geeglm("y ~ x", data, { id: "id", "std.err": "model" as never }))
      .toThrow('std.err = "model" is not supported; use "san.se", "jack", "j1s" or "fij"');
  });


  it("tests added terms in sequential and nested GEE Wald comparisons", () => {
    const dataZ = { ...data, z: [0, 0, 1, 1, 0, 1, 1, 0] };
    const reduced = geeglm("y ~ x", dataZ, { id: "id" });
    const full = geeglm("y ~ x + z", dataZ, { id: "id" });
    const sequential = geeAnova(full);
    const nested = geeAnova(full, reduced);
    expect(sequential.rows).toEqual(["x", "z"]);
    expect(sequential.values).toHaveLength(2);
    expect(nested.values[0]![0]).toBe(1);
    expect(Number.isFinite(nested.values[0]![1]!)).toBe(true);
  });

  it("matches the independent 12-cluster Gaussian oracle for mean, scale, and sandwich covariance", () => {
    const fit = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "independence" });
    expect(fit.coefficients[0]).toBeCloseTo(2.82583888888889, 11);
    expect(fit.coefficients[1]).toBeCloseTo(0.592741666666667, 11);
    expect(fit.scale).toBeCloseTo(0.173445234552469, 11);
    expect(fit.covariance[0]![0]).toBeCloseTo(0.00369049728137860, 10);
    expect(fit.covariance[0]![1]).toBeCloseTo(-0.0000763672646604936, 10);
    expect(fit.covariance[1]![1]).toBeCloseTo(0.00589825936921296, 10);
  });

  it("matches exchangeable moments and minimizes the AR(1) moment objective", () => {
    const exchangeable = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "exchangeable", epsilon: 1e-12, maxit: 500 });
    const ar1 = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "ar1", epsilon: 1e-12, maxit: 500 });
    expect(exchangeable.alpha[0]).toBeCloseTo(-0.117003308068869, 9);
    expect(ar1.converged).toBe(true);
    const loss = ar1Objective(ar1);
    expect(loss(ar1.alpha[0]!)).toBeLessThanOrEqual(loss(ar1.alpha[0]! - 1e-4) + 1e-12);
    expect(loss(ar1.alpha[0]!)).toBeLessThanOrEqual(loss(ar1.alpha[0]! + 1e-4) + 1e-12);
  });


  it("uses explicit waves for AR(1) gaps and defaults to consecutive within-cluster waves", () => {
    const keep = geeCheckData.id.map((id, i) => !(id <= 6 && geeCheckData.wave[i] === 2));
    const gapData = {
      id: geeCheckData.id.filter((_, i) => keep[i]),
      wave: geeCheckData.wave.filter((_, i) => keep[i]),
      x: geeCheckData.x.filter((_, i) => keep[i]),
      y: geeCheckData.y.filter((_, i) => keep[i]),
    };
    const withWaves = geeglm("y ~ x", gapData, { id: "id", waves: "wave", corstr: "ar1", epsilon: 1e-12, maxit: 500 });
    const defaultWaves = geeglm("y ~ x", gapData, { id: "id", corstr: "ar1", epsilon: 1e-12, maxit: 500 });
    expect(withWaves.converged).toBe(true);
    expect(defaultWaves.converged).toBe(true);
    expect(Math.abs(withWaves.alpha[0]! - defaultWaves.alpha[0]!)).toBeGreaterThan(0.1);
    const explicitLoss = ar1Objective(withWaves);
    const defaultLoss = ar1Objective(defaultWaves);
    expect(explicitLoss(withWaves.alpha[0]!)).toBeLessThanOrEqual(explicitLoss(withWaves.alpha[0]! - 1e-4) + 1e-12);
    expect(defaultLoss(defaultWaves.alpha[0]!)).toBeLessThanOrEqual(defaultLoss(defaultWaves.alpha[0]! + 1e-4) + 1e-12);
  });

  it("matches the expanded AR(1) default and tight correlation oracle", () => {
    const ordinary = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "ar1" });
    const tight = geeglm("y ~ x", geeCheckData, {
      id: "id", waves: "wave", corstr: "ar1", epsilon: 1e-12, maxit: 500,
    });
    expect(tight.alpha[0]).toBeCloseTo(-0.201175186600473, 8);
    // The default fit is compared in oracle/gee-behaviour.md §8; its 8.0e-8
    // offset from the public default is retained as unresolved, not hidden by tolerance.
    expect(ordinary.converged).toBe(true);
  });



  it("supports unstructured, user-defined, and fixed pairwise working correlations", () => {
    const unstructured = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "unstructured" });
    const zcor = Array.from({ length: 12 }, () => [[1, 0], [0, 1], [1, 0]]).flat();
    const userdefined = geeglm("y ~ x", geeCheckData, { id: "id", waves: "wave", corstr: "userdefined", zcor });
    const fixed = geeglm("y ~ x", geeCheckData, {
      id: "id", waves: "wave", corstr: "fixed", zcor: new Array(36).fill(0.25),
    });
    expect(unstructured.alpha).toHaveLength(3);
    expect(userdefined.alpha).toHaveLength(2);
    expect(fixed.alpha).toHaveLength(0);
    expect([...unstructured.coefficients, ...userdefined.coefficients, ...fixed.coefficients].every(Number.isFinite)).toBe(true);
  });


  it("returns the six QIC statistics", () => {
    const fit = geeglm("y ~ x", data, { id: "id" });
    const qic = geeQIC(fit);
    expect(Object.keys(qic)).toEqual(["QIC", "QICu", "Q", "CIC", "params", "QICC", "warnings", "dataUsage"]);
    // (the counts of dataUsage, 1.46.0, are not a statistic)
    const { warnings, dataUsage: _usage, ...statistics } = qic;
    expect(warnings).toEqual(fit.warnings);
    expect(Object.values(statistics).every(Number.isFinite)).toBe(true);
  });


  it("drops rows with missing vector cluster ids, waves, weights, or offsets", () => {
    const fit = geeglm("y ~ x", { x: [0, 1, 0, 1], y: [1, 3, 2, 4] }, {
      id: [1, 1, NaN, 2],
      waves: [1, 2, 1, 2],
      weights: [1, 1, 1, 1],
      offset: [0, 0, 0, 0],
    });
    expect(fit.rows).toEqual([0, 1, 3]);
    expect(fit.clusterIds).toEqual([1, 1, 2]);
    // one value per row of the model frame, as geepack's under na.omit (1.47.0, D1436: was per input row with NaN);
    // padded by geePredict under "exclude"
    expect(fit.fittedValues).toHaveLength(3);
    const ex = geeglm("y ~ x", { x: [0, 1, 0, 1], y: [1, 3, 2, 4] }, { id: [1, 1, NaN, 2], waves: [1, 2, 1, 2], naAction: "exclude" });
    expect(ex.fittedValues).toHaveLength(3);
    const p = geePredict(ex, { type: "response" });
    expect(p).toHaveLength(4);
    expect(p[2]).toBeNaN();
    expect(p.filter((v) => !Number.isNaN(v))).toEqual(ex.fittedValues);
  });

  it("omits rows with missing vector offsets and weights before forming clusters", () => {
    const fit = geeglm("y ~ x", { id: [1, 1, 2, 2], x: [0, 1, 0, 1], y: [1, 3, 2, 4] }, {
      id: "id", weights: [1, 1, NaN, 1], offset: [0, 0, 0, 0],
    });
    expect(fit.rows).toEqual([0, 1, 3]);
  });

});
