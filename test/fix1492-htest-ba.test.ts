// 1.49.2, second reading of htest-5: missing subject labels (F2), method "zou" with a negative between-subject
// variance (F4), means equal up to rounding (F5)
import { describe, expect, it } from "vitest";
import { blandAltmanRegression, blandAltmanRepeated } from "../src/htest/blandAltmanMore.js";

const x = [5.2, 5.6, 5.1, 7.9, 8.4, 6.1];
const y = [5, 5.9, 5.4, 7.2, 7.8, 6.3];

describe("blandAltmanRepeated with missing subject labels", () => {
  it.each([NaN, null, undefined])("label %s: the pairs are left out", (miss) => {
    const r = blandAltmanRepeated(x, y, [1, 1, 2, 2, miss as never, miss as never]);
    const kept = blandAltmanRepeated(x.slice(0, 4), y.slice(0, 4), [1, 1, 2, 2]);
    expect([r.subjects, r.n, r.sd, r.meanDiff]).toEqual([2, 4, kept.sd, kept.meanDiff]);
    expect(r.dataUsage!.nUsed).toBe(4);
  });
  it("constant true value", () => {
    const r = blandAltmanRepeated(x, y, [1, 1, 2, 2, NaN, NaN], { trueValue: "constant" });
    const kept = blandAltmanRepeated(x.slice(0, 4), y.slice(0, 4), [1, 1, 2, 2], { trueValue: "constant" });
    expect([r.subjects, r.sd, r.meanDiff]).toEqual([kept.subjects, kept.sd, kept.meanDiff]);
    expect(r.dataUsage!.nUsed).toBe(4);
  });
});

describe('method "zou" with a negative between-subject variance', () => {
  it("warns", () => {
    const s = [1, 1, 2, 2, 3, 3, 4, 4];
    const r = blandAltmanRepeated([5, 9, 9, 5, 6, 8, 8, 6], [5, 5, 5.2, 5, 5, 5.1, 5, 5], s, { method: "zou" });
    expect(r.warnings.join()).toMatch(/between-subject variance of the differences is negative/);
  });
});

describe("blandAltmanRegression", () => {
  it("means equal up to rounding", () => {
    expect(() => blandAltmanRegression([0.1, 0.2, 0.3, 0.4], [0.7, 0.6, 0.5, 0.4])).toThrow(/means of the pairs are all equal/);
  });
  it("means that differ a little are kept", () => {
    expect(() => blandAltmanRegression([1, 2, 3, 4], [-1, -2, -3, -4 + 1e-9])).not.toThrow();
  });
});
