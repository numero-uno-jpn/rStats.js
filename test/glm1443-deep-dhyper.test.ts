import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("hypergeometric", () => {
  it("G1", () => {
    expect(T.dhyper(3, 1, 1e30, 5)).toBe(0);
    expect(T.dhyper(3, 1, 1e30, 5, { log: true })).toBe(-Infinity);
    expect(T.dhyper(3, 1, 1e6, 5)).toBe(0);
  });
});