// The estimate of lmer: whether the criterion has a minimum is decided from the criterion itself, once, on orthogonal bases that
// are the same for every origin and unit of the covariates (src/models/mixedGlobal.ts); a term's variances are found
// also where another term's hides them (review4 round 3, survmixed S1, S5, S6, S8; 1.49.2, Q20).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/entries/mixed.js";
import { criterionOf, globalMinimum, growthOfCriterion, normalised } from "../src/models/mixedGlobal.js";
import { mixedModelStructure } from "../src/models/mixedStructure.js";

const UNBOUNDED = "decreases without bound";

/** Small models with one scalar random effect: -2 log L by the marginal covariance, in x as it is before a shift */
function generator(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("lmer: a criterion that decreases without bound", () => {
  const y = [-1.04, 2.56, 0, 0.14, 0.7, -1.82, -0.89, -0.05];
  const x = [995, 1001, 1002, 1000, 994, 999, 1003, 1004];
  const g = ["0", "1", "2", "3", "4", "5", "6", "0"];

  it("is the same error at every origin and unit of x (S1)", () => {
    for (const unit of [1, 1e-3, 1e4]) {
      for (const origin of [0, 100, 44000]) {
        expect(() => lmer("y ~ x + (0 + z | g)", { y, x: x.map((v) => (v - 990 + origin) * unit), z: x.map((v) => v * unit), g }, { REML: false })).toThrow(UNBOUNDED);
      }
    }
    expect(() => lmer("y ~ x + (0 + x | g)", { y, x: x.map((v) => v - 990), g }, { REML: false })).toThrow(UNBOUNDED);
  });

  it("a minimum below the criterion at large variances is returned, whatever the origin of y (S8)", () => {
    const x0 = [34.66, 1.436, 0.17, 1.036, -0.703, -0.202, -0.054];
    const x1 = [-1.41, -1.235, 0.0378, 1.165, -1.188, 0.988, 2.04];
    const y0 = [46.98, 0.582, 1.279, -2.9, -3.6, -0.88, 1.36];
    const groups = ["g0", "g1", "g2", "g3", "g4", "g2", "g4"];
    for (const origin of [0, 100, 1e4]) {
      const f = lmer("y ~ x0 + x1 + (0 + x0 | g)", { y: y0.map((v) => v + origin), x0, x1, g: groups }, { weights: [30, 2, 0.1, 1, 1, 0.1, 1] });
      expect(f.theta[0]!).toBeCloseTo(6.2475, 3);
      expect(f.logLik).toBeCloseTo(-15.00983, 4);
    }
  });

  it("a local minimum is returned with a message (a level whose covariate is near 0)", () => {
    const data = {
      y: [-1.3533123325121363, 1.1171419168570376, 0.32914833222196566, -0.14422345646205656, 0.013654932749643344, 10.145625986633096],
      x: [0.23765023627699525, 0.15232469367787357, 0.18165528537245126, 4.6361365131533265, 0.301660089887935, 6.714766347028061],
      x1: [0.7597616140069243, -0.09193252243406101, -0.10305070234261754, -2.6408995360982805, 0.9737509501546735, -0.056248089506979904],
      g: ["0", "1", "2", "3", "0", "1"],
    };
    const f = lmer("y ~ x + x1 + (0 + x | g)", data, { REML: false, weights: [2, 30, 2, 30, 2, 2] });
    expect(f.deviance).toBeCloseTo(19.0957657, 6);
    expect(f.messages.some((m) => m.includes("local minimum"))).toBe(true);
  });

  it("random small models: the same outcome at every origin and unit, never a residual standard deviation of 0", () => {
    const u = generator(20);
    const normal = (): number => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
    let errors = 0;
    for (let k = 0; k < 60; k++) {
      const levels = 3 + Math.floor(u() * 5);
      const n = levels + 1 + Math.floor(u() * 5);
      const groups = Array.from({ length: n }, (_, i) => String(i < levels ? i : Math.floor(u() * levels)));
      const x0 = groups.map(normal);
      const response = groups.map(() => normal() * (u() < 0.12 ? 15 : 1));
      const outcome = [[0, 1], [1000, 1], [45000, 1e-3]].map(([origin, unit]) => {
        try {
          const f = lmer("y ~ x + (1 | g)", { y: response, x: x0.map((v) => (v + origin!) * unit!), g: groups }, { REML: false });
          expect(f.sigma).toBeGreaterThan(1e-7);
          return f.logLik;
        } catch (e) {
          expect((e as Error).message).toContain(UNBOUNDED);
          return undefined;
        }
      });
      if (outcome[0] === undefined) errors++;
      for (const v of outcome.slice(1)) {
        if (outcome[0] === undefined) expect(v).toBeUndefined();
        else expect(v).toBeCloseTo(outcome[0], 6);
      }
    }
    expect(errors).toBeGreaterThan(0);
    expect(errors).toBeLessThan(30);
  });
});

describe("lmer: the lowest minimum with several scalar terms (S6)", () => {
  it("a term hidden by another", () => {
    const data = {y: [8.11,-2.23,6.63,2.70,1.69,3.60,-0.18,7.10,1.47,2.52,5.98,0.26,5.42,1.77,-2.08,3.52,-0.86,32.90,2.43,-0.73,3.57,-0.86,4.47,9.88,-1.38,7.94,-2.51,1.37,-0.99,-1.42],x: [1.82,-1.18,-1.76,-0.70,-0.26,-1.17,1.68,-0.12,1.23,0.65,0.64,-0.54,-0.51,0.58,-1.55,-0.05,-0.79,-23.11,-0.60,0.14,-0.07,-0.23,-0.07,-25.38,-0.17,1.34,-0.81,-0.02,0.04,-0.25],g: ["g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4","g0","g1","g2","g3","g4"],h: ["h0","h1","h2","h3","h4","h0","h3","h4","h2","h4","h0","h4","h0","h2","h0","h3","h2","h1","h4","h1","h1","h3","h4","h2","h0","h2","h1","h4","h1","h0"]};
    const f = lmer("y ~ x + (1 | g) + (1 | g:h)", data, { REML: false });
    expect(f.logLik).toBeCloseTo(-84.0906577, 5);
    const from = lmer("y ~ x + (1 | g) + (1 | g:h)", data, { REML: false, start: [1.77, 1.53] });
    expect(f.logLik).toBeGreaterThanOrEqual(from.logLik - 1e-7);
  });

  it("the growth of the criterion and its minimum on the normalised structure", () => {
    const s = mixedModelStructure("y ~ 1 + (1 | g)", { y: [1, 2, 4, 3, 6, 5], g: ["a", "a", "b", "b", "c", "c"] });
    const norm = normalised(s).structure;
    expect(growthOfCriterion(norm, false)).toBe("rises");
    const e = globalMinimum(norm, undefined, [])!;
    expect(criterionOf(norm, false)(e.theta, false)!.f).toBeCloseTo(e.f, 8);
    expect(e.f).toBeCloseTo(lmer("y ~ 1 + (1 | g)", { y: [1, 2, 4, 3, 6, 5], g: ["a", "a", "b", "b", "c", "c"] }, { REML: false }).deviance, 8);
  });
});
