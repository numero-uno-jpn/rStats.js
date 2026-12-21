// clm stopped by its iteration limit, against R (1.34.0, final; experiments/check134-final-clm.R,
// experiments/check134-final-log.md): R's code -1, its message with max|grad| and its warning; R's
// clm.control(maxIter = m) and clm's maxIter m stop at the same place (counted as R's since 1.34.0).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clm } from "../src/entries/regression.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = JSON.parse(readFileSync(new URL("../experiments/check134-final-clm.json", import.meta.url), "utf8")) as Record<string, any>;
const D = { y: ["a", "b", "a", "c", "b", "c", "a", "b", "c", "b", "c", "a"], x: [1.2, 2.5, 0.7, 2.9, 1.4, 2.1, 1.8, 2.2, 3.3, 1.1, 2.6, 0.9] };

describe("clm at the iteration limit", () => {
  for (const m of [1, 2, 3]) {
    it(`R's maxIter ${m}`, () => {
      const r = R[`maxIter${m}`];
      const f = clm("y ~ x", D, { maxIter: m });
      expect(f.convergence.code).toBe(-1);
      expect(f.convergence.message).toBe(r.value.messages);
      expect(f.warnings).toEqual(r.warnings);
      f.coefficients.forEach((c, j) => expect(c).toBeCloseTo(Number(r.value.coef[j]), 10));
      expect(f.maxGradient).toBeCloseTo(Number(r.value.maxGradient[0]), 10);
    });
  }
  it("converged: no warning, R's estimates", () => {
    const f = clm("y ~ x", D);
    expect(f.convergence.code).toBe(Number(R.default.value.code[0]));
    expect(f.warnings).toEqual(R.default.warnings);
    f.coefficients.forEach((c, j) => expect(c).toBeCloseTo(Number(R.default.value.coef[j]), 9));
  });
});
