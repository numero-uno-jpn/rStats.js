// 1.49.2, R6 (review 26, meta: M1 to M6): the likelihood of a spatial term with a large variance. The expected log-likelihoods are
// those of an independent likelihood in double-double arithmetic (experiments/fix1492/R6/own.mjs) at its own maximum
import { describe, expect, it } from "vitest";
import { confintRmaMv, profileRmaMv, rmaMv, robustRma, type RmaMvOptions, type RmaMvResult } from "../src/index.js";

const ll = (f: RmaMvResult): number => f["fit.stats"][f.method].ll;
const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], one = x.map(() => "a");
const isFlat = (f: RmaMvResult): boolean => f.warnings.some((w) => w.startsWith("The likelihood is flat or still rising"));

describe("sampling standard errors far below the spread", () => {
  const y = [0.1865, 0.4615, 0.7208, 0.9851, 1.2433, 1.4752, 1.6975, 1.9091, 2.1186, 2.3284], v = x.map(() => 0.000025);
  const o: RmaMvOptions = { random: "~ x | g", struct: "SPGAU", data: { x, g: one } };
  it("M1: a finite maximum with SE 1/1000 of the spread (it ended at a bound, 0.11 short, with a warning)", () => {
    const f = rmaMv([0.0103, 0.33858, 0.67025, 1.00221, 1.33286, 1.66699, 1.99991, 2.33712, 2.67282, 3.0096], x.map(() => 1e-6), o);
    expect(f.warnings).toEqual([]);
    expect(ll(f)).toBeCloseTo(40.1619, 3);
    expect(f.rho[0]! / 846).toBeCloseTo(1, 2);
  });
  it("M2: limits, a profile and a fixed range", () => {
    const f = rmaMv(y, v, o), [tau2, rho] = confintRmaMv(f).random;
    expect(ll(f)).toBeCloseTo(22.775345, 5);
    expect(tau2!["ci.ub"] / 6.8275e6).toBeCloseTo(1, 3);
    expect(rho!["ci.ub"] / 1101.72).toBeCloseTo(1, 4);
    // (the independent profile at these ranges)
    const p = profileRmaMv(f, { rho: 1, steps: [100, 500, 624.4, 1102, 2000] }).ll;
    [22.773641, 21.628449, 21.41357, 20.85436, 20.261268].forEach((z, i) => expect(p[i]!).toBeCloseTo(z, 5));
    const fixed = rmaMv(y, v, { ...o, rho: 2000 });
    expect(fixed.warnings).toEqual([]);
    expect(ll(fixed)).toBeCloseTo(20.261268, 5);
  });
  it("M3: SPEXP, no upper limit where the profile never crosses the cut (4.19e7)", () => {
    const f = rmaMv([-0.006, -0.125, -0.042, 0.198, -0.031, -0.046, 0.469, 0.096, 0.687], x.slice(0, 9).map(() => 1e-4), { ...o, struct: "SPEXP", data: { x: x.slice(0, 9), g: one.slice(0, 9) } });
    expect(confintRmaMv(f).random.map((r) => r["ci.ub"])).toEqual([Infinity, Infinity]);
  });
  it.each(["SPEXP", "SPGAU", "SPLIN", "SPRAT", "SPSPH"] as const)("M4: %s, a line without noise: the limit, that of a line with a random slope", (struct) => {
    // With tau2 and the range large the differences of the true effects are those of b x (b a normal slope, SPGAU and SPRAT) or of a random walk
    // (the others): the limit is the largest restricted likelihood of that model, here by a search over its variance
    const se = 0.001, noise = [0.3, -0.8, 1.1, 0.2, -0.5, 0.9, -1.2, 0.4, 0.1, -0.6], z = x.map((a, i) => a / 3 + se * noise[i]!), k = x.length;
    const f = rmaMv(z, x.map(() => se * se), { ...o, struct });
    const smooth = struct === "SPGAU" || struct === "SPRAT", d = Array.from({ length: k - 1 }, (_, i) => z[i + 1]! - z[0]!);
    const limit = (s: number): number => {
      // (the restricted likelihood is the density of orthonormal contrasts: the covariance of the differences has k times the determinant of theirs)
      const L: number[][] = []; let sum = (k - 1) * Math.log(2 * Math.PI) - Math.log(k), r: number[] = [];
      for (let i = 0; i < k - 1; i++) {
        L.push([]);
        for (let j = 0; j <= i; j++) {
          let c = (smooth ? s * (i + 1) * (j + 1) : s * (Math.min(i, j) + 1)) + se * se * (i === j ? 2 : 1);
          for (let q = 0; q < j; q++) c -= L[i]![q]! * L[j]![q]!;
          L[i]!.push(i === j ? Math.sqrt(c) : c / L[j]![j]!);
        }
        const e = (d[i]! - r.reduce((t, w, q) => t + w * L[i]![q]!, 0)) / L[i]![i]!;
        r = [...r, e]; sum += 2 * Math.log(L[i]![i]!) + e * e;
      }
      return -0.5 * sum;
    };
    let best = -Infinity;
    for (let q = -8; q < 2; q += 0.0005) best = Math.max(best, limit(Math.exp(q)));
    expect(Math.abs(ll(f) - best)).toBeLessThan(3e-6);
    expect(isFlat(f)).toBe(true);
  });
  it("M5: another order and unit, the same answer and warning (SPLIN: 0.351 or 714286)", () => {
    const x2 = [9.5, 3.6, 7, 5, 9.7, 3.4, 1.6, 8.9, 1.5, 3.4, 0.4, 5.7, 8.8, 5], y2 = [2.849, 1.08, 2.097, 1.504, 2.905, 1.031, 0.476, 2.678, 0.457, 1.002, 0.14, 1.724, 2.64, 1.496];
    const fit = (order: number[], unit: number) => rmaMv(order.map((i) => y2[i]! * unit), order.map(() => 1e-4 * unit ** 2), { ...o, struct: "SPLIN", data: { x: order.map((i) => x2[i]!), g: order.map(() => 1) } });
    const order = x2.map((_, i) => i), f = fit(order, 1);
    expect(f.rho[0]).toBeCloseTo(9.3, 9);
    expect(f.tau2[0]).toBeCloseTo(0.351311, 5);
    for (const [g, unit] of [[fit(order.slice().reverse(), 1), 1], [fit(order, 1000), 1000]] as const) {
      expect(g.rho[0]).toBeCloseTo(9.3, 9);
      expect(g.tau2[0]! / unit ** 2).toBeCloseTo(f.tau2[0]!, 6);
      expect(g.se[0]! / unit).toBeCloseTo(f.se[0]!, 6);
      expect(g.warnings).toEqual(f.warnings);
    }
  });
  it("two outer levels, and two spatial terms with different outer levels: the likelihood at very large components", () => {
    // at tau2 = b r (SPEXP) the likelihood is that of tau2 (1 - d / r) but for terms of the order of d / r: that of SPLIN with the same values
    const g = x.map((i) => i % 2), h = x.map((i) => i >> 2), w = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], z = y.map((a, i) => a + (i % 2)), r = 1e10;
    const at = (struct: "SPEXP" | "SPLIN") => rmaMv(z, v, { random: ["~ x | g", "~ w | h"], struct: [struct, struct], data: { x, g, w, h }, tau2: 0.05 * r, rho: r, gamma2: 0.01 * r * 100, phi: r * 100 });
    expect(ll(at("SPEXP"))).toBeCloseTo(ll(at("SPLIN")), 5);
    const swapped = rmaMv(z, v, { random: ["~ w | h", "~ x | g"], struct: ["SPLIN", "SPLIN"], data: { x, g, w, h }, tau2: r, rho: r * 100, gamma2: 0.05 * r, phi: r });
    expect(ll(swapped)).toBeCloseTo(ll(at("SPLIN")), 7);
  });
  it("robustRma has the coefficients of the fit at the largest variance", () => {
    const m = x.map((i) => Math.sin(5 * i)), f = rmaMv(x.map((i) => i / 10 + 0.001 * Math.cos(9 * i)), x.map(() => 1e-6), { ...o, struct: "SPEXP", mods: m });
    const r = robustRma(f, x.map((i) => i >> 1));
    r.beta.forEach((b, i) => expect(b).toBeCloseTo(f.beta[i]!, 9));
  });
});

describe("M6: a maximum at variances far above the spread", () => {
  it("GEN, REML, 5 estimates: -3.47577 (it was -4.20928)", () => {
    const f = rmaMv([-0.166, -0.416, -0.356, -1.033, 0.484], [0.0778, 0.0661, 0.0742, 0.0828, 0.1464], { random: "~ t | g", struct: "GEN", data: { t: [0.6, 0.3, 1.1, 0.6, 0.4], g: ["s0", "s1", "s1", "s2", "s2"] } });
    expect(ll(f)).toBeCloseTo(-3.475767, 5);
  });
  it("GEN, ML, 8 estimates: -4.69756 (it was -5.05930)", () => {
    const f = rmaMv([0.608, 0.014, 0.876, -0.22, 0.46, -0.39, 0.255, -0.055], [0.0275, 0.0253, 0.0157, 0.345, 0.073, 0.0574, 0.0503, 0.00842],
      { random: "~ t | g", struct: "GEN", method: "ML", data: { t: [2, 1.7, 1, 0.7, 1, 1.7, 0.4, 1], g: ["s0", "s0", "s1", "s2", "s2", "s3", "s3", "s3"] } });
    expect(ll(f)).toBeCloseTo(-4.697564, 5);
    expect(f.beta[0]).toBeCloseTo(-0.200129, 5);
  });
});
