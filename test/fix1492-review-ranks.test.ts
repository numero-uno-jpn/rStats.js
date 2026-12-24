// Values computed from the data that differ only by floating-point rounding are ties in the rank tests (1.49.2, block J5;
// experiments/fix1492/J5). The reference is the same data as integers (or in exact arithmetic), whose differences have no
// rounding.
import { describe, expect, it } from "vitest";
import { ansariTest, flignerTest, pairwiseWilcoxTest, quadeTest, setWarningHandler, wilcoxTest, wilcoxTOST } from "../src/index.js";
import { minus, minusPaired, roundedData, tieMagnitudes, tieRounded } from "../src/internal/roundingTies.js";
import { decimalIntegers, flignerStatistics, midRanks } from "./helpers/exactRanks.js";

setWarningHandler(() => undefined);

/** A small generator of integers 0..m-1 (no package random numbers, so that the data do not change with them) */
const generator = (seed: number) => {
  let s = seed;
  return (m: number): number => {
    s = (s * 48271) % 2147483647;
    return s % m;
  };
};
const ints = (r: (m: number) => number, n: number, m: number, from = 0): number[] => Array.from({ length: n }, () => from + r(m));
const near = (a: number, b: number, tol: number, what = ""): void => {
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return;
  expect(Math.abs(a - b), `${what}: ${a} vs ${b}`).toBeLessThanOrEqual(tol);
};
/** Integers in another unit: k / 10, k / 1000, k * 0.1 (a second rounding), k * 1e-12, k * 1e200 */
const UNITS: [string, number, (v: number) => number][] = [
  ["/10", 0.1, (v) => v / 10],
  ["/1000", 0.001, (v) => v / 1000],
  ["*0.1", 0.1, (v) => v * 0.1],
  ["/1e12", 1e-12, (v) => v / 1e12],
  ["*1e200", 1e200, (v) => v * 1e200],
];

describe("wilcoxTest: the result does not depend on the unit", () => {
  const x = [36.5, 36.8, 37.1, 36.4, 38.2, 37.7, 36.9, 39.1, 37.4, 36.6];
  const y = [36.3, 36.9, 36.8, 36.5, 37.9, 37.4, 36.7, 39.0, 37.5, 36.3];
  const ten = (v: readonly number[]): number[] => v.map((u) => Math.round(u * 10));
  it("paired: V is the sum of the exact mid-ranks, p their permutation p-value", () => {
    const r = wilcoxTest(x, y, { paired: true });
    const xi = decimalIntegers([...x, ...y]);
    const d = x.map((_, i) => xi[i]! - xi[x.length + i]!);
    const ranks = midRanks(d.map((v) => (v < 0n ? -v : v)));
    const V = d.reduce((s, v, i) => s + (v > 0n ? ranks[i]! : 0), 0);
    expect(r.statistic).toBe(V);
    // all 2^10 sign choices
    const total = ranks.reduce((s, v) => s + v, 0);
    let tail = 0;
    for (let b = 0; b < 1024; b++) {
      const s = ranks.reduce((t, v, i) => t + ((b >> i) & 1 ? v : 0), 0);
      if (V > total / 2 ? s >= V : s <= V) tail++;
    }
    near(r.pValue, Math.min(1, (2 * tail) / 1024), 1e-14);
    expect(r.pValue).toBe(wilcoxTest(ten(x), ten(y), { paired: true }).pValue);
  });
  for (const [name, unit, scale] of UNITS) {
    it(`random integers against the same data ${name}: p, statistic, interval`, () => {
      const r = generator(7);
      for (let k = 0; k < 120; k++) {
        const n = 6 + r(8);
        const a = ints(r, n, 25, 350);
        const b = ints(r, n, 25, 350);
        const c = ints(r, 5 + r(6), 25, 350);
        for (const exact of [true, false]) {
          for (const [o, second] of [[{ paired: true }, b], [{ paired: true, mu: 3 }, b], [{ mu: 2 }, c], [{ mu: 361 }, undefined]] as const) {
            const run = (f: (v: number) => number, one: number) => {
              const opts = { ...o, ...("mu" in o ? { mu: f(o.mu) } : {}), exact, confInt: true, tolRoot: 1e-9 * one };
              try {
                return second === undefined ? wilcoxTest(a.map(f), opts) : wilcoxTest(a.map(f), second.map(f), opts);
              } catch (e) {
                return (e as Error).message;
              }
            };
            const whole = run((v) => v, 1);
            const part = run(scale, unit);
            const what = `${name} #${k} ${JSON.stringify(o)} ${exact}`;
            if (typeof whole === "string" || typeof part === "string") {
              expect(part, what).toEqual(whole);
              continue;
            }
            expect(part.statistic, what).toBe(whole.statistic);
            near(part.pValue, whole.pValue, 1e-13, what);
            near(part.confLevel!, whole.confLevel!, 1e-13, what);
            if (exact) for (const e of [0, 1] as const) near(part.confInt![e] / unit, whole.confInt![e], 1e-10, what);
          }
        }
      }
    });
  }
  it("the exact interval of data of 1e200 (the point outside all averages was A_1 - 1 = A_1)", () => {
    const a = [1, 2, 2, 3, 4, 6, 7, 9];
    const whole = wilcoxTest(a, { confInt: true, confLevel: 0.9 });
    const part = wilcoxTest(a.map((v) => v * 1e200), { confInt: true, confLevel: 0.9 });
    expect(whole.confInt![0]).toBeGreaterThan(-Infinity);
    for (const e of [0, 1] as const) near(part.confInt![e] / 1e200, whole.confInt![e], 1e-12);
    expect(part.confLevel).toBe(whole.confLevel);
  });
  it("digitsRank: Infinity ranks the differences as computed (R's default), a finite value as before", () => {
    // the ranks of the computed doubles
    const d = x.map((v, i) => v - y[i]!);
    const ranks = midRanks(d.map(Math.abs));
    const V = d.reduce((s, v, i) => s + (v > 0 ? ranks[i]! : 0), 0);
    expect(wilcoxTest(x, y, { paired: true, digitsRank: Infinity }).statistic).toBe(V);
    expect(wilcoxTest(x, y, { paired: true, digitsRank: Infinity }).pValue).not.toBe(wilcoxTest(x, y, { paired: true }).pValue);
    expect(wilcoxTest(x, y, { paired: true, digitsRank: 7 }).pValue).toBe(wilcoxTest(x, y, { paired: true }).pValue);
    // pairwiseWilcoxTest passes it on
    const g = [...x.map(() => "b"), ...y.map(() => "a")];
    const pw = (o: object): number => pairwiseWilcoxTest([...x, ...y], g, { paired: true, pAdjustMethod: "none", ...o }).pValue[0]![0]!;
    expect(pw({})).toBe(wilcoxTest(x, y, { paired: true }).pValue);
    expect(pw({ digitsRank: Infinity })).toBe(wilcoxTest(x, y, { paired: true, digitsRank: Infinity }).pValue);
  });
  it("data as given are not changed: neighbouring doubles stay distinct without a computation", () => {
    const u = 1 + Number.EPSILON;
    expect(wilcoxTest([1, u, 3], [0.5, 2, 5]).statistic).toBe(wilcoxTest([1, 1.1, 3], [0.5, 2, 5]).statistic);
    expect(wilcoxTest([-1, u, 3, 4]).pValue).toBe(wilcoxTest([-1, 1.1, 3, 4]).pValue);
  });
  it("a difference in the 15th digit is kept", () => {
    // the magnitudes from mu, 0.1 and 0.10000000000001 apart from each other in the 15th digit of the data
    const near1 = wilcoxTest([1.1, 0.89999999999999, 1.3, 1.5, 0.6], { mu: 1 });
    expect(near1.statistic).toBe(wilcoxTest([1.1, 0.88, 1.3, 1.5, 0.6], { mu: 1 }).statistic);
    expect(wilcoxTest([1.1, 0.9, 1.3, 1.5, 0.6], { mu: 1 }).statistic).toBe(wilcoxTest([11, 9, 13, 15, 6], { mu: 10 }).statistic);
  });
  it("infinite values and equal huge values", () => {
    expect(wilcoxTest([Infinity, 1.3, 1.1, 0.9], { mu: 1 }).statistic).toBe(wilcoxTest([100, 13, 11, 9], { mu: 10 }).statistic);
    const big = [2.7e200, 7.9e198, 4.7e199];
    // x equal to y: the differences are 0 exactly, all below mu
    expect(wilcoxTest(big, big, { paired: true, mu: 0.01 }).statistic).toBe(0);
    expect(wilcoxTest(big, big, { paired: true, mu: 0.01 }).pValue).toBe(0.25);
  });
});

describe("tieRounded", () => {
  it("does not chain: a group's error intervals share a point", () => {
    const e = [1, 1, 1, 1, 1];
    expect(tieRounded({ value: [0, 1.5, 3, 4.5, 6], error: e })).toEqual([0, 0, 3, 3, 6]);
    // a wide error does not tie its neighbours to each other
    expect(tieRounded({ value: [1, 1.5, 2], error: [2, 0.01, 0.01] })).toEqual([1, 1, 2]);
    expect(tieRounded({ value: [-Infinity, 1, Infinity, Infinity], error: [1, 1, 1, 1] })).toEqual([-Infinity, 1, Infinity, Infinity]);
  });
  it("the bound follows the operands, not the result", () => {
    const d = minusPaired([36.5, 36.8, 0.2], [36.3, 36.6, 0]);
    expect(new Set(d.value).size).toBe(3);
    expect(new Set(tieRounded(d)).size).toBe(1);
    expect(tieMagnitudes(minus(minusPaired([36.5, 36.1], [36.3, 36.4]), 0.2))[0]).toBe(0);
    // integers have no rounding: nothing ties, at any size
    expect(tieRounded(minus(roundedData([2 ** 52, 2 ** 52 + 1]), 1))).toEqual([2 ** 52 - 1, 2 ** 52]);
  });
});

describe("wilcoxTOST: the result does not depend on the unit", () => {
  it("the report's examples (H2-3)", () => {
    const x = [36.5, 36.8, 37.1, 36.4, 38.2, 37.7, 36.9, 39.1, 37.4, 36.6];
    const y = [36.3, 36.9, 36.8, 36.5, 37.9, 37.4, 36.7, 39.0, 37.5, 36.3];
    const a = wilcoxTOST(x, y, { paired: true, eqb: 0.3 });
    const b = wilcoxTOST(x.map((v) => Math.round(v * 10)), y.map((v) => Math.round(v * 10)), { paired: true, eqb: 3 });
    // every difference is at most the bound: V of the upper test is 0
    expect([a.upper.statistic, b.upper.statistic]).toEqual([0, 0]);
    near(a.pValue, b.pValue, 1e-15);
    const raw = wilcoxTOST(x, y, { paired: true, eqb: 0.3, digitsRank: Infinity });
    expect(raw.upper.statistic).toBe(10);
    near(raw.upper.pValue, 0.0402, 5e-5);
  });
  it("random sets, with mu, all designs and the effect size", () => {
    const r = generator(11);
    const outcome = (f: () => ReturnType<typeof wilcoxTOST>): number[] | string => {
      try {
        const t = f();
        return [t.test.statistic, t.test.pValue, t.lower.statistic, t.lower.pValue, t.upper.statistic, t.upper.pValue, t.ses.estimate, ...t.ses.confInt];
      } catch (e) {
        return (e as Error).message;
      }
    };
    for (let k = 0; k < 200; k++) {
      const a = ints(r, 12, 20, 30);
      const b = ints(r, 12, 20, 30);
      const mu = r(4);
      for (const f of [(v: number) => v / 10, (v: number) => v / 100]) {
        for (const paired of [true, false]) {
          const p = outcome(() => wilcoxTOST(a.map(f), b.map(f), { paired, eqb: f(2), mu: f(mu) }));
          const q = outcome(() => wilcoxTOST(a, b, { paired, eqb: 2, mu }));
          if (typeof q === "string") expect(p).toBe(q);
          else q.forEach((v, i) => near((p as number[])[i]!, v, 1e-13, `#${k} ${i}`));
        }
        const p = outcome(() => wilcoxTOST(a.map(f), undefined, { eqb: f(3), mu: f(39) }));
        const q = outcome(() => wilcoxTOST(a, undefined, { eqb: 3, mu: 39 }));
        if (typeof q === "string") expect(p).toBe(q);
        else q.forEach((v, i) => near((p as number[])[i]!, v, 1e-13, `#${k} one ${i}`));
      }
    }
  });
  it("digitsRank applies to the tests and to the effect size", () => {
    const x = [1.234, 2.345, 3.456, 0.987, 1.876];
    const y = [1.13, 2.446, 3.1, 1.187, 1.576];
    const r = wilcoxTOST(x, y, { paired: true, eqb: 0.5, digitsRank: 2 });
    const d = x.map((v, i) => Number((v - y[i]!).toPrecision(2)));
    expect(r.test.pValue).toBe(wilcoxTOST(d, undefined, { eqb: 0.5, digitsRank: Infinity }).test.pValue);
    expect(r.ses.estimate).toBe(wilcoxTOST(d, undefined, { eqb: 0.5, digitsRank: Infinity }).ses.estimate);
    expect(r.ses.estimate).not.toBe(wilcoxTOST(x, y, { paired: true, eqb: 0.5 }).ses.estimate);
  });
});

describe("flignerTest", () => {
  it("equal deviations everywhere: 0/0, not p = 0 (htest6 H1)", () => {
    for (const g of [[[0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 0, 1, 1, 0]], [[1, 1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 2, 2, 2], [3, 3, 3, 3, 3, 3, 3]], [[0.1, 0.3], [2.2, 2.4]]]) {
      const r = flignerTest(g);
      expect([r.statistic, r.pValue]).toEqual([NaN, NaN]);
    }
    for (let n = 2; n <= 14; n++) for (let m = 2; m <= 14; m++) expect(flignerTest([new Array<number>(n).fill(1), new Array<number>(m).fill(2)]).pValue).toBeNaN();
  });
  it("the statistic is that of the exact ranks, in every unit (H2)", () => {
    const g = [[11, 13, 14, 16, 19], [22, 24, 27, 28, 31], [5, 9, 13, 18, 24]];
    near(flignerTest(g).statistic, 3.31562, 5e-6);
    near(flignerTest(g.map((v) => v.map((u) => u / 10))).statistic, flignerTest(g).statistic, 1e-14);
    const r = generator(5);
    for (let k = 0; k < 200; k++) {
      const w = [ints(r, 6, 40), ints(r, 7, 40), ints(r, 8, 40)];
      const want = flignerStatistics(w).exact;
      near(flignerTest(w).statistic, want, 1e-12);
      for (const [name, , f] of UNITS) near(flignerTest(w.map((v) => v.map(f))).statistic, want, 1e-12, `${name} #${k}`);
    }
  });
});

describe("quadeTest: ties among the block ranges (htest6 H3)", () => {
  it("does not depend on the unit", () => {
    const y = [[3, 1, 2], [5, 7, 6], [11, 14, 12], [8, 9, 10], [23, 21, 26]];
    near(quadeTest(y).statistic, 0.77477, 5e-6);
    near(quadeTest(y.map((v) => v.map((u) => u / 10))).statistic, quadeTest(y).statistic, 1e-14);
    const r = generator(3);
    for (let k = 0; k < 200; k++) {
      const w = Array.from({ length: 7 }, () => ints(r, 4, 15, 1));
      for (const [name, , f] of UNITS) near(quadeTest(w.map((v) => v.map(f))).statistic, quadeTest(w).statistic, 1e-10, `${name} #${k}`);
    }
  });
});

describe("ansariTest: exact interval with equal ratios (htest2 H2-10)", () => {
  it("does not depend on the unit", () => {
    const r = generator(13);
    let compared = 0;
    for (let k = 0; k < 400; k++) {
      const all = [...new Set(ints(r, 40, 120, 1))].slice(0, 13).map((v, i) => (i % 2 === 0 ? v : -v));
      const a = all.slice(0, 6);
      const b = all.slice(6);
      const whole = ansariTest(a, b, { confInt: true });
      for (const [name, , f] of UNITS) {
        const part = ansariTest(a.map(f), b.map(f), { confInt: true });
        for (const e of [0, 1] as const) near(part.confInt![e], whole.confInt![e], 1e-10, `${name} #${k}`);
        near(part.estimate as number, whole.estimate as number, 1e-10, `${name} #${k}`);
        compared++;
      }
    }
    expect(compared).toBe(2000);
  });
});
