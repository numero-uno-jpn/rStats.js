// The independent review of the regression models, second half (1.44.3, experiments/review1443-regression2.md): each
// failed before. The values marked "R" are R 4.6.2's (MASS::polr, MASS::loglm, glmnet, ordinal::clm, BradleyTerry2::BTm,
// stats::dummy.coef; the review's probes and those of the fixes).
import { describe, expect, it } from "vitest";
import { btm, clm, clmPredict, cvGlmnet, dummyCoef, glmnet, loglm, polr, polrAnova } from "../src/entries/regression.js";
import { lm } from "../src/entries/tests.js";

const rel = (got: number, want: number) => Math.abs(got / want - 1);

describe("regression: the review of 1.44.3 (second half)", () => {
  const py = ["a", "b", "c", "a", "b", "c", "b", "c", "a", "c", "b", "a", "b", "a", "c", "b"];
  const px = [1, 2, 3, 1.5, 2.5, 2.8, 1.9, 3.5, 0.5, 2.2, 1.8, 1.2, 2.9, 2.1, 1.0, 3.1];
  const po = [0, 0.1, 0.2, 0, 0.3, 0.1, null, 0.2, 0.1, 0, 0.2, 0.1, 0, 0.3, 0.1, 0.2];

  it("H1: polr drops a row with a missing offset, in the formula or the option", () => {
    const drop = <T>(v: T[]) => v.filter((_, i) => i !== 6);
    const ref = polr("y ~ x + offset(o)", { y: drop(py), x: drop(px), o: drop(po) });
    for (const f of [polr("y ~ x + offset(o)", { y: py, x: px, o: po }), polr("y ~ x", { y: py, x: px }, { offset: po as number[] })]) {
      expect(f.nobs).toBe(15); // R
      expect(rel(f.coefficients.x!, ref.coefficients.x!)).toBeLessThan(1e-10);
      // R: x 1.657882, a|b 2.760366, b|c 4.726449 (R's optim stops short; the fit here is closer to the maximum)
      expect(rel(f.coefficients.x!, 1.657882)).toBeLessThan(2e-4);
      expect(rel(f.zeta["a|b"]!, 2.760366)).toBeLessThan(2e-4);
      expect(rel(f.zeta["b|c"]!, 4.726449)).toBeLessThan(2e-4);
    }
  });

  const gx: number[][] = Array.from({ length: 30 }, (_, i) => [Math.sin(i * 1.3), Math.cos(i * 0.7), ((i * 7) % 11) / 11]);
  const gy = gx.map((r, i) => r[0]! + r[1]! + 0.3 * Math.sin(i));
  const glab = gx.map((_, i) => (i % 3 === 0 ? "a" : i % 3 === 1 ? "b" : "c"));

  it("H2: glmnet with a missing lower or upper limit is an error (R stops)", () => {
    expect(() => glmnet(gx, gy, { lambda: [0.05], lowerLimits: [NaN, 0, -1] })).toThrow(/missing value/);
    expect(() => glmnet(gx, gy, { lambda: [0.05], lowerLimits: NaN })).toThrow(/missing value/);
    expect(() => glmnet(gx, gy, { upperLimits: [null as unknown as number, 1, 1] })).toThrow(/missing value/);
    expect(() => glmnet(gx, gy, { upperLimits: null as unknown as number })).toThrow(/missing value/);
    expect(() => glmnet(gx, glab, { family: "multinomial", lowerLimits: [NaN, 0, -1] })).toThrow(/missing value/);
  });

  it("H3: glmnet and cvGlmnet with a missing label in y are errors (R stops)", () => {
    const fid = gx.map((_, i) => (i % 3) + 1);
    for (const miss of [null, undefined, NaN]) {
      const lab = glab.slice() as unknown[]; lab[4] = miss; lab[7] = miss;
      expect(() => glmnet(gx, lab as string[], { family: "multinomial" })).toThrow(/missing value in y/);
      expect(() => cvGlmnet(gx, lab as string[], { family: "multinomial", foldid: fid })).toThrow(/missing value in y/);
      const yb = gx.map(() => "yes") as unknown[]; yb[3] = miss; yb[9] = miss;
      expect(() => glmnet(gx, yb as string[], { family: "binomial" })).toThrow(/missing value in y/);
      expect(() => cvGlmnet(gx, yb as string[], { family: "binomial", foldid: fid })).toThrow(/missing value in y/);
    }
  });

  it("H4: cvGlmnet with a missing fold id is an error (R stops)", () => {
    const fid: (number | null)[] = gx.map((_, i) => (i % 3) + 1);
    fid[0] = null; fid[4] = NaN;
    expect(() => cvGlmnet(gx, gy, { foldid: fid as number[] })).toThrow(/missing value in foldid/);
    expect(() => cvGlmnet(gx, glab, { family: "multinomial", foldid: fid as number[] })).toThrow(/missing value in foldid/);
  });

  const lA = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3], lB = ["u", "v", "u", "v", "u", "v", "u", "v", "u", "v", "u", "v"];
  const lC = ["p", "p", "q", "q", "p", "p", "q", "q", "p", "p", "q", "q"], lF = [10, 12, 9, 14, 20, 18, 22, 17, 5, 7, 6, 9];

  it("H5: loglm on a data frame drops a row with a missing factor (NaN, null, undefined)", () => {
    for (const miss of [NaN, null, undefined]) {
      const f = loglm("Fr ~ A + B + C", { Fr: [...lF, 4], A: [...lA, miss] as number[], B: [...lB, "u"], C: [...lC, "p"] });
      expect(f.deviance).toBeCloseTo(2.998419, 5); // R
      expect(f.df).toBe(7); // R
      expect(f.frequencies.dim).toEqual([3, 2, 2]);
    }
  });

  it("H6: dummyCoef uses the contrasts the fit records", () => {
    const d = { y: [1, 2, 3, 5, 6, 7, 10, 11, 13], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
    const r = dummyCoef(lm("y ~ g", d, { contrasts: { g: "contr.sum" } }), d);
    expect(r["(Intercept)"]!.values[0]).toBeCloseTo(6.4444444444, 9); // R
    const want = [-4.4444444444, -0.4444444444, 4.8888888889]; // R
    r.g!.values.forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 9));
  });

  it("H7: clmPredict without newdata pads under naAction \"exclude\" also with a row of weight 0", () => {
    const y = ["a", "b", "a", "c", "b", "c", "b", "c", "a", "c", "b", "a", "b", "a"];
    const x = [1, 2, 3, 1.5, 2.5, 2.8, NaN, 3.5, 0.5, 2.2, 1.8, 1.2, 2.9, 2.1];
    const w = y.map((_, i) => (i === 4 ? 0 : 1));
    const f = clm("y ~ x", { y, x }, { weights: w, naAction: "exclude" });
    const p = clmPredict(f).fit as number[];
    // the rows of positive weight (13), missing at the row left out (row 6, the 6th of them), as lm's hat values
    expect(p.length).toBe(13);
    expect(Number.isNaN(p[5])).toBe(true);
    const drop = <T>(v: T[]) => v.filter((_, i) => i !== 6);
    const ref = clmPredict(clm("y ~ x", { y: drop(y), x: drop(x) }, { weights: drop(w) })).fit as number[];
    expect(p.filter((v) => !Number.isNaN(v))).toEqual(ref);
  });

  it("H8: btm drops a contest with a missing player", () => {
    const p1: (string | null)[] = ["A", "A", "B", "C", "A", "B", "C", "D", "D", "B", "A", "C"];
    const p2 = ["B", "C", "C", "D", "D", "D", "A", "B", "C", "A", "D", "B"];
    const w = [1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0];
    p1[0] = null;
    const f = btm({ p1: p1 as string[], p2, w }, { outcome: "w", player1: "p1", player2: "p2" });
    expect(f.coefficients.length).toBe(3);
    expect(f.coefficients[0]).toBeCloseTo(0, 8); // R -6.2e-16
    expect(f.coefficients[1]).toBeCloseTo(-0.2575124, 6); // R
    expect(f.coefficients[2]).toBeCloseTo(-0.78137, 5); // R
    expect(f.dfResidual).toBe(8); // R
    expect(f.warnings).toEqual([]);
  });

  it("H9: polrAnova's model labels collapse runs of whitespace", () => {
    const d = { y: py, x: px, z: px.map((v, i) => Math.cos(i) + v / 3) };
    expect(polrAnova(polr("y ~   x", d), polr("y ~ x  +   z", d)).table.Model).toEqual(["x", "x + z"]);
  });

  it("H10: polr with an offset option of the wrong length is an error", () => {
    const o = po.map((v) => v ?? 0);
    expect(() => polr("y ~ x", { y: py, x: px }, { offset: [...o, 5, 5] })).toThrow(/variable lengths differ \(found for '\(offset\)'\)/);
    expect(() => polr("y ~ x", { y: py, x: px }, { offset: o.slice(0, 10) })).toThrow(/variable lengths differ \(found for '\(offset\)'\)/);
  });

  it("H11: glmnet multinomial with an offset of the wrong length is an error whatever its values", () => {
    expect(() => glmnet(gx, glab, { family: "multinomial", offset: [0] })).toThrow(/invalid offset/);
  });

  it("H12: loglm on a data frame with a negative frequency is an error, as loglin (R's loglm fits it)", () => {
    const Fr = lF.slice(); Fr[0] = -3;
    expect(() => loglm("Fr ~ A + B + C", { Fr, A: lA, B: lB, C: lC })).toThrow("the counts must be non-negative numbers");
  });

  const hx: number[][] = Array.from({ length: 30 }, (_, i) => [Math.sin(i * 1.3), Math.cos(i * 0.7), ((i * 7) % 11) / 11, Math.cos(i * 1.9)]);
  const hy = hx.map((r, i) => r[0]! + 0.5 * r[2]! + 0.3 * Math.sin(i));

  it("H13: glmnet with a penalty factor of Infinity excludes the variable, as R", () => {
    const f = glmnet(hx, hy, { penaltyFactor: [2, Infinity, 1, 0.5] });
    expect(f.lambda.length).toBe(56); // R
    expect(rel(f.lambda[0]!, 0.398079485846)).toBeLessThan(1e-8); // R
    expect(f.beta.every((b) => b[1] === 0)).toBe(true);
    const last = f.beta.at(-1)!;
    [1.018529726405, 0, 0.546842437288, -0.003564075140].forEach((v, j) => expect(last[j]).toBeCloseTo(v, 6)); // R
    expect(f.a0.at(-1)).toBeCloseTo(-0.008870889475, 6); // R
    expect(rel(glmnet(hx, hy, { penaltyFactor: [3, Infinity, Infinity, 1] }).lambda[0]!, 0.3538484319)).toBeLessThan(1e-8); // R
    const lab = hy.map((v) => (v < -0.3 ? "a" : v < 0.4 ? "b" : "c"));
    const m = glmnet(hx, lab, { family: "multinomial", penaltyFactor: [2, Infinity, 1, 0.5], lambda: [0.05, 0.01] });
    // R (to its convergence: the last lambda's coefficients differ from R's by 2e-4 relatively)
    [[2.675963347, 7.2643529697], [0, 0], [0, 0], [0, 0.6834992043]].forEach((row, j) => row.forEach((v, k) => {
      if (v === 0) expect(m.beta.c![j]![k]).toBe(0); else expect(rel(m.beta.c![j]![k]!, v)).toBeLessThan(1e-3);
    }));
    const fid = hx.map((_, i) => (i % 3) + 1);
    const cv = cvGlmnet(hx, hy, { foldid: fid, penaltyFactor: [1, Infinity, 1, 1] });
    expect(rel(cv.lambdaMin, 0.008930122)).toBeLessThan(1e-6); // R
    [0.5553311457, 0.4963776818, 0.4241902674].forEach((v, i) => expect(cv.cvm[i]).toBeCloseTo(v, 7)); // R
    expect(() => glmnet(hx, hy, { penaltyFactor: [Infinity, Infinity, Infinity, Infinity] })).toThrow("All used predictors have zero variance"); // R
  });

  it("H14: glmnet sorts the lambdas given into decreasing order, as R", () => {
    const x3 = gx, y3 = gx.map((r, i) => r[0]! + 0.3 * Math.sin(i));
    const f = glmnet(x3, y3, { lambda: [0.01, 0.1] });
    expect(f.lambda).toEqual([0.1, 0.01]); // R
    expect(f.a0[0]).toBeCloseTo(0.01268259, 7); // R
    expect(f.a0[1]).toBeCloseTo(-0.003081074, 7); // R
    [[0.88038113, 0, 0], [1.007606054, 0.043972543, 0.028110173]].forEach((row, k) => row.forEach((v, j) => expect(f.beta[k]![j]).toBeCloseTo(v, 6))); // R
    const cv = cvGlmnet(hx, hy, { foldid: hx.map((_, i) => (i % 3) + 1), lambda: [0.01, 0.1, 0.05] });
    expect(cv.lambda).toEqual([0.1, 0.05, 0.01]); // R
    [0.06586689413, 0.05037200669, 0.04453203921].forEach((v, i) => expect(rel(cv.cvm[i]!, v)).toBeLessThan(1e-4)); // R
  });
});
