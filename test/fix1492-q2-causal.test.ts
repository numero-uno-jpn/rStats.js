// 1.49.2, round 2 causalpower C1 and C5: a mediator, treatment or predictor written as a call of several columns.
// Expected: the same model with the column that the call makes computed beforehand.
import { describe, expect, it } from "vitest";
import { lm, setSeed, type DataFrame } from "../src/index.js";
import { johnsonNeyman, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest } from "../src/entries/causal.js";

const k = Array.from({ length: 40 }, (_, i) => i);
const trt = k.map((i) => i % 2), h = k.map((i) => 1.5 + ((i * 7) % 10) / 25), w0 = k.map((i) => 60 + ((i * 13) % 17));
const w = w0.map((v, i) => v - 3 * trt[i]! + ((i * 11) % 7) / 3), z = k.map((i) => (i * 3) % 11);
const Y = k.map((i) => (0.5 * w[i]!) / h[i]! ** 2 + trt[i]! + ((i * 5) % 9) / 4);
const data = {
  trt, h, w0, w, z, Y, g: k.map((i) => "ab"[(i % 4) >> 1]!),
  bmi: w.map((v, i) => v / h[i]! ** 2), bmi0: w0.map((v, i) => v / h[i]! ** 2), ch: w.map((v, i) => v - w0[i]!),
  u: w.map((v, i) => v - z[i]!), lbmi: w.map((v, i) => Math.log(v / h[i]! ** 2)),
} as never as DataFrame;
const t = { treat: "trt" };
const near = (a: number, b: number): void => expect(Math.abs(a - b)).toBeLessThan(1e-9 * Math.max(1, Math.abs(b)));

describe("a mediator that is a call of several columns", () => {
  // [the covariates, the mediator as a call, as a column]
  const PASS: readonly (readonly [string, string, string])[] = [
    ["I(w0/h^2)", "I(w/h^2)", "bmi"],
    ["I(w0/h^2) * g", "I(w/h^2)", "bmi"],
    ["w + I(w0/h^2)", "I(w/h^2)", "bmi"],
    ["log(w0) * g", "I(w - w0)", "ch"],
    ["w0 * g", "I(w - w0)", "ch"],
    ["h + w0:h", "I(w/h^2)", "bmi"],
  ];
  it.each(PASS)("%s beside %s is a covariate", (cov, call, column) => {
    const run = (m: string, f: typeof sobelTest): number => {
      const r = f(lm(`${m} ~ trt + ${cov}`, data), lm(`Y ~ trt + ${m} + ${cov}`, data), { ...t, mediator: m });
      return r.ab;
    };
    near(run(call, sobelTest), run(column, sobelTest));
    const direct = (m: string): number => {
      setSeed(1);
      return mediationMonteCarlo(lm(`${m} ~ trt + ${cov}`, data), lm(`Y ~ trt + ${m} + ${cov}`, data), { ...t, mediator: m, nmc: 50 }).indirect.estimate;
    };
    near(direct(call), direct(column));
  });
  // [the outcome model's other terms, the mediator]
  const FAIL: readonly (readonly [string, string])[] = [
    ["trt:I(w/h^2)", "I(w/h^2)"],
    ["trt:log(I(w/h^2))", "I(w/h^2)"],
    ["I(w/h^2):g", "I(w/h^2)"],
    ["trt:log(bmi)", "log(bmi)"],
    ["trt:scale(bmi)", "scale(bmi)"],
    ["trt:poly(bmi, 2)", "bmi"],
    ["trt:I(bmi * 2)", "I(bmi * 2)"],
  ];
  it.each(FAIL)("%s beside %s is a term of the mediator", (term, m) => {
    expect(() => sobelTest(lm(`${m} ~ trt`, data), lm(`Y ~ trt + ${m} + ${term}`, data), { ...t, mediator: m })).toThrow("use mediate");
  });
  // (other terms, also those that read the same variables, are held: 1.49.2, round 6)
  it.each([["I(w/h):g", "I(w/h^2)", "bmi"], ["w0 + trt:w", "I(w - w0)", "ch"], ["bmi:g", "log(bmi)", "lbmi"]])("%s beside %s is a covariate", (term, call, column) => {
    const run = (m: string): number => sobelTest(lm(`${m} ~ trt`, data), lm(`Y ~ trt + ${m} + ${term}`, data), { ...t, mediator: m }).ab;
    near(run(call), run(column));
  });
  it("moderatedMediation takes a covariate that shares a column", () => {
    const run = (m: string): number => {
      setSeed(1);
      return moderatedMediation(lm(`${m} ~ trt * z + I(w0/h^2)`, data), lm(`Y ~ trt * z + ${m} * z + I(w0/h^2)`, data), data,
        { ...t, mediator: m, moderator: "z", nmc: 20 }).index.estimate;
    };
    near(run("I(w/h^2)"), run("bmi"));
    expect(() => moderatedMediation(lm("I(w/h^2) ~ trt * z", data), lm("Y ~ trt * z + I(w/h^2) * z + I(w/h^2):g", data), data,
      { ...t, mediator: "I(w/h^2)", moderator: "z", nmc: 20 })).toThrow("does not take the term");
  });
});

describe("a predictor that is a call of several columns", () => {
  const o = { modx: "z", modxValues: [1, 4] };
  // [the model with the call, with the column, the predictor as a call, as a column]
  const PASS: readonly (readonly [string, string, string, string])[] = [
    ["Y ~ I(w - z) * z", "Y ~ u * z", "I(w - z)", "u"],
    ["Y ~ I(w/h^2) * z + I(w0/h^2)", "Y ~ bmi * z + bmi0", "I(w/h^2)", "bmi"],
    ["Y ~ I(w/h^2) * z + h", "Y ~ bmi * z + h", "I(w/h^2)", "bmi"],
  ];
  it.each(PASS)("%s has the slopes of %s", (f, g, pred, column) => {
    const [a, b] = [simSlopes(lm(f, data), data, { pred, ...o }), simSlopes(lm(g, data), data, { pred: column, ...o })];
    a.estimate.forEach((v, i) => near(v, b.estimate[i]!));
    a.se.forEach((v, i) => near(v, b.se[i]!));
    johnsonNeyman(lm(f, data), data, { pred, modx: "z" }).bounds.forEach((v, i) => near(v, b.jn!.bounds[i]!));
  });
  it("beside terms that read the same variables: the slopes of the column", () => {
    for (const [f, pred, column] of [["w + h", "I(w/h^2)", "bmi"], ["bmi", "log(bmi)", "lbmi"]] as const) {
      const [a, b] = [pred, column].map((p) => simSlopes(lm(`Y ~ ${p} * z + ${f}`, data), data, { pred: p, ...o }).estimate);
      a!.forEach((v, i) => near(v, b![i]!));
    }
  });
});
