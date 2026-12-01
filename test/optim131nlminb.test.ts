// 1.31.0: nlminb against R (experiments/optim131-nlminb1.json, optim131-log.md 2): the solution to R's tolerances, the
// kind of ending (convergence and message category), bounds, limits; rStats.js's own method and counts (Decisions 2-6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nlminb } from "../src/optim/nlminb.js";

const R = JSON.parse(readFileSync(new URL("../experiments/optim131-nlminb1.json", import.meta.url), "utf8"));
const fr = (x: number[]): number => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
const grr = (x: number[]): number[] => [-400 * x[0]! * (x[1]! - x[0]! * x[0]!) - 2 * (1 - x[0]!), 200 * (x[1]! - x[0]! * x[0]!)];
const hrr = (x: number[]): number[][] => [[1200 * x[0]! ** 2 - 400 * x[1]! + 2, -400 * x[0]!], [-400 * x[0]!, 200]];
const OK = ["X-convergence (3)", "relative convergence (4)", "both X-convergence and relative convergence (5)", "absolute function convergence (6)"];

describe("nlminb", () => {
  it("Rosenbrock with numerical, analytic gradient and hessian", () => {
    for (const [key, o] of [["rosen", {}], ["rosen_g", { gradient: grr }], ["rosen_gh", { gradient: grr, hessian: hrr }]] as const) {
      const r = nlminb([-1.2, 1], fr, o);
      r.par.forEach((v, i) => expect(Math.abs(v - R[key].value.par[i]), key).toBeLessThan(1e-7));
      expect(r.convergence).toBe(0);
      expect(OK).toContain(r.message);
    }
  });
  it("an exact quadratic converges (R: false convergence (8))", () => {
    const r = nlminb([3, 3], (x) => (x[0]! - 1) ** 2 + (x[1]! - 1) ** 2);
    expect(r.convergence).toBe(0);
    expect(r.par.every((v) => Math.abs(v - 1) < 1e-8)).toBe(true);
  });
  it("bounds: the solution on a bound, the start moved in, lower > upper an error", () => {
    const r = nlminb([3, 3], (x) => (x[0]! + 1) ** 2 + (x[1]! - 2) ** 2, { lower: 0 });
    expect(r.par[0]).toBe(0);
    expect(Math.abs(r.par[1]! - 2)).toBeLessThan(1e-8);
    expect(nlminb([-5, 3], (x) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2, { lower: 0 }).par[0]).toBeCloseTo(1, 8);
    expect(() => nlminb([1, 1], fr, { lower: 2, upper: 1 })).toThrow("'lower' must not be greater than 'upper'");
  });
  it("limits, absolute convergence, an unbounded objective", () => {
    const it1 = nlminb([-1.2, 1], fr, { control: { iterMax: 1 } });
    expect([it1.convergence, it1.message]).toEqual([R.iter_max1.value.convergence, R.iter_max1.value.message]);
    const ev5 = nlminb([-1.2, 1], fr, { control: { evalMax: 5 } });
    expect([ev5.convergence, ev5.message]).toEqual([R.eval_max5.value.convergence, R.eval_max5.value.message]);
    const at = nlminb([-1.2, 1], fr, { control: { absTol: 1e-3 } });
    expect(at.message).toBe("absolute function convergence (6)");
    const lin = nlminb([1, 1], (x) => x[0]! + x[1]!);
    expect([lin.convergence, lin.message]).toEqual([R.linear_unbounded.value.convergence, R.linear_unbounded.value.message]);
  });
  it("badly scaled problems converge (R stops early: Decisions 6); errors", () => {
    expect(nlminb([10, 10], (x) => 1e-8 * ((x[0]! - 1) ** 2 + (x[1]! - 2) ** 2)).par.map((v) => +v.toFixed(6))).toEqual([1, 2]);
    expect(Math.abs(nlminb([1e8 + 10, 1e8 + 10], (x) => (x[0]! - 1e8 - 1) ** 2 + (x[1]! - 1e8 - 2) ** 2).par[0]! - 1e8 - 1)).toBeLessThan(1e-4);
    expect(() => nlminb([], fr)).toThrow("'d' must be a nonempty numeric (double) vector");
    expect(() => nlminb([1, 1], () => NaN)).toThrow("the objective is not finite at the start");
    expect(() => nlminb([1, 1], fr, { gradient: () => [1] })).toThrow("gradient function must return a numeric vector of length 2");
  });
});
