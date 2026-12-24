// 1.49.2, review 4 causalmulti C1 to C4: a call or a level of a factor as the predictor of simSlopes and
// johnsonNeyman, and as the treatment or mediator of the Sobel test and the Monte Carlo interval. Expected: the same
// model with the column of the data that the call or the factor makes.
import { describe, expect, it } from "vitest";
import { glm, lm, setSeed, type DataFrame } from "../src/index.js";
import { johnsonNeyman, mediate, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest } from "../src/entries/causal.js";

let seed = 7;
const uniform = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
const normal = (): number => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
const X = Array.from({ length: 60 }, (_, i) => i % 2);
const M = X.map((x) => 3 + x + 0.5 * normal()), W = X.map(() => 5 + normal()), C = X.map(() => normal());
const Y = X.map((x, i) => 1 + 0.5 * x + 0.8 * Math.log(M[i]!) + 1.2 * x * Math.log(M[i]!) + 0.2 * W[i]! * M[i]! + 0.2 * normal());
const B = X.map((x) => (uniform() < 0.3 + 0.4 * x ? 1 : 0));
const mean = (v: readonly number[]): number => v.reduce((s, x) => s + x, 0) / v.length;
const sd = (v: readonly number[]): number => Math.sqrt(v.reduce((s, x) => s + (x - mean(v)) ** 2, 0) / (v.length - 1));
const data: DataFrame = {
  X, M, W, C, Y, B, X5: X.map((x) => x - 5), lM: M.map(Math.log), sM: M.map((v) => (v - mean(M)) / sd(M)), M2: M.map((v) => v * 2),
  Tr: X.map((x) => (x ? "treated" : "control")), Xb: X.map((x) => x === 1), T3: X.map((_, i) => ["a", "b", "c"][i % 3]!),
  T3b: X.map((_, i) => (i % 3 === 1 ? 1 : 0)), T3c: X.map((_, i) => (i % 3 === 2 ? 1 : 0)), bigB: B.map((v) => 5 * v), B12: B.map((v) => v + 1),
} as never;
const same = (a: readonly number[], b: readonly number[]): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThan(1e-9 * Math.max(1, Math.abs(b[i]!))));
};

describe("simSlopes and johnsonNeyman with the name of a coefficient (C1, C2)", () => {
  const o = { modx: "W", modxValues: [4, 5, 6] };
  const both = (f: string, pred: string, g: string, column: string): void => {
    for (const robust of [false, "HC3"] as const) {
      const [a, b] = [simSlopes(lm(f, data), data, { pred, robust, ...o }), simSlopes(lm(g, data), data, { pred: column, robust, ...o })];
      same(a.estimate, b.estimate);
      same(a.se, b.se);
    }
    const [a, b] = [johnsonNeyman(lm(f, data), data, { pred, modx: "W" }), johnsonNeyman(lm(g, data), data, { pred: column, modx: "W" })];
    same(a.bounds, b.bounds);
    expect(a.inside).toBe(b.inside);
  };
  it("a factor, a boolean and factor()", () => {
    both("Y ~ Tr * W", "Trtreated", "Y ~ X * W", "X");
    both("Y ~ Xb * W + C", "XbTRUE", "Y ~ X * W + C", "X");
    both("Y ~ factor(X) * W + factor(X) * C", "factor(X)1", "Y ~ X * W + X * C", "X");
    both("Y ~ T3 * W + C", "T3c", "Y ~ T3b * W + T3c * W + C", "T3c");
  });
  it("a call", () => {
    both("Y ~ log(M) * W", "log(M)", "Y ~ lM * W", "lM");
    both("Y ~ I(X - 5) * W", "I(X - 5)", "Y ~ X5 * W", "X5");
    both("Y ~ scale(M) * W + X:scale(M)", "scale(M)", "Y ~ sM * W + X:sM", "sM");
    const curved = (m: string): number[] => simSlopes(lm(`Y ~ ${m} * W + ${m}:I(W^2)`, data), data, { pred: m, johnsonNeyman: false, ...o }).estimate;
    same(curved("log(M)"), curved("lM"));
  });
  it("a glm", () => {
    const f = (rhs: string): ReturnType<typeof glm> => glm(`B ~ ${rhs}`, data, { family: "binomial" });
    same(simSlopes(f("Tr * W") as never, data, { pred: "Trtreated", ...o }).estimate, simSlopes(f("X * W") as never, data, { pred: "X", ...o }).estimate);
  });
  it("where the column cannot change alone, or is no difference of levels: an error", () => {
    const run = (f: string, pred: string): unknown => simSlopes(lm(f, data), data, { pred, ...o });
    // (an expression is a column of the data: M beside it is held)
    expect(run("Y ~ log(M) * W + M", "log(M)")).toBeDefined();
    expect(() => run("Y ~ poly(M, 2) * W", "poly(M, 2)1")).toThrow("no single slope");
    expect(() => run("Y ~ Tr * W - 1", "Trtreated")).toThrow("a column for every level");
    expect(() => run("Y ~ factor(X) * W + factor(X):C", "factor(X)1")).toThrow("a column for every level");
    expect(() => run("Y ~ log(M) * W + offset(log(M))", "log(M)")).toThrow("offset");
    expect(() => run("Y ~ Tr * W", "Tr")).toThrow("no coefficients 'Tr' and 'Tr:W'");
  });
});

describe("the interactions of sobelTest and mediationMonteCarlo (C3)", () => {
  const a = lm("M ~ X", data);
  const call = (f: typeof sobelTest | typeof mediationMonteCarlo, m: string, y: string, mediator: string, treat = "X") => (): unknown =>
    f(m === "M ~ X" ? a : lm(m, data), lm(y, data), { treat, mediator });
  it("are found however the mediator and the treatment are written", () => {
    for (const f of [sobelTest, mediationMonteCarlo]) {
      for (const [m, y, mediator] of [
        ["log(M) ~ X", "Y ~ X * log(M)", "log(M)"], ["scale(M) ~ X", "Y ~ X * scale(M)", "scale(M)"], ["I(M * 2) ~ X", "Y ~ X * I(M * 2)", "I(M * 2)"],
        ["M ~ X", "Y ~ X + M + X:log(M)", "M"], ["M ~ X", "Y ~ X + M + X:poly(M, 2)", "M"], ["M ~ X", "Y ~ X + M + factor(X):scale(M)", "M"],
        ["M ~ X", "Y ~ X + M + I(X * log(M))", "M"], ["log(M) ~ X", "Y ~ X + log(M) + I(X * log(M))", "log(M)"],
      ] as const) expect(call(f, m, y, mediator), y).toThrow("interaction");
      for (const [m, y, mediator, treat] of [
        ["log(M) ~ X", "Y ~ X + log(M) * C", "log(M)", "X"], ["log(M) ~ X", "Y ~ X + log(M) + I(log(M) * C)", "log(M)", "X"], ["M ~ scale(X) * C", "Y ~ scale(X) + M", "M", "scale(X)"],
      ] as const) expect(call(f, m, y, mediator, treat), `${m}; ${y}`).toThrow("use mediate");
      expect(call(f, "scale(M) ~ scale(X)", "Y ~ scale(X) * scale(M)", "scale(M)", "scale(X)")).toThrow("interaction");
      // a curved second term of the mediator: no single effect (1.49.2)
      for (const [m, y, mediator] of [["M ~ X", "Y ~ X + M + I(M^2)", "M"]] as const) expect(call(f, m, y, mediator), y).toThrow("use mediate");
      // no interaction: a covariate that the mediator's call reads too
      for (const [m, y, mediator] of [
        ["log(M) ~ X", "Y ~ X + log(M) + C", "log(M)"], ["I(M - C) ~ X + C", "Y ~ X * C + I(M - C)", "I(M - C)"],
        ["log(M) ~ X", "Y ~ X + log(M) + M", "log(M)"], // (log(M) is a column of the data, M another variable, held)
      ] as const) if (f === sobelTest || !y.includes("X * C")) expect(call(f, m, y, mediator), y).not.toThrow();
    }
  });
  it("the values without an interaction are those of the column", () => {
    const [p, q] = [["log(M)", "log(M)"], ["lM", "lM"]].map(([m, name]) => sobelTest(lm(`${m} ~ X`, data), lm(`Y ~ X + ${m}`, data), { treat: "X", mediator: name! }));
    expect(p!.ab).toBeCloseTo(q!.ab, 12);
    expect(p!.p).toBeCloseTo(q!.p, 12);
    // the effect at X = 1 differs from the one at 0: what the product of two coefficients would hide
    setSeed(1);
    const m = mediate(lm("lM ~ X", data), lm("Y ~ X * lM", data), data, { treat: "X", mediator: "lM", sims: 500 });
    expect(m.d1.estimate / m.d0.estimate).toBeGreaterThan(1.5);
  });
  it("moderatedMediation: a term of the mediator besides log(M)", () => {
    const run = (y: string) => (): unknown => moderatedMediation(lm("log(M) ~ X * W", data), lm(y, data), data, { treat: "X", mediator: "log(M)", moderator: "W", nmc: 50 });
    expect(run("Y ~ X * W + log(M) * W")).not.toThrow();
    expect(run("Y ~ X * W + log(M) * W + log(M):C")).toThrow("does not take the term");
  });
});

describe("sobelTest with a level of factor(M) as the mediator (C4)", () => {
  const run = (m: string, y: string, mediator: string): number => sobelTest(glm(m, data, { family: "binomial" }), lm(y, data), { treat: "X", mediator }).ab;
  it("is the call with M", () => {
    expect(run("B ~ X", "Y ~ X + factor(B)", "factor(B)1")).toBeCloseTo(run("B ~ X", "Y ~ X + B", "B"), 12);
    expect(sobelTest(lm("B12 ~ X", data), lm("Y ~ X + factor(B12)", data), { treat: "X", mediator: "factor(B12)2" }).ab)
      .toBeCloseTo(sobelTest(lm("B12 ~ X", data), lm("Y ~ X + B12", data), { treat: "X", mediator: "B12" }).ab, 12);
  });
  it("is an error where a step between the levels is no step of 1 in M", () => {
    expect(() => sobelTest(lm("bigB ~ X", data), lm("Y ~ X + factor(bigB)", data), { treat: "X", mediator: "factor(bigB)5" })).toThrow("response must be");
    expect(() => run("B ~ X", "Y ~ X + factor(C > 0)", "factor(C > 0)TRUE")).toThrow("response must be");
  });
});
