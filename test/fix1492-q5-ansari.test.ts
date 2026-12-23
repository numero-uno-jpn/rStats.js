// ansariTest with confInt on large samples of positive data (review6 O3): where AB is at its mean at an end of the range
// (the usual case with equal sizes), all n1 n2 ratios were built and sorted, 100 s and 3 GB for 8000 per group. The
// expected estimates are those of that computation (the commit before), to the tolerance of the root (1e-4).
import { describe, expect, it } from "vitest";
import { ansariTest } from "../src/index.js";

let state = 1;
const uniform = (): number => ((state = (state * 48271) % 2147483647) / 2147483647);
const sample = (n: number, sd: number): number[] => Array.from({ length: n }, () => 50 + sd * (uniform() + uniform() + uniform() + uniform() + uniform() + uniform() - 3) * Math.SQRT2);

describe("ansariTest confInt, large samples", () => {
  it("finds the estimate without building all ratios", () => {
    state = 1;
    for (const [n, expected] of [[400, 0.766632950829411], [600, 0.8307367469004037], [900, 0.7295273115688317], [1000, 0.7531929026189053]] as const) {
      const r = ansariTest(sample(n, 8), sample(n, 10), { confInt: true });
      expect(Math.abs((r.estimate as number) - expected)).toBeLessThan(1e-4);
    }
  });

  it("8000 per group in seconds (100 s before)", () => {
    state = 7;
    const r = ansariTest(sample(8000, 8), sample(8000, 10), { confInt: true });
    expect(r.estimate).toBeGreaterThan(0.75);
    expect(r.estimate).toBeLessThan(0.85);
  }, 15000);
});
