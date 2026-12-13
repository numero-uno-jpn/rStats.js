import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("random findings", () => {
  it("G1", () => {
    expect(() => T.sample([1, 2, 3, 4, 5], { size: 3, replace: NaN as never })).toThrow(/invalid 'replace' argument/);
    expect(() => T.sample([1, 2, 3, 4, 5], { size: 3, replace: null as never })).toThrow(/invalid 'replace' argument/);
    expect(() => T.sampleInt(5, { size: 3, replace: null as never })).toThrow(/invalid 'replace' argument/);
  });

  it("H4", () => {
    expect(() => T.mvrnorm(1, [0], [[1]], { tol: NaN as never })).toThrow(/missing value where TRUE\/FALSE needed/);
    expect(() => T.mvrnorm(1, [0], [[1]], { tol: null as never })).toThrow(/missing value where TRUE\/FALSE needed/);
  });
});