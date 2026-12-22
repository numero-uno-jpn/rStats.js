import { describe, expect, it } from "vitest";
import { memoizeVector } from "../src/internal/memoize.js";

describe("memoizeVector", () => {
  it("computes once for the same numbers, and tells apart 0 and -0, NaN and the lengths", () => {
    let calls = 0;
    const f = memoizeVector((x) => { calls++; return x.map((v) => 1 / v); });
    expect(f([0, 0.1])).toBe(f([0, 0.1]));
    expect(calls).toBe(1);
    expect(f([-0, 0.1])[0]).toBe(-Infinity);
    expect(f([0])).toHaveLength(1);
    expect(f([0, 0.1 + 2 ** -56])[1]).not.toBe(f([0, 0.1])[1]);
    f([NaN]); f([NaN]); f([]); f([]);
    expect(calls).toBe(6);
  });
  it("keeps a null result, and nothing of a call that throws", () => {
    let calls = 0;
    const f = memoizeVector((x) => { calls++; if (x[0] === 1) throw new Error("no"); return null; });
    f([2]); f([2]);
    expect(() => f([1])).toThrow("no");
    expect(() => f([1])).toThrow("no");
    expect(calls).toBe(3);
  });
});
