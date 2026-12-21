import { describe, expect, it } from "vitest";
import { dgeom, pgeom, qgeom } from "../src/distributions/geometric.js";
import { dnbinom, pnbinom, qnbinom } from "../src/distributions/negbinomial.js";
import { bool, num } from "./helpers/fixture.js";
import { nextDown, nextUp } from "./helpers/float.js";
import { fixtureSuite } from "./helpers/suite.js";

type Args = Record<string, string | boolean>;
const tail = (a: Args) => ({ lowerTail: bool(a.lowerTail), logP: bool(a.logP) });

/** When a linear-scale p is extremely close to 1, R's decision depends on the rounding of 1 - p (docs/differences-from-r.md) */
const nearOne = (a: Args) =>
  !a.logP && num(a.p) > 0.5 && 1 - num(a.p) < 1e-12 ? "p is close to 1 and R's decision is determined by rounding" : undefined;

/**
 * Negative binomial quantiles where we intentionally differ from R (docs/differences-from-r.md).
 * cdf is the distribution function on the same scale as the input p.
 * - The answer exceeds 2^53: neighbouring integers are not representable, so "the smallest integer" is
 *   not well defined. We pass if the CDF at our answer is closer to p than the CDF at R's answer
 *   (R drifts far from the target here)
 * - Many integers fall within the rounding width of p (the CDF is extremely flat, e.g. tiny size): if the
 *   CDF at both answers is within 16 ε of p (relative 4 ε on the log scale), both are correct to the
 *   precision of p
 */
const nbQuantileDifference = (
  a: Args,
  e: number,
  x: number,
  cdf: (y: number, lowerTail: boolean) => number,
): string | undefined => {
  const near = nearOne(a);
  if (near) return near;
  if (!Number.isFinite(e) || !Number.isFinite(x)) return undefined;
  const p = num(a.p);
  const lower = bool(a.lowerTail);
  // For linear p > 1/2, compare the small complementary probability (differences between probabilities near 1 are lost to rounding)
  const flip = !a.logP && p > 0.5;
  const target = flip ? 1 - p : p;
  const dev = (y: number) => Math.abs(cdf(y, flip ? !lower : lower) - target);
  if (Math.max(e, x) > 2 ** 53) {
    if (Math.abs(x - e) <= 4 * Number.EPSILON * Math.max(e, x)) return "answer exceeds 2^53; neighbouring integers are not representable (a few ulp apart)";
    if (dev(x) <= dev(e)) return "answer exceeds 2^53; the CDF at R's answer is further from p";
  }
  const band = a.logP ? 4 * Number.EPSILON * Math.abs(p) : 16 * Number.EPSILON;
  if (dev(x) <= band && dev(e) <= band) return "flat CDF: many integers fall within the rounding width of p";
  return undefined;
};

fixtureSuite({
  name: "dgeom",
  tolerance: 1e-14,
  density: true,
  call: (a) => dgeom(num(a.x), num(a.prob), { log: bool(a.log) }),
});
fixtureSuite({
  name: "pgeom",
  tolerance: 1e-14,
  call: (a) => pgeom(num(a.q), num(a.prob), tail(a)),
});
fixtureSuite({
  name: "qgeom",
  tolerance: 0,
  // (no case of p near 1 is decided differently from R any more: the boundary cases pass by discreteCdf)
  discreteCdf: (a, y, lg) => pgeom(y, num(a.prob), { lowerTail: bool(a.lowerTail), logP: lg ?? bool(a.logP) }),
  call: (a) => qgeom(num(a.p), num(a.prob), tail(a)),
});

fixtureSuite({
  name: "dnbinom",
  tolerance: 1e-14,
  density: true,
  // With size = Inf (prob < 1) the probability is 0. R returns the log as the overflowed finite value of size log(prob) (e.g. -1.2e308)
  // For size = Inf, prob = 1, log P[X = 0] = log 1, which R computes as Inf × 0 = NaN
  knownDifference: (a, e, x) => {
    if (a.size !== "Inf" || a.log !== true) return undefined;
    if (x === -Infinity && e < -1e100) return "size = Inf: R returns the log probability as a huge finite value";
    if (x === 0 && Number.isNaN(e)) return "size = Inf, prob = 1: R returns NaN for the log probability";
    return undefined;
  },
  call: (a) => dnbinom(num(a.x), num(a.size), { prob: num(a.prob), log: bool(a.log) }),
});
fixtureSuite({
  name: "pnbinom",
  tolerance: 1e-14,
  call: (a) => pnbinom(num(a.q), num(a.size), { prob: num(a.prob), ...tail(a) }),
});
fixtureSuite({
  name: "qnbinom",
  tolerance: 0,
  discreteCdf: (a, y, lg) =>
    pnbinom(y, num(a.size), { prob: num(a.prob), lowerTail: bool(a.lowerTail), logP: lg ?? bool(a.logP) }),
  knownDifference: (a, e, x) => {
    if (a.size === "Inf" && Number.isNaN(e) && x === Infinity) return "size = Inf: R returns NaN (the mass is at X = ∞, so Inf)";
    return nbQuantileDifference(a, e, x, (y, l) => pnbinom(y, num(a.size), { prob: num(a.prob), lowerTail: l, logP: bool(a.logP) }));
  },
  call: (a) => qnbinom(num(a.p), num(a.size), { prob: num(a.prob), ...tail(a) }),
});

fixtureSuite({
  name: "dnbinom_mu",
  tolerance: 1e-14,
  density: true,
  call: (a) => dnbinom(num(a.x), num(a.size), { mu: num(a.mu), log: bool(a.log) }),
});
fixtureSuite({
  name: "pnbinom_mu",
  tolerance: 1e-14,
  call: (a) => pnbinom(num(a.q), num(a.size), { mu: num(a.mu), ...tail(a) }),
});
fixtureSuite({
  name: "qnbinom_mu",
  tolerance: 0,
  discreteCdf: (a, y, lg) =>
    pnbinom(y, num(a.size), { mu: num(a.mu), lowerTail: bool(a.lowerTail), logP: lg ?? bool(a.logP) }),
  // Deliberate: a negative size or mu is NaN, as in dnbinom and pnbinom; R's qnbinom returns 0 for mu = 0 or size = 0
  // before checking them
  knownDifference: (a, e, x) =>
    Number.isNaN(x) && (num(a.size) < 0 || num(a.mu) < 0)
      ? "a negative size or mu: R returns 0"
      : nbQuantileDifference(a, e, x, (y, l) => pnbinom(y, num(a.size), { mu: num(a.mu), lowerTail: l, logP: bool(a.logP) })),
  call: (a) => qnbinom(num(a.p), num(a.size), { mu: num(a.mu), ...tail(a) }),
});

/**
 * q beyond 2^53, outside the fixture grid (qnbinom reaches it). The continued fraction used to stop advancing
 * its coefficients there, and a subnormal intermediate cost digits. Reference values from mpmath (40-800 digits:
 * quadrature of the beta density around its mode, and the hypergeometric form of I_p(size, q + 1))
 */
describe("pnbinom with q beyond 2^53", () => {
  const cases: [number, number, { prob?: number; mu?: number }, boolean, number][] = [
    [100010668931481120, 1e7, { prob: 1e-10 }, true, -1.0000000000051135],
    // (the reference was for the decimal 100020289663207340; the double is 100020289663207344, and the upper tail at 4
    // units further is lower by 4 dnbinom / P = 1.58e-13 in the log: -1.3449942879141902 + log1p(-4 d / P))
    [100020289663207340, 1e7, { prob: 1e-10 }, true, -1.34499428791434796],
    [6612540300287293000, 1e-10, { mu: 1e6 }, true, -690.77552789821303],
    [6612540300287293000, 1e-10, { mu: 1e6 }, false, 1.0000000000006706e-300],
  ];
  it("matches the reference values", () => {
    for (const [q, size, par, logP, ref] of cases) {
      const x = pnbinom(q, size, { ...par, lowerTail: false, logP });
      expect(Math.abs(x - ref) / Math.abs(ref), `pnbinom(${q}, ${size}, ${JSON.stringify(par)})`).toBeLessThan(1e-13);
    }
  });
});

/**
 * qnbinom near the largest double (check of 2026-12, group D). The search failed where the quantile is below the
 * largest double but size + y overflows (pnbinom is NaN there, by design: review55) or, for prob < 0.05, where the
 * gamma starting value (up to prob / 2 above the quantile) overflowed first: qnbinom(0.5, 7.3e306, { prob: 0.04 })
 * was NaN and qnbinom(0.5, 7.4e306, { prob: 0.04 }) Infinity, for about 24 size. There the standard deviation is below
 * 2^-479 of the mean, so the quantile for these p is the smallest double at or above the exact mean
 * size (1 - prob) / prob (when the mean is not itself a double), computed here in rationals; where pnbinom can be
 * evaluated, the definition (the smallest y with P[X <= y] >= p) is checked as well, and gives the same doubles
 */
describe("qnbinom near the largest double", () => {
  const dv = new DataView(new ArrayBuffer(8));
  /** A double as the fraction n / d */
  const rational = (x: number): [bigint, bigint] => {
    dv.setFloat64(0, x);
    const bits = dv.getBigUint64(0);
    const e = Number((bits >> 52n) & 0x7ffn);
    const m = (bits & ((1n << 52n) - 1n)) | (e === 0 ? 0n : 1n << 52n);
    const k = e === 0 ? -1074 : e - 1075;
    return k >= 0 ? [m << BigInt(k), 1n] : [m, 1n << BigInt(-k)];
  };
  /** sign of x - n / d */
  const compare = (x: number, [n, d]: [bigint, bigint]): number => {
    const [a, b] = rational(x);
    return a * d < n * b ? -1 : a * d > n * b ? 1 : 0;
  };
  /** The exact mean size (1 - prob) / prob */
  const mean = (size: number, prob: number): [bigint, bigint] => {
    const [s, sd] = rational(size);
    const [p, pd] = rational(prob);
    return [s * (pd - p) * pd, sd * pd * p];
  };
  /** The smallest double at or above n / d (Infinity beyond the doubles) */
  const ceilDouble = (r: [bigint, bigint]): number => {
    if (compare(Number.MAX_VALUE, r) < 0) return Infinity;
    let x = Math.min(Number(r[0] / r[1]), Number.MAX_VALUE);
    while (compare(x, r) < 0) x = nextUp(x);
    while (compare(nextDown(x), r) >= 0) x = nextDown(x);
    return x;
  };
  const ps = [1e-300, 1e-10, 0.3, 0.5, 0.7, 1 - 1e-10];

  /** The answer for every p of ps in both tails (the mean is not a double for these parameters) */
  const expectMeanRule = (size: number, prob: number): number => {
    const m = mean(size, prob);
    const want = ceilDouble(m);
    expect(compare(want, m), "the mean is not a double").not.toBe(0);
    for (const p of ps) {
      for (const lowerTail of [true, false]) {
        const q = qnbinom(p, size, { prob, lowerTail });
        expect(q, `qnbinom(${p}, ${size}, { prob: ${prob}, lowerTail: ${lowerTail} })`).toBe(want);
      }
    }
    return want;
  };
  /**
   * With mu the mean is the double mu itself, up to the rounding of size / (size + mu) in double-double (about 1e-32
   * relative, far above the standard deviation and far below the spacing of the doubles): mu or the double above it
   */
  const expectMu = (size: number, mu: number) => {
    for (const p of ps) {
      for (const lowerTail of [true, false]) {
        const q = qnbinom(p, size, { mu, lowerTail });
        expect([mu, nextUp(mu)], `qnbinom(${p}, ${size}, { mu: ${mu}, lowerTail: ${lowerTail} })`).toContain(q);
      }
    }
  };

  it("is the smallest double with P[X <= y] >= p where pnbinom can be evaluated, and that is the mean rule", () => {
    // size + quantile below the largest double (up to 1.775e308 for prob 0.04, 1.6e308 for prob 0.5)
    for (const [size, prob] of [
      [5e306, 0.04],
      [7e306, 0.04],
      [7.1e306, 0.04],
      [6e307, 0.4],
      [1.75e306, 0.01],
    ] as const) {
      const q0 = expectMeanRule(size, prob);
      expect(Number.isFinite(q0) && Number.isFinite(size + q0)).toBe(true);
      for (const p of ps) {
        for (const lowerTail of [true, false]) {
          const q = qnbinom(p, size, { prob, lowerTail });
          expect(q).toBe(q0);
          const P = (y: number) => pnbinom(y, size, { prob, lowerTail });
          // the definition: P[X <= q] >= p > P[X <= the double below q] (upper tail: P[X > q] <= p < P[X > below])
          if (lowerTail) expect([P(q) >= p, P(nextDown(q)) < p], `${size} ${prob} ${p}`).toEqual([true, true]);
          else expect([P(q) <= p, P(nextDown(q)) > p], `${size} ${prob} ${p} upper`).toEqual([true, true]);
        }
      }
    }
  });

  it("is finite where size + quantile overflows but the quantile is below the largest double", () => {
    for (const size of [7.2e306, 7.3e306, 7.33e306, 7.34e306, 7.4e306, 7.48e306, 7.49e306]) {
      expect(pnbinom(24 * size, size, { prob: 0.04 })).toBeNaN(); // (why the definition is not checked directly here)
      const q = expectMeanRule(size, 0.04);
      expect(Number.isFinite(q)).toBe(true);
      expectMu(size, 24 * size);
    }
    // other prob (means 0.82 size, 1.22 size, 4 size and about 1e5 size)
    for (const [size, prob] of [
      [1.2e308, 0.55],
      [1.4e308, 0.45],
      [4.4e307, 0.2],
      [1.797e303, 1e-5],
    ] as const) {
      expect(Number.isFinite(expectMeanRule(size, prob))).toBe(true);
      expectMu(size, Number.MAX_VALUE * 0.95);
    }
    expect(qnbinom(0.5, 7.3e306, { prob: 0.04 })).toBe(1.7520000000000002e308); // NaN before
    expect(qnbinom(0.5, 7.4e306, { prob: 0.04 })).toBe(1.776e308); // Infinity before
  });

  it("is Infinity exactly where the exact mean passes the largest double", () => {
    // the size at which 24 size passes the largest double, for prob 0.04 (the mean is size (1 - prob) / prob exactly)
    let lo = 7.49e306;
    let hi = 7.5e306;
    while (nextUp(lo) < hi) {
      const mid = (lo + hi) / 2;
      if (compare(Number.MAX_VALUE, mean(mid, 0.04)) >= 0) lo = mid;
      else hi = mid;
    }
    for (const size of [nextDown(lo), lo]) {
      const q = qnbinom(0.5, size, { prob: 0.04 });
      expect(Number.isFinite(q), `${size}`).toBe(true);
      expect(q).toBe(ceilDouble(mean(size, 0.04)));
    }
    for (const size of [hi, nextUp(hi), 7.5e306]) expect(qnbinom(0.5, size, { prob: 0.04 }), `${size}`).toBe(Infinity);
    // the mean exactly the largest double (prob 1/2): above it only beyond the doubles
    expect(qnbinom(0.5, Number.MAX_VALUE, { prob: 0.5 })).toBe(Number.MAX_VALUE);
    expect(qnbinom(0.7, Number.MAX_VALUE, { prob: 0.5 })).toBe(Infinity);
  });

  it("deep in a tail of log p: 4 Y with log p / 4 is the same as the direct search where that can be evaluated", () => {
    // (size + quantile below the largest double, so the direct search runs; quantileRaw uses size / 4 only above it)
    for (const [size, prob] of [
      [4e306, 0.5],
      [3e306, 0.04],
    ] as const) {
      for (const lp of [-0.7, -1e50, -1e101, -1e200, -1e280, -1e300, -1e305]) {
        for (const lowerTail of [true, false]) {
          const direct = qnbinom(lp, size, { prob, lowerTail, logP: true });
          const quarter = 4 * qnbinom(lp < -1e100 ? lp / 4 : lp, size / 4, { prob, lowerTail, logP: true });
          expect(quarter, `${size} ${prob} ${lp} ${lowerTail}`).toBe(direct);
        }
      }
    }
    // in the overflowing range: around the mean in the order of log p, finite
    const size = 7.3e306;
    const m = ceilDouble(mean(size, 0.04));
    const lower = [-1e305, -1e300, -1e280].map((lp) => qnbinom(lp, size, { prob: 0.04, logP: true }));
    const upper = [-1e280, -1e300].map((lp) => qnbinom(lp, size, { prob: 0.04, lowerTail: false, logP: true }));
    expect([...lower, m, ...upper].every((v, i, a) => Number.isFinite(v) && (i === 0 || a[i - 1]! < v))).toBe(true);
    expect(qnbinom(-1e200, size, { prob: 0.04, logP: true })).toBe(m);
  });
});
