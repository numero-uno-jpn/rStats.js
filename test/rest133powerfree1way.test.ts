// 1.33.0: rfree1way (R's draws after the same seed) and power.free1way.test (the exact expected information; R's
// simulated approximation within its noise) against R (experiments/rest133-rfree1way.json, rest133-power-free1way*.json;
// session 52).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { powerFree1wayTest, rfree1way } from "../src/entries/tests.js";
import { setSeed } from "../src/entries/distributions.js";

const load = (n: string): Record<string, any> => JSON.parse(readFileSync(new URL(`../experiments/${n}.json`, import.meta.url), "utf8"));
const R = load("rest133-rfree1way"), P = load("rest133-power-free1way");

describe("rfree1way: R's draws", () => {
  it("continuous controls, two groups 1:2 (the help page's example)", () => {
    setSeed(29);
    const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 });
    x.y.forEach((v, i) => expect(Math.abs((v as number) - R.ex.y[i])).toBeLessThan(1e-15));
    expect(x.groups).toEqual(R.ex.groups);
    expect(x.blocks).toBeUndefined();
  });
  it("delta 0 is runif's stream; delta 1; blocks; discrete classes", () => {
    setSeed(1);
    rfree1way(3).y.forEach((v, i) => expect(Math.abs((v as number) - R.simple_u[i])).toBeLessThan(1e-14));
    setSeed(1);
    rfree1way(3, { delta: 1 }).y.forEach((v, i) => expect(Math.abs((v as number) - R.simple_d1[i])).toBeLessThan(1e-15));
    setSeed(1);
    const b = rfree1way(2, { delta: 0.5, blocks: 2 });
    b.y.forEach((v, i) => expect(Math.abs((v as number) - R.blocks.y[i])).toBeLessThan(1e-15));
    expect(b.groups).toEqual(R.blocks.groups);
    expect(b.blocks).toEqual(R.blocks.blocks);
    setSeed(1);
    expect(rfree1way(4, { prob: [0.2, 0.3, 0.5], delta: 1 }).y).toEqual(R.prob.y);
  });
  // 1.35.1 P3t: a group size n * strataRatio * allocRatio is truncated towards 0, as R's (experiments/
  // check1351-p3t-fixes1.txt "rf1": n 5 with allocRatio 0.5 gives 2 rows of B; the one-factor rows of
  // experiments/fuzz1351-tests-htestA2fw.json with alloc_ratio 0: no row of B); 1.35.0 threw for sizes that were not
  // positive integers
  it("errors, and truncated group sizes", () => {
    expect(() => rfree1way(0)).toThrow(/positive integer/);
    expect(rfree1way(3, { allocRatio: 0.5 }).groups.filter((v) => v === "B")).toHaveLength(1);
    expect(rfree1way(3, { allocRatio: 0 }).groups).toEqual(["Control", "Control", "Control"]);
    expect(() => rfree1way(3, { allocRatio: -1 })).toThrow(/negative/);
  });
});

describe("powerFree1wayTest: the exact expected information (R: simulated, within about 1 %)", () => {
  const near = (a: number, b: number, tol: number): void => expect(Math.abs(a / b - 1), `${a} vs ${b}`).toBeLessThan(tol);
  it("two groups 1:2, one- and two-sided, sig.level, mu; three groups", () => {
    // R's power is a simulation, so each of its values carries its Monte Carlo error: the tolerances follow the size of
    // R's run (0.3 % for the long run of R.power, 1.5 to 3 % for the default runs)
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power, R.power.power, 0.003);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power, P.p1_4.power, 0.015);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2, alternative: "greater" }).power, P.p1_4_greater.power, 0.015);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2, sigLevel: 0.01 }).power, P.p1_4_alpha.power, 0.03);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2, mu: 0.3 }).power, P.p1_4_mu.power, 0.02);
    near(powerFree1wayTest(15, { delta: 0.6, allocRatio: 2, link: "probit" }).power, P.p1_4_probit.power, 0.03);
    near(powerFree1wayTest(10, { delta: [0.5, 1] }).power, P.p1_4_K3.power, 0.03);
  });
  it("the sample size for a power (R: 43)", () => {
    const s = powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 });
    expect(s.n).toBe(R.power_n.n);
    expect(s.power).toBeGreaterThanOrEqual(0.8);
    expect(powerFree1wayTest(42, { delta: Math.log(3) }).power).toBeLessThan(0.8);
  });
  it("the shift for a power; errors", () => {
    const d = powerFree1wayTest(20, { power: 0.9 });
    expect(Math.abs(powerFree1wayTest(20, { delta: d.delta[0]! }).power - 0.9)).toBeLessThan(1e-8);
    expect(() => powerFree1wayTest(null, { delta: 1 })).toThrow();
    expect(() => powerFree1wayTest(10, { delta: [0.5, 1], alternative: "greater" })).toThrow(/one shift/);
  });
  // (the long R run is committed: a missing or empty file fails here instead of leaving the comparison out)
  it("with many simulations R approaches the exact value", () => {
    const L = JSON.parse(readFileSync(new URL("../experiments/rest133-power-free1way3.json", import.meta.url), "utf8"));
    // nsim = 3000: within 0.1 % for every design
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power, L.base.power, 0.001);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2, alternative: "greater" }).power, L.greater.power, 0.001);
    near(powerFree1wayTest(15, { delta: 0.6, allocRatio: 2, link: "probit" }).power, L.probit.power, 0.001);
    near(powerFree1wayTest(20, { delta: 0.7, link: "cloglog" }).power, L.cloglog.power, 0.001);
    near(powerFree1wayTest(10, { delta: [0.5, 1] }).power, L.K3.power, 0.001);
    near(powerFree1wayTest(12, { prob: [0.1, 0.2, 0.3, 0.4], delta: 1 }).power, L.prob.power, 0.001);
    near(powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2, mu: 0.3 }).power, L.mu.power, 0.001);
    expect(powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 }).n).toBe(L.solve_n.n);
    near(powerFree1wayTest(42, { delta: Math.log(3) }).power, L.solve_n_42.power, 0.002);
    // R fails to bracket the shift for power 0.9 with n = 20; rStats.js solves it
    expect(L.solve_delta.error).toMatch(/extending the interval/);
    // strata_ratio is given for the blocks after the first (R: an error for one value per block)
    expect(L.blocks.error).toBe("invalid argument 'strata_ratio'");
  });
});
