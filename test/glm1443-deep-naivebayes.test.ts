import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("naiveBayes naAction", () => {
  it("G2", () => {
    const data = { y: ["a", "a", "b", "b"], x1: [1, 2, null, 4], x2: [10, null, 30, 40] };
    const a = T.naiveBayes("y ~ x1 + x2", data, { naAction: "omit" });
    const b = T.naiveBayes({ x1: data.x1, x2: data.x2 }, data.y, { naAction: "omit" });
    expect(b.tables.x1!.kind).toBe("numeric");
    expect(b.tables.x2!.kind).toBe("numeric");
    const t1 = b.tables.x1 as { kind: "numeric"; mean: number[]; sd: number[] };
    const t2 = b.tables.x2 as { kind: "numeric"; mean: number[]; sd: number[] };
    expect(t1.mean[0]).toBeCloseTo(1);
    expect(t1.mean[1]).toBeCloseTo(4);
    expect(t2.mean[0]).toBeCloseTo(10);
    expect(t2.mean[1]).toBeCloseTo(40);
    expect(a.tables.x1).toEqual(b.tables.x1);
    expect(a.tables.x2).toEqual(b.tables.x2);
    expect(() => T.naiveBayes({ x1: data.x1, x2: data.x2 } as never, data.y, { naAction: "fail" })).toThrow(/missing values/);
  });
});