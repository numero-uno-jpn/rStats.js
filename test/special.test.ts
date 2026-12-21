import { describe, expect, it } from "vitest";
import { beta, dnorm, gamma, lbeta, lgamma } from "../src/index.js";
import { ddLog } from "../src/special/dd.js";
import { bool, num } from "./helpers/fixture.js";
import { referenceSuite } from "./helpers/mpmath.js";
import { fixtureSuite } from "./helpers/suite.js";

fixtureSuite({
  name: "dnorm",
  tolerance: 1e-14,
  density: true,
  call: (a) => dnorm(num(a.x), { mean: num(a.mean), sd: num(a.sd), log: bool(a.log) }),
});
fixtureSuite({
  name: "gamma",
  tolerance: 1e-14,
  call: (a) => gamma(num(a.x)),
  // R's reflection formula overflows in the denominator and returns 0 (review 47, SPEC-002)
  knownDifference: (_a, expected, actual) =>
    expected === 0 && actual !== 0 && Math.abs(actual) < 2.2250738585072014e-308
      ? "R underflows to 0 where Gamma is subnormal"
      : undefined,
});
fixtureSuite({ name: "lgamma", tolerance: 1e-14, call: (a) => lgamma(num(a.x)) });
fixtureSuite({ name: "beta", tolerance: 1e-14, call: (a) => beta(num(a.a), num(a.b)) });
fixtureSuite({ name: "lbeta", tolerance: 1e-14, call: (a) => lbeta(num(a.a), num(a.b)) });
// The larger argument at or above 2^52 (scripts/mpmath/regions.py), where log B is in the hundreds
referenceSuite({ name: "beta_regions", tolerance: 1e-14, call: (a) => beta(num(a.a), num(a.b)) });

// Arguments beyond 2^52, outside the R fixture grid. lbeta used to be off by 20 at a = 1e17 (lbetaDD rounds a - 1/2).
// Reference values from mpmath (700 digits)
describe("beta and lbeta with huge arguments", () => {
  it("match the high-precision values", () => {
    const cases: [number, number, number, number][] = [
      [1e17, 31, -1138.8041076590319, 0],
      [1e100, 31, -7063.3555519327115, 0],
      [1e17, 2, -78.287893161797553, 9.9999999999999999e-35],
      [5e15, 3.5, -125.31777647335968, 3.7599424119464975e-55],
      [1e20, 1e15, -12512930464953578, 0],
      [1e300, 1e300, -1.3862943611198907e300, 0],
    ];
    for (const [a, b, l, v] of cases) {
      expect(Math.abs(lbeta(a, b) - l) / Math.abs(l), `lbeta(${a}, ${b})`).toBeLessThan(1e-14);
      expect(Math.abs(beta(a, b) - v), `beta(${a}, ${b})`).toBeLessThanOrEqual(2e-14 * v);
    }
  });
});

// The double-double log outside (0, Infinity), where its table index used to fall off the table (TypeError)
describe("ddLog", () => {
  it("answers as Math.log for 0, Infinity, negative x and NaN", () => {
    expect(ddLog([0, 0])).toEqual([-Infinity, 0]);
    expect(ddLog([-0, 0])).toEqual([-Infinity, 0]);
    expect(ddLog([Infinity, 0])).toEqual([Infinity, 0]);
    expect(ddLog([-1, 0])).toEqual([NaN, 0]);
    expect(ddLog([NaN, 0])).toEqual([NaN, 0]);
    expect(ddLog([5e-324, 0])[0]).toBe(Math.log(5e-324));
    expect(ddLog([Number.MAX_VALUE, 0])[0]).toBe(Math.log(Number.MAX_VALUE));
  });
});

// 1.47.0 (W1 numerics 6b): gamma beyond |x| = 33 with Stirling's form wholly in double-double. Expected: mpmath (50
// digits, experiments/w147/w1num/c6-gamma.{py,txt}: on 600 random points the error is 0 ulp but for 1 at 1 ulp for
// x > 33, at most 2 ulp for x < -33 (sinpi's rounding); it was up to 2 and 4 ulp)
describe("gamma beyond |x| = 33 to the last bits", () => {
  const ulps = (a: number, b: number): number => {
    const d = new DataView(new ArrayBuffer(16)); d.setFloat64(0, a); d.setFloat64(8, b);
    return Math.abs(Number(d.getBigInt64(0) - d.getBigInt64(8)));
  };
  it.each([
    // (1 ulp allowed where the result is 0 ulp off on the Mac: the platforms' libm may differ in a last bit)
    [34, 8.683317618811886495518194e36, 1], [50, 6.082818640342675608722522e62, 1], [100, 9.332621544394415268169924e155, 1],
    [170, 4.269068009004705274939252e304, 1], [171.6, 1.585896909667256508985936e308, 1], [33.5, 1.505856975626701892512142e36, 1],
    [70.11679972458163, 2.808622368748662763984045e98, 1], [150.71807453868698, 1.390288576520674650499681e262, 1],
    [-33.5, 6.227609042535817789873465e-38, 2], [-100.25, -1.503087709322750908902201e-158, 2], [-150.5, -4.478447658150640809891837e-264, 2],
    [-75.30599471377882, 4.110010703176934494851602e-110, 2], [-144.4476955492737, -6.186701071336194428642618e-251, 2],
  ])("gamma(%d)", (x, expected, maxUlps) => {
    expect(ulps(gamma(x), expected)).toBeLessThanOrEqual(maxUlps);
  });
});
