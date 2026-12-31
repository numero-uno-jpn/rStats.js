// Two faults found by the differential fuzzing (1.52.2): the sizes behind the power of two proportions, and the meta-analysis of
// equal estimates far from 0. R's values: experiments/fuzz-data-again/epi-power-sizes.R (epiR 3.0.0, R 4.6.2).
import { describe, expect, it } from "vitest";
import { epiSsequb, epiSsninfb, epiSsninfc, epiSssupb, pnorm, qnorm, rmaMv } from "../src/index.js";

const z = (p: number): number => qnorm(p) as number, phi = (x: number): number => pnorm(x) as number;

describe("power of two proportions at a total that does not divide", () => {
  it.each([[41, 1, 0.165879434394], [201, 1, 0.585593891989], [40, 2, 0.151739800604], [101, 1.5, 0.329725040935]])("equality, n = %d, r = %d: as epiR", (n, r, power) => {
    expect(epiSsequb(0.5, 0.35, null, { n, r, type: "equality" }).power).toBeCloseTo(power, 10);
  });
  it.each([[41, 1], [101, 2], [201, 1.5]])("non-inferiority and superiority take the sizes reported (n = %d, r = %d)", (n, r) => {
    const a = epiSsninfb(0.85, 0.65, 0.1, { n, r }), se = Math.sqrt((0.85 * 0.15) / a.nTreat + (0.65 * 0.35) / a.nControl);
    expect(a.power).toBeCloseTo(phi(0.3 / se - z(0.95)), 10);
    expect(epiSssupb(0.85, 0.65, 0.05, { n, r }).power).toBeCloseTo(phi(0.15 / se - z(0.95)), 10);
  });
  it("two means as before: r times the control group", () => {
    const a = epiSsninfc(0.22, 0.2, 0.1, 0.05, { n: 41 });
    expect(a.power).toBeCloseTo(phi(0.07 / (0.1 * Math.sqrt(2 / a.nControl)) - z(0.95)), 10);
  });
});

describe("rmaMv of equal estimates", () => {
  const v = [0.003539, 0.2812, 0.05077, 0.2474, 0.6784, 0.1749, 0.05619, 0.38], study = ["a", "a", "b", "b", "c", "c", "d", "d"];
  it.each([1000020000000000, 2e-9, 0.3])("QE is 0 at %d, in any order of the rows", (at) => {
    const f = rmaMv(v.map(() => at), v, { random: ["~ 1 | study"], data: { study } });
    expect([f.QE, f.QEp, f.beta[0]]).toEqual([0, 1, at]);
    const g = rmaMv(v.map(() => at), v.slice().reverse(), { random: ["~ 1 | study"], data: { study: study.slice().reverse() } });
    expect(g["fit.stats"].REML.ll).toBeCloseTo(f["fit.stats"].REML.ll, 10);
  });
});
