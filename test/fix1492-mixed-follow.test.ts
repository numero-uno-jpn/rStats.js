// Faults of review2 (models-mixed-2) in the functions that follow a fit: degrees of freedom and likelihoods at small
// and large scales of the response, calls in random-effects terms and
// lmerStep's returned model. Expected values: the same quantity at scale 1, and equivalent calls.
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { lmerSummary } from "../src/models/lmerTest.js";
import { lmerAnova } from "../src/models/lmerAnova.js";
import { ranova, lmerStep } from "../src/models/lmerStep.js";
import { lmerPredict } from "../src/models/mixedPredict.js";

const n = 48;
const q = Array.from({ length: n }, (_, i) => i);
const d = {
  g: q.map((i) => `g${Math.floor(i / 6)}`), x: q.map((i) => i % 6), a: q.map((i) => (i % 2 ? "u" : "v")), B: q.map((i) => ["p", "q", "r"][i % 3]!),
  o: q.map((i) => Math.cos(5 * i)), z: q.map((i) => (i % 7) + 1),
  y: q.map((i) => 3 + 0.6 * (i % 6) + (i % 2) + 1.3 * Math.sin(2.1 * Math.floor(i / 6) + 1) + Math.sin(13 * i + 2)),
};
const at = (s: number) => ({ ...d, y: d.y.map((v) => v * s) });

describe("the unit of the response", () => {
  it("Satterthwaite's df", () => {
    const base = lmerSummary(lmer("y ~ x + (1|g)", d)).df!;
    for (const s of [1e-80, 1e-100, 1e-150, 1e100, 1e155]) {
      const df = lmerSummary(lmer("y ~ x + (1|g)", at(s))).df!;
      df.forEach((v, i) => expect(v).toBeCloseTo(base[i]!, 6));
    }
  });
  it("ranova's likelihood ratio", () => {
    const base = ranova(lmer("y ~ x + (1|g)", d));
    for (const s of [1e-170, 1e155]) {
      const r = ranova(lmer("y ~ x + (1|g)", at(s)));
      expect(r.LRT[1]).toBeCloseTo(base.LRT[1]!, 6);
      expect(r.pValue[1]! / base.pValue[1]!).toBeCloseTo(1, 6);
    }
  });
});

describe("calls in random-effects terms that the fixed part does not have", () => {
  for (const [random, column, values] of [
    ["(I(x^2)|g)", "x2", d.x.map((v) => v * v)],
    ["(1|factor(g))", "h", d.g],
  ] as const) {
    it(random, () => {
      const a = lmer(`y ~ x + ${random}`, d);
      const b = lmer(`y ~ x + ${random.replace("I(x^2)", "x2").replace("factor(g)", "h")}`, { ...d, [column]: values });
      expect(a.logLik).toBeCloseTo(b.logLik, 8);
      const p = lmerPredict(a, { newdata: { x: d.x.slice(0, 7), g: d.g.slice(0, 7) } }).fit;
      p.forEach((v, i) => expect(v).toBeCloseTo(lmerPredict(a).fit[i]!, 8));
    });
  }
});

describe("lmerStep's model", () => {
  it("keeps naAction and the rows of the data given", () => {
    const data = { ...d, y: d.y.map((v, i) => (i === 1 || i === 7 ? NaN : v)) };
    const fit = lmer("y ~ x + o + (1|g)", data, { naAction: "exclude" });
    const s = lmerStep(fit);
    expect(s.formula).not.toContain("o +");
    expect(s.formula).not.toContain("+ o");
    expect(s.model!.rows).toEqual(fit.rows);
    expect(lmerPredict(s.model!).fit.length).toBe(n);
    expect(() => lmerAnova([fit, s.model!])).not.toThrow();
  });
});
