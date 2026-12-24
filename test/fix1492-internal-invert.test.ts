// 1.49.2, block F2: the quantile search.
import { describe, expect, it } from "vitest";
import { invertContinuous } from "../src/internal/invert.js";

describe("invertContinuous with a density lost to rounding at the start", () => {
  // the exponential distribution; the density given at the start is exp(100), as where log f - log F is rounding
  it.each([true, false])("searches on (positive support: %s)", (positive) => {
    const q = invertContinuous({
      logTarget: Math.log(1e-8),
      lower: true,
      cdfLog: (x) => Math.log(-Math.expm1(-x)),
      pdfLog: (x) => (x === 1 ? 100 : -x),
      x0: 1,
      lo: 0,
      hi: Infinity,
      positive,
    });
    expect(Math.abs(q / -Math.log1p(-1e-8) - 1)).toBeLessThan(1e-12);
  });
});
