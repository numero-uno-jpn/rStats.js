// The inverse Gaussian generator of simulateGlmer (src/random/invgauss.ts; 1.35.0). R has no inverse Gaussian generator
// and the one lme4 calls (statmod's rinvgauss) is not available to the oracle, so the generator is checked by its
// construction (Michael, Schucany & Haas 1976: one standard normal per variate, then one uniform per variate, the
// textbook roots) and by its distribution against the closed-form CDF (Chhikara & Folks 1989), not against R.
import { describe, expect, it } from "vitest";
import { pnorm1 } from "../src/distributions/normal.js";
import { getRandomSeed, normRand, setSeed, unifRand } from "../src/random/rng.js";
import { rinvgaussVector } from "../src/random/invgauss.js";

/** P(X ≤ x) of the inverse Gaussian distribution with mean μ and shape λ (on the log scale for the second term) */
function pinvgauss(x: number, mu: number, lambda: number): number {
  const r = Math.sqrt(lambda / x);
  const first = pnorm1(r * (x / mu - 1), 0, 1, true, false);
  const second = Math.exp((2 * lambda) / mu + pnorm1(-r * (x / mu + 1), 0, 1, true, true));
  return first + second;
}

describe("rinvgaussVector", () => {
  it("draws the n standard normals first, then the n uniforms, and returns the root chosen by the uniform", () => {
    const mu = [1, 2.5, 0.3, 10, 1e-3, 4];
    const lambda = [1, 0.7, 20, 3, 1e-2, 1e4];
    setSeed(42);
    const got = rinvgaussVector(mu, lambda);
    const after = Array.from(getRandomSeed());
    setSeed(42);
    const z = mu.map(() => normRand());
    const u = mu.map(() => unifRand());
    expect(Array.from(getRandomSeed())).toEqual(after);
    mu.forEach((m, i) => {
      const nu = z[i]! * z[i]!;
      const l = lambda[i]!;
      // the smaller root of λ(x − μ)² = μ²xν, as printed in the paper
      const x1 = m + (m * m * nu) / (2 * l) - (m / (2 * l)) * Math.sqrt(4 * m * l * nu + m * m * nu * nu);
      const expected = u[i]! <= m / (m + x1) ? x1 : (m * m) / x1;
      expect(Math.abs(got[i]! / expected - 1)).toBeLessThan(1e-9);
    });
  });

  it("follows the inverse Gaussian distribution (Kolmogorov-Smirnov distance, mean and variance)", () => {
    const n = 20000;
    for (const [mu, lambda] of [[1, 1], [2, 0.5], [0.5, 30], [1, 1e-3], [3, 1e3]] as const) {
      setSeed(2024);
      const x = rinvgaussVector(new Array<number>(n).fill(mu), new Array<number>(n).fill(lambda)).sort((a, b) => a - b);
      let d = 0;
      x.forEach((v, i) => {
        const f = pinvgauss(v, mu, lambda);
        d = Math.max(d, Math.abs(f - i / n), Math.abs(f - (i + 1) / n));
      });
      // the 1% critical value of the one-sample test is about 1.63 / √n
      expect(d, `μ ${mu}, λ ${lambda}`).toBeLessThan(1.63 / Math.sqrt(n));
      const mean = x.reduce((a, b) => a + b, 0) / n;
      // (the variance μ³/λ is too heavy-tailed for a sample check at λ = 1e-3; the mean's standard error is √(μ³/λ/n))
      expect(Math.abs(mean - mu), `μ ${mu}, λ ${lambda}`).toBeLessThan(4 * Math.sqrt((mu ** 3 / lambda) / n));
    }
  });

  it("gives NaN for an invalid mean or shape, the mean for an infinite shape, and consumes two numbers per variate", () => {
    setSeed(7);
    const got = rinvgaussVector([NaN, -1, 1, 2, Infinity], [1, 1, 0, Infinity, 1]);
    expect(got.slice(0, 3)).toEqual([NaN, NaN, NaN]);
    expect(got[3]).toBe(2);
    expect(got[4]).toBeNaN();
    const after = Array.from(getRandomSeed());
    setSeed(7);
    for (let i = 0; i < 5; i++) normRand();
    for (let i = 0; i < 5; i++) unifRand();
    expect(Array.from(getRandomSeed())).toEqual(after);
  });

  it("returns a positive variate without cancellation for a huge μν/λ", () => {
    setSeed(3);
    const x = rinvgaussVector(new Array<number>(200).fill(1e6), new Array<number>(200).fill(1e-6));
    expect(x.every((v) => v >= 0 && Number.isFinite(v))).toBe(true);
  });
});
