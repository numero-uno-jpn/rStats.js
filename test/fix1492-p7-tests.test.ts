// 1.49.2, review 4 agree A2 and A3: ROC curves whose points lie on one line, proportions rounded to two decimals
import { describe, expect, it } from "vitest";
import { powerEpiInt, powerStratify, roc, smoothRoc, varRoc } from "../src/index.js";

describe("a curve with every inner point at one sensitivity or one specificity (A2)", () => {
  it("is not smoothable, whatever the number of points", () => {
    let seed = 5;
    const u = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let flat = 0;
    for (let t = 0; t < 4000; t++) {
      const many = Array.from({ length: 3 + Math.floor(27 * u()) }, () => Math.round(40 * (u() - 0.5)) / 10), few = Array.from({ length: 2 + Math.floor(3 * u()) }, () => Math.round(120 * (u() - 0.5)) / 10);
      const curve = roc({ controls: t % 2 ? many : few, cases: t % 2 ? few : many }, { direction: "<" });
      const inner = curve.sensitivities.map((s, i) => [s, curve.specificities[i]!] as const).filter(([s, p]) => s > 0 && s < 1 && p > 0 && p < 1);
      if (inner.length < 2 || ![0, 1].some((j) => inner.every((p) => p[j as 0 | 1] === inner[0]![j as 0 | 1]))) continue;
      flat++;
      expect(() => smoothRoc(curve)).toThrow("not smoothable");
      expect(() => varRoc(curve, { method: "obuchowski" })).toThrow("not smoothable");
    }
    expect(flat).toBeGreaterThan(300);
  });
  it("other curves keep their line", () => {
    const curve = roc({ controls: [1, 2, 3, 4, 5], cases: [2.5, 3.5, 4.5, 5.5, 6.5] }, { direction: "<" });
    expect(smoothRoc(curve).auc).toBeGreaterThan(0.7);
  });
});

describe("proportions rounded to two decimals (A3)", () => {
  const power = (g: number[]): number => powerStratify(200, 1.25, g, g.map(() => 0.5), 0.6, g.map(() => 0.4));
  it("are let through", () => {
    // μ² is linear in the proportions: the power of 0.17 is that of sixths with 1.02 times the size
    expect(power(Array<number>(6).fill(0.17))).toBeCloseTo(powerStratify(204, 1.25, Array<number>(6).fill(1 / 6), Array<number>(6).fill(0.5), 0.6, Array<number>(6).fill(0.4)), 12);
    expect(power(Array<number>(7).fill(0.14))).toBeLessThan(power(Array<number>(7).fill(1 / 7)));
    expect(power(Array<number>(8).fill(0.13))).toBeGreaterThan(0.4);
    expect(powerEpiInt(1000, 2, 0.5, { p00: 0.38, p01: 0.38, p10: 0.13, p11: 0.13 }).power).toBeGreaterThan(0);
  });
  it("others are errors", () => {
    for (const g of [[0.4, 0.4], [0.49, 0.49], Array<number>(6).fill(0.18), Array<number>(100).fill(0.0055)]) expect(() => power(g)).toThrow("must sum to 1");
    expect(() => powerEpiInt(1000, 2, 0.5, { p00: 0.4, p01: 0.4, p10: 0.13, p11: 0.13 })).toThrow("must sum to 1");
  });
});
