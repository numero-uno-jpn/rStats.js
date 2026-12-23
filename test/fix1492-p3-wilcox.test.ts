// The estimate of wilcoxTest's normal approximation where the statistic is flat at its mean (review 4, ranks R2): every
// point of the stretch is a root, and the search took another path for fractions, so that the estimate depended on the
// unit. The values for whole numbers are R's and stay; fractions give the same estimate in their unit.
import { describe, expect, it } from "vitest";
import { sample, setSeed, wilcoxTest } from "../src/index.js";

const x = [3, 50, 3, 58, 5, 32, 4, 47];
const y = [32, 58, 39, 57, 44, 50, 59, 35, 9];
const options = { exact: false, confInt: true } as const;

describe("wilcoxTest, a statistic flat at its mean", () => {
  it.each<number>([10, 16, 100, 1000, 2, 1024, 1e6])("two samples over %d", (D) => {
    const whole = wilcoxTest(x, y, options);
    const r = wilcoxTest(x.map((v) => v / D), y.map((v) => v / D), options);
    expect(whole.estimate).toBeCloseTo(-17.139, 3);
    expect((r.estimate as number) * D).toBeCloseTo(whole.estimate as number, 8);
  });

  it.each<number>([10, 16, 100])("one sample and pairs over %d, random data", (D) => {
    setSeed(1);
    let flat = 0;
    for (let k = 0; k < 300; k++) {
      const size: number = 6 + (k % 7);
      const a = sample(Array.from({ length: 40 }, (_, i) => i + 1), { size, replace: true });
      const b = sample(Array.from({ length: 40 }, (_, i) => i + 1), { size, replace: true });
      for (const [whole, scaled] of [
        [wilcoxTest(a.map((v) => v - 20), options), wilcoxTest(a.map((v) => (v - 20) / D), options)],
        [wilcoxTest(a, b, { ...options, paired: true }), wilcoxTest(a.map((v) => v / D), b.map((v) => v / D), { ...options, paired: true })],
        [wilcoxTest(a, b, options), wilcoxTest(a.map((v) => v / D), b.map((v) => v / D), options)],
      ] as { estimate?: number }[][]) {
        const [w, s] = [whole!.estimate!, scaled!.estimate!];
        if (Number.isNaN(w)) continue;
        flat++;
        // (within the tolerance of the search, 1e-4 in the unit of each)
        expect(Math.abs(s * D - w)).toBeLessThan(1e-4 * D + 1e-4);
      }
    }
    expect(flat).toBeGreaterThan(600);
  });
});
