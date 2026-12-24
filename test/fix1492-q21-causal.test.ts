// 1.49.2, round 6 F1 to F7: a mediator, treatment or predictor written as an expression is a column of the data with its
// numbers. Expected: the same models with that column, computed beforehand by modelMatrix; for the same covariates in
// both least-squares models, the coefficient of the treatment without the mediator
import { describe, expect, it } from "vitest";
import { glm, lm, modelMatrix, predict, setSeed, type DataFrame } from "../src/index.js";
import { johnsonNeyman, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest } from "../src/entries/causal.js";

let s = 29;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 60, rows = Array.from({ length: n }, (_, i) => i);
const col = (f: (i: number) => number): number[] => rows.map(f);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(u() * a.length)]!;
const some = (a: readonly string[], most: number): string[] => [...new Set(Array.from({ length: Math.floor((most + 1) * u()) }, () => pick(a)))];

const EXPRESSIONS = [
  "I(M - pre)", "I(pre - M)", "I(M + pre)", "I(pre + M)", "I(C + M)", "I(M - X)", "I(M - W)", "I(M/P)", "I(P/M)", "I(M * P)", "I(P * M)",
  "I(M * W)", "I(M * X)", "I(M/P^2)", "I((M + pre)/2)", "I((M - pre)/pre)", "I(100 * (M - pre)/pre)", "I(M - pre - C)", "I(M - 0.5 * pre)",
  "I(-M)", "I(2 * M)", "I(M - 3)", "I(M^2)", "I(1/M)", "log(M)", "log2(M)", "sqrt(M)", "exp(M)", "log(M/P)", "log(P/M)", "log(M * P)",
  "log(M + 1)", "log(M, base = 10)", "scale(M)", "scale(M, scale = FALSE)", "scale(log(M))", "scale(I(M - pre))", "I(log(pre) - log(M))",
  "I(log(M/P))", "abs(M - pre)", "I(scale(M) + scale(pre))", "poly(M, 1)", "I(M - log(Z))", "I(sqrt(M * P))",
];
const TREATMENTS = ["X", "X", "X", "pre", "log(Z)", "I(Z - pre)", "scale(Z)"];
const OTHERS = [
  "pre", "C", "M", "G", "log(P)", "sqrt(P)", "log(pre)", "log(M)", "I(M^2)", "I(M^3)", "I(C - M)", "I(M + C)", "I(C - X)", "I(X + C)", "pre * C", "G * M",
  "pre * G", "C:M", "X:pre", "I(1/W)", "log(W)", "factor(K)", "I(Z - C)", "Z", "factor(K):C", "log(pre + C)", "offset(C)", "offset(0.2 * M)",
];
const OF_IT = ["@:C", "@:G", "I(@ * C)", "I(C - @)", "I(@^2)", "log(@ + 90)", "offset(0.3 * @)", "offset(@)", "@:X", "I(@ * W)", "I(C * (@))", "scale(@)", "offset(@ * C)", "factor(K):@"];

const sample = (): DataFrame => {
  const d: Record<string, unknown[]> = {
    X: col((i) => i % 2), pre: col(() => 2 + 2 * u()), C: col(() => 3 + 2 * u()), W: col(() => 1 + 2 * u()), P: col(() => 0.5 + u()),
    Z: col(() => 1 + 3 * u()), G: rows.map(() => pick(["a", "b", "c"])), K: col(() => pick([1, 2, 3])),
  };
  const at = (k: string, i: number): number => d[k]![i] as number;
  d.M = col((i) => 1 + 0.5 * at("X", i) + 0.4 * at("pre", i) + 0.2 * at("C", i) + u());
  d.Y = col((i) => at("X", i) + 0.7 * at("M", i) - 0.3 * at("pre", i) + 0.2 * at("M", i) * at("W", i) + 0.3 * at("C", i) + Math.log(at("P", i)) + u());
  d.B = col((i) => (at("Y", i) + 2 * u() > 6 ? 1 : 0));
  if (u() < 0.2) d.C![7] = NaN;
  return d as unknown as DataFrame;
};
/** A column of the data with the numbers of an expression */
const numbersOf = (e: string, d: DataFrame): number[] => {
  const { x, rows: kept } = modelMatrix(`~ ${e}`, d), out = col(() => NaN);
  kept.forEach((r, i) => { out[r] = x[i]![1]!; });
  return out;
};
/** The numbers of a result, or the message of its error */
const run = (f: () => unknown): string => {
  setSeed(5);
  try {
    return JSON.stringify(f(), (key, v: unknown) => (key === "dataUsage" ? undefined : typeof v === "number" && !Number.isFinite(v) ? String(v) : v));
  } catch (e) {
    return `error: ${(e as Error).message}`;
  }
};

describe("an expression has the results of a column with its numbers", () => {
  const answered: Record<string, number> = {}, refused: Record<string, number> = {};
  for (const e of EXPRESSIONS) {
    it(e, () => {
      for (let k = 0; k < 12; k++) {
        const treat = pick(TREATMENTS), d = sample(), D = numbersOf(e, d), T = numbersOf(treat, d);
        const data = { ...d, D, T } as DataFrame;
        const own = u() < 0.4 ? some(OF_IT, 1) : [], cm = some(OTHERS, 3).filter((v) => v !== e), cy = u() < 0.4 ? cm : some(OTHERS, 3);
        const isPlain = !treat.includes("(");
        const both = (f: (m: string, t: string) => unknown, name: string): void => {
          const [a, b] = [run(() => f(e, treat)), run(() => f("D", isPlain ? treat : "T"))];
          (a.startsWith("error") ? refused : answered)[name] = ((a.startsWith("error") ? refused : answered)[name] ?? 0) + 1;
          const text = a.startsWith("error") ? [a, b].map((v) => v.replaceAll(e, "D").replaceAll(isPlain ? "T" : treat, "T")) : [a, b];
          expect(text[0], `${name}: ${e}, ${treat} | ${cm.join(" + ")} | ${[...cy, ...own].join(" + ")}`).toBe(text[1]);
        };
        const put = (terms: readonly string[], m: string): string => terms.map((v) => v.replaceAll("@", m)).join(" + ");
        const out = u() < 0.2 ? (f: string) => glm(f.replace("Y ~", "B ~"), data, { family: "binomial" }) : u() < 0.2 ? (f: string) => lm(f, data, { weights: "P" }) : (f: string) => lm(f, data);
        const linear = (f: string) => lm(f, data);
        both((m, t) => sobelTest(linear(`${m} ~ ${put([t, ...cm], m)}`), out(`Y ~ ${put([t, m, ...cy, ...own], m)}`), { treat: t, mediator: m }), "sobelTest");
        both((m, t) => mediationMonteCarlo(linear(`${m} ~ ${put([t, ...cm], m)}`), out(`Y ~ ${put([m, t, ...cy, ...own], m)}`), { treat: t, mediator: m, nmc: 5 }), "mediationMonteCarlo");
        if (isPlain) both((m, t) => moderatedMediation(linear(`${m} ~ ${put([`${t} * W`, ...cm], m)}`), linear(`Y ~ ${put([`${t} * W`, `${m} * W`, ...cy, ...own], m)}`), data, { treat: t, mediator: m, moderator: "W", nmc: 5, method: "monteCarlo" }), "moderatedMediation");
        const slopes = (m: string) => out(`Y ~ ${put(u0 ? [`${m} * W`, ...cy, ...own] : [...cy, ...own, `${m} * W`], m)}`), u0 = u() < 0.5;
        both((m) => simSlopes(slopes(m), data, { pred: m, modx: "W", johnsonNeyman: false }), "simSlopes");
        both((m) => johnsonNeyman(slopes(m), data, { pred: m, modx: "W", robust: u0 ? "HC3" : false }), "johnsonNeyman");
      }
    });
  }
  it("many of the models have an answer, and many none", () => {
    for (const name of ["sobelTest", "mediationMonteCarlo", "moderatedMediation", "simSlopes", "johnsonNeyman"]) {
      expect(answered[name] ?? 0, name).toBeGreaterThan(80);
      expect(refused[name] ?? 0, name).toBeGreaterThan(20);
    }
  });
});

describe("a b + c is the coefficient of the treatment without the mediator", () => {
  const COVARIATES = ["pre", "C", "M:G", "log(P)", "I(M^2)", "pre:G", "I(C - X)", "sqrt(P)", "I(C - M)", "log(pre)", "factor(K)", "W"];
  it("for the same covariates in both models", () => {
    let models = 0;
    for (const e of [...EXPRESSIONS, "M"]) for (let k = 0; k < 6; k++) {
      const data = sample(), rest = some(COVARIATES, 3).filter((v) => v !== e && (e !== "M" || !v.includes("M"))).map((v) => ` + ${v}`).join("");
      const o = { treat: "X", mediator: e, nmc: 5 };
      const r = mediationMonteCarlo(lm(`${e} ~ X${rest}`, data), lm(`Y ~ X + ${e}${rest}`, data), o);
      // (on the rows of the models with the mediator; the total through I(C - X) too: the change of the prediction for one unit of X)
      const f = lm(`Y ~ X${rest}`, { ...data, Y: numbersOf(e, data).map((v, i) => (Number.isNaN(v) ? NaN : (data.Y as number[])[i]!)) } as DataFrame), [p, q] = [0, 1].map((h) => (predict(f, { ...data, X: (data.X as number[]).map((v) => v + h) } as DataFrame) as { fit: number[] }).fit);
      const total = q![0]! - p![0]!;
      expect(Math.abs(r.total.estimate - total), `${e}${rest}`).toBeLessThan(1e-7 * Math.max(1, Math.abs(total)));
      models++;
    }
    expect(models).toBeGreaterThan(250);
  });
});

describe("a variable read as a factor beside a column of the data (F3)", () => {
  const d = sample();
  const o = { treat: "X", mediator: "M" };
  it("factor(X) as the treatment and factor(K) as a covariate have the values of the columns", () => {
    const strings = { ...d, KS: (d.K as number[]).map(String) } as DataFrame;
    const value = (t: string, name: string, k: string): number[] => {
      const r = mediationMonteCarlo(lm(`M ~ ${t} + ${k}`, strings), lm(`Y ~ ${t} + M + ${k}`, strings), { treat: name, mediator: "M", nmc: 5 });
      return [r.indirect.estimate, r.direct.estimate];
    };
    const plain = value("X", "X", "KS");
    for (const v of [value("factor(X)", "factor(X)1", "factor(K)"), value("X", "X", "factor(K)"), value("as.factor(X)", "as.factor(X)1", "KS")]) v.forEach((w, i) => expect(w).toBeCloseTo(plain[i]!, 9));
  });
  it("a treatment of three values and its factor in the outcome model", () => {
    const r = (f: string): unknown => mediationMonteCarlo(lm("M ~ K", d), lm(f, d), { treat: "K", mediator: "M", nmc: 5 }).direct.estimate;
    expect(r("Y ~ K + M")).toBeTypeOf("number");
    expect(() => r("Y ~ K + M + factor(K):C")).toThrow("use mediate");
    expect(() => sobelTest(lm("M ~ X", d), lm("Y ~ X + M + offset(C) + offset(I(M * C))", d), o)).toThrow("the term 'offset(C) + offset(I(M * C))'");
  });
});
