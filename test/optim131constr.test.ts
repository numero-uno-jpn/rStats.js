// 1.31.0: constrOptim against R (experiments/optim131-constr1.json, optim131-log.md 3): par and value to the barrier
// problem's tolerance, barrier.value at the same par, outer iterations (rStats.js's optim reproduces R's paths).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { constrOptim, type ConstrOptimOptions } from "../src/optim/constrOptim.js";

const R = JSON.parse(readFileSync(new URL("../experiments/optim131-constr1.json", import.meta.url), "utf8"));
const fr = (x: number[]): number => 100 * (x[1]! - x[0]! * x[0]!) ** 2 + (1 - x[0]!) ** 2;
const grr = (x: number[]): number[] => [-400 * x[0]! * (x[1]! - x[0]! * x[0]!) - 2 * (1 - x[0]!), 200 * (x[1]! - x[0]! * x[0]!)];
const fQP = (b: number[]): number => -5 * b[1]! + 0.5 * b.reduce((a, v) => a + v * v, 0);
const gQP = (b: number[]): number[] => [b[0]!, b[1]! - 5, b[2]!];
const Amat = [[-4, -3, 0], [2, 1, 0], [0, -2, 1]]; // R's t(Amat) rows
const bvec = [-8, 2, 0];

function check(key: string, got: ReturnType<typeof constrOptim>, parTol = 1e-5, outer = true): void {
  const r = R[key].value;
  got.par.forEach((v, i) => expect(Math.abs(v - r.par[i]), `${key} par ${i}`).toBeLessThan(parTol * Math.max(1, Math.abs(r.par[i]))));
  expect(Math.abs(got.value - r.value), `${key} value`).toBeLessThan(parTol * Math.max(1, Math.abs(r.value)));
  if (outer) expect(got.outerIterations, `${key} outer`).toBe(r["outer.iterations"]);
}

describe("constrOptim", () => {
  it("Rosenbrock in a box and a half-space, BFGS and Nelder-Mead", () => {
    check("box_bfgs", constrOptim([-1.2, 0.9], fr, [[-1, 0], [0, -1]], [-1, -1], { grad: grr }));
    check("halfspace_bfgs", constrOptim([0.5, 0], fr, [[-1, 0], [1, -1]], [-0.9, 0.1], { grad: grr }));
    check("halfspace_nm", constrOptim([0.5, 0], fr, [[-1, 0], [1, -1]], [-0.9, 0.1]), 1e-3, false);
  });
  it("the quadratic programme: methods, mu, outer.eps, maximising, the barrier value", () => {
    const qp = (o: ConstrOptimOptions) => constrOptim([2, -1, -1], fQP, Amat, bvec, o);
    check("qp_bfgs", qp({ grad: gQP }));
    check("qp_nm", qp({}), 1e-3, false);
    check("qp_bfgs_mu1e2", qp({ grad: gQP, mu: 1e-2 }));
    // mu = 1e-6: R stops further from the optimum (-2.380775 against -2.380952, the optimum -2.380952): rStats.js's
    // value is at most R's and the point is feasible
    const m6 = qp({ grad: gQP, mu: 1e-6 });
    expect(m6.value).toBeLessThanOrEqual(R.qp_bfgs_mu1e6.value.value);
    expect(Math.abs(m6.value - -2.380952380952381)).toBeLessThan(1e-6);
    check("qp_bfgs_eps1e8", qp({ grad: gQP, outerEps: 1e-8 }));
    const b = qp({ grad: gQP });
    expect(Math.abs(b.barrierValue - R.qp_bfgs.value["barrier.value"])).toBeLessThan(1e-9);
    const mx = constrOptim([2, -1, -1], (v) => -fQP(v), Amat, bvec, { control: { fnscale: -1 } });
    check("qp_max", mx, 1e-3, false);
  });
  it("the last allowed outer iteration (Choice 7: convergence 0 when the test holds)", () => {
    const r3 = constrOptim([2, -1, -1], fQP, Amat, bvec, { grad: gQP, outerIterations: 3 });
    expect(R.qp_bfgs_outer3.value.convergence).toBe(7);
    expect(r3.outerIterations).toBe(3);
    const r1 = constrOptim([2, -1, -1], fQP, Amat, bvec, { grad: gQP, outerIterations: 1 });
    expect(r1.convergence).toBe(7);
    expect(r1.message).toBe("Barrier algorithm ran out of iterations and did not converge");
  });
  it("interior optimum, errors", () => {
    // (R's start (0.5, 0.5) is on the boundary x + y = 1 there: R's error, as here)
    expect(R.interior_g.error).toBe("initial value is not in the interior of the feasible region");
    expect(() => constrOptim([0.5, 0.5], (x) => x[0]! ** 2, [[1, 0], [0, 1], [-1, -1]], [0, 0, -1])).toThrow("initial value is not in the interior");
    expect(() => constrOptim([2, 2], (x) => x[0]! ** 2, [[-1, 0], [0, -1]], [-1, -1])).toThrow("initial value is not in the interior of the feasible region");
    expect(() => constrOptim([1, 0.5], (x) => x[0]! ** 2, [[-1, 0], [0, -1]], [-1, -1])).toThrow("initial value is not in the interior of the feasible region");
    expect(() => constrOptim([0.5, 0.5], (x) => x[0]! ** 2, [[-1, 0], [0, -1]], [-1, -1], { method: "BFGS" })).toThrow('a gradient');
    expect(() => constrOptim([0.5, 0.5], (x) => x[0]! ** 2, [[-1, 0, 0]], [-1])).toThrow("non-conformable arguments");
    expect(() => constrOptim([0.5, 0.5], (x) => x[0]! ** 2, [[-1, 0], [0, -1]], [-1])).toThrow("'ci' must have one value per row of 'ui'");
    expect(() => constrOptim([0.5, 0.5], () => NaN, [[-1, 0], [0, -1]], [-1, -1])).toThrow("function cannot be evaluated at initial parameters");
  });
});
