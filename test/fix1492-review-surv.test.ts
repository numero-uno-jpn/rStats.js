// 1.49.2, third reading: survival (experiments/fix1492/J2).
import { describe, expect, it } from "vitest";
import { survreg } from "../src/models/survreg.js";
import { tobit } from "../src/models/tobit.js";

/** A small multiplicative generator: the data of a case is the same in every run. */
const uniform = (seed: number): (() => number) => {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
const gauss = (u: () => number): number => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());

describe("S1: survreg does not depend on the unit of a covariate", () => {
  const u = uniform(7),
    n = 60,
    inc = Array.from({ length: n }, () => 15000 + 45000 * u()),
    y = inc.map((v) => 3 + 2e-5 * v + 0.1 * gauss(u));
  // least squares by hand: without censoring the Gaussian ML fit is the regression, its scale sqrt(RSS / n)
  const ls = (x: number[], z: number[]) => {
    const mx = x.reduce((a, b) => a + b, 0) / x.length,
      mz = z.reduce((a, b) => a + b, 0) / z.length,
      sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0),
      slope = x.reduce((a, v, i) => a + (v - mx) * (z[i]! - mz), 0) / sxx,
      sigma = Math.sqrt(z.reduce((a, v, i) => a + (v - mz - slope * (x[i]! - mx)) ** 2, 0) / x.length);
    return { slope, sigma, se: sigma / Math.sqrt(sxx) };
  };
  const ones = Array(n).fill(1);

  it.each([1, 1e-3, 1e-6, 1e3])("a large covariate, unit %s", (k) => {
    const x = inc.map((v) => v * k),
      fit = survreg(y, ones, x.map((v) => [v]), { dist: "gaussian" }),
      want = ls(x, y);
    expect(fit.coefficients[1]! / want.slope).toBeCloseTo(1, 8);
    expect(fit.scale[0]! / want.sigma).toBeCloseTo(1, 6);
    expect(Math.sqrt(fit.var[1]![1]!) / want.se).toBeCloseTo(1, 5);
    expect(Math.sqrt(fit.var[2]![2]!)).toBeCloseTo(1 / Math.sqrt(2 * n), 5);
  });

  it.each([1, 1e-3, 1000])("a small covariate with a noisy response, unit %s", (k) => {
    const v = uniform(11),
      x = Array.from({ length: 80 }, () => (0.001 + 0.002 * v()) * k),
      z = x.map((t) => 200 + 210 * gauss(v)),
      fit = survreg(z, Array(80).fill(1), x.map((t) => [t]), { dist: "gaussian" }),
      want = ls(x, z);
    expect(fit.coefficients[1]! / want.slope).toBeCloseTo(1, 7);
    const left = tobit("z ~ x", { z, x }, { left: -1e9 });
    expect(left.coefficients[1]! / want.slope).toBeCloseTo(1, 7);
  });

  it("finds an exactly aliased column behind a column with a large offset", () => {
    const year = Array.from({ length: n }, (_, i) => 20000 + (i % 23)),
      d = year.map((v) => (v - 20000) * 3),
      b = year.map((_, i) => Math.sin(i)),
      full = survreg(y, ones, year.map((v, i) => [v, d[i]!, b[i]!]), { dist: "gaussian" }),
      reduced = survreg(y, ones, year.map((v, i) => [v, b[i]!]), { dist: "gaussian" });
    expect(full.coefficients[2]).toBeNaN();
    expect(full.coefficients[1]! / reduced.coefficients[1]!).toBeCloseTo(1, 7);
    expect(full.loglik[1]).toBeCloseTo(reduced.loglik[1]!, 8);
  });
});
