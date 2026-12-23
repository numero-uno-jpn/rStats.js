// 1.49.2, review 3 htest5 H5-1, H5-2, H5-3, H5-12: mcreg with slopes of -1, tied slopes and points on the line that the
// rounding of decimal data hides. The expected values come from integers, whose differences and products are exact.
import { describe, expect, it } from "vitest";
import { mcreg, qnorm, type McregResult } from "../src/index.js";

function generator(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Whole numbers x (30 to 90) and y = x + error, as one-decimal data times 10 */
function sample(r: () => number, n: number, sd = 3): [number[], number[]] {
  const x = Array.from({ length: n }, () => 30 + Math.floor(r() * 61));
  const y = x.map((v) => Math.max(0, Math.round(v + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()))));
  return [x, y];
}
const near = (a: number, b: number, tol = 1e-11): void => {
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return;
  expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
};

/** Passing and Bablok (1983) on whole numbers: slopes as fractions, compared exactly. Slopes of -1 left out, C as published */
function passingBablok(x: number[], y: number[], level = 0.95): { slope: number; ci: [number, number]; e: number } {
  const n = x.length;
  const s: [number, number][] = [];
  let [e, tau] = [0, 0];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) tau += Math.sign(x[j]! - x[i]!) * Math.sign(y[j]! - y[i]!);
  const sign = tau >= 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let [dx, dy] = [x[j]! - x[i]!, y[j]! - y[i]!];
      if (dx === 0 && dy === 0) continue;
      if (dx < 0) [dx, dy] = [-dx, -dy];
      if (dx === 0) dy = sign;
      if (dx !== 0 && dy === -sign * dx) e++;
      else s.push([dy, dx]);
    }
  }
  // (a/b < c/d, b and d >= 0; vertical slopes are ±1/0)
  s.sort(([a, b], [c, d]) => (b === 0 && d === 0 ? a - c : a * d - c * b));
  const k = s.filter(([a, b]) => (sign > 0 ? a < -b : a > b)).length;
  const N = s.length;
  const at = (m: number): number => {
    // the middle of position m/2 (m odd: (m + 1)/2)
    const one = (i: number): number => (i < 1 || i > N ? NaN : s[i - 1]![1] === 0 ? s[i - 1]![0] * Infinity : s[i - 1]![0] / s[i - 1]![1]);
    return m % 2 !== 0 ? one((m + 1) / 2) : Math.tan((Math.atan(one(m / 2)) + Math.atan(one(m / 2 + 1))) / 2);
  };
  const c = Math.round(qnorm((1 + level) / 2) * Math.sqrt((n * (n - 1) * (2 * n + 5)) / 18));
  const shift = 2 * sign * k;
  const ci: [number, number] = [at(N - c + shift), at(N + c + shift)];
  return { slope: at(N + shift), ci: ci.some(Number.isNaN) ? [-Infinity, Infinity] : ci, e };
}
const vertical = (v: number): number => (Math.abs(v) > 1e15 ? Math.sign(v) * Infinity : v);

describe("Passing-Bablok: a slope of -1 in decimal data (H5-1)", () => {
  it("the reviewer's data", () => {
    const x = [8.8, 6.7, 3.8, 3.7, 6.6, 2.8, 8.5, 7.3];
    const y = [9.2, 6.8, 3.6, 3.7, 5.8, 2.7, 8, 7.2];
    const r = mcreg(x, y);
    expect(r.slope.estimate).toBeCloseTo(31 / 30, 12);
    expect(r.intercept.estimate).toBeCloseTo(-0.26, 12);
    expect(r.slope.confInt[0]).toBeCloseTo(0.81579, 5);
    expect(r.slope.confInt[1]).toBeCloseTo(1.15789, 5);
  });
  it("equals the exact computation on whole numbers, in tenths and hundredths, also with a negative correlation", () => {
    const r = generator(7);
    let ones = 0;
    for (let i = 0; i < 400; i++) {
      const [x, up] = sample(r, [6, 8, 10, 20, 30][i % 5]!);
      const y = i % 4 === 3 ? up.map((v) => Math.max(0, 120 - v)) : up;
      const want = passingBablok(x, y);
      if (want.e > 0) ones++;
      for (const unit of [1, 10, 100]) {
        const got = mcreg(x.map((v) => v / unit), y.map((v) => v / unit));
        near(got.slope.estimate, want.slope);
        near(vertical(got.slope.confInt[0]), want.ci[0]);
        near(vertical(got.slope.confInt[1]), want.ci[1]);
      }
    }
    expect(ones).toBeGreaterThan(100);
  });
  it("PaBaLarge: the same in tenths, also with -1 and 1 on the border of a class", () => {
    const r = generator(17);
    for (let i = 0; i < 120; i++) {
      const [x, y] = sample(r, 20);
      const nBins = [1e6, 10, 1002][i % 3]!;
      const a = mcreg(x, y, { methodReg: "PaBaLarge", nBins });
      const b = mcreg(x.map((v) => v / 10), y.map((v) => v / 10), { methodReg: "PaBaLarge", nBins });
      near(b.slope.estimate, a.slope.estimate);
      near(b.slope.confInt[0], a.slope.confInt[0]);
      near(b.slope.confInt[1], a.slope.confInt[1]);
      if (nBins === 1e6) expect(Math.abs(a.slope.estimate - passingBablok(x, y).slope)).toBeLessThan(1e-4);
    }
  });
});

describe("the interval's positions with slopes of -1 (H5-12)", () => {
  it("few points", () => {
    const x = [21, 26, 26, 28, 24], y = [23, 27, 22, 26, 24];
    // 9 slopes without the one of -1, C = 8: the 1st and the 9th
    const r = mcreg(x, y);
    expect(passingBablok(x, y).ci).toEqual([-0.5, Infinity]);
    expect(r.slope.confInt[0]).toBeCloseTo(-0.5, 14);
    expect(vertical(r.slope.confInt[1])).toBe(Infinity);
  });
});

describe("Theil-Sen and equivariant Passing-Bablok: tied slopes (H5-2)", () => {
  const x = [47, 29, 40, 63, 29, 54, 73, 40], y = [43, 29, 34, 65, 31, 53, 71, 36];
  it("the reviewer's data: one standard error in every unit and slope measure", () => {
    for (const unit of [1, 10, 100]) {
      for (const slopeMeasure of ["radian", "tangent"]) {
        const r = mcreg(x.map((v) => v / unit), y.map((v) => v / unit), { methodReg: "TS", slopeMeasure });
        expect(r.slope.se).toBeCloseTo(0.14985, 5);
      }
    }
  });
  it("whole numbers and tenths, radian and tangent where the two middle slopes are equal", () => {
    const r = generator(23);
    let measures = 0;
    for (let i = 0; i < 300; i++) {
      const [u, v] = sample(r, [8, 12, 20][i % 3]!);
      for (const methodReg of ["TS", "PBequi"]) {
        const run = (unit: number, slopeMeasure: string): McregResult => mcreg(u.map((w) => w / unit), v.map((w) => w / unit), { methodReg, slopeMeasure });
        const a = run(1, "radian");
        const b = run(10, "radian");
        near(b.slope.estimate, a.slope.estimate);
        near(b.slope.se, a.slope.se);
        near(b.intercept.se, a.intercept.se / 10);
        near(b.xmean, a.xmean / 10, 1e-9);
        const t = run(1, "tangent");
        if (Math.abs(t.slope.estimate - a.slope.estimate) < 1e-13) {
          near(t.slope.se, a.slope.se);
          near(t.intercept.se, a.intercept.se);
          measures++;
        }
      }
    }
    expect(measures).toBeGreaterThan(100);
  });
});

describe("cusum: points on the line (H5-3)", () => {
  it("the reviewer's data: 2 above, 3 below, 3 on the line", () => {
    const r = mcreg([4.9, 3.1, 4.6, 3, 8.8, 6.2, 5.2, 5.5], [4.4, 3.4, 4.3, 3.8, 9.1, 6.5, 5.2, 6]);
    expect(r.cusum).toMatchObject({ nPos: 2, nNeg: 3 });
  });
  it("equals the exact residuals and order", () => {
    const r = generator(31);
    let checked = 0;
    for (let i = 0; i < 400; i++) {
      const [x, y] = sample(r, [7, 9, 15, 21][i % 4]!);
      const n = x.length;
      const slopes: [number, number][] = [];
      for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) if (x[k] !== x[j]) slopes.push([y[k]! - y[j]!, x[k]! - x[j]!]);
      const whole = mcreg(x, y);
      // b = p / q where the estimate is one of the slopes; an odd number of points: the median residual is one of them
      const s = slopes.find(([p, q]) => Math.abs(p / q - whole.slope.estimate) < 1e-13);
      if (s === undefined || s[0] === 0) continue;
      const [p, q] = s[1] < 0 ? [-s[0], -s[1]] : s;
      const e = x.map((v, j) => q * y[j]! - p * v);
      const mid = [...e].sort((a, b) => a - b)[(n - 1) / 2]!;
      const sg = e.map((v) => Math.sign(v - mid));
      const [up, down] = [sg.filter((v) => v > 0).length, sg.filter((v) => v < 0).length];
      const d = x.map((v, j) => (p * y[j]! + q * v) * Math.sign(p));
      let [c, max] = [0, 0];
      for (const j of x.map((_, k) => k).sort((a, b) => d[a]! - d[b]! || a - b)) {
        c += sg[j]! > 0 ? Math.sqrt(down / up) : sg[j]! < 0 ? -Math.sqrt(up / down) : 0;
        max = Math.max(max, Math.abs(c));
      }
      for (const unit of [1, 10]) {
        const got = mcreg(x.map((v) => v / unit), y.map((v) => v / unit)).cusum!;
        expect([got.nPos, got.nNeg], `#${i} / ${unit}`).toEqual([up, down]);
        expect(got.maxCusum, `#${i} / ${unit}`).toBeCloseTo(max, 10);
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(150);
  });
});
