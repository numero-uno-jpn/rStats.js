import { describe, expect, it } from "vitest";
import { rma } from "../src/index.js";
import { rq } from "../src/models/rq.js";
import { ets } from "../src/timeseries/ets.js";

// The faults that the second independent review of 1.50.0 found (experiments/review-1.50/log.ja.md)

describe("rq on tied data with many coefficients", () => {
  const make = (seed: number, n: number, p: number) => {
    let s = seed;
    const unif = (): number => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const d: Record<string, number[]> = { y: Array.from({ length: n }, () => Math.floor(unif() * 6)) };
    for (let j = 0; j < p; j++) d[`x${j}`] = Array.from({ length: n }, () => Math.floor(unif() * 4));
    return { d, formula: `y ~ ${Array.from({ length: p }, (_, j) => `x${j}`).join(" + ")}` };
  };
  it("gives up a long walk for the interior point, and ends at a vertex with the same loss", () => {
    for (const seed of [11, 12, 13]) {
      const { d, formula } = make(seed, 200, 12);
      const fit = rq(formula, d, { tau: 0.1 }), other = rq(formula, d, { tau: 0.1, method: "fn" });
      expect(Math.abs(fit.rho as number - (other.rho as number))).toBeLessThan(1e-9 * (other.rho as number));
      // the walk of these data took 374 steps and more
      expect(fit.iterations as number).toBeLessThanOrEqual(100);
      expect((fit.residuals as number[]).filter((r) => Math.abs(r) < 1e-9).length).toBeGreaterThanOrEqual(13);
    }
  });
  it("keeps to a maxit that is given", () => {
    const { d, formula } = make(11, 200, 12);
    expect(() => rq(formula, d, { tau: 0.1, maxit: 100 })).toThrow("within maxit");
  });
});

describe("rma with moderators and a study 1e12 times as precise as the others", () => {
  const y = [0.84, -0.66, -0.31, -0.87, 0.28, 0.05, -0.7, 0.74];
  const mods = [[1.13, 0.82], [2.48, 0.55], [0.09, 0.02], [-0.73, 0.74], [0.24, 0.8], [-0.47, 0.14], [0.43, -0.39], [-0.82, -0.01]];
  it("has the limit of QE and tau2 (they were 76.8 and 6.6e-6)", () => {
    for (const v of [1e-9, 1e-11, 1e-12, 1e-13, 1e-14]) {
      const fit = rma(y, [v, 0.17, 0.12, 0.22, 0.12, 0.28, 0.14, 0.21], { mods, method: "DL" });
      expect(Math.abs(fit.QE - 26.49266777) / 26.49266777).toBeLessThan(1e-8);
      expect(Math.abs(fit.tau2 - 0.49226697) / 0.49226697).toBeLessThan(1e-7);
    }
  });
});

describe("ets with a trend after an outlier", () => {
  it("does not end far below the model without the trend", () => {
    const y = [100, 104, 109, 113, 5441.36, 103, 108, 115, 101, 105, 110, 112, 102, 104, 109, 114, 101, 106, 108, 113];
    const [flat, trend] = ["MNA", "MAA"].map((model) => ets(y, { frequency: 4, model, damped: false }));
    // -117.29 and -116.53; the trend's was -125.01
    expect(flat!.loglik).toBeGreaterThan(-117.31);
    expect(trend!.loglik).toBeGreaterThan(-116.6);
    expect(Math.min(...trend!.fitted)).toBeGreaterThan(0);
  });
});
