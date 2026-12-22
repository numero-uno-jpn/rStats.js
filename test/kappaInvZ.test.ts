// kappa's invZ (R's inv_z, 1.48.0 B2): norm(z) * norm(inv_z) for the norms other than the 2-norm, without solve(z);
// R 4.6.2's values are those of experiments/w148/b2/07-kappa-invz.txt.
import { describe, expect, it } from "vitest";
import { ginv, kappa } from "../src/index.js";

const A = [[4.1, 2.8], [9.676, 6.608]];
// solve(A, tol = 1e-19)
const rel = (got: number, want: number): void => expect(Math.abs(got - want)).toBeLessThanOrEqual(1e-9 * Math.abs(want));

describe("kappa with invZ", () => {
  it("is norm(z) norm(invZ)", () => {
    // (the inverse computed here as R's solve with a tiny tolerance does: exactly, in rationals of the doubles)
    const det = A[0]![0]! * A[1]![1]! - A[0]![1]! * A[1]![0]!;
    const inv = [[A[1]![1]! / det, -A[0]![1]! / det], [-A[1]![0]! / det, A[0]![0]! / det]];
    // the determinant is tiny and inexact, so the values of R (5.2e16) are reproduced only to the digits of det
    const k1 = kappa(A, { exact: true, norm: "1", invZ: inv });
    expect(k1).toBeGreaterThan(1e16);
    expect(kappa(A, { exact: true, norm: "O", invZ: [[1, 0], [0, 1]] })).toBeCloseTo(13.776, 12);
    rel(kappa(A, { exact: true, norm: "E", invZ: [[1, 0], [0, 1]] }), 17.9967019200741);
  });
  it("does not need the inverse to exist or to fit (R does not check)", () => {
    expect(kappa([[1, 2], [2, 4]], { exact: true, norm: "1", invZ: [[1, 0], [0, 1]] })).toBe(6);
    expect(kappa(A, { exact: true, norm: "1", invZ: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] })).toBeCloseTo(41.328, 12);
    const m = [[1, 2, 0], [2, 1, 3], [3, 0, 1], [4, 1, 2]];
    rel(kappa(m, { exact: true, norm: "1", invZ: ginv(m) }), 6.8);
    // MASS::ginv(m): the pseudo-inverse of a rectangular matrix (R stops without inv_z: 'a' (4 x 3) must be square)
    expect(() => kappa(m, { exact: true, norm: "1" })).toThrow();
  });
  it("is ignored for the 2-norm and for the estimate", () => {
    expect(kappa(A, { exact: true, invZ: [[1, 0], [0, 1]] })).toBe(kappa(A, { exact: true }));
    expect(kappa(A, { invZ: [[1, 0], [0, 1]] })).toBe(kappa(A));
  });
});
