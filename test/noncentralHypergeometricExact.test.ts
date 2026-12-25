// logDensity (the conditional likelihood of rma.glmm's CM.EL model) against exact rational sums (BigInt), 1.49.3.
import { describe, expect, it } from "vitest";
import { logDensity, tableMargins } from "../src/meta/noncentralHypergeometric.js";

const choose = (n: number): bigint[] => {
  const c = [1n];
  for (let k = 1; k <= n; k++) c.push((c[k - 1]! * BigInt(n - k + 1)) / BigInt(k));
  return c;
};
/** p / q as a double, for q > 0 */
const ratio = (p: bigint, q: bigint): number => {
  if (p === 0n) return 0;
  const size = p < 0n ? -p : p, shift = q.toString(2).length - size.toString(2).length + 64, half = Math.floor(shift / 2);
  const r = Number(shift >= 0 ? (size << BigInt(shift)) / q : size / (q << BigInt(-shift)));
  return (p < 0n ? -r : r) * 2 ** -half * 2 ** (half - shift);
};
/** log(p / q), also where p / q is below the smallest double */
const logRatio = (p: bigint, q: bigint): number => {
  const shift = q.toString(2).length - p.toString(2).length;
  return Math.log(shift >= 0 ? ratio(p << BigInt(shift), q) : ratio(p, q << BigInt(-shift))) - shift * Math.LN2;
};
/** The odds ratio is p / q */
function exact([a, b, c, d]: readonly number[], p: bigint, q: bigint) {
  const { n1, n2, m1, lo, hi, x } = tableMargins(a!, b!, c!, d!);
  const first = choose(n1), second = choose(n2);
  let s = 0n, s1 = 0n, s2 = 0n, at = 0n;
  for (let u = lo; u <= hi; u++) {
    const w = first[u]! * second[m1 - u]! * p ** BigInt(u - lo) * q ** BigInt(hi - u), far = BigInt(u - x);
    s += w; s1 += w * far; s2 += w * far * far;
    if (u === x) at = w;
  }
  const others = ratio(s - at, s);
  return { ll: others < 0.5 ? Math.log1p(-others) : logRatio(at, s), d1: -ratio(s1, s), d2: -ratio(s2 * s - s1 * s1, s * s) };
}

const tables = [[1, 9, 2, 8], [0, 10, 3, 7], [10, 0, 7, 3], [30, 70, 20, 80], [0, 200, 5, 195], [200, 0, 195, 5], [3, 997, 9, 1991], [150, 350, 200, 300], [1, 1, 1, 1]];

describe("the noncentral hypergeometric density", () => {
  it("agrees with exact sums, its variance to rounding", () => {
    for (const table of tables) for (const [p, q] of [[1n, 1n], [1n, 8n], [8n, 1n], [3n, 2n], [1n, 2n ** 40n], [2n ** 40n, 1n], [1n, 2n ** 300n], [2n ** 300n, 1n]] as const) {
      const e = exact(table, p, q), g = logDensity(tableMargins(...(table as [number, number, number, number])), logRatio(p, q));
      expect(Math.abs(g.ll - e.ll)).toBeLessThan(1e-12 * Math.max(1, Math.abs(e.ll)));
      expect(Math.abs(g.d1 - e.d1)).toBeLessThan(1e-12);
      expect(Math.abs(g.d2 / e.d2 - 1)).toBeLessThan(1e-12);
    }
  });

  it("is finite and continuous where exp(t) is not a number of full precision", () => {
    for (const table of tables) for (const side of [-1, 1]) {
      const m = tableMargins(...(table as [number, number, number, number]));
      const inside = logDensity(m, side * 700), outside = logDensity(m, side * (700 + 1e-9));
      expect(outside.ll).toBeCloseTo(inside.ll, 6);
      expect(outside.d1).toBeCloseTo(inside.d1, 9);
      for (const t of [745, 1e4, 1e8]) expect(Object.values(logDensity(m, side * t)).every(Number.isFinite)).toBe(true);
    }
  });
});
