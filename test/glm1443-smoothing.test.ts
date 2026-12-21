import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("loess fixes", () => {
  it("G3", () => {
    const x = [1,2,3,4,5,6,7,8,9,10,11,12];
    const y = [1,3,2,5,4,6,8,7,9,12,10,13];
    expect(() => T.loess(x, y, { surface: "directt" as never })).toThrow(/should be one of/);
    expect(() => T.loess(x, y, { statistics: "nonee" as never })).toThrow(/should be one of/);
  });

  it("H2", () => {
    const d = { x: [1,2,3,4], y: [1,2,3,4] };
    const a = T.loess("y ~ x", d, { weights: [1, NaN, 1, 1] });
    expect(a.n).toBe(3);
    expect(a.fitted[0]).toBeCloseTo(1);
    expect(a.fitted[1]).toBeCloseTo(3);
    expect(a.fitted[2]).toBeCloseTo(4);
  });

  it("H3", () => {
    const x = Array.from({ length: 100 }, (_, i) => i / 10);
    const y = x.map((v) => v * v);
    expect(() => T.loess(x, y, { span: 0.005 })).toThrow(/span is too small/);
  });
});