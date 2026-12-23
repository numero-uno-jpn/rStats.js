import { describe, expect, it } from "vitest";
import { clm, clmConfint, clmConvergence, clmPredict, clmSummary } from "../src/entries/regression.js";
import { setWarningHandler } from "../src/index.js";

// A scale covariate shifted by c is the same model: the likelihood, zeta and its standard error do not change.
let u = 5;
const R = (): number => (u = (u * 16807) % 2147483647) / 2147483647,
  N = (): number => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
const n = 60;
const x = Array.from({ length: n }, () => Math.round(30 + 8 * N())),
  G = x.map((_, i) => "123"[i % 3]!);
const effect = Array.from({ length: 10 }, () => N());
const y = x.map((v, i) => 20 + 0.4 * v + 2 * (G[i] === "2" ? 1 : 0) + 3 * N() + 4 * effect[Math.floor(i / 6)]!);
const o = y.map((v) => (v < 32 ? "a" : v < 37 ? "b" : "c"));

const at = (c: number) => {
  setWarningHandler(() => {});
  const fit = clm("o ~ G", { o, G, X: x.map((v) => v + c) }, { scale: "~ X" });
  setWarningHandler(null);
  return { fit, se: clmSummary(fit).values.map((r) => r[1]!) };
};

describe("clm: a scale covariate a few ranges from 0", () => {
  const base = at(0);
  it("converges at the origin", () => expect(base.fit.convergence.code).toBe(0));
  it.each([60, 100, 160, 250, 400])("X + %d converges, with the same likelihood, zeta and standard errors", (c) => {
    const far = at(c);
    expect(far.fit.convergence.code).toBe(0);
    expect(far.fit.logLik).toBeCloseTo(base.fit.logLik, 8);
    const k = base.fit.coefficients.length - 1; // zeta is last
    expect(far.fit.coefficients[k]!).toBeCloseTo(base.fit.coefficients[k]!, 7);
    expect(far.se[k]! / base.se[k]!).toBeCloseTo(1, 5);
    expect(far.se.every(Number.isFinite)).toBe(true);
  });
  it("predicts, profiles and checks convergence at X + 100 as at the origin", () => {
    const far = at(100);
    const p = (f: typeof far, c: number) => clmPredict(f.fit, { newdata: { G: ["1", "2"], X: [25 + c, 40 + c] }, type: "prob" }).fit;
    (p(far, 100) as number[][]).flat().forEach((v, i) => expect(v).toBeCloseTo((p(base, 0) as number[][]).flat()[i]!, 6));
    expect(() => clmConvergence(far.fit)).not.toThrow();
    expect(() => clmConfint(far.fit)).not.toThrow();
  });
});
