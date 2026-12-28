// pDunnettUpper by the trapezoidal rule (1.52.0; experiments/speed/dunnett.ts): with one comparison it is a t tail
import { describe, expect, it } from "vitest";
import { pnorm, pt } from "../src/index.js";
import { pDunnettUpper } from "../src/htest/dunnett.js";

describe("pDunnettUpper with one comparison", () => {
  const near = (a: number, b: number): void => expect(Math.abs(a / b - 1)).toBeLessThan(2e-12);
  it("is the tail of the t distribution", () => {
    for (const df of [1, 2, 7, 40, 5000, 1e6]) for (const c of [-2, 0.01, 1, 3, 12, 25]) for (const lambda of [0.02, 0.5, 0.99]) {
      const p = pt(c, df, { lowerTail: false });
      near(pDunnettUpper(c, [lambda], df, false), p);
      if (c > 0) near(pDunnettUpper(c, [lambda], df, true), 2 * p);
    }
  });
  it("is the tail of the normal distribution", () => {
    for (const c of [0.5, 3, 28.4912]) near(pDunnettUpper(c, [0.9859], Infinity, false), pnorm(c, { lowerTail: false }));
  });
  it("with a group far larger than the control", () => {
    for (const c of [1, 3]) near(pDunnettUpper(c, [0.99999], 7, true), 2 * pt(c, 7, { lowerTail: false }));
  });
});
