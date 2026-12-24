import { describe, expect, it } from "vitest";
import { glm, glmAnova } from "../src/index.js";

// 1.49.2: the first step from the responses leaves the range of the link (a response near 0 under Gamma's inverse
// link); glm stopped with "no valid set of coefficients" as R does, although the maximum exists. It starts again from
// the constant linear predictor. The maximum is unique (the log-likelihood is concave in the canonical link), and is
// checked by the likelihood equations: X'(y - mu) = 0
const d = { x1: [8.2, 8.9, 8, 6.6, 10, 7.2], y: [0.49, 0.0045, 1.7, 0.2, 0.034, 0.66], g: ["a", "b", "a", "b", "a", "b"] };
const o = { family: "Gamma", link: "inverse" } as const;

describe("glm starts again where the family's start gives no valid step", () => {
  it("Gamma, inverse link: the maximum, the same as from a start by hand", () => {
    const f = glm("y ~ x1", d, o);
    expect(f.converged).toBe(true);
    expect(f.warnings).toEqual([]);
    for (const col of [d.x1.map(() => 1), d.x1]) {
      expect(Math.abs(col.reduce((s, v, i) => s + v * (d.y[i]! - f.fittedValues[i]!), 0))).toBeLessThan(1e-4);
    }
    const mean = d.y.reduce((a, b) => a + b) / 6;
    expect(f.deviance).toBeCloseTo(glm("y ~ x1", d, { ...o, start: [1 / mean, 0] }).deviance, 8);
    expect(f.deviance).toBeCloseTo(13.3527, 4);
  });
  it("does not depend on the units and origin of x or on how the model is written", () => {
    const e = { ...d, far: d.x1.map((v) => v * 1000), moved: d.x1.map((v) => v + 2000) };
    const dev = glm("y ~ x1 + g", e, o).deviance;
    for (const f of ["y ~ far + g", "y ~ moved + g", "y ~ 0 + g + x1"]) expect(glm(f, e, o).deviance).toBeCloseTo(dev, 6);
  });
  it("the analysis of deviance uses the same fits", () => {
    const a = glmAnova(glm("y ~ x1 + g", d, o));
    expect(a.table[1]![3]).toBeCloseTo(glm("y ~ x1", d, o).deviance, 8);
  });
  it("a start given by the caller is not replaced", () => {
    expect(() => glm("y ~ x1", d, { ...o, start: [-100, 0] })).toThrow(/cannot find valid starting values/);
  });
  it("sqrt link: a restarted fit that stops at a mean of 0 is short of the maximum, so the error stays", () => {
    const steep = { y: [0, 0, 0, 1, 0, 2, 9, 14, 30, 55], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] };
    expect(() => glm("y ~ x", steep, { family: "poisson", link: "sqrt" })).toThrow(/no valid set of coefficients/);
    // identity: the maximum has a mean of 0 at x = 1, at the edge of the range, where the steps are halved: the error
    expect(() => glm("y ~ x", steep, { family: "poisson", link: "identity" })).toThrow(/no valid set of coefficients/);
  });
  it("binomial, identity link: never a fit short of the maximum, whatever the order of the rows (review 7, O1)", () => {
    const x = [7, 4, 4, 5, 3, 7, 5, 6, 9, 4, 5, 8, 7, 6, 4, 7, 9, 7, 4, 1, 5, 10, 2, 1];
    const g = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1];
    const y = [1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0];
    const opt = { family: "binomial", link: "identity" } as const;
    for (const d of [{ x, g, y }, { x: [...x].reverse(), g: [...g].reverse(), y: [...y].reverse() }, { x: x.map((v) => v - 5), g, y }]) {
      let deviance: number | undefined;
      try { deviance = glm("y ~ x + g", d, opt).deviance; } catch (e) { expect(String(e)).toMatch(/no valid set of coefficients/); }
      if (deviance !== undefined) expect(deviance).toBeCloseTo(21.6236, 3);
    }
  });
  it("a restarted fit that only ran out of iterations comes with the warning of any such fit", () => {
    const d = { x: [3.1, 0.5, 2.6, 3.5, 2.6, 0.7, 3, 2.3, 2.1], g: ["b", "b", "b", "a", "a", "a", "a", "b", "a"], y: [2, 0, 1, 3, 0, 1, 2, 2, 2] };
    const at = (maxit: number) => glm("y ~ x + g", d, { family: { family: "poisson", link: "identity" }, maxit });
    expect(at(25).converged).toBe(false);
    expect(at(25).warnings).toEqual(["glm.fit: algorithm did not converge"]);
    expect(at(500).converged).toBe(true);
    expect(at(500).deviance).toBeCloseTo(4.80593676, 7);
  });
});
