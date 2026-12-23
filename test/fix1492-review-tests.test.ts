// The findings of the independent review of 1.49.2 on the tests and multivariate functions (experiments/fix1492/R/log.md)
import { describe, expect, it } from "vitest";
import { free1way } from "../src/htest/free1way.js";
import { gsdesignNormal } from "../src/htest/gsdesign.js";
import { epiSssupc } from "../src/htest/sampleSize.js";
import { mjca } from "../src/multivariate/mjca.js";

describe("review of 1.49.2: tests", () => {
  it("C1: the exact permutation p of a statistic of 0 counts every tie", () => {
    const r = free1way([1, 2, 3, 4, 5], [..."abbba"], { exact: true });
    expect(r.perm!.pValueExact).toBe(1);
    expect(r.perm!.pValueExactTails).toEqual([0.6, 0.6]);
  });

  it("C2, C3: looks close together are quick and right; closer than 1e-6 is an error", () => {
    const o = { sigLevel: 0.025, power: 0.9, alternative: "one.sided" } as const;
    const two = gsdesignNormal([0.5, 1], 0.3, o);
    const close = gsdesignNormal([0.5, 0.50001, 0.50002, 1], 0.3, o);
    expect(Math.abs(close.efficacyBoundary[3]! - two.efficacyBoundary[1]!)).toBeLessThan(5e-4);
    expect(close.efficacyBoundary[3]).toBeCloseTo(1.9776328580670561, 8);
    expect(close.drift).toBeCloseTo(3.2531838999861944, 8);
    expect(() => gsdesignNormal([0.5, 0.50000001, 1], 0.3, o)).toThrow("closer than 1e-6");
  }, 30000);

  it("C4: with subsetcat the row inertias add up to the total of the subset", () => {
    const rows = Array.from({ length: 40 }, (_, i) => i);
    const d = { a: rows.map((i) => "xyz"[(i * 7) % 3]!), b: rows.map((i) => "pqr"[(i * i + 1) % 3]!), c: rows.map((i) => "uv"[(i * 5 + (i >> 2)) % 2]!) };
    const m = mjca({ rows: null, cols: ["a", "b", "c"], values: rows.map((i) => [d.a[i]!, d.b[i]!, d.c[i]!]) }, { lambda: "indicator", subsetcat: [1, 2, 4, 5] });
    expect(m.rowinertia!.reduce((s, v) => s + v, 0)).toBeCloseTo(m.inertiaT, 10);
  });

  it("C5: the power on the margin is alpha, and continuous there", () => {
    const at = (x: number): number => epiSssupc(x, 0, 10, 5, { n: 100, sidedTest: 1 }).power;
    expect(at(5)).toBeCloseTo(0.05, 10);
    expect(Math.abs(at(5.000001) - at(4.999999))).toBeLessThan(1e-6);
  });
});
