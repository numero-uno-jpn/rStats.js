// Paired and per-observation vectors of different lengths are refused (1.49.2). The places that returned numbers in the
// sweep of experiments/fix1492/G/lengths.mjs (every vector argument of a valid call of every function, shortened by one).
import { describe, expect, it } from "vitest";
import { drop1, genqInterval, lm, pageTest, step, survfit } from "../src/index.js";
import { btm } from "../src/entries/regression.js";
import { loess, loessSmooth } from "../src/entries/smoothing.js";

const x = [1, 2, 3, 4, 5, 6, 7, 8], y = [2, 1, 4, 3, 6, 5, 8, 9], z = [5, 3, 8, 1, 9, 2, 7, 4];
const fit = lm("y ~ x + z", { y, x, z });

describe("vectors of different lengths", () => {
  const cases: [string, () => unknown][] = [
    ["loessSmooth, a shorter y", () => loessSmooth(x, y.slice(1))],
    ["genqInterval", () => genqInterval([0.1, 0.2, 0.3], [0.04, 0.05], [1, 1, 1], 0.95)],
    ["loess formula", () => loess("y ~ x", { x: [...x, 9], y })],
    ["survfit formula, a shorter group", () => survfit("Surv(y, x) ~ g", { y, x: x.map(() => 1), g: ["a", "b", "a", "b", "a", "b", "a"] })],
    ["pageTest formula", () => pageTest("y ~ t | b", { y: [4, 5, 6, 5, 6], t: ["A", "B", "C", "A", "B", "C"], b: ["1", "1", "1", "2", "2", "2"] })],
    ["drop1, a shorter column", () => drop1(fit, { y, x: x.slice(1), z })],
    ["step, a shorter column", () => step(fit, { y, x, z: z.slice(1) })],
    ["btm, the players", () => btm({ p1: ["A", "B", "A", "C"], p2: ["B", "C", "C"], win: [1, 0, 1, 1] }, { outcome: "win", player1: "p1", player2: "p2" })],
    ["btm, the outcome", () => btm({ p1: ["A", "B", "A", "C"], p2: ["B", "C", "C", "B"], win: [1, 0, 1] }, { outcome: "win", player1: "p1", player2: "p2" })],
  ];
  it.each(cases)("%s", (_, call) => {
    expect(call).toThrow(RangeError);
  });

  it("leaves a column that the formula does not name", () => {
    expect(loess("y ~ x", { x, y, other: [1] }).n).toBe(8);
    expect(survfit("Surv(y, x) ~ 1", { y, x: x.map(() => 1), other: [1] }).time.length).toBeGreaterThan(0);
  });
});
