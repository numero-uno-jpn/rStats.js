// 1.49.2, block F2: linear algebra. Expected values from the decoupled blocks, scale invariance and the definitions.
import { describe, expect, it } from "vitest";
import { eigen } from "../src/linalg/eigen.js";
import { schur } from "../src/linalg/schur.js";
import { prcomp } from "../src/linalg/lu.js";
import { kappa } from "../src/linalg/kappa.js";
import { svd } from "../src/linalg/svd.js";

const graded = (n: number, b: number): number[][] =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Math.cos(3 * i + 7 * j * j + 1) * 10 ** (-b * (i + j))));

describe("eigen and schur of a strongly graded matrix", () => {
  it.each([[18, 5], [30, 4], [22, 4]])("converges for n = %i, grading %i, as for the matrix times 1e70", (n, b) => {
    const A = graded(n, b);
    const big = eigen(A.map((r) => r.map((v) => v * 1e70))).values;
    const got = eigen(A).values;
    // (the eigenvalues below eps of the largest are rounding error in both)
    for (let i = 0; i < 2; i++) expect(Math.abs(got[i]! / (big[i]! / 1e70) - 1)).toBeLessThan(1e-9);
    expect(() => schur(A)).not.toThrow();
  });
});

describe("a 2 x 2 block far smaller than the rest", () => {
  const t = 1e-170;
  it("has its own eigenvalues and eigenvectors", () => {
    const e = eigen([[1, 0, 0], [0, 2 * t, t], [0, t, 3 * t]], { symmetric: false });
    expect(e.values[1]! / t).toBeCloseTo((5 + Math.sqrt(5)) / 2, 12);
    expect(e.values[2]! / t).toBeCloseTo((5 - Math.sqrt(5)) / 2, 12);
    // (A v = lambda v within the block)
    const v = [e.vectors![1]![1]!, e.vectors![2]![1]!];
    expect((2 * v[0]! + v[1]!) / v[0]!).toBeCloseTo((5 + Math.sqrt(5)) / 2, 12);
  });
  it("keeps a complex pair complex", () => {
    const s = schur([[1, 0, 0], [0, t, -t], [0, t, t]]);
    expect(s.valuesIm!.map((v) => v / t)).toEqual([0, expect.closeTo(1, 12), expect.closeTo(-1, 12)]);
  });
});

describe("prcomp with a scale that gives no finite data", () => {
  it.each([[1, 0], [NaN, 1]])("is an error for scale %s, %s", (a, b) => {
    expect(() => prcomp([[1, 2], [2, 1], [3, 5], [4, 3], [5, 9]], { scale: [a, b] })).toThrow(RangeError);
  });
});

describe("kappa with invZ on a matrix of extreme size", () => {
  it("is norm(z) norm(invZ)", () => {
    expect(kappa([[2e100, 0], [0, 1e100]], { exact: true, norm: "I", invZ: [[0.5e-100, 0], [0, 1e-100]] })).toBeCloseTo(2, 12);
  });
});

describe("svd of a matrix without columns", () => {
  it("completes u to an orthogonal basis", () => {
    expect(svd([[], [], []], { nu: 3 }).u).toEqual([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  });
});
