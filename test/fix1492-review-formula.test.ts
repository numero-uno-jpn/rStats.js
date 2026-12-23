// The third reading of 1.49.2 (experiments/review3/): faults that the corrections of 1.49.2 had brought in
import { describe, expect, it } from "vitest";
import { emmeans, emtrends, jointTests } from "../src/models/emmeans.js";
import { refGrid } from "../src/models/emmGrid.js";
import { clm } from "../src/models/clm.js";
import { coxph } from "../src/models/coxph.js";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import { aov } from "../src/htest/aov.js";
import { modelTables } from "../src/models/aovTables.js";
import { anova } from "../src/models/anovaSequential.js";
import { predict } from "../src/models/lm.js";
import { add1, drop1, extractAIC, step } from "../src/models/step.js";

const n = 30;
const x = Array.from({ length: n }, (_, i) => ((i * 7) % 11) + i / 10), z = x.map((_, i) => (i * 5) % 7);
const g = x.map((_, i) => "abc"[i % 3]!), y = x.map((v, i) => 1 + 0.5 * v + (i % 3) + Math.sin(i * 3));
const data = { x, z, g, y };

describe("the third reading: T and F in calls", () => {
  it("L8: emmeans and its relatives take scale(x, F) and I(x > 3 & T) as scale(x, FALSE) and I(x > 3 & TRUE)", () => {
    for (const [short, long] of [["scale(x, F)", "scale(x, FALSE)"], ["I(x > 3 & T)", "I(x > 3 & TRUE)"]]) {
      const a = lm(`y ~ g + ${short}`, data), b = lm(`y ~ g + ${long}`, data);
      for (const f of [(m: object) => emmeans(m as never, "g"), (m: object) => refGrid(m as never)]) expect((f(a) as { linfct: unknown }).linfct).toEqual((f(b) as { linfct: unknown }).linfct);
      expect(jointTests(a).data).toEqual({ ...jointTests(a).data, ...Object.fromEntries(Object.entries(jointTests(b).data).filter(([, v]) => typeof (v as unknown[])[0] === "number")) });
    }
    expect(emtrends(lm("y ~ g * scale(x, F)", data), "g", { var: "x" } as never)).toBeDefined();
    const time = x.map((v) => v + 1), status = x.map((_, i) => i % 4 ? 1 : 0);
    expect(emmeans(coxph("Surv(time, status) ~ g + scale(x, F)", { ...data, time, status }) as never, "g")).toBeDefined();
  });

  it("L8: a column named T is still a column", () => {
    const d = { ...data, T: z };
    expect(refGrid(lm("y ~ g + log(T + 1)", d)).variables.map((v) => v.name)).toEqual(["g", "T"]);
  });

  it("L8: clm with F in a call of scale or nominal", () => {
    const o = x.map((_, i) => "lmh"[(i * 11) % 3]!);
    const fit = (s: string): number => clm("o ~ g", { ...data, o }, { scale: `~ scale(x, ${s})`, levels: { o: ["l", "m", "h"] } } as never).logLik;
    expect(fit("F")).toBe(fit("FALSE"));
  });
});

describe("the third reading: typed columns", () => {
  it("L9: the rows of new data are counted by a typed column that the model uses", () => {
    const fit = lm("y ~ x", data), nd = [1, 2, 3];
    for (const extra of [[1, 2, 3, 4, 5], [1]]) expect(predict(fit, { extra, x: Int32Array.from(nd) } as never).fit).toEqual(predict(fit, { x: nd }).fit);
    expect(predict(lm("y ~ log(x + 1)", data), { extra: [1], x: Int32Array.from(nd) } as never).fit).toEqual(predict(lm("y ~ log(x + 1)", data), { x: nd }).fit);
  });

  it("L10: add1 and step cut typed columns to the rows used", () => {
    const yn = y.map((v, i) => (i === 4 ? NaN : v)), xi = x.map(Math.round);
    const plain = { y: yn, x: xi, z }, typed = { y: Float64Array.from(yn), x: Int32Array.from(xi), z: Int32Array.from(z) };
    const table = (d: object): unknown => add1(lm("y ~ x", d as never), d as never, { scope: "~ x + z" } as never);
    expect(table(typed)).toEqual(table(plain));
    const last = (d: object): unknown => (step(lm("y ~ x + z", d as never), d as never) as { model?: { coefficients: unknown } }).model?.coefficients;
    expect(last(typed)).toEqual(last(plain));
  });
});

// Block J1: the lm items of the review of 1.49.2 (experiments/review3/lm.md)
describe("L1: modelTables means without an intercept", () => {
  const d = { y: [4, 5, 6, 7, 8, 9.5, 10, 12], g: ["a", "a", "b", "b", "a", "a", "b", "b"], h: ["u", "v", "u", "v", "u", "v", "u", "v"] };
  for (const [with1, without] of [["y ~ g", "y ~ g - 1"], ["y ~ g + h", "y ~ g + h - 1"], ["y ~ g * h", "y ~ g * h - 1"]]) {
    it(without!, () => {
      const a = modelTables(aov(with1!, d) as never, d, { type: "means" }).tables, b = modelTables(aov(without!, d) as never, d, { type: "means" }).tables;
      expect(Object.keys(b)).toEqual(Object.keys(a));
      for (const k of Object.keys(a)) b[k]!.values.forEach((v, i) => expect(v).toBeCloseTo(a[k]!.values[i]!, 10));
      expect(b.g!.values[0]).toBeCloseTo(26.5 / 4, 10);
    });
  }
});

const d2 = { y: [5, 1, 6, 2, 5.5, 6.2, 1.4, 2.1, 3, 4], g: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a"], h: ["u", "u", "v", "v", "u", "v", "u", "v", "u", "v"] };

describe("L2: without an intercept the reduced model is the formula without the term", () => {
  const fit = lm("y ~ h + g - 1", d2);
  const refitted = anova(lm("y ~ g - 1", d2), fit);
  it("drop1 equals the comparison of the two fits", () => {
    const t = drop1(fit, d2, { test: "F" });
    const i = t.term.indexOf("h");
    expect(t.deviance[i]).toBeCloseTo(refitted.table[0]![1]!, 10);
    expect(t.df[i]).toBe(1);
    expect(t.statistic![i]).toBeCloseTo(refitted.table[1]![4]!, 10);
  });
  it("glm the same", () => {
    const t = drop1(glm("y ~ h + g - 1", d2, { family: "poisson" }), d2);
    expect(t.deviance[t.term.indexOf("h")]).toBeCloseTo(glm("y ~ g - 1", d2, { family: "poisson" }).deviance, 8);
  });
  it("step moves to the model its table shows", () => {
    const s = step(fit, d2);
    expect(s.fit.formula.replace(/\s/g, "")).not.toBe("y~h+g-1");
    expect(s.anova.aic.at(-1)).toBeCloseTo(extractAIC(lm(s.fit.formula, d2))[1], 10);
    const first = s.visits[0]!.table!;
    expect(first.aic[first.move.indexOf("- h")]).toBeCloseTo(extractAIC(lm("y ~ g - 1", d2))[1], 10);
  });
});

describe("L3, L13: comparisons in calls", () => {
  const smoker = [true, false, true, false, true, false, true, true];
  const d = { y: [3, 5, 4, 6, 7, 5, 8, 9], x: [1, 2, 3, 4, 5, 6, 7, 9], smoker, s: smoker.map((v) => (v ? "TRUE" : "FALSE")) };
  it("a logical equals the text TRUE or FALSE", () => {
    const want = lm("y ~ I((smoker == TRUE) * x) + x", d).coefficients;
    for (const f of ['(smoker == "TRUE")', '(smoker != "FALSE")', "(factor(smoker) == TRUE)", "(s == TRUE)"]) expect(lm(`y ~ I(${f} * x) + x`, d).coefficients).toEqual(want);
  });
  it("factors have no order", () => expect(() => lm('y ~ I(factor(x) < "3")', d)).toThrow(/not meaningful for factors/));
});

describe("L4: the levels option reaches the calls", () => {
  const d = { y: [4, 5, 6, 7, 8, 9.5, 10, 12], g: ["a", "b", "c", "a", "b", "c", "a", "b"], x: [1, 2, 3, 4, 5, 6, 7, 9] };
  it("factor(g) takes the order and drops the values not listed", () => {
    const levels = { g: ["c", "a", "b"] };
    expect(lm("y ~ factor(g)", d, { levels }).coefficients).toEqual(lm("y ~ g", d, { levels }).coefficients);
    expect(glm("y ~ factor(g)", d, { levels }).coefficients).toEqual(glm("y ~ g", d, { levels }).coefficients);
    expect(lm("y ~ factor(g)", d, { levels: { g: ["c", "a"] } }).rows).toHaveLength(5);
    expect(lm('y ~ x + I(g == "a")', d, { levels: { g: ["c", "a"] } }).rows).toHaveLength(5);
  });
});

describe("L5: other offsets are not nested", () => {
  const d = { y: [1.2, 2.1, 2.8, 4.4, 5.1, 5.8, 7.3, 8.1], x: [1, 2, 3, 4, 5, 6, 7, 8], z: [3, 1, 4, 1, 5, 9, 2, 6] };
  it("no F test unless the difference of the offsets lies in the larger model", () => {
    expect(anova(lm("y ~ offset(10 * z)", d), lm("y ~ x", d)).table[1]![4]).toBeNaN();
    expect(anova(lm("y ~ offset(2 * x)", d), lm("y ~ x", d)).table[1]![4]).toBeGreaterThan(0);
  });
});

describe("L7: factor(g) with a level only in dropped rows", () => {
  const d = { y: [NaN, 5, 6, 7, 8, 9.5, 10], g: ["z", "u", "v", "u", "v", "u", "v"] };
  const fit = lm("y ~ factor(g)", d);
  it("predicts", () => {
    expect(predict(fit, { g: ["u", "v"] }).fit).toEqual(predict(lm("y ~ g", d), { g: ["u", "v"] }).fit);
    expect(() => predict(fit, { g: ["z"] })).toThrow(/new level z/);
    expect(refGrid(fit).variables[0]!.levels).toEqual(["u", "v"]);
    expect((emmeans(fit, "g") as { linfct: unknown[] }).linfct).toHaveLength(2);
  });
});

describe("L11: an empty string in a weights column", () => {
  const d = { y: [4, 5, 6, 7, 8, 9.5], x: [1, 2, 3, 4, 5, 7], w: [1, 2, "", 1, 2, 1] as never };
  it("drops the row, as null", () => {
    const want = lm("y ~ x", { ...d, w: [1, 2, null, 1, 2, 1] as never }, { weights: "w" }).coefficients;
    expect(lm("y ~ x", d, { weights: "w" }).coefficients).toEqual(want);
    expect(glm("y ~ x", d, { weights: "w" }).model.rows).toHaveLength(5);
  });
});

describe("L12: poly with an unnamed degree after several variables", () => {
  const d = { y: [4, 5, 6, 7, 8, 9.5, 10, 12], x: [1, 2, 3, 4, 5, 6, 7, 9], z: [3, 1, 4, 1, 5, 9, 2, 6] };
  it("is an error", () => {
    expect(() => lm("y ~ poly(x, z, 2, raw = TRUE)", d)).toThrow(/degree = 2/);
    expect(lm("y ~ poly(x, z, degree = 2, raw = TRUE)", d).rows).toHaveLength(8);
  });
});
