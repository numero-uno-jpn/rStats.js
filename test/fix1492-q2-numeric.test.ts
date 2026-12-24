// 1.49.2, round 2 causalpower C2 (solved proportions), C9 and C10 (pf, qf with huge degrees of freedom).
import { describe, expect, it } from "vitest";
import { pf, pnorm, powerPropTest, qf, qnorm } from "../src/index.js";

describe("powerPropTest solves a proportion inside the documented interval (C2)", () => {
  const P = [1e-5, 1e-4, 1e-3, 1e-2], N = [1e4, 1e5, 1e6, 1e7, 1e8], W = [0.2, 0.5, 0.8, 0.9];
  it.each(["p1", "p2"] as const)("%s unknown", (unknown) => {
    for (const alternative of ["two.sided", "one.sided"] as const) for (const p of P) for (const n of N) for (const power of W) {
      const known = unknown === "p2" ? { p1: p } : { p2: p };
      const at = (x: number): number => powerPropTest({ n, ...known, [unknown]: x, alternative }).power;
      const [lo, hi] = unknown === "p2" ? [p, 1] : [0, p];
      const far = unknown === "p2" ? hi : lo, label = `${unknown} given ${p}, n ${n}, power ${power}, ${alternative}`;
      if (!(at(far) >= power)) continue;
      const r = powerPropTest({ n, ...known, [unknown]: null, power, alternative });
      const x = r[unknown];
      expect(x >= lo && x <= hi, `${label}: ${x}`).toBe(true);
      expect(Math.abs(at(x) - power) / Math.min(power, 1 - power), label).toBeLessThan(0.0051);
      expect(r.warnings, label).toEqual([]);
    }
  });
});

/** Paulson's cube-root approximation of pf, its error of the order of 1 / min(m, n); q = 1 + d */
const paulson = (d: number, m: number, n: number, lowerTail: boolean): number => {
  const c = Math.cbrt(1 + d), e = Math.expm1(Math.log1p(d) / 3);
  const z = (e - (2 / (9 * n)) * c + 2 / (9 * m)) / Math.sqrt((2 / (9 * n)) * c * c + 2 / (9 * m));
  return pnorm(z, { lowerTail }) as number;
};
const HUGE: readonly (readonly [number, number])[] = [
  [1e36, 1e25], [1e40, 1e30], [1e30, 1e25], [1e36, 1e30], [1e24, 1e24], [1e25, 1e36], [1e30, 1e20], [1e28, 1e20], [1e40, 1e20],
  [Infinity, 1e25], [1e300, 1e300], [1.7e308, 1e22], [1e22, 1.7e308], [1e20, 1e22],
];
const relative = (a: number, b: number): number => Math.abs(a / b - 1);

describe("pf and qf with huge degrees of freedom (C9, C10)", () => {
  it.each(HUGE)("pf(q, %s, %s) is normal", (m, n) => {
    const s = Math.sqrt(2 / m + 2 / n);
    for (const z of [-6, -2, -0.3, 0, 0.7, 3, 8]) {
      const q = 1 + z * s, d = q - 1;
      for (const lowerTail of [d < 0, d >= 0]) expect(relative(pf(q, m, n, { lowerTail }), paulson(d, m, n, lowerTail)), `z ${z}`).toBeLessThan(1e-9);
    }
  });
  it.each(HUGE.filter(([m, n]) => Math.min(m, n) >= 1e20))("the far tails and their logarithms, df %s and %s", (m, n) => {
    const s = Math.sqrt(2 / m + 2 / n);
    for (const z of [-30, -15, 15, 30]) {
      const q = 1 + z * s, d = q - 1, lowerTail = d < 0, p = paulson(d, m, n, lowerTail);
      if (d === 0) continue;
      expect(relative(pf(q, m, n, { lowerTail }), p), `z ${z}`).toBeLessThan(1e-8);
      expect(relative(pf(q, m, n, { lowerTail, logP: true }), Math.log(p))).toBeLessThan(1e-10);
    }
    expect(pf(2, m, n)).toBe(1);
    expect(pf(0.5, m, n)).toBe(0);
    expect(pf(1e-300, m, n, { logP: true })).toBeLessThan(-1e19);
    expect(pf(1e300, m, n, { logP: true, lowerTail: false })).toBeLessThan(-1e19);
  });
  it.each(HUGE)("qf(p, %s, %s) is the nearest double", (m, n) => {
    const s = Math.sqrt(2 / m + 2 / n);
    for (const p of [1e-10, 0.05, 0.5, 0.975]) {
      const expected = 1 + (qnorm(p) as number) * s;
      expect(Math.abs(qf(p, m, n) - expected), `p ${p}`).toBeLessThanOrEqual(2 ** -51 + 1e-3 * s);
      expect(Math.abs(qf(Math.log(p), m, n, { logP: true }) - expected)).toBeLessThanOrEqual(2 ** -51 + 1e-3 * s);
    }
  });
});
