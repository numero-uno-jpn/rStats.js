// 1.49.2, review 3 htest5 H5-4, H5-13: ICC with missing ratings: the lowest minimum of the restricted likelihood, and
// additive ratings (residual variance 0). The criterion here is computed from the dense covariance matrix
import { describe, expect, it } from "vitest";
import { ICC } from "../src/index.js";

const N = NaN;
type Cells = { i: number; j: number; y: number }[];
const cellsOf = (x: number[][]): Cells => x.flatMap((r, i) => r.flatMap((y, j) => (Number.isNaN(y) ? [] : [{ i, j, y }])));

/** -2 log restricted likelihood (without its constant) of the variances (subject, rater, residual), from the dense covariance matrix */
function criterion(c: Cells, s: number, r: number, e: number): number {
  const m = c.length;
  const V = c.map((a, p) => c.map((b, q) => (a.i === b.i ? s : 0) + (a.j === b.j ? r : 0) + (p === q ? e : 0)));
  const L = V.map((v) => v.map(() => 0));
  let log = 0;
  for (let p = 0; p < m; p++) {
    for (let q = 0; q <= p; q++) {
      let v = V[p]![q]!;
      for (let l = 0; l < q; l++) v -= L[p]![l]! * L[q]![l]!;
      if (p === q) {
        L[p]![p] = Math.sqrt(v);
        log += Math.log(v);
      } else L[p]![q] = v / L[q]![q]!;
    }
  }
  const solve = (b: number[]): number[] => {
    const w: number[] = [];
    b.forEach((v, p) => w.push((v - w.reduce((u, z, l) => u + L[p]![l]! * z, 0)) / L[p]![p]!));
    return w;
  };
  const [one, y] = [solve(c.map(() => 1)), solve(c.map((v) => v.y))];
  const dot = (a: number[], b: number[]): number => a.reduce((u, v, l) => u + v * b[l]!, 0);
  const xx = dot(one, one);
  return log + Math.log(xx) + dot(y, y) - dot(one, y) ** 2 / xx;
}
const variancesOf = (x: number[][]): [number, number, number] => {
  const v = ICC(x).variances!;
  return [v.subject, v.rater, v.residual];
};

describe("ICC with missing ratings", () => {
  it("finds the lowest minimum of the criterion (H5-4)", () => {
    const x = [[18, N], [N, -9.1], [-15.9, -5.4], [-5.3, 5], [N, 1.5]];
    const [s, r, e] = variancesOf(x);
    expect(criterion(cellsOf(x), s, r, e)).toBeLessThan(30.573 + 1e-3);
    expect(s).toBeCloseTo(215.9, 0);
    expect(r).toBeCloseTo(54.1, 0);
    const y = [[N, -69.6, -71.5], [27, N, 28.5], [13.5, N, 15.3], [-27.7, N, N]];
    const [s2, r2, e2] = variancesOf(y);
    expect(criterion(cellsOf(y), s2, r2, e2)).toBeLessThan(31.228 + 1e-3);
    expect(r2).toBeCloseTo(3.11, 1);
  });
  it("no point of a grid is lower, for sparse random tables", () => {
    let state = 5;
    const random = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
    let tables = 0;
    while (tables < 60) {
      const [n, k] = [3 + Math.floor(6 * random()), 2 + Math.floor(3 * random())];
      const rater = Array.from({ length: k }, () => 10 * random());
      const x = Array.from({ length: n }, () => {
        const s = 40 * random();
        return rater.map((v) => (random() < 0.4 ? N : Math.round(10 * (s + v + 3 * random())) / 10));
      });
      const c = cellsOf(x);
      const [S, K] = [new Set(c.map((v) => v.i)).size, new Set(c.map((v) => v.j)).size];
      if (S < 3 || K < 2 || c.length < S + K + 1 || c.length === n * k) continue;
      tables++;
      const [s, r, e] = variancesOf(x);
      if (e === 0) continue;
      const own = criterion(c, s, r, e);
      const total = s + r + e;
      for (const a of [0, 1e-3, 0.03, 0.1, 0.3, 1, 3]) for (const b of [0, 1e-3, 0.03, 0.1, 0.3, 1, 3]) for (const d of [1e-4, 1e-3, 1e-2, 0.1, 0.3, 1]) {
        expect(criterion(c, a * total, b * total, d * total), JSON.stringify(x)).toBeGreaterThan(own - 1e-6);
      }
    }
  });
});

describe("ICC with missing ratings and a residual variance of 0 (H5-13)", () => {
  const x = [[N, 52], [48, 54], [44, N], [51, N], [46, 52], [41, 47]];
  it("one connected table: the variances of the effects, whatever the unit, the origin and the order", () => {
    // the subjects' values at rater 1: 46, 48, 44, 51, 46, 41 (variance 11.6), the raters' 0 and 6 (variance 18)
    const [s, r, e] = variancesOf(x);
    expect([s, r, e]).toEqual([expect.closeTo(11.6, 10), expect.closeTo(18, 10), 0]);
    const icc = (y: number[][]): number[] => ICC(y).results.map((v) => v.ICC);
    const want = icc(x);
    expect(want[1]).toBeCloseTo(11.6 / 29.6, 10);
    expect(want[2]).toBe(1);
    const same = (y: number[][]): void => icc(y).forEach((v, i) => expect(v).toBeCloseTo(want[i]!, 9));
    same(x.map((v) => v.map((u) => u / 10)));
    same(x.map((v) => v.map((u) => u + 1000)));
    same([...x].reverse());
    same(x.map((v) => [...v].reverse()));
    // the limit is the optimum for a small residual variance
    const c = cellsOf(x);
    for (const [a, b] of [[11.6, 14], [11.6, 23], [9, 18], [15, 18], [9.33, 10.09]]) expect(criterion(c, a!, b!, 1e-6)).toBeGreaterThan(criterion(c, 11.6, 18, 1e-6));
  });
  it("two connected parts: the optimum of the criterion with a small residual variance", () => {
    const y = [[1, 4, N, N], [3, 6, N, N], [8, 11, N, N], [N, N, 5, 3], [N, N, 9, 7], [N, N, 2, 0]];
    const [s, r, e] = variancesOf(y);
    expect(e).toBe(0);
    const c = cellsOf(y);
    const low = criterion(c, s, r, 1e-7);
    for (const a of [0.9, 1, 1.1]) for (const b of [0.9, 1, 1.1]) if (a !== 1 || b !== 1) expect(criterion(c, a * s, b * r, 1e-7)).toBeGreaterThan(low);
  });
  it("raters that agree: 1; subjects that do not differ: an error as with complete ratings", () => {
    const r = ICC([[3, 3, N], [5, N, 5], [N, 8, 8], [1, 1, 1]]);
    expect(r.variances).toMatchObject({ rater: 0, residual: 0 });
    expect(r.variances!.subject).toBeCloseTo(8.916666666666666, 12);
    expect(r.results.map((v) => v.ICC)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(() => ICC([[1, 4, N], [1, N, 6], [N, 4, 6], [1, 4, 6]])).toThrow("every subject has the same ratings");
  });
  it("as many ratings as effects: the same in every unit", () => {
    const y = [[N, 26], [49, 46], [N, 64], [N, 35]];
    const a = variancesOf(y);
    const b = variancesOf(y.map((v) => v.map((u) => u / 10 + 7)));
    a.forEach((v, i) => expect(b[i]! * 100).toBeCloseTo(v, 6));
    expect(ICC(y).results[2]!.F).toBe(ICC(y.map((v) => v.map((u) => u / 10 + 7))).results[2]!.F);
  });
  it("as many ratings as effects: no residual variance of 1e-9 from rounding (it differed between processors)", () => {
    for (const y of [[[N, N, 29], [33, N, N], [39, 30, N], [72, N, 63]], [[42, N], [N, 45], [N, 49], [48, 58], [26, N]], [[56, N], [62, 62], [48, N], [N, 20], [12, N]]]) {
      const a = ICC(y).results.map((v) => v.ICC);
      for (const u of [(v: number) => v / 10 + 7, (v: number) => v * 3, (v: number) => v / 7]) {
        const b = ICC(y.map((r) => r.map(u))).results;
        b.forEach((v, i) => expect(v.ICC).toBeCloseTo(a[i]!, 6));
        // (Infinity but where the raters agree: the least residual variance above the rounding)
        expect(b[2]!.F).toBeGreaterThan(1e9);
      }
    }
  });
  it("no subject with two ratings is an error, as in psych: the value depended on the unit", () => {
    expect(() => ICC([[24, N], [N, 30], [26, N], [58, N], [26, N]])).toThrow("no subject has two ratings");
  });
});
