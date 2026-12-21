// 1.45.0 (SI1): sampleInt's unweighted path without replacement allocated its output before the check of n < 2^31, so a
// size of 2^32 or more failed in new Array with the engine's "Invalid array length" instead of rStats.js's message
// (found on the user's other machine, 2026-12-15). No draw is taken before the error, as before.
import { describe, expect, it } from "vitest";
import { runif, sampleInt, setSeed } from "../src/index.js";

const message = "n must be less than 2^31 to sample without replacement with size above n / 2";

describe("sampleInt: the check of n < 2^31 comes before the allocation", () => {
  it.each([
    ["size n = 2^32 (size not given)", () => sampleInt(2 ** 32)],
    ["size 2^32 + 1 of 2^33", () => sampleInt(2 ** 33, { size: 2 ** 32 + 1 })],
    ["size 2^31 (the allocation succeeded before too)", () => sampleInt(2 ** 31)],
  ])("%s", (_, f) => {
    setSeed(1);
    const first = runif(1)[0];
    setSeed(1);
    expect(f).toThrow(new RangeError(message));
    expect(runif(1)[0]).toBe(first);
  });

  it("small samples are the same draws as before the fix (main 1.44.7)", () => {
    setSeed(42);
    expect(sampleInt(10)).toEqual([0, 4, 9, 7, 1, 3, 5, 8, 6, 2]);
    setSeed(42);
    expect(sampleInt(10, { size: 4, replace: true })).toEqual([0, 4, 0, 8]);
  });
});
