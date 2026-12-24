// 1.49.2, R4 (review 7, meta: M1 to M5): a spatial term whose likelihood has no maximum, limits at infinity, profiles from 0,
// and the maximum with several variances and one correlation. The expected log-likelihoods are those of an independent
// likelihood and search (experiments/fix1492/R4), the likelihood at given components, or metafor's (experiments/fix1492/R4/trend.txt)
import { describe, expect, it } from "vitest";
import { confintRmaMv, profileRmaMv, rmaMv, type RmaMvOptions, type RmaMvResult } from "../src/index.js";
import { localeJa, translateWarning } from "../src/entries/format.js";

const ll = (f: RmaMvResult): number => f["fit.stats"][f.method].ll;
const CUT = 1.920729410347062;
const isFlat = (f: RmaMvResult): boolean => f.warnings.some((w) => w.startsWith("The likelihood is flat or still rising"));

describe("a trend along the coordinate: the likelihood rises to a limit (M1, M2)", () => {
  const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], y = [0.1, 0.3, 0.2, 0.5, 0.4, 0.6, 0.8, 0.7, 0.9, 1.1, 1, 1.2];
  const fit = (struct: "SPEXP" | "SPGAU" | "SPLIN" | "SPRAT" | "SPSPH", ix = x, unit = 1, more: RmaMvOptions = {}) =>
    rmaMv(ix.map((i) => y[i]! * unit), x.map(() => 0.03 * unit ** 2), { random: "~ x | all", struct, data: { x: ix.map((i) => x[i]!), all: x.map(() => 1) }, ...more });
  // metafor 2.667070264 (SPEXP), 2.667070115 (SPLIN), 2.667070086 (SPSPH), 5.459314162 (SPGAU); rStats.js had 4.36, 3.92 to 4.82, 5.02 and more
  it.each([["SPEXP", 2.66707012], ["SPLIN", 2.66707012], ["SPSPH", 2.66707012], ["SPGAU", 5.459314], ["SPRAT", 5.459314]] as const)("%s", (struct, limit) => {
    const f = fit(struct), back = fit(struct, x.slice().reverse()), large = fit(struct, x, 1024);
    expect(Math.abs(ll(f) - limit)).toBeLessThan(2e-6);
    expect(isFlat(f)).toBe(true);
    // (the likelihood at a range where nothing is lost to rounding is not above it)
    expect(ll(fit(struct, x, 1, { rho: 1100 }))).toBeLessThan(ll(f) + 1e-6);
    expect(f.beta[0]!).toBeCloseTo(struct === "SPGAU" || struct === "SPRAT" ? 0.68079 : 0.650816, 4);
    for (const [g, unit] of [[back, 1], [large, 1024]] as const) {
      expect(g.tau2[0]! / unit ** 2 / f.tau2[0]!).toBeCloseTo(1, 4);
      expect(g.rho[0]! / f.rho[0]!).toBeCloseTo(1, 6);
      expect(g.se[0]! / unit / f.se[0]!).toBeCloseTo(1, 4);
      expect(g.beta[0]! / unit).toBeCloseTo(f.beta[0]!, 5);
    }
    const ci = confintRmaMv(f).random;
    expect(ci.map((r) => r["ci.ub"])).toEqual([Infinity, Infinity]);
    const cut = (o: RmaMvOptions): number => ll(fit(struct, x, 1, o)) - (ll(f) - CUT);
    expect(Math.abs(cut({ tau2: ci[0]!["ci.lb"] }))).toBeLessThan(1e-4);
    expect(Math.abs(cut({ rho: ci[1]!["ci.lb"] }))).toBeLessThan(1e-4);
  }, 60000);
  it("SPLIN: from the largest distance on the likelihood is the same, and that distance is given", () => {
    const f = fit("SPLIN");
    expect(f.rho[0]).toBeCloseTo(11, 9);
    expect(f.tau2[0]! / f.rho[0]!).toBeCloseTo(0.1333855 / 12.6668, 5); // (metafor's estimates)
  });
  it("ML has a maximum, without a warning; the warning is translated", () => {
    const f = fit("SPEXP", x, 1, { method: "ML" });
    expect(f.warnings).toEqual([]);
    expect(ll(f)).toBeCloseTo(1.0187731, 6);
    const [w] = fit("SPEXP").warnings;
    expect(translateWarning(w!, localeJa())).not.toBe(w);
  });
  it("the upper limit of a range whose profile stays above the cut (it was 1.96e16)", () => {
    const d = { y: [-1.255, 0.676, -0.048, 0.993, 0.599, 0.048, 0.884, 2.47], v: [0.073, 0.031, 0.027, 0.2, 0.178, 0.182, 0.089, 0.106],
      x: [5.4, 9.3, 5.5, 3.3, 2.4, 3.1, 0.1, 4.4], yy: [5.6, 1.8, 3.5, 6.6, 7, 3.7, 7.4, 9.1], all: [1, 1, 1, 1, 1, 1, 1, 1] };
    const f = rmaMv(d.y, d.v, { random: "~ x + yy | all", struct: "SPEXP", data: { x: d.x, yy: d.yy, all: d.all } });
    expect(f.warnings).toEqual([]);
    expect(confintRmaMv(f, { rho: 1 }).random[0]!["ci.ub"]).toBe(Infinity);
  });
});

describe("the maximum (M4, M5) and profiles from 0 (M3)", () => {
  it("a profile of tau2 from 0: each point is the fit with tau2 fixed (the second was 0.78 short)", () => {
    const y = [0.885, 0.023, 0.336, 0.493, 0.199, 0.284, 1.458, 2.399, 0.519, 0.027, 0.303, 1.02, 0.409, 0.137, 0.676, 0.749, -1.524, 0.078];
    const v = [0.184, 0.136, 0.02, 0.057, 0.055, 0.147, 0.07, 0.214, 0.108, 0.15, 0.06, 0.098, 0.021, 0.02, 0.022, 0.02, 0.025, 0.034];
    const o: RmaMvOptions = { random: ["~ 1 | id", "~ x | all"], struct: "SPLIN", method: "ML", data: { id: y.map((_, i) => i >> 1), all: y.map(() => 1), x: [6.2, 5.4, 5.2, 4.6, 2.6, 9.3, 9.5, 3.2, 4.6, 0.2, 8.2, 1.9, 4.4, 3.5, 4.7, 5, 4, 5.5] } };
    const p = profileRmaMv(rmaMv(y, v, o), { tau2: 1, steps: 12, xlim: [0, 1.14675] });
    p.x.forEach((tau2, i) => expect(p.ll[i]!).toBeGreaterThan(ll(rmaMv(y, v, { ...o, tau2 })) - 1e-6));
    expect(p.ll[1]).toBeCloseTo(-19.4996, 4);
  }, 60000);
  it("GEN with 2 columns beside ~ 1 | id: -12.9658 (it was -13.8098)", () => {
    const data = { o: [1, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7], id: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6], z: [-0.63, -0.41, -0.12, -0.74, -1.5, 0.55, -0.57, -0.21, 0.23, 0.59, -0.4, 0.4] };
    const y = [0.384, -0.534, 1.141, -1.659, -0.518, 0.871, -0.086, -0.82, 0.326, 0.608, -0.216, 0.352], v = [0.048, 0.15, 0.063, 0.058, 0.185, 0.1, 0.117, 0.093, 0.122, 0.141, 0.111, 0.207];
    for (const random of [["~ 1 | id", "~ z | o"], "~ z | o"]) expect(ll(rmaMv(y, v, { random, struct: "GEN", data }))).toBeGreaterThan(-12.9659);
  });
  it("HCS beside ~ 1 | id, ML: -5.3755 at a correlation of 1 (it was -6.2270 at -1/3)", () => {
    const data = { o: [1, 1, 1, 2, 2, 2, 2, 3, 4, 4, 4, 4], a: [2, 3, 4, 1, 2, 3, 4, 3, 1, 2, 3, 4], id: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6], m: [-0.01, -0.76, 0.29, 0.45, 1.35, -2.35, -1.88, 0.41, 0.59, 1.46, 0.2, -1.14] };
    const f = rmaMv([0.243, -0.342, 0.298, 0.518, 0.965, 0.592, 1.104, 0.834, -0.401, 0.39, 0.848, 0.442], [0.021, 0.028, 0.135, 0.024, 0.105, 0.035, 0.031, 0.172, 0.079, 0.039, 0.171, 0.086],
      { random: ["~ 1 | id", "~ a | o"], struct: "HCS", method: "ML", mods: "~ m", data });
    expect(ll(f)).toBeGreaterThan(-5.3756);
    expect(f.rho[0]).toBeCloseTo(1, 6);
  });
  it("SPLIN: a narrow maximum near the least distance (it was 0.0045 short, at a range of 0)", () => {
    const f = rmaMv([0.272, -0.339, -0.823, -0.019, 0.421, 1.315, 0.136, 0.552, -0.586, 0.613], [0.103, 0.035, 0.059, 0.073, 0.032, 0.024, 0.044, 0.04, 0.027, 0.035],
      { random: "~ x | all", struct: "SPLIN", data: { x: [5.6, 5.4, 5.1, 4.2, 2.6, 4.2, 4.1, 9.7, 6.8, 6], all: new Array<number>(10).fill(1) } });
    expect(f.rho[0]).toBeCloseTo(0.11106, 4);
  });
});
