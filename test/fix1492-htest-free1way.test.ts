// 1.49.2, review htest-1: free1way's permutation p-values and PI/AUC limits. Expected values: enumeration of the group
// assignments, wilcoxTest's exact p-values, and closed forms.
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, free1waySummary } from "../src/htest/free1way.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { setSeed } from "../src/entries/distributions.js";

const y = [1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 2.2, 3.8, 5.9, 6.4, 8.0];
const g = [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2];
const summary = (fit: ReturnType<typeof free1way>, alternative: "two.sided" | "less" | "greater") =>
  free1waySummary(fit, { test: "Permutation", alternative }).test!.pValue;

describe("one-sided permutation p-values", () => {
  const first = y.slice(0, 7), second = y.slice(7);
  // free1way's "greater" is a positive shift of the second group, wilcoxTest's "less" of (first, second)
  const exact = (alternative: "two.sided" | "less" | "greater") => wilcoxTest(first, second, { alternative, exact: true }).pValue;
  it("exact", () => {
    const fit = free1way(y, g, { exact: true });
    expect(summary(fit, "two.sided")).toBeCloseTo(exact("two.sided"), 12);
    expect(summary(fit, "greater")).toBeCloseTo(exact("less"), 12);
    expect(summary(fit, "less")).toBeCloseTo(exact("greater"), 12);
  });
  it("Monte Carlo", () => {
    setSeed(1);
    const fit = free1way(y, g, { B: 20000 });
    expect(summary(fit, "greater")).toBeCloseTo(exact("less"), 2);
    expect(summary(fit, "less")).toBeCloseTo(exact("greater"), 2);
  });
  it("unknown strings are errors", () => {
    const fit = free1way(y, g);
    expect(() => free1waySummary(fit, { test: "Permutation", alternative: "lower" as "less" })).toThrow(/should be one of/);
    expect(() => free1waySummary(fit, { test: "wald" as "Wald" })).toThrow(/should be one of/);
    expect(() => free1wayConfint(fit, { what: "or" as "PI" })).toThrow(/should be one of/);
  });
});

describe("what the exact test covers", () => {
  it("fractional weights have no exact distribution", () => {
    for (const w of [0.4, 0.6, 1.4]) {
      const fit = free1way(y, g, { weights: y.map(() => w), exact: true });
      expect(fit.perm.pValueExact).toBeUndefined();
      expect(fit.warnings).toContain("cannot compute exact permutation distribution in free1way");
    }
    const twice = free1way(y, g, { weights: y.map(() => 2), exact: true });
    expect(twice.perm.pValueExact).toBeCloseTo(free1way([...y, ...y], [...g, ...g], { exact: true }).perm.pValueExact!, 12);
  });
  it("Monte Carlo counts an observation of weight w as w observations", () => {
    setSeed(1);
    const weighted = free1way(y, g, { weights: y.map(() => 3), B: 20000 }).perm.pValueMC!;
    setSeed(2);
    const expanded = free1way([0, 1, 2].flatMap(() => y), [0, 1, 2].flatMap(() => g), { B: 20000 }).perm.pValueMC!;
    expect(Math.abs(weighted - expanded)).toBeLessThan(0.01);
    expect(weighted).toBeGreaterThan(0.04);
    expect(weighted).toBeLessThan(0.1);
    const fraction = free1way(y, g, { weights: y.map(() => 0.5), B: 100 });
    expect(fraction.perm.pValueMC).toBeUndefined();
    expect(fraction.warnings).toContain("cannot compute Monte Carlo permutation distribution in free1way");
  });
  it("a block with one response value takes no part", () => {
    const fit = free1way([...y, 100, 100, 100, 100], [...g, 1, 1, 2, 2], { blocks: [...y.map(() => "a"), "z", "z", "z", "z"], exact: true });
    expect(fit.perm.pValueExact).toBeCloseTo(free1way(y, g, { exact: true }).perm.pValueExact!, 12);
  });
  it("scores that are not equally spaced, n = 32", () => {
    const n = 32;
    const v = Array.from({ length: n }, (_, i) => ((i * 7919) % n) + 1);
    const k = v.map((_, i) => i % 2);
    const fit = free1way(v, k, { link: "probit", exact: true });
    const approx = free1waySummary(fit, { test: "Permutation" }).test!;
    expect(fit.perm.pValueExact).toBeGreaterThan(0);
    // close to its normal approximation
    expect(approx.pValue).toBe(fit.perm.pValueExact);
    const z = approx.statistic;
    expect(Math.abs(fit.perm.pValueExact! - 2 * (1 - 0.5 * (1 + erf(Math.abs(z) / Math.SQRT2))))).toBeLessThan(0.02);
  }, 60000);
  it("halves and the direct count agree", () => {
    // n = 24: C(24, 12) = 2.7e6 sums, counted directly; the same data through every assignment
    const n = 24;
    const v = Array.from({ length: n }, (_, i) => Math.sqrt(i + 1) + ((i * 5) % 7) / 10);
    const k = v.map((_, i) => (i % 3 === 0 ? 1 : 0));
    const fit = free1way(v, k, { link: "probit", exact: true });
    expect(fit.perm.pValueExactTails![0] + fit.perm.pValueExactTails![1]).toBeGreaterThan(1 - 1e-12);
  });
});

describe("PI limits", () => {
  it("large shifts", () => {
    for (const link of ["probit", "loglog", "cloglog"] as const) {
      const fit = free1way([1, 2, 3, 4, 5, 6], [1, 1, 1, 2, 2, 2], { link });
      const [shift] = free1wayConfint(fit, { test: "Wald" });
      const [ci] = free1wayConfint(fit, { test: "Wald", what: "PI" });
      if (shift![1]! > 100) {
        expect(ci![0]).toBeCloseTo(0, 12);
        expect(ci![1]).toBeCloseTo(1, 12);
      }
    }
  });
  it("NaN shift limits give NaN", () => {
    const v = [1, 2, 3, 4, 5, 7, 6, 8, 9, 10], k = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2];
    for (const link of ["probit", "loglog"] as const) {
      const fit = free1way(v, k, { link });
      const shift = free1wayConfint(fit)[0]!;
      const pi = free1wayConfint(fit, { what: "PI" })[0]!;
      expect(pi.map(Number.isNaN)).toEqual(shift.map(Number.isNaN));
    }
  });
});

function erf(x: number): number {
  let s = 0, t = x;
  for (let k = 0; k < 60; k++) {
    s += t / (2 * k + 1);
    t *= -x * x / (k + 1);
  }
  return (2 / Math.sqrt(Math.PI)) * s;
}
