// 1.49.2, second reading of htest-1 H5: a limit of free1wayConfint exists only where the statistic reaches the cutoff
// continuously. Past shifts of about 30 the fits are rounding noise, whose jumps were returned as limits.
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, type Free1wayResult } from "../src/htest/free1way.js";
import { qnorm } from "../src/distributions/normal.js";
import { setWarningHandler } from "../src/internal/warnings.js";

const v = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1, 2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5];
const g = [..."aaaaaaaabbbbbbb"];
const statistic = (fit: Free1wayResult, test: string, m: number): number => {
  const r = fit.fitAt([m]);
  return test === "Permutation" ? r.perm!.centred[0]! ** 2 / r.perm!.covariance[0]![0]! : test === "Rao" ? r.rao : 2 * (fit.logLik - r.logLik);
};
const quietly = <T>(f: () => T): { value: T; warnings: string[] } => {
  const warnings: string[] = [];
  setWarningHandler((w) => warnings.push(...[w].flat().map(String)));
  try {
    return { value: f(), warnings };
  } finally {
    setWarningHandler(null as never);
  }
};

describe("free1wayConfint where a limit does not exist", () => {
  it("cloglog, permutation: the statistic levels off at 2.47, so there is no upper limit", () => {
    const fit = free1way(v, g, { link: "cloglog" });
    for (const m of [12, 20, 50, 100]) expect(statistic(fit, "Permutation", m)).toBeLessThan(2.5);
    for (const level of [0.95, 0.9]) {
      const { value, warnings } = quietly(() => free1wayConfint(fit, { level }));
      expect(value[0]).toEqual([NaN, NaN]);
      expect(warnings.join()).toMatch(/failed to compute confidence interval/);
    }
  });
  it.each(["logit", "probit", "cloglog", "loglog"] as const)("%s: every finite limit solves its equation", (link) => {
    const fit = free1way(v, g, { link });
    for (const test of ["Permutation", "Rao", "LRT"] as const) {
      for (const level of [0.5, 0.95, 0.999999]) {
        const cut = qnorm(1 - (1 - level) / 2) ** 2;
        for (const limit of quietly(() => free1wayConfint(fit, { test, level })).value[0]!) {
          if (!Number.isNaN(limit)) expect(Math.abs(statistic(fit, test, limit + fit.mu[0]!) - cut)).toBeLessThan(1e-3 * cut);
        }
      }
    }
  });
});
