// 1.49.2, check of the parts not verified before (U1 to U4)
import { describe, expect, it } from "vitest";
import { powerFree1wayTest } from "../src/htest/free1way.js";
import { ksTest } from "../src/htest/ksTest.js";
import { polyserial } from "../src/htest/polycor.js";
import { roc } from "../src/htest/roc.js";
import { covRoc } from "../src/htest/rocVar.js";
import { tTest } from "../src/htest/tTest.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { pnorm, qnorm } from "../src/distributions/normal.js";

const x = [0.61, -1.2, 0.33, 1.57, -0.42, 0.08, -0.85, 1.1];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const any = (v: unknown): any => v;
const quantiles = (n: number, mean: number, sd: number): number[] => Array.from({ length: n }, (_, i) => mean + sd * (qnorm((i + 0.5) / n) as number));

describe("a name of a function is not a sample", () => {
  it("is an error", () => {
    expect(() => ksTest(x, any("pnorm"))).toThrow(/numeric sample or a distribution function/);
    expect(() => ksTest(x, any(["a", "b"]))).toThrow(/numeric sample or a distribution function/);
    expect(() => tTest(x, any("pnorm"))).toThrow(/not a string/);
    expect(() => wilcoxTest(x, any("pnorm"))).toThrow(/not a string/);
    expect(ksTest(x, any(["0.5", "1", "2"])).statistic).toBe(ksTest(x, [0.5, 1, 2]).statistic);
  });
});

describe("polyserial's chi-square", () => {
  it("is over the categories", () => {
    // data of the model itself (latent correlation 0.6), categories of unequal frequency
    const n = 2000;
    const z = Array.from({ length: n }, (_, i) => qnorm((((i * 0.6180339887498949) % 1) * 0.999998) + 1e-6) as number);
    const e = Array.from({ length: n }, (_, i) => qnorm((((i * 0.4142135623730951) % 1) * 0.999998) + 1e-6) as number);
    const cuts = [0.7, 0.8, 0.9].map((p) => qnorm(p) as number);
    const y = z.map((v, i) => cuts.filter((c) => c < 0.6 * v + 0.8 * e[i]!).length);
    const r = polyserial(z, y, { ML: true, stdErr: true });
    expect(r.df).toBe(11);
    expect(r.chisq).toBeLessThan(40);
  });
});

describe("Obuchowski's covariance with unequal standard deviations", () => {
  // controls N(0, 3), cases N(1, 1): A = 1 / 1, B = 3 / 1; twice as many controls as cases
  const controls = quantiles(8000, 0, 3);
  const cases = quantiles(4000, 1, 1);
  const curve = roc([...controls.map(() => 0), ...cases.map(() => 1)], [...controls, ...cases], { direction: "<" });
  const [A, B, R] = [1, 3, 2];
  // the delta method of the binormal area between the false positive fractions t1 and t2, integrated numerically
  const delta = (t1: number, t2: number): number => {
    const area = (a: number, b: number): number => {
      const m = 20000;
      let s = 0;
      for (let i = 0; i < m; i++) s += pnorm(a + b * (qnorm(t1 + ((i + 0.5) / m) * (t2 - t1)) as number)) as number;
      return (s * (t2 - t1)) / m;
    };
    const h = 1e-5;
    const f = (area(A + h, B) - area(A - h, B)) / (2 * h);
    const g = (area(A, B + h) - area(A, B - h)) / (2 * h);
    return f * f * (1 + (B * B) / R + (A * A) / 2) + g * g * ((B * B * (1 + R)) / (2 * R)) + f * g * A * B;
  };
  it("full area", () => {
    const v = covRoc(curve, curve, { method: "obuchowski" }).value * 4000;
    expect(v / delta(0, 1)).toBeCloseTo(1, 1);
  });
  it("partial area, specificity 1 to 0.8", () => {
    const v = covRoc(curve, curve, { method: "obuchowski", partialAuc: [1, 0.8] }).value * 4000;
    expect(v / delta(0, 0.2)).toBeCloseTo(1, 1);
  });
  it("partial area, specificity 0.2 to 0", () => {
    const v = covRoc(curve, curve, { method: "obuchowski", partialAuc: [0.2, 0] }).value * 4000;
    expect(v / delta(0.8, 1)).toBeCloseTo(1, 1);
  });
});

describe("powerFree1wayTest solving for delta", () => {
  it("below mu for 'less', and from mu", () => {
    for (const o of [{ alternative: "less" }, { mu: 3 }, { alternative: "less", mu: -0.5 }] as const) {
      const r = powerFree1wayTest(20, { ...o, power: 0.8 });
      expect(powerFree1wayTest(20, { ...o, delta: r.delta[0]! }).power).toBeCloseTo(0.8, 8);
      if ("alternative" in o) expect(r.delta[0]!).toBeLessThan(r.mu[0]!);
    }
  });
});
