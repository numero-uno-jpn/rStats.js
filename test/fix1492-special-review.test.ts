// 1.49.2, block F2: special functions.
import { describe, expect, it } from "vitest";
import { digamma } from "../src/special/psigamma.js";
import { besselY } from "../src/special/besselJY.js";

describe("digamma just above a negative integer", () => {
  // digamma(-n + e) = digamma(1 + e) - sum_{k=0..n} 1 / (e - k), e = x + n exact
  it.each([[-0.9999999999999999, 1], [-0.9999999999, 1], [-4.9999999999, 5], [-4.999999999999999, 5]])("at %s", (x, n) => {
    const e = x + n;
    let want = digamma(1 + e);
    for (let k = 0; k <= n; k++) want -= 1 / (e - k);
    expect(Math.abs(digamma(x) / want - 1)).toBeLessThan(1e-13);
  });
});

describe("besselY at a tiny argument with a tiny order", () => {
  // Y_nu(x) -> (2 / pi) (log(x / 2) + Euler's constant) as x, nu -> 0
  const Y0 = (x: number): number => (2 / Math.PI) * (Math.log(x) - Math.LN2 + 0.5772156649015329);
  it.each([[1e-200, 1e-18], [1e-200, 1e-20], [1e-200, 1e-13], [1e-200, 1e-10], [5e-324, 1e-20]])("x = %s, nu = %s", (x, nu) => {
    expect(Math.abs(besselY(x, nu) / Y0(x) - 1)).toBeLessThan(1e-11 + 1e-4 * (nu > 1e-12 ? 1 : 0));
  });
});
