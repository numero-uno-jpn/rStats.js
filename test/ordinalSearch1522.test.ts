// 1.52.2: polr on separated data and beside a row far from the others; the maximum of a clm with scale covariates
import { describe, expect, it } from "vitest";
import { clm, polr } from "../src/entries/regression.js";

const reversed = <T extends Record<string, unknown[]>>(d: T): T => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.slice().reverse()])) as T;

describe("polr where a coefficient has no finite estimate", () => {
  // The categories are in the order of x: no maximum
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9], y: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
  it("gives the fit with a warning, in any order of the rows", () => {
    for (const data of [d, reversed(d)]) {
      const f = polr("y ~ x", data, { levels: { y: ["a", "b", "c"] } });
      expect(f.warnings).toContain("the data are separated: some coefficients have no finite maximum likelihood estimate");
      expect(f.deviance).toBeLessThan(1e-3);
    }
  });
  it("has no such warning on data with a maximum", () => {
    const f = polr("y ~ x", { x: d.x, y: ["a", "b", "a", "b", "c", "a", "c", "b", "c"] }, { levels: { y: ["a", "b", "c"] } });
    expect(f.warnings ?? []).toEqual([]);
  });
});

describe("polr beside a row far from the others", () => {
  const d = {
    x1: [36.5, 3610, 36.6, 36.9, 36.6, 36.7, 37.1, 36.5, 37, 36.5, 37.1, 37.3, 36.9, 37, 36.9, 37.4, 36.9, 37.5, 37.5, 36.2, 36.7, 36.9],
    g: ["unknown", "unknown", "unknown", "unknown", "unknown", "yes", "yes", "yes", "yes", "no", "no", "no", "no", "no", "no", "no", "other", "other", "other", "other", "other", "other"],
    y: [null, "2", "1", "1", "1", "3", "1", "2", "3", "1", "3", "2", "3", "2", null, "2", "1", "2", "2", "1", "1", "1"],
  };
  it("is at the maximum although the rounding of the score is above its tolerance (an error until 1.52.1)", () => {
    const levels = { g: ["no", "other", "unknown", "yes"], y: ["1", "2", "3"] };
    const f = polr("y ~ x1 + g", d, { levels }), r = polr("y ~ x1 + g", reversed(d), { levels });
    expect(-f.deviance / 2).toBeCloseTo(-13.6220638009770, 9);
    expect(r.deviance).toBeCloseTo(f.deviance, 9);
  });
});

describe("clm with a scale covariate that has a value far from the others", () => {
  const d = {
    x1: [2.5, 230, 2.1, 1.7, 2.2, 2.2, 2.5, 2.8, 2.2, 1.3, 1.3, 1.6, 1.8, 1.6, 2.7, 1.7, 2.4, 2, 2.2, 2.6, 1.4, 2.3, 2.1, 2.6, 1.3, 2.3, 1.1, 2.3, 2.8, 0.8, 2.6, 1.8, 2.1, 1.7, 3.4, 2, 1.6],
    y: ["3", "1", "3", "1", "1", "2", "2", "2", "2", "2", "2", "1", "1", "2", "1", "3", "1", "2", "3", "1", "3", "1", "1", "2", "2", "3", "3", "1", "3", "2", "1", "3", "3", "1", "2", "1", "2"],
    w: [2, 3, 4, 1, 1, 3, 3, 3, 2, 4, 4, 1, 3, 4, 1, 1, 4, 3, 3, 1, 2, 4, 1, 3, 3, 3, 4, 4, 2, 4, 3, 2, 3, 3, 2, 4, 1],
  };
  it("comes to the higher maximum, whatever the origin of the covariate", () => {
    // R 4.6.2 (ordinal) ends at -103.068659876
    const options = { link: "probit", scale: "~ x1", weights: "w" } as const;
    const middle = d.x1.reduce((s, v) => s + v, 0) / d.x1.length;
    expect(clm("y ~ x1", d, options).logLik).toBeCloseTo(-102.3361701661, 8);
    expect(clm("y ~ x1", { ...d, x1: d.x1.map((v) => v - middle) }, options).logLik).toBeCloseTo(-102.3361701661, 8);
  });
});
