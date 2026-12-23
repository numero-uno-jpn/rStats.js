// 1.49.2, round 2 causalpower: C3 and C8 (ckmeans, weights 0), C4 (a table of dissimilarities), C6 and C11 (callbacks)
import { describe, expect, it } from "vitest";
import * as R from "../src/index.js";
import { ckmeans, isoMDS, sammon } from "../src/entries/multivariate.js";

describe("values of weight 0 do not count (C3, C8)", () => {
  let seed = 11;
  const u = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  it("k, the others' clusters and the BIC are those without them, in every order of the rows", () => {
    for (let trial = 0; trial < 3000; trial++) {
      const n = 3 + Math.floor(u() * 8);
      const y = Array.from({ length: n }, () => (u() < 0.35 ? 0 : 1 + Math.floor(u() * 3)));
      // (some of weight 0 far from the others)
      const x = y.map((v) => Math.round(u() * 12) / 10 + (v === 0 && u() < 0.1 ? 1e300 : 0));
      const keep = x.map((_, i) => i).filter((i) => y[i]! > 0);
      if (keep.length < 2) continue;
      const k = trial % 2 === 0 ? ([1, 6] as const) : 2;
      if (typeof k === "number" && new Set(keep.map((i) => x[i])).size < k) continue;
      const estimateK = trial % 4 < 2 ? "BIC" : "BIC 3.4.12";
      const r = ckmeans(x, k, { y, estimateK });
      const s = ckmeans(keep.map((i) => x[i]!), k, { y: keep.map((i) => y[i]!), estimateK });
      const label = JSON.stringify({ x, y, k, estimateK });
      // (weights all equal among the others are no weights there, but with weights 0 beside them the sizes are sums)
      if (new Set(keep.map((i) => y[i])).size > 1 || y[keep[0]!] === 1) {
        expect(keep.map((i) => r.cluster[i]), label).toEqual(s.cluster);
        expect(r.bic.length, label).toBe(s.bic.length);
        r.bic.forEach((b, j) => expect(Math.abs(b.bic - s.bic[j]!.bic) <= 1e-8 * Math.max(1, Math.abs(b.bic)), label).toBe(true));
      }
      // the same rows reversed
      const back = ckmeans([...x].reverse(), k, { y: [...y].reverse(), estimateK });
      expect([...back.cluster].reverse(), label).toEqual(r.cluster);
    }
  });
});

describe("a table of dissimilarities is read as a matrix (C4)", () => {
  const P = [[1, 2, 3], [2, 1, 5], [3, 3, 1], [1, 5, 2]];
  const norm = (a: number[]): number => Math.sqrt(a.reduce((s, v) => s + v * v, 0));
  const D = P.map((a) => P.map((b) => 1 - a.reduce((s, v, i) => s + v * b[i]!, 0) / norm(a) / norm(b)));
  const table = (values: number[][]): never => ({ values, rows: null, cols: null }) as never;
  it("with rounding of the diagonal and of the symmetry", () => {
    for (const f of [sammon, isoMDS] as ((d: never) => { stress: number })[]) expect(f(table(D)).stress).toBe(f(D as never).stress);
  });
  it("is refused where it is not symmetric or not finite", () => {
    for (const bad of [D.map((r, i) => r.map((v, j) => (i === 0 && j === 1 ? v * 2 : v))), D.map((r, i) => r.map((v, j) => (i !== j && i + j === 1 ? Infinity : v)))]) {
      expect(() => sammon(table(bad))).toThrow(RangeError);
      expect(() => sammon(bad)).toThrow(RangeError);
    }
  });
});

describe("statistics as callbacks (C6, C11)", () => {
  const B = [[1, 2, 3], [3, 1, 2], [1, 3, 2], [2, 1, 3], [1, 3, 2]];
  type F = (...args: unknown[]) => unknown;
  it("(value, key, object) and Map.forEach with more than one data argument", () => {
    for (const f of [R.frdAllPairsConoverTest, R.frdManyOneNemenyiTest] as unknown as F[]) {
      const expected = f(B);
      expect(f(B, "a", { a: B })).toEqual(expected);
      expect(f(B, 7, new Map([[7, B]]))).toEqual(expected);
      expect(f(B, 1, [0, B])).toEqual(expected);
      for (const rest of [["a"], ["b", { a: B }], [0, [1]], [1, [B]]]) expect(() => f(B, ...rest), JSON.stringify(rest)).toThrow(TypeError);
    }
  });
  it("NaN is itself, and any other number with an array is an error", () => {
    const f = R.pnorm as unknown as F;
    expect([NaN, 1].map(f as never)[0]).toBeNaN();
    expect(f(NaN, 0, [NaN])).toBeNaN();
    expect(f(1, 0, new Float64Array([1]))).toBe(R.pnorm(1));
    for (const rest of [[5, [1, 2]], [1, [1, 2]], [0, [2]]]) expect(() => f(1, ...rest), JSON.stringify(rest)).toThrow(TypeError);
    expect(() => (R.tTest as unknown as F)([1, 2, 3], [4, 5, 7], 5, [1])).toThrow(TypeError);
    // a callback of a map over arrays and typed arrays, and reduce-free forms of the others
    expect(new Float32Array([0.5, 1]).map(f as never)).toEqual(new Float32Array([R.pnorm(Math.fround(0.5)), R.pnorm(1)]));
  });
});
