// 1.49.2, review htest-4: power and sample size. WebPower, exact2x2 and epiR return the values these tests reject
// (experiments/fix1492/B/03-power.R); the expected ones here are from the definitions.
import { describe, expect, it } from "vitest";
import { wpCorrelation } from "../src/htest/webPower.js";
import { epiSsequb, epiSssupb, epiSssupc, powerPaired2x2 } from "../src/htest/sampleSize.js";
import { powerEpiInt, ssizePaired2x2 } from "../src/htest/sampleSizeExtra.js";
import { pwrChisqTest } from "../src/htest/pwr.js";
import { gsdesignNormal } from "../src/htest/gsdesign.js";
import { pnorm, qnorm } from "../src/distributions/normal.js";

describe("wpCorrelation with rho0 != 0 keeps the sign of r", () => {
  it("power, sample size and r", () => {
    // |atanh(-0.5) - atanh(0.3)| sqrt(97) = 8.5 standard errors
    expect(wpCorrelation({ n: 100, r: -0.5, rho0: 0.3 }).power).toBeGreaterThan(0.999999);
    expect(wpCorrelation({ n: 100, r: -0.5, rho0: 0.3 }).r).toBe(-0.5);
    expect(wpCorrelation({ n: 100, r: 0.5, rho0: 0.3 }).power).toBeCloseTo(0.6599148, 7);
    const n = wpCorrelation({ r: -0.2, rho0: 0.3, power: 0.8 }).n;
    expect(n).toBeGreaterThan(28);
    expect(n).toBeLessThan(38);
    for (const rho0 of [0.3, -0.3]) {
      const r = wpCorrelation({ n: 100, rho0, power: 0.8 }).r;
      expect(Math.abs(r)).toBeGreaterThan(Math.abs(rho0));
      expect(wpCorrelation({ n: 100, r, rho0 }).power).toBeCloseTo(0.8, 12);
    }
  });
  it("rho0 = 0 takes |r| as before", () => {
    expect(wpCorrelation({ n: 50, r: -0.3 })).toEqual(wpCorrelation({ n: 50, r: 0.3 }));
  });
});

describe("powerPaired2x2 rejects on the side of the alternative against the null odds ratio", () => {
  it("one-sided and non-strict two-sided", () => {
    // pb / (pb + pc) = 2/3 below the null 5/6: the mirrored call (pb and pc exchanged, null 1/5) is the same test
    for (const alternative of ["two.sided", "one.sided"] as const) {
      const p = powerPaired2x2(0.4, 0.2, 100, { nullOddsRatio: 5, alternative }).power;
      expect(p).toBeCloseTo(powerPaired2x2(0.2, 0.4, 100, { nullOddsRatio: 0.2, alternative }).power, 12);
      expect(p).toBeGreaterThan(0.8);
    }
    expect(ssizePaired2x2(0.4, 0.2, 0.8, { nullOddsRatio: 5, nmax: 300 }).npairs).toBeLessThan(100);
  });
});

describe("epiR designs with the true difference on the null side", () => {
  it("no sample size reaches the power", () => {
    const text = /Target power is not reachable/;
    expect(() => epiSssupb(0.5, 0.6, 0, { power: 0.8 })).toThrow(text);
    expect(() => epiSssupc(3, 7, 2, 0.5, { power: 0.8 })).toThrow(text);
    expect(() => epiSsequb(0.3, 0.6, 0.1, { power: 0.8 })).toThrow(text);
  });
  it("on the margin the size is infinite, as epiR", () => {
    expect(epiSssupb(0.5, 0.5, 0, { power: 0.8 }).nTotal).toBe(Infinity);
  });
  it("superiority power is the probability of declaring superiority", () => {
    const se = Math.sqrt(0.3 * 0.7 / 100 + 0.7 * 0.3 / 100);
    const z = qnorm(0.05, { lowerTail: false }) as number;
    expect(epiSssupb(0.3, 0.7, 0.05, { n: 200 }).power).toBeCloseTo(pnorm((-0.4 - 0.05) / se - z), 14);
    expect(epiSssupc(3, 7, 2, 0.5, { n: 200 }).power).toBeLessThan(1e-20);
  });
});

describe("other inputs", () => {
  it("powerEpiInt wants cell proportions of one population", () => {
    expect(() => powerEpiInt(1000, 2, 0.5, { p00: 1, p01: 1, p10: 1, p11: 1 })).toThrow(/must sum to 1/);
    expect(powerEpiInt(1000, 2, 0.5, { p00: 0.33, p01: 0.33, p10: 0.17, p11: 0.17 }).power).toBeGreaterThan(0.5);
  });
  it("pwrChisqTest has no N for w = 0", () => {
    expect(() => pwrChisqTest({ w: 0, df: 1, power: 0.5, sigLevel: 0.5 })).toThrow(/cannot be determined when 'w' is 0/);
  });
  it("gsdesignNormal with information fractions almost equal", () => {
    // two looks: P(Z1 >= b1) + integral of phi(u - theta sqrt(t1)) P(Z2 >= b2 | Z1 = u) by the midpoint rule, the
    // interval around the step taken finely
    for (const t1 of [0.999999, 0.9999]) {
      const d = gsdesignNormal([t1, 1], 1);
      const [b1, b2] = d.efficacyBoundary as [number, number];
      const cross = (theta: number): number => {
        const s = Math.sqrt(t1), dt = 1 - t1, m = theta * s;
        const step = (b2 - theta * dt) / s, w = Math.sqrt(dt) / s;
        const f = (u: number): number => (Math.exp(-0.5 * (u - m) ** 2) / Math.sqrt(2 * Math.PI)) * pnorm((b2 - (u * s + theta * dt)) / Math.sqrt(dt), { lowerTail: false });
        const cuts = [-b1, Math.min(b1, step - 10 * w), Math.min(b1, step + 10 * w), b1];
        let total = pnorm(b1 - m, { lowerTail: false });
        for (let k = 1; k < cuts.length; k++) {
          const n = 100000, h = (cuts[k]! - cuts[k - 1]!) / n;
          for (let i = 0; i < n && h > 0; i++) total += h * f(cuts[k - 1]! + (i + 0.5) * h);
        }
        return total;
      };
      expect(Math.abs(2 * cross(0) - 0.05)).toBeLessThan(5e-10);
      expect(Math.abs(cross(d.drift) - 0.8)).toBeLessThan(5e-10);
    }
  });
});
