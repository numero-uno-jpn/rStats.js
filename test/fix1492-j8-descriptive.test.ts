// 1.49.2, review 3 descriptive: factanal's scores, missing values as "", values on a border up to rounding, Cpm
import { describe, expect, it } from "vitest";
import {
  boxplotStats, cusum, cut, ecdf, ewma, factanal, mean, paretoChart, processCapability, qcc, quantile, rnorm, setSeed, shewhartRules, solve, xtabs,
} from "../src/index.js";

let state = 17;
const random = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
const whole = (lo: number, hi: number): number => lo + Math.floor((hi - lo + 1) * random());
const times = (a: number[][], b: number[][]): number[][] => a.map((r) => b[0]!.map((_, j) => r.reduce((s, v, k) => s + v * b[k]![j]!, 0)));
const turned = (a: number[][]): number[][] => a[0]!.map((_, j) => a.map((r) => r[j]!));

describe("factanal scores (D1, D4)", () => {
  setSeed(3);
  const n = 400;
  const [e1, e2, noise] = [rnorm(n), rnorm(n), rnorm(8 * n)];
  const f = e1.map((v, i) => [v, 0.5 * v + Math.sqrt(0.75) * e2[i]!]);
  const x = f.map((r, i) => Array.from({ length: 8 }, (_, j) => 0.7 * r[j < 4 ? 0 : 1]! + Math.sqrt(0.51) * noise[8 * i + j]!));
  for (const scores of ["regression", "Bartlett"] as const) {
    it(`${scores}: the scores of a rotation are the unrotated scores turned with the factors`, () => {
      const plain = factanal(x, 2, { rotation: "none", scores });
      for (const rotation of ["varimax", "promax"] as const) {
        const r = factanal(x, 2, { rotation, scores });
        const want = times(plain.scores!, turned(solve(r.rotmat!) as number[][]));
        r.scores!.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - want[i]![j]!)).toBeLessThan(1e-9)));
      }
    });
  }
  it("promax: the regression scores are nearer to the factors than Bartlett's", () => {
    const error = (scores: "regression" | "Bartlett"): number => {
      const s = factanal(x, 2, { rotation: "promax", scores }).scores!;
      const of = (a: number, b: number): number => s.reduce((t, r, i) => t + (r[a]! - f[i]![0]!) ** 2 + (r[b]! - f[i]![1]!) ** 2, 0) / (2 * n);
      return Math.min(of(0, 1), of(1, 0));
    };
    expect(error("regression")).toBeLessThan(error("Bartlett"));
  });
  it("rows as integer typed arrays", () => {
    const rows = [[1, 2, 3], [2, 3, 5], [3, 1, 2], [5, 2, 1], [2, 2, 8], [4, 4, 4], [1, 3, 2]];
    for (const scores of ["regression", "Bartlett"] as const) {
      expect(factanal(rows.map((r) => Int32Array.from(r)) as never, 1, { scores }).scores).toEqual(factanal(rows, 1, { scores }).scores);
    }
  });
});

describe('"" as a missing number (D2, D3)', () => {
  it("paretoChart of named frequencies", () => {
    const r = paretoChart({ a: 3, b: 5, c: "", d: 5 } as never);
    expect(r).toEqual(paretoChart({ a: 3, b: 5, c: null, d: 5 } as never));
    expect(r.cumFrequency).toEqual([5, 10, 13, NaN]);
    expect(r.percentage[0]).toBeCloseTo(500 / 13, 12);
  });
  it("xtabs: the left-hand side and a column of weights", () => {
    const d = { a: ["x", "x", "y"], n: [1, "", 3] } as never;
    expect(xtabs("n ~ a", d).counts).toEqual([NaN, 3]);
    expect(xtabs("~ a", d, { weights: "n" } as never).counts).toEqual([NaN, 3]);
  });
});

describe("control charts (D5, D6, D13, D15)", () => {
  const x = [[52, 52, 53], [52, 52, 53], [52, 51, 52], [53, 50, 51], [51, 53, 50], [50, 52, 52], [53, 50, 50], [53, 52, 50], [52, 52, 50], [52, 53, 52]];
  it("a group mean on the center ends a run in every unit", () => {
    for (const d of [1, 10, 100, 3]) expect(qcc(x.map((r) => r.map((v) => v / d)), { type: "xbar" }).violations.violatingRuns).toEqual([]);
    expect(shewhartRules([1, 1, 1, 1, 0.1 + 0.2, 1, 1, 1], 0.3, { lcl: [-9], ucl: [9] }, { runLength: 4 }).violatingRuns).toEqual([4]);
  });
  it("the runs of whole numbers and of tenths agree", () => {
    for (let t = 0; t < 1500; t++) {
      const g = Array.from({ length: 20 }, () => Array.from({ length: 4 }, () => whole(490, 510)));
      const tenth = g.map((r) => r.map((v) => v / 10));
      for (const type of ["R", "xbar"] as const) {
        // the runs by the definition, in whole numbers: 4 * 20 * mean and the total (R: 20 * range and the sum of ranges)
        const s = g.map((r) => 20 * (type === "R" ? Math.max(...r) - Math.min(...r) : r.reduce((a, b) => a + b, 0)));
        const c = s.reduce((a, b) => a + b, 0) / 20;
        const above: number[] = [], below: number[] = [];
        s.forEach((_, i) => {
          const last = i >= 6 ? s.slice(i - 6, i + 1) : [];
          if (last.length > 0 && last.every((v) => v > c)) above.push(i + 1);
          if (last.length > 0 && last.every((v) => v < c)) below.push(i + 1);
        });
        for (const data of [g, tenth]) expect(qcc(data, { type }).violations.violatingRuns).toEqual([...above, ...below]);
      }
    }
  });
  it("Cpm's interval covers with its confidence level away from the target", () => {
    setSeed(11);
    const [n, d] = [30, 2];
    let covered = 0;
    const runs = 1500;
    const truth = 12 / (6 * Math.sqrt(1 + d * d));
    for (let t = 0; t < runs; t++) {
      const chart = qcc(rnorm(n), { type: "xbar.one", stdDev: "SD" });
      const r = processCapability(chart, [-6, 6], { target: d });
      if (r.indices.lower[4]! <= truth && truth <= r.indices.upper[4]!) covered++;
    }
    expect(covered / runs).toBeGreaterThan(0.93);
    expect(covered / runs).toBeLessThan(0.97);
    // far from the target: no overflow, the interval shrinks to the value
    const far = processCapability(qcc([1, 2, 3, 2, 1], { type: "xbar.one" }), [0, 4], { target: 1e200 });
    expect(far.indices.lower[4]).toBe(far.indices.value[4]);
  });
  it("newdata with rows as typed arrays", () => {
    const plain = qcc([[1, 2], [3, 4]], { type: "xbar", newdata: [[1, 2]] });
    expect(qcc([[1, 2], [3, 4]], { type: "xbar", newdata: [Int32Array.from([1, 2])] as never })).toEqual(plain);
    expect(cusum([[1, 2], [3, 4]], { newdata: [Int32Array.from([1, 2])] as never })).toEqual(cusum([[1, 2], [3, 4]], { newdata: [[1, 2]] }));
  });
  it("cusum and ewma warn where a missing value ends the chart", () => {
    const v = [10, 11, 9, NaN, 10, 18, 20, 22, 10];
    expect(cusum(v).warnings).toContain("the statistic of point 4 is missing: the cumulative sums from that point on are NaN and cannot signal");
    expect(ewma(v).warnings).toContain("the statistic of point 4 is missing: the smoothed values from that point on are NaN and cannot signal");
    expect(cusum(v.filter((u) => !Number.isNaN(u))).warnings).toEqual([]);
  });
});

describe("values on a border up to rounding (D7, D8, D9, D12)", () => {
  it("quantile types 1 to 3: the definition in whole numbers", () => {
    for (const n of [20, 25, 50, 100, 200, 300, 1000]) {
      const x = Array.from({ length: n }, (_, i) => i + 1);
      for (let h = 1; h <= 99; h++) {
        const [j, rest] = [Math.floor((n * h) / 100), (n * h) % 100];
        const at = (k: number): number => Math.min(Math.max(k, 1), n);
        expect(quantile(x, h / 100, { type: 1 })).toBe(at(rest > 0 ? j + 1 : j));
        expect(quantile(x, h / 100, { type: 2 })).toBe(rest > 0 ? at(j + 1) : (at(j) + at(j + 1)) / 2);
        // type 3: the nearest order statistic, the even one at a tie
        const [q, r2] = [Math.floor((2 * n * h - 100) / 200), (((2 * n * h - 100) % 200) + 200) % 200];
        expect(quantile(x, h / 100, { type: 3 })).toBe(at(r2 === 0 && q % 2 === 0 ? q : q + 1));
      }
    }
    expect(ecdf(Array.from({ length: 100 }, (_, i) => i + 1))(7)).toBe(0.07);
  });
  it("boxplotStats and cut give the same for whole numbers and for tenths", () => {
    expect(boxplotStats([25, 20, 26, 20, 18, 21, 14, 24, 20].map((v) => v / 10))).toMatchObject({ out: [], stats: [1.4, 2, 2, 2.4, 2.6] });
    expect(cut([19, 9, 18, 24, 6].map((v) => v / 10), 6)).toEqual([5, 1, 4, 6, 1]);
    let onFence = 0, onBreak = 0;
    for (let t = 0; t < 5000; t++) {
      const x = Array.from({ length: whole(5, 12) }, () => whole(0, 30));
      const w = boxplotStats(x);
      const [, q1, , q3] = w.stats;
      if (x.some((v) => v === q1 - 1.5 * (q3 - q1) || v === q3 + 1.5 * (q3 - q1))) onFence++;
      const [k, lo, span] = [whole(2, 9), Math.min(...x), Math.max(...x) - Math.min(...x)];
      if (span === 0) continue;
      if (x.some((v) => ((v - lo) * k) % span === 0 && v !== lo && v !== lo + span)) onBreak++;
      for (const d of [10, 100, 7]) {
        const y = x.map((v) => v / d);
        expect(boxplotStats(y).out).toEqual(w.out.map((v) => v / d));
        for (const right of [true, false]) {
          const code = x.map((v) => {
            const z = ((v - lo) * k) / span;
            const i = right ? Math.ceil(z) : Math.floor(z) + 1;
            return Math.min(Math.max(i, 1), k);
          });
          expect(cut(y, k, { right })).toEqual(code);
          expect(cut(x, k, { right })).toEqual(code);
        }
      }
    }
    expect(onFence).toBeGreaterThan(50);
    expect(onBreak).toBeGreaterThan(500);
  });
  it("mean with a whole number of values to trim", () => {
    for (const n of [100, 200, 1000]) {
      const x = Array.from({ length: n }, (_, i) => (i + 1) ** 2);
      for (let h = 1; h < 50; h++) {
        const g = Math.floor((n * h) / 100);
        expect(mean(x, { trim: h / 100 })).toBe(mean(x.slice(g, n - g)));
      }
    }
  });
});
