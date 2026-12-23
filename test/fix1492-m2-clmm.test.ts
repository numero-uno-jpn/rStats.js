import { describe, expect, it } from "vitest";
import { clmm, clmmPredict, clmmSummary } from "../src/entries/mixed.js";
import { setWarningHandler } from "../src/index.js";

// A covariate shifted by c changes the thresholds and the coefficient of z, not the model: likelihood, the other
// coefficients, their standard errors and the predicted probabilities are those at the origin.
let u = 5;
const R = (): number => (u = (u * 16807) % 2147483647) / 2147483647,
  N = (): number => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const n = 90;
const c = Array.from({ length: n }, () => Math.round(100 * R()) / 100),
  z = c.map((_, i) => i % 2),
  s = c.map((_, i) => `s${i % 9}`);
const effect = Array.from({ length: 9 }, () => 1.5 * N());
const y = c.map((v, i) => v + z[i]! * v + effect[i % 9]! + N()),
  o = y.map((v) => (v < 0.3 ? "a" : v < 1.2 ? "b" : "c"));

const at = (k: number) => {
  setWarningHandler(() => {});
  const fit = clmm("o ~ c * z + (1 | s)", { o, z, s, c: c.map((v) => v + k) });
  const prob = clmmPredict(fit, { newdata: { c: [0.7 + k, 0.2 + k], z: [1, 0], s: ["s1", "s2"] }, type: "prob" }).values;
  setWarningHandler(null);
  return { fit, prob: (prob as unknown as number[][]).flat() };
};

describe("clmm: x * z with x far from 0", () => {
  const base = at(0);
  it.each([2000, 45000])("x + %d is the fit of x", (k) => {
    const far = at(k);
    expect(far.fit.logLik).toBeCloseTo(base.fit.logLik, 6);
    const [a1, a2, bc, bz, bcz] = base.fit.coefficients as [number, number, number, number, number];
    [a1 + bc * k, a2 + bc * k, bc, bz - bcz * k, bcz].forEach((v, j) => expect(far.fit.coefficients[j]! / v).toBeCloseTo(1, 4));
    far.prob.forEach((v, i) => expect(v).toBeCloseTo(base.prob[i]!, 5));
    const se = (f: typeof far) => clmmSummary(f.fit).values.map((r) => r[1]!);
    expect(se(far)[4]! / se(base)[4]!).toBeCloseTo(1, 3);
    expect(far.fit.convergence.code).toBe(0);
    expect(far.fit.stDev[0]! / base.fit.stDev[0]!).toBeCloseTo(1, 4);
  });
});
