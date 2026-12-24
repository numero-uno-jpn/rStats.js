// 1.49.2, review 3 htest6 H7: poissonTest with two counts, the expected first count n r T1 / (r T1 + T2) against exact
// rational arithmetic (BigInt), over the whole range of doubles
import { describe, expect, it } from "vitest";
import { poissonTest } from "../src/index.js";

/** v = m 2^e exactly, m and e integers */
function parts(v: number): [bigint, number] {
  let e = 0;
  while (!Number.isInteger(v)) {
    const k = v < 2 ** -900 ? 600 : 1;
    v *= 2 ** k;
    e -= k;
  }
  return [BigInt(v), e];
}
/** The double nearest to n r a / (r a + b) (ties to even) */
export function expectedExactly(n: number, r: number, a: number, b: number): number {
  const [[n0, ne], [r0, re], [a0, ae], [b0, be]] = [parts(n), parts(r), parts(a), parts(b)];
  const low = Math.min(re + ae, be);
  const ra = (r0 * a0) << BigInt(re + ae - low);
  let num = n0 * ra;
  let den = ra + (b0 << BigInt(be - low));
  if (ne >= 0) num <<= BigInt(ne);
  else den <<= BigInt(-ne);
  if (num === 0n) return 0;
  // the quotient in units of 2^e with 53 bits, or 2^-1074
  const size = num.toString(2).length - den.toString(2).length;
  let e = Math.max(size - 53, -1074);
  for (;;) {
    const u = e >= 0 ? num : num << BigInt(-e);
    const d = e >= 0 ? den << BigInt(e) : den;
    let q = u / d;
    const rest = 2n * (u % d);
    if (rest > d || (rest === d && q % 2n === 1n)) q++;
    if (q <= 2n ** 53n) return Number(q) * 2 ** Math.max(e, -1000) * 2 ** Math.min(e + 1000, 0);
    e++;
  }
}
/** Within k units in the last place (subnormal numbers: 2^-1074) */
const near = (a: number, b: number, k: number): boolean => Math.abs(a - b) <= k * Math.max(Number.MIN_VALUE, Math.abs(b) * 2 ** -52);

describe("poissonTest, two counts: parameter", () => {
  it("is the expectation of the binomial of the p-value; the rest does not change", () => {
    const r = poissonTest([11, 23], { T: [800, 3011], r: 2 });
    expect(r.parameter).toBeCloseTo(11.79787464758187, 13);
    expect(r.parameter).toBe(expectedExactly(34, 2, 800, 3011));
    // values of 1.49.1
    expect([r.pValue, r.estimate, ...r.confInt]).toEqual([0.8583869406595811, 1.800054347826087, 0.7922050858330061, 3.8438627403949535]);
    // counts equal to their expectations have the p-value 1
    expect(poissonTest([20, 30], { T: [1, 3], r: 2 }).parameter).toBe(20);
    expect(poissonTest([20, 30], { T: [1, 3], r: 2 }).pValue).toBe(1);
  });
  it("against exact arithmetic for ordinary values and at the ends of the range", () => {
    let state = 12345;
    const random = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
    const M = Number.MAX_VALUE;
    const m = Number.MIN_VALUE;
    const wide = [m, 3 * m, 1e-320, 1e-308, 2 ** -1022, 1e-200, 1e-10, 0.3, 1, 7, 1e10, 1e200, 1e308, M];
    const counts = [1, 5, 1e5, 2 ** 53, 1e200, 1e308];
    let subnormal = 0;
    for (const n of counts) for (const r of wide) for (const a of wide) for (const b of wide) {
      const e = expectedExactly(n, r, a, b);
      if (e > 0 && e < 2 ** -1022) subnormal++;
      const v = poissonTest([n, 0], { T: [a, b], r }).parameter;
      expect(near(v, e, 4), `${n} ${r} ${a} ${b}: ${v} / ${e}`).toBe(true);
    }
    expect(subnormal).toBeGreaterThan(20);
    for (let i = 0; i < 3000; i++) {
      const [n, r, a, b] = [Math.floor(200 * random()), 5 * random(), 1000 * random(), 1000 * random()];
      expect(near(poissonTest([n, 0], { T: [a, b], r }).parameter, expectedExactly(n, r, a, b), 3)).toBe(true);
    }
  });
});
