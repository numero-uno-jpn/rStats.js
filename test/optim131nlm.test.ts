// 1.31.0: nlm against R (experiments/optim131-nlm1.json, optim131-log.md 1, 7): the estimate to R's stopping
// tolerance, the code's category, the hessian from forward second differences (with |x_i|: the same as R's at
// positive coordinates), errors; on badly scaled problems rStats.js converges where R stops early (Decisions 6).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nlm } from "../src/optim/nlm.js";

const R = JSON.parse(readFileSync(new URL("../experiments/optim131-nlm1.json", import.meta.url), "utf8"));
const fr = (x: number[]): number => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
const grr = (x: number[]): number[] => [-400 * x[0]! * (x[1]! - x[0]! * x[0]!) - 2 * (1 - x[0]!), 200 * (x[1]! - x[0]! * x[0]!)];
const quad = (x: number[]): number => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2;
const near = (a: number[], b: number[], tol: number): boolean => a.every((v, i) => Math.abs(v - b[i]!) <= tol * Math.max(1, Math.abs(b[i]!)));

describe("nlm", () => {
  it("the quadratic and Rosenbrock: estimates to R's tolerance, codes, hessians", () => {
    const q = nlm(quad, [10, 10], { hessian: true });
    expect(near(q.estimate, R.quad2.value.estimate, 1e-6)).toBe(true);
    expect(q.code).toBe(1);
    expect(near(q.hessian!.flat(), R.quad2_hess.value.hessian.flat(), 1e-6)).toBe(true);
    const r = nlm(fr, [-1.2, 1], { hessian: true });
    // (nlm stops on its gradient tolerance, gradtol 1e-6: the two estimates agree to about that)
    expect(near(r.estimate, R.rosen.value.estimate, 1e-5)).toBe(true);
    expect([1, 2]).toContain(r.code);
    // R's forward-difference hessian at its estimate (802.2368 where the exact one is 801.9968): the same rule here
    expect(near(r.hessian!.flat(), R.rosen.value.hessian.flat(), 2e-3)).toBe(true);
    const rg = nlm((x) => ({ value: fr(x), gradient: grr(x) }), [-1.2, 1]);
    expect(near(rg.estimate, R.rosen_g.value.estimate, 1e-6)).toBe(true);
  });
  it("codes 4 and 5", () => {
    expect(nlm(fr, [-1.2, 1], { iterlim: 3 }).code).toBe(R.code4.value.code);
    expect(nlm((x) => -x[0]! * x[0]!, [1], { stepmax: 1 }).code).toBe(R.code5.value.code);
  });
  it("badly scaled problems converge (R stops early: Decisions 6)", () => {
    expect(near(nlm((x) => 1e-8 * quad(x), [10, 10]).estimate, [1, 2], 1e-5)).toBe(true);
    expect(R.scale_1e_8.value.estimate[0]).toBeGreaterThan(9);
    const sh = nlm((x) => (x[0]! - 1e8 - 1) ** 2 + (x[1]! - 1e8 - 2) ** 2, [1e8 + 10, 1e8 + 10]).estimate;
    // (1e-3 absolute at 1e8 is 1e-11 relative: the rounding of x near 1e8 and nlm's gradient tolerance)
    expect(Math.abs(sh[0]! - 1e8 - 1)).toBeLessThan(1e-3);
    expect(near(nlm((x) => 1e8 * quad(x), [10, 10]).estimate, [1, 2], 1e-6)).toBe(true);
  });
  it("errors (R returns nonsense at a non-finite start: an error here, Decisions 3)", () => {
    expect(() => nlm(() => NaN, [1, 2])).toThrow("function value is not finite at the starting point");
    expect(() => nlm(quad, [])).toThrow("invalid parameter length");
    expect(() => nlm(quad, [NaN, 1])).toThrow("missing value in parameter");
    expect(() => nlm(quad, [1, 1], { iterlim: 0 })).toThrow("invalid iteration limit in nlm");
    expect(() => nlm(quad, [1, 1], { gradtol: -1 })).toThrow("invalid gradient tolerance in nlm");
    const flat = nlm(() => 1, [1, 2]);
    expect(flat.minimum).toBe(1);
    expect(flat.code).toBe(1);
  });
});
