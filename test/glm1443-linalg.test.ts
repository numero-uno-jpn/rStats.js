import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("linalg 1.44.3", () => {
  it("G3", () => {
    expect(T.add([[1, 2], [3, 4]], [])).toEqual([]);
    expect(T.subtract([[1, 2], [3, 4]], [])).toEqual([]);
    expect(T.multiply([[1, 2], [3, 4]], [])).toEqual([]);
    expect(T.divide([[1, 2], [3, 4]], [])).toEqual([]);
  });

  it("G4", () => {
    expect(() => T.outer([1, 2], [3], { fun: "constructor" as never })).toThrow(
      /'constructor' of mode 'function' was not found/,
    );
  });
});
