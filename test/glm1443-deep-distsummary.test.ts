import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("distSummary", () => {
  it("G1", () => {
    expect(() => T.distSummary("nbinom", { size: 5, prob: 0.5, mu: 100 } as never)).toThrow(/specify exactly one of prob and mu/);
    expect(T.distSummary("nbinom", { size: 5, prob: 0.5 }).mean).toBeCloseTo(5);
    expect(T.distSummary("nbinom", { size: 5, mu: 100 }).mean).toBeCloseTo(100);
    let dnbinomThrows = false;
    try {
      T.dnbinom(1, 5, { prob: 0.5, mu: 100 } as never);
    } catch {
      dnbinomThrows = true;
    }
    expect(dnbinomThrows).toBe(true);
  });
});