import { describe, expect, it } from "vitest";
import { rma } from "../src/index.js";

describe("rma with a zero sampling variance", () => {
  for (const method of ["EE", "FE"] as const) {
    it(`${method}: the inverse-variance weight is infinite, an error`, () => {
      expect(() => rma([1, 2, 3], [0, 0.1, 0.2], { method })).toThrow("sampling variance of 0");
    });
  }
  it("weights of one's own still fit", () => {
    const f = rma([1, 2, 3], [0, 0.1, 0.2], { method: "EE", weights: [1, 1, 1] });
    expect((f.beta.rows as unknown as number[][] | number[])[0]).toBeDefined();
  });
});
