// Edge cases of the 1.35.0 sample-size additions: powerEpiInt/ssizeEpiInt, powerStratify/ssizeStratify, the pilot
// forms of powerCT/ssizeCT/powerEpi/ssizeEpi/numDEpi, ssizePaired2x2's inputs, epiSssimpleestb/c. R's values are in
// test/powerSurvEpi2.test.ts, test/epiSimpleest.test.ts and test/ssPaired2x2.test.ts.
import { describe, expect, it } from "vitest";
import {
  epiSssimpleestb, epiSssimpleestc, numDEpi, powerCT, powerEpi, powerEpiInt, powerStratify, ssizeCT, ssizeEpi, ssizeEpiInt, ssizeStratify,
} from "../src/index.js";

describe("powerEpiInt and ssizeEpiInt", () => {
  const counts = { mya: 50, myb: 21, myc: 78, myd: 35 };
  it("the three forms agree for one table, and counts x 1e±150 give the same", () => {
    const n = 184, theta = 3, psi = 0.75;
    const fromCounts = powerEpiInt(n, theta, psi, counts);
    const tot = 184;
    const cells = powerEpiInt(n, theta, psi, { p00: 50 / tot, p01: 21 / tot, p10: 78 / tot, p11: 35 / tot });
    const { p, G, rho2 } = fromCounts.pilot!;
    const summary = powerEpiInt(n, theta, psi, { p, G, rho2 });
    expect(Math.abs(fromCounts.power - cells.power)).toBeLessThan(1e-14);
    expect(Math.abs(summary.power - cells.power)).toBeLessThan(1e-14);
    for (const k of [1e150, 1e-150]) {
      const r = powerEpiInt(n, theta, psi, { mya: 50 * k, myb: 21 * k, myc: 78 * k, myd: 35 * k });
      expect(Math.abs(r.power - fromCounts.power)).toBeLessThan(1e-14);
    }
  });
  it("theta 1 or psi 0: the power is alpha / 2 and the sample size infinite; theta and 1/theta are alike", () => {
    expect(powerEpiInt(500, 1, 0.5, counts).power).toBeCloseTo(0.025, 15);
    expect(powerEpiInt(500, 2, 0, counts).power).toBeCloseTo(0.025, 15);
    expect(ssizeEpiInt(0.8, 1, 0.5, counts).n).toBe(Infinity);
    expect(powerEpiInt(500, 2, 0.4, counts).power).toBeCloseTo(powerEpiInt(500, 0.5, 0.4, counts).power, 14);
  });
  it("ssizeEpiInt inverts powerEpiInt", () => {
    for (const power of [0.5, 0.8, 0.95]) {
      const n = ssizeEpiInt(power, 2, 0.4, counts).n;
      expect(powerEpiInt(n, 2, 0.4, counts).power).toBeGreaterThanOrEqual(power);
      expect(powerEpiInt(n - 1, 2, 0.4, counts).power).toBeLessThan(power);
    }
  });
  it("errors", () => {
    expect(() => powerEpiInt(100, 2, 0.4, { mya: -1, myb: 1, myc: 1, myd: 1 })).toThrow(/count/);
    expect(() => powerEpiInt(100, 2, 0.4, { p: 0.5, G: 0, rho2: 0 })).toThrow(/'G'/);
    expect(() => powerEpiInt(100, 2, 0.4, { p00: 1.2, p01: 0.1, p10: 0.1, p11: 0.1 })).toThrow(/'p00'/);
    expect(() => powerEpiInt(100, 2, 0.4, { p: 0.5, G: 4, rho2: 0, x: 1 } as never)).toThrow(/x/);
    expect(() => ssizeEpiInt(1, 2, 0.4, counts)).toThrow(/'power'/);
    expect(() => powerEpiInt(0, 2, 0.4, counts)).toThrow(/'n'/);
  });
});

describe("powerStratify and ssizeStratify", () => {
  const args = [3, [0.2, 0.3, 0.5], [0.5, 0.4, 0.6], 0.7, [0.3, 0.5, 0.2]] as const;
  it("the order of the strata does not matter; two equal strata are one", () => {
    const p = powerStratify(300, ...args);
    expect(powerStratify(300, 3, [0.5, 0.2, 0.3], [0.6, 0.5, 0.4], 0.7, [0.2, 0.3, 0.5])).toBeCloseTo(p, 14);
    expect(powerStratify(200, 2, [0.4, 0.6], [0.5, 0.5], 1.5, [0.3, 0.3])).toBeCloseTo(powerStratify(200, 2, [1], [0.5], 1.5, [0.3]), 14);
  });
  it("HR 1: power alpha and an infinite sample size; HR and 1/HR are not alike (the hazards differ)", () => {
    expect(powerStratify(300, 3, [1], [0.5], 1, [0.3])).toBeCloseTo(0.05, 15);
    expect(ssizeStratify(0.8, 3, [1], [0.5], 1, [0.3])).toBe(Infinity);
  });
  it("time and hazards scaled together (T in units of 1/λ is not invariant: T − 1 is in absolute units), large n", () => {
    expect(powerStratify(1e9, ...args)).toBe(1);
    expect(ssizeStratify(0.999999, ...args)).toBeGreaterThan(1000);
  });
  it("errors", () => {
    expect(() => powerStratify(300, 3, [0.5], [0.5, 0.5], 0.7, [0.2, 0.2])).toThrow(/same/);
    expect(() => powerStratify(300, 3, [0.5, 0.5], [0.5, 1.5], 0.7, [0.2, 0.2])).toThrow(/'PVec'/);
    expect(() => powerStratify(300, 3, [0.5, 0.5], [0.5, 0.5], 0.7, [0.2, 0])).toThrow(/'lambda0Vec'/);
    expect(() => powerStratify(300, 0, [1], [0.5], 0.7, [0.2])).toThrow(/'timeUnit'/);
    expect(() => ssizeStratify(0, 3, [1], [0.5], 0.7, [0.2])).toThrow(/'power'/);
  });
});

describe("the pilot forms", () => {
  const time = [1, 1, 2, 2, 2, 3, 4, 4, 5, 6, 1, 2, 3, 4, 5, 6, 7];
  const status = [1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1];
  const group = [...Array(10).fill("C"), ...Array(7).fill("E")] as string[];
  const base = powerCT({ time, status, group }, 120, 80, 0.6);
  it("CT: row order, the time scale (x 1e±300) and the experimental group's data do not matter", () => {
    const perm = time.map((_, i) => (i * 5) % time.length);
    const p = powerCT({ time: perm.map((i) => time[i]!), status: perm.map((i) => status[i]!), group: perm.map((i) => group[i]!) }, 120, 80, 0.6);
    expect(p.power).toBeCloseTo(base.power, 14);
    for (const k of [1e300, 1e-300]) expect(powerCT({ time: time.map((t) => t * k), status, group }, 120, 80, 0.6).pC).toBeCloseTo(base.pC, 14);
    expect(powerCT({ time: [...time.slice(0, 10), 9, 9], status: [...status.slice(0, 10), 0, 1], group: [...group.slice(0, 10), "E", "E"] }, 120, 80, 0.6).power).toBe(base.power);
  });
  it("CT: missing times are dropped; the life table's sums; the default form gives the same with pC and pE", () => {
    const withNa = powerCT({ time: [...time, NaN], status: [...status, 1], group: [...group, "C"] }, 120, 80, 0.6);
    expect(withNa.power).toBe(base.power);
    expect(base.matLambda.slice(1).reduce((s, r) => s + r.D, 0)).toBeCloseTo(base.pC, 15);
    expect(powerCT(120, 80, base.pE, base.pC, 0.6)).toBe(base.power);
    const s = ssizeCT({ time, status, group }, 0.8, 1.5, 0.6);
    expect([s.nE, s.nC]).toEqual(Object.values((({ nE, nC }) => ({ nE, nC }))(ssizeCT(0.8, 1.5, s.pE, s.pC, 0.6))));
  });
  it("CT: errors", () => {
    expect(() => powerCT({ time, status, group: group.map((g) => (g === "C" ? "A" : g)) }, 100, 100, 0.7)).toThrow(/"C" or "E"/);
    expect(() => powerCT({ time: time.slice(10), status: status.slice(10), group: group.slice(10) }, 100, 100, 0.7)).toThrow(/no subject/);
    expect(() => powerCT({ time, status: status.map((v) => v * 2), group }, 100, 100, 0.7)).toThrow(/'status'/);
    expect(() => powerCT({ time: [1, 2], status: [1], group: ["C", "C"] }, 100, 100, 0.7)).toThrow(/same length/);
    expect(() => ssizeCT({ time, status, group }, 0.8, 1, 0)).toThrow(/'RR'/);
  });
  const x1 = [1, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1];
  const x2 = [0.3, 1.2, -0.5, 2.2, 0.1, 0.4, 1.9, -1.1, 0.8, 0.2, 1.4, -0.2];
  const ff = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0];
  it("Epi: an affine x2 (x 1e±150, + 1e6) gives the same rho2; the default forms agree", () => {
    const r = powerEpi({ x1, x2, failureFlag: ff }, 200, 2);
    for (const f of [(v: number) => v * 1e150 - 3, (v: number) => v * 1e-150, (v: number) => v + 1e6]) expect(powerEpi({ x1, x2: x2.map(f), failureFlag: ff }, 200, 2).rho2).toBeCloseTo(r.rho2, 9);
    expect(powerEpi(200, 2, r.p, r.psi, r.rho2)).toBe(r.power);
    const s = ssizeEpi({ x1, x2, failureFlag: ff }, 0.8, 2);
    expect(s.n).toBe(ssizeEpi(0.8, 2, s.p, s.psi, s.rho2));
    const d = numDEpi({ x1, x2 }, 0.8, 2);
    expect(d.D).toBe(numDEpi(0.8, 2, d.p, d.rho2));
  });
  it("Epi: errors (constant x2: R returns NA)", () => {
    expect(() => powerEpi({ x1, x2: x2.map(() => 1), failureFlag: ff }, 200, 2)).toThrow(/constant/);
    expect(() => powerEpi({ x1: x1.map((v) => v * 2), x2, failureFlag: ff }, 200, 2)).toThrow(/'x1'/);
    expect(() => ssizeEpi({ x1, x2 }, 0.8, 2)).toThrow(/failureFlag/);
    expect(() => numDEpi({ x1, x2: x2.slice(1) }, 0.8, 2)).toThrow(/same length/);
  });
});

describe("epiSssimpleestb and epiSssimpleestc", () => {
  it("a large N approaches the infinite population; nfractional rounds up", () => {
    const inf = epiSssimpleestb(0.2, 0.1, { nfractional: true });
    expect(epiSssimpleestb(0.2, 0.1, { nfractional: true, N: 1e300 })).toBeCloseTo(inf, 9);
    expect(epiSssimpleestb(0.2, 0.1)).toBe(Math.ceil(inf));
    const c = epiSssimpleestc(10, 3, 0.05, { nfractional: true });
    expect(epiSssimpleestc(10, 3, 0.05, { nfractional: true, N: 1e300 })).toBeCloseTo(c, 9);
  });
  it("scale: the mean and sd x 1e±150 with a relative error give the same size", () => {
    const c = epiSssimpleestc(10, 3, 0.05, { nfractional: true });
    for (const k of [1e150, 1e-150]) expect(epiSssimpleestc(10 * k, 3 * k, 0.05, { nfractional: true })).toBeCloseTo(c, 9);
  });
  it("N = 1: one individual", () => {
    expect(epiSssimpleestc(5, 2, 0.1, { N: 1 })).toBe(1);
    expect(epiSssimpleestb(0.3, 0.1, { N: 1 })).toBe(1);
  });
  it("errors", () => {
    expect(() => epiSssimpleestb(0.2, 0.1, { se: 0.4, sp: 0.5 })).toThrow(/se \+ sp/);
    expect(() => epiSssimpleestb(0, 0.1)).toThrow(/relative/);
    expect(() => epiSssimpleestb(0.2, 0)).toThrow(/'epsilon'/);
    expect(() => epiSssimpleestc(0, 1, 0.1)).toThrow(/relative/);
    expect(() => epiSssimpleestc(5, 1, 0.1, { error: "other" as "absolute" })).toThrow(/'error'/);
    expect(() => epiSssimpleestc(5, 1, 0.1, { confLevel: 1 })).toThrow(/'confLevel'/);
  });
});
