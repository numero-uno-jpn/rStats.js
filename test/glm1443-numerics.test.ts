import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("numerics fixes 1.44.3", () => {
  it("G1", () => {
    expect(() => T.uniroot((x) => x - 0.5, 0, 1, { fLower: null as never })).toThrow(/f\.lower = f\(lower\) is NA/);
    expect(() => T.uniroot((x) => x - 0.5, 0, 1, { fUpper: null as never })).toThrow(/f\.upper = f\(upper\) is NA/);
  });

  it("G2", () => {
    const r = T.approx([1, 2, 3], [10, 20, 30], { rule: 2, yleft: null as never, xout: [0, 1.5, 4] });
    expect(r.y[0]).toBeNaN();
    expect(r.y[1]).toBeCloseTo(15, 12);
    expect(r.y[2]).toBeCloseTo(30, 12);
  });

  it("G4", () => {
    expect(() => T.grad((x) => x[0]! * x[0]!, [2], { method: null as never })).toThrow(/arg/);
    expect(() => T.jacobian((x) => [x[0]! * x[0]!], [2], { method: null as never })).toThrow(/arg/);
    expect(() => T.hessian((x) => x[0]! * x[0]!, [2], { method: null as never })).toThrow(/arg/);
  });

  it("G5", () => {
    expect(() => T.ode([1], [0, 1], (t, y, p) => [-y[0]!], [1], { method: null as never })).toThrow(/arg/);
  });

  it("H1", () => {
    const nat = T.spline([1, 2, 3, 4], [1, 4, 9, 16], { method: "nat" as never });
    expect(nat.y[1]).toBeCloseTo(1.717205, 5);
    const per = T.spline([1, 2, 3, 4], [1, 4, 9, 16], { method: "per" as never });
    expect(per.y[1]).toBeCloseTo(0.393689, 5);
    const sf = T.splinefun([1, 2, 3, 4], [1, 4, 9, 16], { method: "nat" as never });
    expect(sf([2.5])[0]).toBeCloseTo(6.2, 10);
  });
});
