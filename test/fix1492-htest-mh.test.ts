// 1.49.2, review htest-1 F2: the exact Mantel-Haenszel test of large tables with strong association
import { describe, expect, it } from "vitest";
import { mantelhaenTest } from "../src/htest/mantelhaenTest.js";
import { fisherTest } from "../src/htest/fisherTest.js";

describe("mantelhaenTest(exact) without underflow", () => {
  it("with a second stratum that carries no information, is fisherTest of the first", () => {
    for (const t of [[[900, 100], [100, 900]], [[1000, 10], [10, 1000]]] as const) {
      const m = mantelhaenTest([t as unknown as [[number, number], [number, number]], [[3, 0], [2, 0]]], { exact: true });
      const f = fisherTest(t as unknown as number[][]);
      expect((m.estimate as number) / (f.estimate as number)).toBeCloseTo(1, 8);
      expect(m.confInt![0] / f.confInt![0]).toBeCloseTo(1, 8);
      expect(m.confInt![1] / f.confInt![1]).toBeCloseTo(1, 8);
    }
  });
  it("two large strata solve E[S] = s with the densities in logs", () => {
    const tables = [[[450, 50], [60, 440]], [[430, 70], [40, 460]]] as const;
    const m = mantelhaenTest(tables as unknown as [[number, number], [number, number]][], { exact: true });
    // E[S; psi] from the two noncentral hypergeometric laws (independent strata: the means add)
    const lgf = (n: number): number => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
    const lc = (n: number, k: number): number => lgf(n) - lgf(k) - lgf(n - k);
    const mean = (psi: number): number =>
      tables.reduce((total, [[a, b], [c, d]]) => {
        const col1 = a + c, col2 = b + d, row1 = a + b;
        const logs: [number, number][] = [];
        for (let x = Math.max(0, row1 - col2); x <= Math.min(row1, col1); x++) logs.push([x, lc(col1, x) + lc(col2, row1 - x) + x * Math.log(psi)]);
        const top = Math.max(...logs.map((v) => v[1]));
        const w = logs.map(([, v]) => Math.exp(v - top));
        return total + logs.reduce((s, [x], i) => s + x * w[i]!, 0) / w.reduce((s, v) => s + v, 0);
      }, 0);
    expect(mean(m.estimate as number)).toBeCloseTo(450 + 430, 6);
  });
});
