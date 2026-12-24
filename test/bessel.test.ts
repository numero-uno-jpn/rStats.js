import { describe, expect, it } from "vitest";
import { besselI, besselJ, besselK, besselY } from "../src/index.js";
import { bool, num } from "./helpers/fixture.js";
import { loadReference, referenceSuite } from "./helpers/mpmath.js";
import { fixtureSuite } from "./helpers/suite.js";
import { noteTime } from "./helpers/timing.js";

const opt = (a: Record<string, string | boolean>) => ({ exponScaled: bool(a.exponScaled) });

/**
 * Where J and Y oscillate (and for negative orders, a sum of two terms) the result can be much smaller than the
 * terms that cancel in it. There the error is measured relative to the size of those terms, as recorded in the
 * mpmath fixture (`scale`), and R happens to be closer to the small result.
 */
function cancellation(name: string): (args: Record<string, string | boolean>, e: number, actual: number) => string | undefined {
  const cases = new Map(loadReference(name).cases.map((c) => [JSON.stringify(c.args), c]));
  return (args, _e, actual) => {
    const c = cases.get(JSON.stringify(args));
    if (c?.scale === undefined) return undefined;
    const t = num(c.expected);
    const err = Math.abs(actual - t) / Math.max(Math.abs(t), num(c.scale));
    return err <= 1e-14 ? "result much smaller than the cancelling terms; checked against mpmath relative to them" : undefined;
  };
}

// R fixtures from oracle/bessel.R (npm run oracle -- bessel). Where R is inaccurate, the cases pass by the
// mpmath values in <name>.ref.json
fixtureSuite({ name: "besselI", tolerance: 1e-14, call: (a) => besselI(num(a.x), num(a.nu), opt(a)) });
fixtureSuite({ name: "besselK", tolerance: 1e-14, call: (a) => besselK(num(a.x), num(a.nu), opt(a)) });
fixtureSuite({
  name: "besselJ",
  tolerance: 1e-14,
  call: (a) => besselJ(num(a.x), num(a.nu)),
  knownDifference: cancellation("besselJ"),
});
fixtureSuite({
  name: "besselY",
  tolerance: 1e-14,
  call: (a) => besselY(num(a.x), num(a.nu)),
  knownDifference: cancellation("besselY"),
});

referenceSuite({ name: "besselI", tolerance: 1e-14, call: (a) => besselI(num(a.x), num(a.nu), opt(a)) });
referenceSuite({ name: "besselK", tolerance: 1e-14, call: (a) => besselK(num(a.x), num(a.nu), opt(a)) });
referenceSuite({ name: "besselJ", tolerance: 1e-14, call: (a) => besselJ(num(a.x), num(a.nu)) });
referenceSuite({ name: "besselY", tolerance: 1e-14, call: (a) => besselY(num(a.x), num(a.nu)) });

for (const f of ["besselI", "besselK"] as const) {
  const fn = f === "besselI" ? besselI : besselK;
  referenceSuite({ name: `${f}_random`, tolerance: 1e-14, call: (a) => fn(num(a.x), num(a.nu), opt(a)) });
}
referenceSuite({ name: "besselJ_random", tolerance: 1e-14, call: (a) => besselJ(num(a.x), num(a.nu)) });
// Orders near the half-integers 0.5 ... 4.5 with small x (scripts/mpmath/regions.py): the asymptotic expansion of K
// was entered there because only its third term vanishes; besselI with a negative order goes through K
referenceSuite({ name: "besselK_regions", tolerance: 1e-14, call: (a) => besselK(num(a.x), num(a.nu), opt(a)) });
referenceSuite({ name: "besselI_regions", tolerance: 1e-14, call: (a) => besselI(num(a.x), num(a.nu), opt(a)) });
referenceSuite({ name: "besselY_random", tolerance: 1e-14, call: (a) => besselY(num(a.x), num(a.nu)) });

// Special values and identities. x = 0 and infinite x follow the limits (checked against R 4.5.2 by the R fixtures)
describe("Bessel functions: special values and identities", () => {
  it("x = 0, infinite x, NaN and negative x", () => {
    expect(besselJ(0, 0)).toBe(1);
    expect(besselJ(0, 2)).toBe(0);
    expect(besselY(0, 0)).toBe(-Infinity);
    expect(besselI(0, 0)).toBe(1);
    expect(besselI(0, 1)).toBe(0);
    expect(besselK(0, 1)).toBe(Infinity);
    expect(besselJ(Infinity, 1)).toBe(0);
    expect(besselI(Infinity, 1)).toBe(Infinity);
    expect(besselI(Infinity, 1, { exponScaled: true })).toBe(0);
    expect(besselK(Infinity, 1)).toBe(0);
    expect(besselJ(-1, 0)).toBeNaN();
    expect(besselK(-1, 0)).toBeNaN();
    expect(besselJ(1, NaN)).toBeNaN();
  });
  it("integer negative orders and the symmetry of K", () => {
    for (const x of [0.5, 3, 40]) {
      expect(besselJ(x, -3)).toBe(-besselJ(x, 3));
      expect(besselY(x, -3)).toBe(-besselY(x, 3));
      expect(besselI(x, -3)).toBe(besselI(x, 3));
      expect(besselK(x, -2.5)).toBe(besselK(x, 2.5));
    }
  });
  it("half-integer orders have closed forms", () => {
    const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(2e-15 * Math.abs(b));
    for (const x of [0.1, 1, 7.5]) {
      const r = Math.sqrt(2 / (Math.PI * x));
      close(besselJ(x, 0.5), r * Math.sin(x));
      close(besselY(x, 0.5), -r * Math.cos(x));
      close(besselJ(x, -0.5), r * Math.cos(x));
      close(besselI(x, 0.5), r * Math.sinh(x));
      close(besselK(x, 0.5), Math.sqrt(Math.PI / (2 * x)) * Math.exp(-x));
    }
  });
});

// 1.47.0 (W1 numerics 6c): below the turning point a result out of the double range is decided at once (Kapteyn's
// inequality for J, Debye's expansion for Y), where the recurrence took nu steps (besselY(0.9e8, 1e8) 2.1 s, besselJ
// 0.5 s). Near the switch the results are those of the recurrence (experiments/w147/w1num/c6-bessel3.mts: the same
// output before and after for nu 1500 to 1e6).
describe("besselJ and besselY of a large order below the turning point", () => {
  it("are 0 and -Infinity at once where they leave the double range", () => {
    const t0 = performance.now();
    for (const [x, nu] of [[0.9e8, 1e8], [0.9e6, 1e6], [0.99e6, 1e6], [5e5, 1e6]]) {
      expect(besselJ(x!, nu!)).toBe(0);
      expect(besselY(x!, nu!)).toBe(-Infinity);
      expect(besselJ(x!, -(nu! + 0.5))).toBe(Infinity);
    }
    // (the recurrence took 2.6 s for the first pair alone)
    noteTime(performance.now() - t0, 500);
  });
  it("keep the recurrence's values where they are representable", () => {
    // v (a - tanh a) = 740 and 700 at nu 1500: J 5e-324 (subnormal), 1.088e-306
    expect(besselJ(714.434915083127, 1500)).toBe(5e-324);
    expect(besselJ(736.5365600387463, 1500) / 1.0880077921020024e-306).toBeCloseTo(1, 12);
    expect(besselY(736.5365600387463, 1500) / -2.2389070028220096e302).toBeCloseTo(1, 12);
  });
});
