// 1.49.2, third reading: hypothesis tests (experiments/fix1492/J2).
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, free1waySummary } from "../src/htest/free1way.js";

/** A small multiplicative generator: the data of a case is the same in every run. */
const uniform = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
const quantile = {
  logit: (p: number) => Math.log(p / (1 - p)),
  cloglog: (p: number) => Math.log(-Math.log(1 - p)),
  loglog: (p: number) => -Math.log(-Math.log(p)),
};

describe("H1: the permutation statistic of free1way with mu other than 0", () => {
  it.each([["logit", 3], ["cloglog", 1.5], ["loglog", 2]] as const)("has its size under a true null (%s, %s)", (link, delta) => {
    const u = uniform(101), g = Array.from({ length: 60 }, (_, i) => (i % 2) + 1);
    let rejected = 0, sum = 0;
    const M = 500;
    for (let r = 0; r < M; r++) {
      const y = g.map((k) => quantile[link](u()) + (k === 2 ? delta : 0));
      const t = free1waySummary(free1way(y, g, { link, mu: delta }), { test: "Permutation" }).test!;
      if (t.pValue < 0.05) rejected++;
      sum += t.statistic ** 2;
    }
    expect(sum / M).toBeGreaterThan(0.85);
    expect(sum / M).toBeLessThan(1.2);
    expect(rejected / M).toBeGreaterThan(0.025);
    expect(rejected / M).toBeLessThan(0.085);
  });

  const y = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 3, 9], g = [1, 1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2];

  it("is Rao's statistic times (N - 1) / N", () => {
    for (const link of ["logit", "probit", "cloglog", "loglog"] as const) {
      const fit = free1way(y, g, { link, mu: 0.7 });
      const perm = free1waySummary(fit, { test: "Permutation" }).test!.statistic,
        rao = free1waySummary(fit, { test: "Rao" }).test!.statistic;
      expect(perm ** 2).toBeCloseTo((rao * 11) / 12, 10);
    }
  });

  it("gives finite default intervals near the others", () => {
    for (const link of ["logit", "cloglog"] as const) {
      const fit = free1way(y, g, { link }),
        [ci] = free1wayConfint(fit), [rao] = free1wayConfint(fit, { test: "Rao" });
      expect(ci!.every(Number.isFinite)).toBe(true);
      expect((ci![1]! - ci![0]!) / (rao![1]! - rao![0]!)).toBeGreaterThan(0.95);
      expect((ci![1]! - ci![0]!) / (rao![1]! - rao![0]!)).toBeLessThan(1.15);
    }
  });

  it("gives no exact or Monte Carlo p-value, with a warning", () => {
    const fit = free1way(y, g, { mu: 1, exact: true, B: 100 });
    expect(fit.perm.pValueExact).toBeUndefined();
    expect(fit.perm.pValueMC).toBeUndefined();
    expect(fit.warnings.filter((w) => /not exchangeable/.test(w))).toHaveLength(2);
  });
});
