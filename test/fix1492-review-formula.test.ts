// The third reading of 1.49.2 (experiments/review3/): faults that the corrections of 1.49.2 had brought in
import { describe, expect, it } from "vitest";
import { emmeans, emtrends, jointTests } from "../src/models/emmeans.js";
import { refGrid } from "../src/models/emmGrid.js";
import { clm } from "../src/models/clm.js";
import { coxph } from "../src/models/coxph.js";
import { lm } from "../src/models/lm.js";
import { predict } from "../src/models/lm.js";
import { add1, step } from "../src/models/step.js";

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
