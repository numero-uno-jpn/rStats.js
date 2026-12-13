import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("caCoord", () => {
  it("H2", () => {
    const fit = T.ca([[7, 4, 1], [4, 7, 1], [1, 1, 5], [2, 2, 8]], { nd: 1 });
    const a = T.caCoord(fit, { dim: [1] }) as T.CaCoordMaps;
    expect(a.rows.values[0]![0]).toBeCloseTo(-0.8885939790364253);
    expect(() => T.caCoord(fit, { dim: [1, 2] })).toThrow(/subscript out of bounds/);
  });
});