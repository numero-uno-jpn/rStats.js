// The faults of experiments/review3/metaan.md (M1 to M9) and CG3 of coxmeglmnet.md. Expected values: the same model in
// other units, a definition, or a fit without the row.
import { describe, expect, it } from "vitest";
import { aov } from "../src/htest/aov.js";
import { lmCovratio, lmDffits, lmInfluence } from "../src/models/influenceMeasures.js";
import type { AovStrataFit } from "../src/models/aovStrata.js";
import { glm, glmPredict } from "../src/models/glm.js";
import { lm, predict } from "../src/models/lm.js";
import { lmRstudent } from "../src/models/lmInfluence.js";
import { predictRma, regtest, rma } from "../src/models/metaAnalysis.js";
import { predictRmaMv } from "../src/meta/rmaRobust.js";
import { rmaMv } from "../src/meta/rmaMv.js";
import { vcovCL, vcovHC } from "../src/models/sandwich.js";

const near = (a: number, b: number, tolerance: number): void => expect(Math.abs(a / b - 1)).toBeLessThan(tolerance);
const y = [0.17, 0.14, -0.02, 0.23, 0.39, 0.31, 0.12, 0.44];
const v = [0.09, 0.1, 0.2, 0.04, 0.05, 0.08, 0.03, 0.06];
const x = [3, 1, 4, 1.5, 5, 9, 2, 6];
const q = [1, 0, 2, 1, 0, 3, 1, 2];

/** The log-likelihood (ML) of tau2 in the model with an intercept alone */
function logLik(yi: readonly number[], vi: readonly number[], tau2: number): number {
  const w = vi.map((z) => 1 / (z + tau2));
  const b = w.reduce((s, z, i) => s + z * yi[i]!, 0) / w.reduce((s, z) => s + z, 0);
  return -0.5 * w.reduce((s, z, i) => s + z * (yi[i]! - b) ** 2 - Math.log(z), 0);
}

describe("rma", () => {
  it("M1: moderators in large units, and a year with its square", () => {
    const yi = [0.17, 0.14, -0.02, 0.23, -0.39];
    const vi = [0.09, 0.1, 0.2, 0.04, 0.05];
    const population = [1.2e6, 3.4e6, 5e5, 8.1e6, 6.7e7];
    for (const options of [{}, { method: "EE" as const }, { method: "GENQ" as const, weights: [1, 2, 1, 3, 2] }]) {
      const big = rma(yi, vi, { ...options, mods: population });
      const small = rma(yi, vi, { ...options, mods: population.map((z) => z / 1e6) });
      near(big.QM, small.QM, 1e-9);
      near(big.beta.rows[1]![0]! * 1e6, small.beta.rows[1]![0]!, 1e-9);
      near(big.beta.rows[0]![0]!, small.beta.rows[0]![0]!, 1e-9);
    }
    const year = [1990, 1994, 1997, 2001, 2004, 2008, 2013, 2019];
    const raw = rma(y, v, { mods: year.map((t) => [t, t * t]) });
    const centred = rma(y, v, { mods: year.map((t) => [t - 2000, (t - 2000) ** 2]) });
    near(raw.QM, centred.QM, 1e-8);
    near(raw.beta.rows[2]![0]!, centred.beta.rows[2]![0]!, 1e-8);
  });

  it("M2: the larger of two maxima of the likelihood", () => {
    const yi = [0.17023794760393351, 0.14434270274355193, -0.023182466300334503, 0.23223790260190771, -0.38653267654698487];
    const vi = [0.09072543651313722, 0.10117420469101349, 0.20761804550948662, 0.0375056460907155, 0.0008851935443619762];
    const fit = rma(yi, vi, { method: "ML" });
    near(fit.tau2, 0.0593373, 1e-5);
    let top = -Infinity;
    for (let t = 1e-6; t < 10; t *= 1.01) top = Math.max(top, logLik(yi, vi, t));
    expect(logLik(yi, vi, fit.tau2)).toBeGreaterThan(top - 1e-9);
    // a start given by the user is a start: the maximum near it, as in metafor
    expect(rma(yi, vi, { method: "ML", control: { tau2Init: 0 } }).tau2).toBe(0);
  });

  it("M3: newmods with a value for a moderator that was dropped is read in the order of the columns given", () => {
    const fit = rma(y, v, { mods: x.map((z) => [z, 2 * z]) });
    const alone = rma(y, v, { mods: x });
    const at5 = predictRma(alone, { newmods: [5] }).pred as number;
    near(predictRma(fit, { newmods: [[5, 10]] }).pred as number, at5, 1e-12);
    near(predictRma(fit, { newmods: [[5]] }).pred as number, at5, 1e-12);
    // (a row of two values is one of the two columns given: 5 is not the double of 1)
    expect(() => predictRma(fit, { newmods: [[1, 5]] })).toThrow("redundancy");
    const three = rma(y, v, { mods: x.map((z, i) => [z, 2 * z, q[i]!]) }), two = rma(y, v, { mods: x.map((z, i) => [z, q[i]!]) });
    for (const newmods of [[[5, 10, 3]], [5, 10, 3], [[5, 3]]]) near(predictRma(three, { newmods }).pred as number, predictRma(two, { newmods: [[5, 3]] }).pred as number, 1e-12);
    // a contrast of the coefficients of a fit that dropped nothing is as before
    near(predictRma(alone, { newmods: [[0, 1]] }).pred as number, alone.beta.rows[1]![0]!, 1e-12);
    const mv = rmaMv(y, v, { mods: x.map((z) => [z, 2 * z]), random: "~ 1 | id", data: { id: x } });
    near(predictRmaMv(mv, { newmods: [[5, 10]] }).pred[0]!, at5, 1e-6);
  });

  it("M6: an own column of 1 is the intercept wherever it stands (R: 04-order-names.txt)", () => {
    for (const method of ["EE", "REML"] as const) {
      const first = rma(y, v, { mods: x.map((z, i) => [1, z, q[i]!]), intercept: false, method });
      const second = rma(y, v, { mods: x.map((z, i) => [z, 1, q[i]!]), intercept: false, method });
      expect([second.QM, second.QMp, second.m, second.R2]).toEqual([first.QM, first.QMp, first.m, first.R2]);
      expect(second.beta.rows).toEqual(first.beta.rows);
      expect(predictRma(second, { newmods: [[5, 3]] }).pred).toBe(predictRma(first, { newmods: [[5, 3]] }).pred);
    }
    // R's data and values
    const r = rma([0.2, 0.5, 0.4, 0.9, 1.1, 1], [0.1, 0.2, 0.1, 0.3, 0.1, 0.2], { mods: { columns: [[1, 2, 3, 4, 5, 6], [1, 1, 1, 1, 1, 1], [1, 0, 2, 1, 0, 3]], colNames: ["x", "one", "q"] }, intercept: false, method: "EE" });
    expect(r.beta.rowNames).toEqual(["intrcpt", "x", "q"]);
    [0.08837772, 0.20653753, -0.12276029].forEach((b, i) => near(r.beta.rows[i]![0]!, b, 1e-6));
    near(r.QM, 5.499529708, 1e-9);
    near(r.R2!, 97.066039617, 1e-9);
  });

  it("M8: equal estimates leave residuals in a regression through the origin", () => {
    const fit = rma([0.5, 0.5, 0.5, 0.5], [0.1, 0.1, 0.1, 0.1], { method: "EE", intercept: false, mods: [1, 2, 3, 4] });
    near(fit.QE, 10 * (1 / 9 + 1 / 36 + 1 / 36), 1e-12);
    expect(rma([0.5, 0.5, 0.5, 0.5], [0.01, 0.01, 0.01, 0.01], { method: "DL", intercept: false, mods: [1, 2, 3, 4] }).tau2).toBeGreaterThan(0.04);
    // where the constant is in the model, exactly 0
    expect(rma([0.1, 0.1, 0.1, 0.1], [0.1, 0.2, 0.3, 0.1], { mods: [1, 2, 3, 5] }).QE).toBe(0);
    expect(rma([0.1, 0.1, 0.1, 0.1], [0.1, 0.2, 0.3, 0.1], { mods: "~ 0 + g", data: { g: ["a", "a", "b", "b"] } }).QE).toBe(0);
  });

  it("M7: regtest by lm with a moderator far from 0", () => {
    const at = (h: number): number => regtest(rma(y, v, { mods: q.map((z) => z + h) }), { model: "lm" }).zval;
    for (const h of [1e4, 1e6, 2e7, 1e8]) near(at(h), at(0), 1e-6);
  });
});

describe("linear models", () => {
  const n = 40;
  const u = (i: number, k: number): number => ((i * (k * 14 + 11) + k * 5) % 47) / 23 - 1;
  const a = Array.from({ length: n }, (_, i) => u(i, 1));
  const c = Array.from({ length: n }, (_, i) => u(i, 2));
  const z = a.map((t, i) => 1 + 0.5 * t + 0.3 * c[i]! + (1 + t * t) * u(i, 6));
  const cluster = a.map((_, i) => i % 8);

  it("M4: whether a prediction is estimable does not depend on the unit of another predictor", () => {
    for (const unit of [1, 1e7, 1e8, 1e9, 1e-9]) {
      const d = { a, b: a.map((t) => 2 * t), q: c.map((t) => (t + 3) * unit), y: z };
      const fit = lm("y ~ a + b + q", d);
      const bad = predict(fit, { a: [1], b: [5], q: [3 * unit] });
      const good = predict(fit, { a: [1], b: [2], q: [3 * unit] });
      expect(bad.nonEstimable).toEqual([0]);
      expect(good.nonEstimable ?? []).toEqual([]);
      const event = glm("w ~ a + b + q", { ...d, w: z.map((t) => (t > 1 ? 1 : 0)) }, { family: "binomial" });
      expect(glmPredict(event, { newdata: { a: [1], b: [5], q: [3 * unit] } }).nonEstimable).toEqual([0]);
    }
  });

  it("M5: robust standard errors of a slope do not depend on the origin of the covariate", () => {
    const event = z.map((t) => (t > 1 ? 1 : 0));
    for (const make of [(t: number[]) => lm(t.map((s, i) => [s, c[i]!]), z), (t: number[]) => glm(t.map((s, i) => [s, c[i]!]), event, { family: "binomial" })]) {
      const at = (h: number): number[] => {
        const fit = make(a.map((t) => t + h));
        return [
          vcovHC(fit, { type: "HC0" }).vcov[1]![1]!,
          vcovHC(fit).vcov[2]![2]!,
          vcovHC(fit, { omega: a.map((_, i) => 1 + (i % 3)) }).vcov[1]![1]!,
          ...(["HC1", "HC2", "HC3"] as const).map((type) => vcovCL(fit, { cluster, type }).vcov[1]![1]!),
          vcovCL(fit, { cluster: [cluster, a.map((_, i) => i % 5)] }).vcov[1]![1]!,
        ];
      };
      const base = at(0);
      for (const h of [2000, 1e5, 1e6]) at(h).forEach((s, i) => near(s, base[i]!, 1e-8));
    }
  });

  it("M9: the one wrong value of an exact line has an infinite studentized residual", () => {
    for (let m = 4; m < 30; m++) {
      for (let j = 0; j < m; j++) {
        const s = Array.from({ length: m }, (_, i) => i + 1);
        const fit = lm(s, s.map((t, i) => 0.1 * t + 0.3 + (i === j ? 5 : 0)));
        expect(lmRstudent(fit)[j]).toBe(Infinity);
        expect(lmInfluence(fit).sigma[j]).toBe(0);
        expect(lmDffits(fit)[j]).toBe(Infinity);
        expect(lmCovratio(fit)[j]).toBe(0);
      }
    }
    // a small but real scatter of the others is kept: sigma without the row
    const s = Array.from({ length: 20 }, (_, i) => i + 1);
    const r = s.map((t, i) => 0.1 * t + 1e-5 * u(i, 3) + (i === 7 ? 5 : 0));
    near(lmInfluence(lm(s, r)).sigma[7]!, lm(s.filter((_, i) => i !== 7), r.filter((_, i) => i !== 7)).sigma, 1e-3);
  });

  it("CG3: the strata of a covariate do not depend on its origin (seconds since 1970)", () => {
    const id: string[] = [];
    const g: string[] = [];
    const t: number[] = [];
    const w: number[] = [];
    for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) {
      id.push(`s${i}`);
      g.push(k % 2 ? "p" : "q");
      t.push(i * 3600 + k * 10 + ((i * 3 + k * 2) % 5));
      w.push(10 + 0.2 * i + 0.05 * k * 10 + u(i * 6 + k, 4));
    }
    const at = (h: number) => aov("w ~ g + t + Error(id)", { w, g, id, t: t.map((s) => s + h) }) as AovStrataFit;
    const base = at(0).strata;
    expect(base.at(-1)!.rowNames).toEqual(["g", "t", "Residuals"]);
    for (const h of [1e8, 1.7e9]) {
      const moved = at(h).strata;
      expect(moved.map((s) => s.rowNames)).toEqual(base.map((s) => s.rowNames));
      moved.at(-1)!.table[1]!.forEach((s, i) => near(s!, base.at(-1)!.table[1]![i]!, 1e-6));
    }
  });
});
