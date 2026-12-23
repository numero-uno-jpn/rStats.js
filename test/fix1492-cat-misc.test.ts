// Expected values: the same fit without the rows that carry no information, the same test without an aliased column,
// or the same model written another way.
import { describe, expect, it } from "vitest";
import { btm } from "../src/models/bradleyterry.js";
import { multinom, tobit, tobitSummary } from "../src/entries/regression.js";
import { polr, polrConfint, polrPredict, polrSummary } from "../src/models/polr.js";

describe("btm with random effects: contests without an outcome", () => {
  const players = ["a", "b", "c", "d", "e", "f"];
  const x = [0.1, 0.9, 0.4, 1.7, 1.2, 0.3];
  const contests = { p1: [] as string[], p2: [] as string[], w1: [] as number[], w2: [] as number[] };
  let k = 0;
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++, k++) {
    const w = [3, 1, 4, 0, 2, 5, 1, 2, 3, 0, 4, 2, 1, 3, 2][k]!;
    contests.p1.push(players[i]!);
    contests.p2.push(players[j]!);
    contests.w1.push(w);
    contests.w2.push(5 - w);
  }
  const options = { player1: "p1", player2: "p2", outcome: ["w1", "w2"] as [string, string], formula: "~ x[..] + (1|..)", levels: players, predictors: { x } };
  const base = btm(contests, options as never);
  for (const [name, w1, w2] of [["a missing outcome", NaN, 1], ["no win on either side", 0, 0]] as const) {
    it(name, () => {
      const more = btm({ p1: [...contests.p1, "a"], p2: [...contests.p2, "b"], w1: [...contests.w1, w1], w2: [...contests.w2, w2] }, options as never);
      expect(more.sigma).toBeCloseTo(base.sigma!, 8);
      more.coefficients.forEach((v, i) => expect(v).toBeCloseTo(base.coefficients[i]!, 8));
      more.stdError.forEach((v, i) => expect(v).toBeCloseTo(base.stdError[i]!, 8));
      expect(more.dfResidual).toBe(base.dfResidual);
    });
  }
});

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
