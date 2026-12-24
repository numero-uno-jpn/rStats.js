// nlsConfint for a response that is large beside its residuals (1.49.3, claude-code-work #21): the first step of the
// search was 1e-4 of the estimate, 1e5 standard errors for an asymptote of 1e8, and the limit was NaN; the points were
// refined within the rounding until the last iteration; and a fall within the rounding was taken for another branch.
import { describe, expect, it } from "vitest";
import { nls, nlsConfint } from "../src/models/nls.js";

const x = [1, 2, 2, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 8, 8, 8, 8, 9, 10, 10];
const r = [4.6, 3.8, 3.7, 2.5, 2.3, 2.2, 2.2, 2.2, 2.1, 2, 2, 1.7, 2, 1.5, 1.5, 1.5, 1.5, 1.5, 1.3, 1.3, 1.3];
const limits = (y: number[], offset: number): number[][] =>
  nlsConfint(nls("y ~ a * exp(-b * x) + cc", { x, y }, { start: { a: 4.8, b: 0.29, cc: 1 + offset } })).values;

describe("nlsConfint with a large offset of the response", () => {
  const plain = limits(r, 0);
  for (const offset of [1e4, 1e6, 1e7, 1e8]) {
    it(`finds the limits of the shifted fit (offset ${offset})`, () => {
      const shifted = limits(r.map((v) => v + offset), offset);
      plain.forEach((row, i) => row.forEach((v, k) => {
        const width = row[1]! - row[0]!;
        // (the rounding of the shifted response itself: eps * offset)
        expect(Math.abs(shifted[i]![k]! - (i === 2 ? offset : 0) - v) / width).toBeLessThan(1e-6);
      }));
    });
  }

  it("takes no fall within the rounding for another branch", () => {
    // residuals of about 1e-7 beside a response of 1e6, whose own rounding is 1e-10
    const noise = [3, -7, 5, 1, -4, 8, -2, -6, 4, 2, -9, 6, -1, 7, -5, 3, -3, 2, -8, 4].map((v) => v * 2e-8);
    const t = noise.map((_, i) => i / 2 + 0.5);
    const fitOf = (k: number, y: number[]) =>
      nlsConfint(nls("y ~ a * exp(-b * x) + cc", { x: t, y }, { start: { a: 4, b: 0.3, cc: 1 + k } })).values;
    const y = noise.map((e, i) => 1e6 + 1 + 4 * Math.exp(-0.3 * t[i]!) + e);
    const ref = fitOf(0, y.map((v) => v - 1e6));
    fitOf(1e6, y).forEach((row, i) => row.forEach((v, k) => {
      expect(Math.abs(v - (i === 2 ? 1e6 : 0) - ref[i]![k]!) / (ref[i]![1]! - ref[i]![0]!)).toBeLessThan(0.02);
    }));
  });
});
