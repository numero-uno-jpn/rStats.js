import { describe, expect, it } from "vitest";
import { gammainc, pgamma, ppois, qgamma } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

// 1.49.2: a parameter that is no number went through the longest continued fraction (0.1 to 0.5 s a value; an array did not end)
describe("a parameter of the gamma family that is no number", () => {
  it.each([["a string", "a"], ["undefined", undefined], ["an array", [[1, 2], [3, 4]]]])("%s gives NaN at once", (_, bad) => {
    const start = performance.now(), b = bad as never;
    for (let i = 0; i < 20; i++) {
      expect(gammainc(1 + i, b).lower).toBeNaN();
      if (Array.isArray(bad)) continue;
      expect([pgamma(1 + i, b), qgamma(0.3, b), ppois(1 + i, b)]).toEqual([NaN, NaN, NaN]);
    }
    noteTime(performance.now() - start, 1500);
  });
});
