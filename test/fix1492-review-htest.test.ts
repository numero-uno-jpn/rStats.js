// 1.49.2, third reading: hypothesis tests (experiments/fix1492/J2). H1 is in experiments/fix1492/J2/h1-fix.patch.
import { describe, expect, it } from "vitest";
import { free1way, free1wayConfint, powerFree1wayTest } from "../src/htest/free1way.js";

const y = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 3, 9], g = [1, 1, 2, 1, 2, 1, 2, 1, 2, 2, 1, 2];

describe("H3: a class of probability 0 is no class", () => {
  it.each(["logit", "probit", "cloglog", "loglog"] as const)("%s", (link) => {
    const without = powerFree1wayTest(50, { delta: 0.7, prob: [0.2, 0.3, 0.5], link }).power;
    for (const prob of [[0.2, 0.3, 0, 0.5], [0, 0.2, 0.3, 0.5], [0.2, 0.3, 0.5, 0]]) {
      expect(powerFree1wayTest(50, { delta: 0.7, prob, link }).power).toBeCloseTo(without, 12);
    }
  });
  it("solves for n, also with a block that lacks a class", () => {
    const solved = powerFree1wayTest(null, { delta: 0.7, power: 0.8, prob: [0, 0.3, 0.2, 0.5] });
    expect(solved.n).toBe(powerFree1wayTest(null, { delta: 0.7, power: 0.8, prob: [0.3, 0.2, 0.5] }).n);
    expect(solved.power).toBeGreaterThanOrEqual(0.8);
    expect(powerFree1wayTest(50, { delta: 0.7, prob: [[0.2, 0.3, 0.5], [0.5, 0.5, 0]] }).power).toBeGreaterThan(0.4);
  });
});

describe("H4: PI, AUC and OVL do not depend on mu", () => {
  it.each(["PI", "OVL"] as const)("%s", (what) => {
    for (const test of ["Wald", "LRT"] as const) {
      const a = free1wayConfint(free1way(y, g), { test, what }), b = free1wayConfint(free1way(y, g, { mu: 1 }), { test, what });
      expect(b[0]![0]).toBeCloseTo(a[0]![0]!, 6);
      expect(b[0]![1]).toBeCloseTo(a[0]![1]!, 6);
    }
  });
});

describe("H5: n solved for a fractional allocation ratio", () => {
  it.each([[0.5, 2], [1.5, 2], [0.25, 4]])("allocRatio %s: a multiple of %i", (allocRatio, step) => {
    const design = { delta: 1, prob: [0.2, 0.3, 0.5], allocRatio };
    const solved = powerFree1wayTest(null, { ...design, power: 0.8 });
    expect(solved.n % step).toBe(0);
    expect(powerFree1wayTest(solved.n, design).power).toBeGreaterThanOrEqual(0.8);
    expect(powerFree1wayTest(solved.n - step, design).power).toBeLessThan(0.8);
  });
});

describe("H6 to H8: the limits on the PI and OVL scales, and the level", () => {
  // the two limits of a Wald interval of standard error 0 are the value at the shift d
  const at = (d: number, link: "logit" | "loglog" | "cloglog", what: "PI" | "OVL") =>
    free1wayConfint({ ...free1way(y, g, { link }), coefficients: [d], vcov: [[0]] }, { test: "Wald", what })[0]![0]!;

  it("PI of a small logit shift is 1/2 + d/6", () => {
    for (const d of [2e-8, 1e-7, 1e-6, -3e-5, 1e-3]) expect(at(d, "logit", "PI")).toBeCloseTo(0.5 + d / 6, 9);
  });

  it("OVL of a large shift of two Gumbels", () => {
    // Simpson's rule over the whole range of both densities
    const simpson = (d: number, link: "loglog" | "cloglog") => {
      const pdf = (z: number) => (link === "cloglog" ? Math.exp(z - Math.exp(z)) : Math.exp(-z - Math.exp(-z)));
      const lo = -45, hi = 45, N = 900000, h = (hi - lo) / N;
      let s = 0;
      for (let i = 0; i <= N; i++) {
        const z = lo + i * h;
        s += (i === 0 || i === N ? 1 : i % 2 ? 4 : 2) * Math.min(pdf(z), pdf(z - d));
      }
      return (s * h) / 3;
    };
    for (const link of ["loglog", "cloglog"] as const) {
      for (const d of [9, 12, -12]) expect(at(d, link, "OVL") / simpson(d, link)).toBeCloseTo(1, 5);
    }
  });

  it("refuses a level outside (0, 1)", () => {
    const fit = free1way(y, g);
    for (const level of [95, 1, 0, -0.5, NaN]) expect(() => free1wayConfint(fit, { level, test: "Wald" })).toThrow(/'level'/);
  });
});
