// 1.49.2, block F2: faults of the optimisers found by the review of 1.49.0. Expected values are the minima by
// construction (or ordinary least squares).
import { describe, expect, it } from "vitest";
import { nlm } from "../src/optim/nlm.js";
import { nlminb } from "../src/optim/nlminb.js";
import { optim } from "../src/optim/optim.js";
import { constrOptim } from "../src/optim/constrOptim.js";
import { ode } from "../src/numerics/ode.js";

const sum = (a: number[]): number => a.reduce((s, v) => s + v, 0);
const rosenbrock = (x: number[]): number => 100 * (x[1]! - x[0]! ** 2) ** 2 + (1 - x[0]!) ** 2;
const near = (got: number[], want: number[], tol: number): void =>
  want.forEach((w, i) => expect(Math.abs(got[i]! - w)).toBeLessThanOrEqual(tol * Math.max(Math.abs(w), 1e-300)));

describe("nlminb: an objective much smaller than 1", () => {
  const t = [1, 2, 3, 4, 5, 6];
  const y = t.map((v) => 2e-7 * Math.exp(-0.3 * v));
  it("fits a decay with data of size 1e-7", () => {
    const r = nlminb([1e-7, 0.1], (q) => sum(t.map((ti, i) => (y[i]! - q[0]! * Math.exp(-q[1]! * ti)) ** 2)));
    near(r.par, [2e-7, 0.3], 1e-4);
  });
  it("has the minimiser of k f for k f", () => {
    near(nlminb([-1.2, 1], (x) => 1e-14 * rosenbrock(x)).par, [1, 1], 1e-3);
    near(nlminb([10, 10], (x) => 1e-12 * ((x[0]! - 1) ** 2 + (x[1]! - 2) ** 4)).par, [1, 2], 1e-2);
  });
});

describe("nlminb: a failed line search is not success", () => {
  it("reports false convergence for a gradient of the wrong sign", () => {
    const r = nlminb([3, 3], (x) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2, { gradient: (x) => [-2 * (x[0]! - 1), -2 * (x[1]! - 2)] });
    expect(r.convergence).toBe(1);
    expect(r.message).toBe("false convergence (8)");
  });
  it("does not report convergence away from the minimum", () => {
    const r = nlminb([1e8], (x) => Math.exp(x[0]! - 1e8) - 2 * (x[0]! - 1e8));
    expect(r.convergence === 1 || Math.abs(r.par[0]! - 1e8 - Math.log(2)) < 1e-3).toBe(true);
  });
});

describe("nlminb: an objective not finite outside its domain", () => {
  it.each([Infinity, NaN])("reaches the minimum with %s outside", (bad) => {
    const r = nlminb([20], (x) => (x[0]! <= 0 ? bad : 0.5 * x[0]! - Math.log(x[0]!)));
    near(r.par, [2], 1e-4);
    expect(r.convergence).toBe(0);
  });
});

describe("nlminb: a parameter far from its start", () => {
  it("goes on for a non-negative objective", () => {
    const r = nlminb([1], (x) => (Math.log(x[0]!) - Math.log(5e11)) ** 2, { lower: 1e-3 });
    near(r.par, [5e11], 1e-2);
    expect(r.convergence).toBe(0);
  });
  it("still stops on an objective without bound", () => {
    const r = nlminb([1], (x) => -x[0]!);
    expect(r.message).toBe("singular convergence (7)");
  });
});

describe("nlm: parameters of very different curvature", () => {
  it("finds a minimum by inspection", () => {
    near(nlm((x) => (x[0]! - 3) ** 2 / 1e4 + (x[1]! - 1) ** 2 * 1e4, [0, 0]).estimate, [3, 1], 1e-3);
  });
  it("finds the least squares line", () => {
    const X = [1000, 2000, 3000, 4000, 5000, 6000];
    const e = [0.3, -0.2, 0.1, -0.4, 0.2, 0];
    const Y = X.map((v, i) => 50 + 0.002 * v + e[i]!);
    const mx = sum(X) / 6, my = sum(Y) / 6;
    const b = sum(X.map((v, i) => (v - mx) * (Y[i]! - my))) / sum(X.map((v) => (v - mx) ** 2));
    const r = nlm((q) => sum(X.map((v, i) => (Y[i]! - q[0]! - q[1]! * v) ** 2)), [0, 0]);
    near(r.estimate, [my - b * mx, b], 1e-2);
  });
  it("finds it with typsize", () => {
    const r = nlm((x) => ((x[0]! - 3e6) / 1e6) ** 2 + ((x[1]! - 2e-6) / 1e-6) ** 2, [1e6, 1e-6], { typsize: [1e6, 1e-6] });
    near(r.estimate, [3e6, 2e-6], 1e-3);
  });
  it.each([1e200, 1e-200])("finds the minimum of a function scaled by %s", (k) => {
    const r = nlm((x) => k * ((x[0]! - 3) ** 2 + (x[1]! - 1) ** 4), [0, 0]);
    near(r.estimate, [3, 1], 2e-2);
    expect(r.minimum / k).toBeLessThan(1e-6);
  });
  it("searches again after a value that is not finite", () => {
    let nans = 0;
    const r = nlm((x) => {
      if (Number.isNaN(x[0]!)) nans++;
      return x[0]! <= 0 ? Infinity : 10 * x[0]! - Math.log(x[0]!);
    }, [100]);
    expect(nans).toBe(0);
    near(r.estimate, [0.1], 1e-4);
  });
});

describe("a function that writes to its argument", () => {
  const f = (x: number[]): number => {
    x[0]! -= 3;
    x[1]! += 4;
    return x[0]! ** 2 + x[1]! ** 2;
  };
  it("is minimised by nlm, nlminb and constrOptim as one that does not", () => {
    near(nlm(f, [0, 0]).estimate, [3, -4], 1e-5);
    near(nlminb([0, 0], f).par, [3, -4], 1e-5);
    near(constrOptim([1, 1], f, [[1, 0]], [-100]).par, [3, -4], 1e-2);
  });
  it("is integrated by ode", () => {
    const writes = ode([1], [0, 1], (_t, y) => { const v = y[0]!; y[0] = 99; return [-v]; });
    expect(writes).toEqual(ode([1], [0, 1], (_t, y) => [-y[0]!]));
  });
});

describe("optim: BFGS and CG after a failed line search", () => {
  it.each([NaN, Infinity])("return a point of the domain (BFGS, %s outside)", (bad) => {
    const fn = (x: number[]): number => (x[0]! < 1 ? bad : x[0]!);
    const r = optim([2], fn, { method: "BFGS", gr: () => [1] });
    expect(r.par[0]!).toBeGreaterThanOrEqual(1);
    expect(r.value).toBe(fn(r.par));
  });
  it.each([NaN, Infinity])("return a point of the domain (CG, %s outside)", (bad) => {
    const fn = (x: number[]): number => (x[0]! < 1 ? bad : x[0]! + x[1]! ** 2);
    const r = optim([2, 0], fn, { method: "CG", gr: (x) => [1, 2 * x[1]!] });
    expect(r.par[0]!).toBeGreaterThanOrEqual(1);
    expect(r.value).toBe(fn(r.par));
  });
  it("CG returns the value of the point returned", () => {
    const a = optim([-1.2, 1], rosenbrock, { method: "CG", control: { maxit: 5 } });
    expect(a.value).toBe(rosenbrock(a.par));
    const q = (x: number[]): number => (x[0]! - 3) ** 2;
    const b = optim([0], q, { method: "CG", control: { abstol: 5 } });
    expect(b.value).toBe(q(b.par));
  });
});
