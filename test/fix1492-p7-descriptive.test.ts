// 1.49.2, review 4 distdesc X1 to X6
import { describe, expect, it } from "vitest";
import {
  fromRows, lowess, median, mqcc, pchisq, pf, pivotLonger, pivotWider, qf, quantile, rank, sd, variance,
} from "../src/index.js";

describe("mqcc with newdata as one-column matrices (X1)", () => {
  const col = (v: readonly number[]): number[][] => v.map((z) => [z]);
  const T = (a: readonly (readonly number[])[]): number[][] => a[0]!.map((_, i) => a.map((r) => r[i]!));
  const data = [[1, 2, 4, 3, 5, 2], [2, 1, 3, 5, 4, 6], [3, 1, 2, 2, 5, 1]];
  it("gives the statistics of the rows", () => {
    for (const p of [2, 3]) for (const m of [1, 2, 3, 4]) {
      const D = data.slice(0, p), fresh = [[9, 3, 1, 4], [1, 4, 2, 2], [2, 2, 5, 1]].slice(0, p).map((r) => r.slice(0, m));
      const reference = mqcc(T(D), { newdata: T(fresh) }).newstatistics;
      expect(mqcc(D.map(col), { type: "T2.single", newdata: fresh.map(col) }).newstatistics).toEqual(reference);
      expect(mqcc(T(D), { newdata: fresh.map(col) as never }).newstatistics).toEqual(reference);
      expect(mqcc(D.map(col), { type: "T2.single", newdata: T(fresh) }).newstatistics).toEqual(reference);
    }
  });
  it("the variables are counted", () => {
    expect(() => mqcc(data.map(col), { type: "T2.single", newdata: [col([1, 2, 3]), col([1, 2, 3])] })).toThrow("the 3 variables");
    expect(() => mqcc(data.map(col), { type: "T2.single", newdata: [col([1, 2]), col([1, 2]), col([1])] })).toThrow("all of one length");
  });
});

describe("rank (X2)", () => {
  it("takes naLast in full only", () => {
    expect(rank([3, 1, NaN, 2], { naLast: "keep" })).toEqual([3, 1, NaN, 2]);
    for (const naLast of ["k", "f", "la"]) expect(() => rank([3, 1, NaN, 2], { naLast } as never)).toThrow("must be one of");
  });
});

describe("pf with a huge df1 (X3)", () => {
  // F = (chisq_m / m) / (chisq_n / n) and chisq_m / m is 1 to about sqrt(2 / m): P[F <= q] = P[chisq_n >= n / q]
  const limit = (q: number, n: number, lowerTail: boolean): number => pchisq(n / q, n, { lowerTail: !lowerTail }) as number;
  it("the values of the review", () => {
    expect(pf(1.0000506954380888, 7.118283265762541e37, 2042443876.5917652)).toBeCloseTo(0.9474, 4);
    expect(pf(1.000035787603737, 1.1009072880490642e40, 14049559129.186394)).toBeCloseTo(0.99865, 5);
    expect(pf(1.2434139055102833, 4.383720739369414e30, 243.0811820771804)).toBeCloseTo(0.9888996, 7);
  });
  it("from 1e20 on, both tails, the quantile and a noncentrality", () => {
    for (let e = 20; e <= 60; e++) for (const n of [0.7, 3, 60, 1e4, 1e7, 1e10]) for (const z of [-3, -0.5, 1, 3]) {
      const m = 3 * 10 ** e, q = Math.exp(z * Math.sqrt(2 / n));
      if (n > 1e-14 * m) continue;
      for (const lowerTail of [true, false]) {
        const p = limit(q, n, lowerTail);
        expect(Math.abs(pf(q, m, n, { lowerTail }) / p - 1), `${q} ${m} ${n}`).toBeLessThan(1e-11);
        if (e >= 26) expect(Math.abs(pf(q, m, n, { lowerTail, ncp: 2.5 }) / p - 1)).toBeLessThan(1e-9);
      }
      const p = limit(q, n, true);
      if (p < 0.99) expect(qf(p, m, n) / q).toBeCloseTo(1, 9);
    }
  });
});

describe("statistics as callbacks of (value, key, object) (X4)", () => {
  const groups: Record<string, number[]> = { a: [1, 2], b: [3, 5, 9] };
  const mapValues = (o: Record<string, number[]>, f: (v: number[], k: string, all: unknown) => unknown): unknown[] => Object.keys(o).map((k) => f(o[k]!, k, o));
  it("are called without options", () => {
    for (const f of [sd, variance, median, rank] as unknown as ((v: number[], ...more: unknown[]) => unknown)[]) {
      const expected = Object.values(groups).map((v) => f(v));
      expect(mapValues(groups, f)).toEqual(expected);
      const seen: unknown[] = [];
      new Map(Object.entries(groups)).forEach((v, k, all) => seen.push(f(v, k, all)));
      expect(seen).toEqual(expected);
      expect(Object.values(groups).map(f as never)).toEqual(expected);
    }
  });
  it("every other stray argument is an error", () => {
    const f = sd as unknown as (...args: unknown[]) => unknown;
    const x = groups.a!;
    for (const rest of [["a"], ["b", groups], ["a", { a: [1, 2] }], ["a", {}], ["toString", { toString: 1 }], ["a", new Map([["b", x]])], [1], [1, 2], [true], ["a", null]]) expect(() => f(x, ...rest), JSON.stringify(rest)).toThrow(TypeError);
    // the probabilities of quantile stand there: a key is none
    expect(() => (quantile as unknown as (...args: unknown[]) => unknown)(x, "a", { a: x })).toThrow();
  });
});

describe("lowess with a first fit through most of the points (X5)", () => {
  let seed = 3;
  const u = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  it("does not depend on the units of x and y", () => {
    const x = [0.04015706945210695, 0.15614484436810017, 2.5714285714285716, 2.7638302207924426, 3.87427213601768, 4.363648861180991, 6.221041188109666, 6.571428571428571, 7, 7.61398543138057, 7.978972881101072, 8.920637154951692, 9.274933638516814, 9.627928379923105, 13.571428571428571, 13.714285714285714];
    const y = [-0.38849724178565165, 0.2593301252954098, 1.0141949380670487, -0.12240240312033185, -0.2941581563960023, -0.5013169963572783, 0.38144025254857106, 0.5324082686857543, 1.110826726166409, 0.5135314346265728, 1.236778821258224, 0.5502540468637225, 0.10261985057594661, -0.20179619063783594, 1.0922520690486657, 6.1761393126012045];
    const last = [1, 1e-6, 1e6, 3].map((k) => lowess(x.map((v) => v * k), y, { f: 0.2, iter: 1, delta: 0 }).y[15]!);
    for (const v of last) expect(v).toBeCloseTo(6.1761, 3);
    for (const [f, n] of [[0.1, 16], [0.2, 16], [0.1, 30], [0.2, 30], [0.3, 30]] as const) for (let t = 0; t < 600; t++) {
      const X = Array.from({ length: n }, () => 10 * u()).sort((a, b) => a - b), Y = X.map((v) => Math.sin(v) + u());
      const a = lowess(X, Y, { f }).y, b = lowess(X.map((v) => v * 1e-3), Y.map((v) => v * 1e3), { f }).y;
      expect(Math.max(...a.map((v, i) => Math.abs(v - b[i]! / 1e3)))).toBeLessThan(1e-9);
    }
  });
  it("still turns down an outlier far beyond the other values", () => {
    const X = Array.from({ length: 30 }, (_, i) => i), Y = X.map((v, i) => Math.sin(v) + (i === 15 ? 1e12 : 0));
    expect(Math.max(...lowess(X, Y, { f: 2 / 3 }).y.map(Math.abs))).toBeLessThan(5);
  });
});

describe("\"\" among numbers in fromRows and the pivots (X6)", () => {
  it("is a missing value", () => {
    expect(fromRows([{ a: 1, b: true, c: "" }, { a: "", b: "", c: "x" }, { a: 3, b: false, c: "y" }])).toEqual({ a: [1, null, 3], b: [true, null, false], c: ["", "x", "y"] });
    expect(pivotLonger({ id: [1, 2], a: [3, ""], b: [5, 6] } as never, { cols: ["a", "b"], valuesDropNa: true })).toEqual({ id: [1, 1, 2], name: ["a", "b", "b"], value: [3, 5, 6] });
    expect(pivotWider({ id: [1, 1, 2], name: ["a", "b", "a"], value: [1, "", 3] } as never)).toEqual(pivotWider({ id: [1, 1, 2], name: ["a", "b", "a"], value: [1, null, 3] }));
  });
  it("real text among numbers is an error", () => {
    expect(() => fromRows([{ a: 1 }, { a: "" }, { a: "x" }])).toThrow("mixes");
    expect(() => pivotLonger({ id: [1, 2], a: [3, "x"], b: [5, 6] } as never, { cols: ["a", "b"] })).toThrow("mixes");
  });
});
