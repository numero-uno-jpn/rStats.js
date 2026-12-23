// Expected values: the same fit without the rows that carry no information.
import { describe, expect, it } from "vitest";
import { btm } from "../src/models/bradleyterry.js";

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

