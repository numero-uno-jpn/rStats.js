// 1.49.2, block F2: interpolation, derivatives and polynomial roots. Expected values from the definitions.
import { describe, expect, it } from "vitest";
import { barylag, splinefun, splinefunH } from "../src/numerics/interp.js";
import { grad } from "../src/numerics/deriv.js";
import { polyroot } from "../src/numerics/polyroot.js";

describe("monoH.FC", () => {
  it("is monotone where a flat interval follows a steep one", () => {
    const f = splinefun([0, 1, 2, 3], [0, 13, 15, 15], { method: "monoH.FC" });
    const v = f(Array.from({ length: 301 }, (_, i) => i / 100));
    for (let i = 1; i < v.length; i++) expect(v[i]!).toBeGreaterThanOrEqual(v[i - 1]! - 1e-12);
    expect(Math.max(...v)).toBeLessThanOrEqual(15 + 1e-12);
  });
});

describe("splines at the edges", () => {
  it("gives NaN at NaN for the third derivative", () => {
    expect(splinefun([1, 2, 3, 4], [1, 4, 9, 17])([NaN], 3)).toEqual([NaN]);
  });
  it("splinefunH refuses no points", () => {
    expect(() => splinefunH([], [], [])).toThrow("zero non-NA points");
  });
});

describe("barylag with tiny values on large nodes", () => {
  it("does not depend on the scale of x", () => {
    // the parabola through (0, 1), (1, 3), (2, 2) at 0.5: 2.375
    const v = barylag([0, 1e20, 2e20], [1e-300, 3e-300, 2e-300], [0.5e20])[0]!;
    expect(Math.abs(v / 2.375e-300 - 1)).toBeLessThan(1e-12);
  });
});

describe("grad of a function with a very small derivative", () => {
  it("is the derivative with two coordinates", () => {
    for (const g of grad((x) => 1e-25 * (x[0]! + x[1]!), [1, 1])) expect(Math.abs(g / 1e-25 - 1)).toBeLessThan(1e-6);
  });
});

describe("polyroot with coefficients of very different size", () => {
  it.each([
    [[1e-200, 0, 1e200], 1e-200],
    [[1e200, 0, 1e-200], 1e200],
  ] as const)("%j has the roots +-i %s", (z, size) => {
    const r = polyroot(z);
    expect(r.im.map((v) => v / size).sort()).toEqual([expect.closeTo(-1, 12), expect.closeTo(1, 12)]);
    for (const v of r.re) expect(Math.abs(v / size)).toBeLessThan(1e-12);
  });
});
