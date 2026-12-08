// Issue #242: distSummary("triang") at a scale of 1e-200, where q = a^2 + b^2 + c^2 - ab - ac - bc underflows. Fixed by
// #144 (skewness from the scaled parameters) and #243 (q from differences).
import { describe, expect, it } from "vitest";
import { distSummary } from "../src/index.js";

describe("issue #242", () => {
  it("the issue's symmetric example has skewness 0 and the sd sqrt(q / 18)", () => {
    const s = distSummary("triang", { a: 0, b: 1e-200, c: 5e-201 }) as { sd: number; skewness: number };
    expect(s.skewness).toBe(0);
    // 1e-200 / sqrt(24): 2.041241452319315e-201 correctly rounded (the clean-room rewrite of 2026-12; 2.0412414523193148e-201,
    // 1 ulp below, before)
    expect(s.sd).toBe(2.041241452319315e-201);
  });

  it("an asymmetric example has the skewness of [0, 1] with mode 0.2", () => {
    const tiny = distSummary("triang", { a: 0, b: 1e-200, c: 2e-201 }) as { skewness: number };
    const unit = distSummary("triang", { a: 0, b: 1, c: 0.2 }) as { skewness: number };
    // (0.2 and 2e-201 are not the same fraction of their doubles' scale, so the exact skewnesses differ in the 17th
    // digit; both are correctly rounded since the clean-room rewrite of 2026-12, which made them differ by 1 ulp)
    expect(Math.abs(tiny.skewness / unit.skewness - 1)).toBeLessThan(4e-16);
  });
});
