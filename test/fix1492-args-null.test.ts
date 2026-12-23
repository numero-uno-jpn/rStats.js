// null and "" among numbers are missing values, never 0 (1.49.2): the same result as NaN. The places that differed in
// the sweep of experiments/fix1492/G/nulls.mjs (one element of each numeric vector of a valid call of every function).
import { describe, expect, it } from "vitest";
import * as api from "../src/index.js";
import { tableOneSmd } from "../src/entries/causal.js";
import { naNumbers } from "../src/internal/missing.js";

const f = api as unknown as Record<string, (...args: unknown[]) => unknown>;
const x = [5.1, 4.9, 5.6, 5.8, 6, 5.4], y = [5.3, 5, 5.5, 5.7, 5.9, 5.2];

describe("null and \"\" among numbers", () => {
  const cases: [string, (v: unknown) => unknown][] = [
    ["dnorm", (v) => f.dnorm!([-1, v, 1])],
    ["mean", (v) => f.mean!([1, v, 3])],
    ["median", (v) => f.median!([1, v, 3, 4])],
    ["rank", (v) => f.rank!([2, v, 3, 4])],
    ["sum", (v) => f.sum!([2, v, 3])],
    ["tTest", (v) => f.tTest!([...x, v], y)],
    ["lm", (v) => (f.lm!("y ~ x", { x: [1, v, 3, 4, 5, 6], y }) as { coefficients: number[] }).coefficients],
    ["cor, a data frame", (v) => f.cor!({ a: [1, v, 3, 4], b: [2, 4, 5, 9] })],
    ["completeCases", (v) => f.completeCases!({ a: [1, v, 3] })],
    ["naOmit", (v) => (f.naOmit!([1, v, 3]) as unknown[]).length],
    ["tableOneSmd", (v) => (tableOneSmd as (...a: unknown[]) => number)([1, v, 3, 4, 5, 6], [0, 0, 0, 1, 1, 1])],
  ];
  it.each(cases)("%s", (_, call) => {
    const expected = call(NaN);
    expect(call(null)).toEqual(expected);
    expect(call("")).toEqual(expected);
  });

  it("leaves \"\" among labels", () => {
    expect(naNumbers(["a", "", "b"])).toEqual(["a", "", "b"]);
    expect(naNumbers(["", ""])).toEqual(["", ""]);
    expect(naNumbers([[""], ["a"]])).toEqual([[""], ["a"]]);
    expect(naNumbers([[""], [1]])).toEqual([[NaN], [1]]);
    expect(naNumbers([[1, ""], ["u", ""]])).toEqual([[1, NaN], ["u", ""]]);
  });
});
