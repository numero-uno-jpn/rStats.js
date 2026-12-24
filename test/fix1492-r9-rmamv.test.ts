import { describe, expect, it } from "vitest";
import { rmaMv } from "../src/meta/rmaMv.js";
import { profileRmaMv } from "../src/meta/rmaMvProfile.js";
import { robustRma } from "../src/meta/rmaRobust.js";

describe("rmaMv, spatial terms: the review of R6", () => {
  it("cell means and an intercept are the same model where tau2 is large beside the sampling variances", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], o = x.map(() => 1), g = [..."abbabaabbaba"];
    const y = x.map((v, i) => 0.1 * v + (g[i] === "b" ? 0.3 : 0) + 0.002 * Math.sin(5 * i)), v = x.map((i) => 1e-6 * (1 + (i % 3)));
    for (const struct of ["SPEXP", "SPGAU", "SPSPH", "SPRAT"] as const) {
      const at = (mods: string) => rmaMv(y, v, { random: "~ x | o", struct, data: { x, o, g }, mods });
      const cells = at("~ g - 1"), one = at("~ g");
      expect(Math.abs(cells.beta[1]! - cells.beta[0]! - one.beta[1]!) / one.se[1]!).toBeLessThan(1e-3);
      expect(cells["fit.stats"].REML.ll).toBeCloseTo(one["fit.stats"].REML.ll, 4);
      expect(cells.warnings).toEqual(one.warnings);
      // (the weights for the columns as given)
      const [a, b] = ["~ g - 1", "~ g"].map((mods) => robustRma(rmaMv(y, v, { random: "~ x | o", struct, data: { x, o, g }, mods, tau2: 1e4, rho: 1e5 }), o.map((_, i) => i % 6)));
      expect(a!.vb[0]![0]! + a!.vb[1]![1]! - 2 * a!.vb[0]![1]!).toBeCloseTo(b!.vb[1]![1]!, 5);
    }
  });
  it("without a variance of the term: range 0 and no warning, in any order of the rows", () => {
    const y = [0.5, 0.52, 0.49, 0.51, 0.5, 0.48], x = [1, 2, 3, 4, 5, 6], o = x.map(() => 1), v = x.map(() => 0.04);
    for (const struct of ["SPEXP", "SPGAU", "SPLIN"] as const) for (const turn of [false, true]) {
      const by = (z: number[]) => (turn ? z.slice().reverse() : z);
      const f = rmaMv(by(y), v, { random: "~ x | o", struct, data: { x: by(x), o } });
      expect([f.tau2[0], f.rho[0], f.warnings.length]).toEqual([0, 0, 0]);
    }
  });
  it("the default profile of a range of 0 goes to twice the least distance", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8], f = rmaMv([0.5, 0.1, 0.6, 0.05, 0.55, 0.1, 0.5, 0.12], x.map(() => 0.04), { random: "~ x | o", struct: "SPLIN", data: { x, o: x.map(() => 1) } });
    expect(f.rho[0]).toBe(0);
    const p = profileRmaMv(f, { rho: 1, steps: 5 });
    expect(JSON.stringify(p)).toContain("[0,0.5,1,1.5,2]");
  });
  it("estimates of one place that differ by 500 standard errors: the maximum, in any order (rounding gave a log-likelihood 4000 too high)", () => {
    const x = [4, 8.5, 3.7, 0.4, 4.7, 7.1, 1.5, 6.4, 9.7, 2.7, 9.7], y = [0.4223, -0.8516, -0.3643, 0.188, 0.5648, -0.1666, -1.2828, -0.4492, 1.4893, 0.4106, -0.8248];
    const v = x.map((_, i) => (i === 5 ? 1e-10 : 4e-6)), o = x.map(() => 1);
    for (const struct of ["SPSPH", "SPRAT"] as const) {
      const [a, b] = [false, true].map((turn) => { const by = (z: number[]) => (turn ? z.slice().reverse() : z); return rmaMv(by(y), by(v), { random: "~ x | o", struct, data: { x: by(x), o } }); });
      expect(a!.tau2[0]).toBeLessThan(10);
      expect(Math.abs(a!["fit.stats"].REML.ll - b!["fit.stats"].REML.ll)).toBeLessThan(0.01);
    }
  });
});
