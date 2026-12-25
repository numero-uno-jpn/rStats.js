// kendall's O(n log n) count of concordant minus discordant pairs (1.48.0 B2, D0614) equals the O(n^2) count of the
// pairs exactly (integers), with ties in x, in y, in both, and infinities.
import { describe, expect, it } from "vitest";
import { kendall } from "../src/htest/cor.js";
import { cor, runif, setSeed } from "../src/index.js";
import { noteTime } from "./helpers/timing.js";

const brute = (x: number[], y: number[]): number => {
  let s = 0;
  for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) s += ((x[j]! > x[i]! ? 1 : 0) - (x[j]! < x[i]! ? 1 : 0)) * ((y[j]! > y[i]! ? 1 : 0) - (y[j]! < y[i]! ? 1 : 0));
  return s;
};

describe("kendall's fast count", () => {
  it("equals the pair count", () => {
    setSeed(7);
    for (const [n, levels] of [[64, 5], [65, 1000], [200, 10], [333, 3], [500, 100000], [1000, 40]] as const) {
      const u = runif(2 * n);
      const x = Array.from({ length: n }, (_, i) => Math.floor(u[i]! * levels));
      const y = Array.from({ length: n }, (_, i) => Math.floor(u[n + i]! * levels) + (i % 7 === 0 ? x[i]! : 0));
      expect(kendall(x, y).s).toBe(brute(x, y));
    }
    const x = Array.from({ length: 100 }, (_, i) => (i % 9 === 0 ? Infinity : i % 11 === 0 ? -Infinity : i % 13));
    const y = Array.from({ length: 100 }, (_, i) => (i % 10 === 0 ? Infinity : (i * 7) % 17));
    expect(kendall(x, y).s).toBe(brute(x, y));
  });
  it("is fast for 200000 observations", () => {
    setSeed(1);
    const n = 200000;
    const u = runif(2 * n);
    const x = Array.from(u.slice(0, n));
    const y = Array.from(u.slice(n));
    const t = Date.now();
    const r = cor(x, y, { method: "kendall" });
    expect(Number.isFinite(r)).toBe(true);
    noteTime(Date.now() - t, 5000);
  });
});
