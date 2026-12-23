// Expected values: the same fit without the rows that carry no information, the same test without an aliased column,
// or the same model written another way.
import { describe, expect, it } from "vitest";
import { multinom, tobit, tobitSummary } from "../src/entries/regression.js";
import { polr, polrConfint, polrPredict, polrSummary } from "../src/models/polr.js";

describe("multinom with long data", () => {
  it("fits 130000 rows", () => {
    const n = 130000;
    const x = Array.from({ length: n }, (_, i) => i % 7);
    const y = x.map((v, i) => (i % 11 < v ? "b" : "a"));
    expect(() => multinom("y ~ x", { y, x }, { maxit: 3 } as never)).not.toThrow();
  });
});

describe("tobitSummary with an aliased column", () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const y = [0, 0, 1, 2, 1.5, 3, 4, 3.5, 5, 6, 5.5, 7];
  it("counts the estimable coefficients only", () => {
    const one = tobitSummary(tobit("y ~ x", { y, x })).wald!;
    const two = tobitSummary(tobit("y ~ x + x2", { y, x, x2: x.map((v) => 2 * v) })).wald!;
    expect(two.df).toBe(one.df);
    expect(two.statistic).toBeCloseTo(one.statistic, 6);
    expect(two.p / one.p).toBeCloseTo(1, 4);
  });
});

describe("polrPredict with factor() in the formula", () => {
  const d = { y: ["a", "b", "a", "c", "b", "a", "c", "b", "c", "a", "c", "b"], q: [0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1] };
  it("predicts new data", () => {
    const fit = polr("y ~ factor(q)", d);
    const f = polr("y ~ g", { y: d.y, g: d.q.map(String) });
    const got = polrPredict(fit, { newdata: { q: [0, 1] }, type: "probs" });
    expect(got).toEqual(polrPredict(f, { newdata: { g: ["0", "1"] }, type: "probs" }));
  });
});

describe("polr standard errors with a covariate of extreme size", () => {
  const y = ["a", "a", "b", "b", "c", "a", "c", "c"];
  const x = [0, 1, 2, 3, 4, 5, 6, 7];
  const one = polr("y ~ x", { y, x });
  const base = polrSummary(one).values;
  for (const k of [1e-200, 1e200]) {
    it(`scale with the unit of x (${k})`, () => {
      const fit = polr("y ~ x", { y, x: x.map((v) => v * k) });
      const got = polrSummary(fit).values;
      expect((got[0]![1]! * k) / base[0]![1]!).toBeCloseTo(1, 5);
      got.forEach((row, i) => expect(row[2]!).toBeCloseTo(base[i]![2]!, 5));
      const wald = polrConfint(fit, { method: "wald" }).values[0]!;
      const w1 = polrConfint(one, { method: "wald" }).values[0]!;
      wald.forEach((v, i) => expect((v * k) / w1[i]!).toBeCloseTo(1, 5));
    });
  }
});
