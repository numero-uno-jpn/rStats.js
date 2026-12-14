// 1.44.6: a NaN positional argument, R's NA, passes checkOptions (options only). The sweep of every numeric positional
// argument (scripts/positional-null-sweep.mjs --numeric; experiments/posnan1446-log.md) found four where NaN failed
// inside or became another value; the rest were already an error or NaN, a few representatives here.
import { describe, expect, it } from "vitest";
import { kmeans } from "../src/entries/multivariate.js";
import { powerFree1wayTest } from "../src/entries/tests.js";
import { kpssStatistic, ma, nextn } from "../src/entries/timeseries.js";
import { runmed } from "../src/entries/smoothing.js";
import { quantile } from "../src/entries/descriptive.js";

const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const NA = (name: string): string => `argument '${name}' is NaN (R's NA)`;

describe("a NaN positional argument is an error where it failed inside or became another value", () => {
  it("ma's order (an engine error; R: an error for NA, 0, -2 and 2.5, experiments/posnan1446/probe1.out)", () => {
    expect(() => ma(x, NaN)).toThrow(NA("order"));
    expect(() => ma(x, 0)).toThrow("'order' must be a positive integer");
    expect(() => ma(x, -2)).toThrow("'order' must be a positive integer");
    expect(() => ma(x, 2.5)).toThrow("order must be an integer");
    expect(ma(x, 1)).toEqual(x);
  });
  it("powerFree1wayTest's n (an engine error; R: an error), null still solves for n", () => {
    expect(() => powerFree1wayTest(NaN, { delta: 0.5 })).toThrow(NA("n"));
    // not whole: designOf's message, before the default prob's array (GLM's G4; R takes 10.5, D1474)
    for (const n of [10.5, -1, Infinity]) expect(() => powerFree1wayTest(n, { delta: 0.5 })).toThrow("'n' must be a positive integer");
    expect(powerFree1wayTest(null, { delta: 1.5, power: 0.8 }).n).toBeGreaterThan(1);
  });
  it("kpssStatistic's lag (NaN gave the statistic of lag 0)", () => {
    expect(() => kpssStatistic(x, "level", NaN)).toThrow(NA("lag"));
    // negative or not whole gave lag 0's statistic too (GLM's G1)
    for (const lag of [-2, 0.5]) expect(() => kpssStatistic(x, "level", lag)).toThrow("'lag' must be a non-negative integer");
    expect(kpssStatistic(x, "level", 2)).not.toBe(kpssStatistic(x, "level", 0));
  });
  it("kmeans' centers (the message named an inner function's option)", () => {
    expect(() => kmeans(x.map((v, i) => [v, i % 5]), NaN)).toThrow(NA("centers"));
  });
});

describe("already an error or NaN before 1.44.6", () => {
  it("errors with the function's own message, and NaN where R gives NA", () => {
    expect(() => runmed(x, NaN)).toThrow();
    expect(() => nextn(NaN)).toThrow();
    expect(quantile(x, NaN)).toBeNaN();
  });
});
