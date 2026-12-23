// 1.49.2, third review of linear algebra (experiments/review3/linalg.md). Expected values from equivalent fits, the
// definitions and exact arithmetic by hand.
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { qr, qrQ, qrX } from "../src/linalg/qr.js";
import { det, determinant } from "../src/linalg/solve.js";
import { cbind, rbind } from "../src/linalg/ops.js";

describe("qr: a column that depends exactly on the others is found at a small tolerance (L1)", () => {
  const d = {
    year: [2016, 2022, 2023, 2018, 2021, 2019, 2016, 2015], month: [2, 7, 3, 1, 12, 9, 9, 5],
    day: [18, 17, 18, 2, 7, 21, 4, 1], y: [0, 9, 8, 4, 7, 5, 6, 3],
  };
  const date = d.year.map((v, i) => 10000 * v + 100 * d.month[i]! + d.day[i]!);
  it("glm with date = 10000 year + 100 month + day is the fit without date", () => {
    const f = glm("y ~ year + month + day + date", { ...d, date }, { family: "gaussian" });
    expect(f.rank).toBe(4);
    expect(f.dfResidual).toBe(4);
    // (RSS by the normal equations at 50 digits)
    expect(f.deviance).toBeCloseTo(10.598956951376, 9);
    const g = lm("y ~ year + month + day", d);
    for (let j = 0; j < 4; j++) expect(f.coefficients[j]! / g.coefficients[j]!).toBeCloseTo(1, 8);
    expect(f.coefficients[4]).toBeNaN();
  });
  it("for 150 random sets of dates, three families", () => {
    let s = 12345;
    const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let r = 0; r < 150; r++) {
      const n = 25;
      const year = Array.from({ length: n }, () => 2000 + Math.floor(24 * u())), month = year.map(() => 1 + Math.floor(12 * u())), day = year.map(() => 1 + Math.floor(28 * u()));
      const dt = year.map((v, i) => 10000 * v + 100 * month[i]! + day[i]!);
      const fam = (["gaussian", "poisson", "binomial"] as const)[r % 3]!;
      const y = year.map(() => (fam === "binomial" ? (u() < 0.5 ? 1 : 0) : Math.floor(10 * u())));
      expect(glm("y ~ year + month + day + date", { y, year, month, day, date: dt }, { family: fam }).rank).toBe(4);
    }
  });
  it("a column with a real remainder is kept", () => {
    // the third column leaves 1e-9 of its size (steps of 1e-5, 1e-4): above 1e-11, below 1e-7
    const A = [[1, 0, 1], [0, 1, 1e-5], [0, 0, 1e-9], [0, 0, 0]];
    expect(qr(A, { tol: 1e-11 }).rank).toBe(3);
    expect(qr(A).rank).toBe(2);
  });
});

describe("qr with tol 0 and a zero column (L2)", () => {
  const X = [[0, 0, 1, 2], [0, 0, 2, 1], [0, 0, 0, 2], [0, 0, 0, 2]];
  it("gives an orthogonal Q and X back", () => {
    const q = qr(X, { tol: 0 });
    qrX(q).forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(X[i]![j]!, 13)));
    const Q = qrQ(q);
    for (let i = 0; i < Q[0]!.length; i++) for (let j = 0; j < Q[0]!.length; j++) expect(Q.reduce((a, r) => a + r[i]! * r[j]!, 0)).toBeCloseTo(i === j ? 1 : 0, 13);
  });
});

describe("determinant beyond the range of the elimination (L3)", () => {
  it("does not overflow", () => {
    // -2e616 * 1e-310; log(2e616)
    expect(det([[1e308, 1e308, 0], [1e308, -1e308, 0], [0, 0, 1e-300]])).toBe(-Infinity);
    const d3 = determinant([[1e308, 1e308, 0], [1e308, -1e308, 0], [0, 0, 1e-310]], { logarithm: false });
    expect(d3.sign).toBe(-1);
    expect(d3.modulus / 2e306).toBeCloseTo(1, 12);
    expect(determinant([[1e308, 1e308], [1e308, -1e308]]).modulus).toBeCloseTo(616 * Math.log(10) + Math.LN2, 10);
  });
  it("keeps the digits of multipliers below the doubles", () => {
    expect(det([[1e160, 1e160], [1e-160, -1e-160]])).toBeCloseTo(-2, 12);
    expect(det([[1e200, 1e200], [1e-200, -1e-200]])).toBeCloseTo(-2, 12);
    expect(determinant([[1e200, 1e200], [1e-200, -1e-200]], { logarithm: false }).modulus).toBeCloseTo(2, 12);
  });
  it("a singular matrix stays singular", () => {
    expect(determinant([[1e308, 1e-308], [0, 0]]).modulus).toBe(-Infinity);
  });
});

describe("rbind and a missing value (L4)", () => {
  it("is NaN, as cbind", () => {
    expect(rbind([1, null as unknown as number], [2, 3])).toEqual([[1, NaN], [2, 3]]);
    expect(rbind([[1, "" as unknown as number]], [2, 3])).toEqual([[1, NaN], [2, 3]]);
    expect(cbind([1, null as unknown as number], [2, 3])).toEqual([[1, 2], [NaN, 3]]);
  });
});
