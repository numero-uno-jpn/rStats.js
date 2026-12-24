// 1.49.2, Q8 (T1, T2): the search of rmaMv stays among the correlation matrices, also with some correlations fixed
import { describe, expect, it } from "vitest";
import { confintRmaMv, profileRmaMv, rmaMv } from "../src/index.js";
import { correlationSpace } from "../src/meta/correlationSpace.js";

// 17 estimates of 3 outcomes in 6 studies (experiments/review4/round3/meta/ev_mv.mjs)
const y = [1.4152, 2.2819, 0.128, -0.2981, -5.867, 0.5376, -0.0617, -2.6018, 0.3802, -1.9575, -4.34, 0.7231, -0.1405, 0.433, 0.844, -0.4416, -2.633];
const v = [0.1247, 0.0482, 0.0958, 0.1969, 0.1918, 0.1389, 0.0689, 0.0721, 0.1685, 0.207, 0.0676, 0.0408, 0.0957, 0.0801, 0.1756, 0.0468, 0.1937];
const data = {
  id: ["i0", "i0", "i1", "i1", "i1", "i2", "i2", "i2", "i3", "i3", "i3", "i4", "i4", "i4", "i5", "i5", "i5"],
  inn: [1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2].map((z) => `L${z}`),
};
const options = { random: "~ inn | id", struct: "UN", method: "ML", data } as const;
const det = ([a, b, c]: number[]) => 1 + 2 * a! * b! * c! - a! * a! - b! * b! - c! * c!;
const ll = (f: ReturnType<typeof rmaMv>) => f["fit.stats"].ML.ll;

describe("struct UN with 3 levels", () => {
  const f = rmaMv(y, v, options);
  it("the profile of a correlation is not above the maximum and exists at every value", () => {
    const p = profileRmaMv(f, { rho: 1, steps: [-1, -0.9, -0.5, 0, 0.302, 0.4455, 1] });
    for (const z of p.ll) expect(z).toBeLessThanOrEqual(p.llMax + 1e-7);
    // (each value is at least the likelihood of a point that has it: all components fixed)
    const at = ll(rmaMv(y, v, { ...options, tau2: [0.0132, 1.2857, 14.137], rho: [-0.9, -0.6143, 0.8968] }));
    expect(p.ll[1]).toBeGreaterThanOrEqual(at - 1e-9);
    expect(at - p.llMax).toBeCloseTo(-0.78, 2);
  }, 60000);
  it("the interval ends at -1, where the likelihood is 0.901 below its maximum", () => {
    expect(ll(rmaMv(y, v, { ...options, tau2: [1e-12, 1.31351, 14.2574], rho: [-1, -0.908874, 0.908874] })) - ll(f)).toBeCloseTo(-0.901, 3);
    expect(confintRmaMv(f, { rho: 1 }).random[0]!["ci.lb"]).toBe(-1);
  }, 60000);
  it.each([[0.302], [-0.5], [-0.9], [-1], [1]])("rho1 fixed at %d, from the library's start and from one that is no correlation matrix", (rho1) => {
    const a = rmaMv(y, v, { ...options, rho: [rho1, null, null] });
    const b = rmaMv(y, v, { ...options, rho: [rho1, null, null], control: { rhoInit: [0, 0.914, 0.913], tau2Init: f.tau2 } });
    for (const g of [a, b]) {
      expect(g.rho[0]).toBe(rho1);
      expect(det(g.rho)).toBeGreaterThan(-1e-9);
      expect(ll(g)).toBeLessThanOrEqual(ll(f) + 1e-7);
      expect(ll(g)).toBeGreaterThan(ll(f) - 1.5);
    }
  }, 60000);
  it("a start outside with nothing fixed", () => {
    const g = rmaMv(y, v, { ...options, control: { rhoInit: [0.9, 0.9, -0.9] } });
    expect(det(g.rho)).toBeGreaterThan(-1e-9);
    expect(ll(g)).toBeCloseTo(ll(f), 5);
  });
  it("correlations that no matrix has together are an error, and the interval beside a fixed one ends where they begin", () => {
    expect(() => rmaMv(y, v, { ...options, rho: [0.9, 0.9, -0.9] })).toThrow("No correlation matrix has the fixed value(s) of rho (struct UN).");
    // with rho1 = 0.9 and rho2 = 0.8 the third lies within 0.72 +- 0.6 sqrt(0.19)
    const g = rmaMv(y, v, { ...options, rho: [0.9, 0.8, null] }), half = 0.6 * Math.sqrt(0.19);
    const p = profileRmaMv(g, { rho: 3, steps: [0.72 - half - 1e-6, 0.72 - half + 1e-6, 0.72 + half - 1e-6, 0.72 + half + 1e-6] });
    expect(p.ll.map(Number.isNaN)).toEqual([true, false, false, true]);
    const { "ci.lb": lb, "ci.ub": ub } = confintRmaMv(g, { rho: 3 }).random[0]!;
    expect(lb).toBeGreaterThanOrEqual(0.72 - half - 1e-9);
    expect(ub).toBeLessThanOrEqual(0.72 + half + 1e-9);
    expect(ub).toBeGreaterThan(0.95);
  }, 60000);
});

it("CS: a profile of values without a compound symmetric matrix is NaN", () => {
  const g = rmaMv(y, v, { ...options, struct: "CS" });
  const p = profileRmaMv(g, { rho: 1, steps: [-0.6, -0.5, 0.2] });
  expect(p.ll.map(Number.isNaN)).toEqual([true, false, false]);
});

describe("the matrices with some correlations fixed", () => {
  const least = (R: number[][]) => {
    // the least pivot of the factor of R + 1e-9 I
    const L = R.map((r) => r.map(() => 0));
    let low = Infinity;
    R.forEach((_, j) => {
      for (let i = j; i < R.length; i++) {
        const s = R[i]![j]! + (i === j ? 1e-9 : 0) - L[j]!.slice(0, j).reduce((t, z, k) => t + z * L[i]![k]!, 0);
        if (i === j) { low = Math.min(low, s); L[j]![j] = Math.sqrt(Math.max(s, 1e-300)); } else L[i]![j] = s / L[j]![j]!;
      }
    });
    return low;
  };
  const patterns: [string, number, Record<string, number>][] = [
    ["none", 3, {}], ["one", 3, { "0,1": -0.9 }], ["one of 1", 4, { "1,3": 1 }], ["a chain", 4, { "0,1": 0.9, "1,2": -0.9, "2,3": 0.5 }],
    ["a ring", 4, { "0,1": 0.9, "1,2": 0.9, "2,3": 0.9, "0,3": 0.3 }],
  ];
  it.each(patterns)("%s", (_, q, given) => {
    const fixed = (i: number, j: number) => given[`${Math.min(i, j)},${Math.max(i, j)}`];
    const space = correlationSpace(q, fixed)!;
    expect(space.size).toBe((q * (q - 1)) / 2 - Object.keys(given).length);
    let seed = 7, inside = 0;
    const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let s = 0; s < 200; s++) {
      const target = Array.from({ length: q }, () => new Array<number>(q).fill(1));
      for (let i = 0; i < q; i++) for (let j = 0; j < i; j++) target[i]![j] = target[j]![i] = fixed(i, j) ?? 2 * u() - 1;
      for (const w of [space.near(target)!, Array.from({ length: space.size }, () => 4 * u() - 2)]) {
        const R = space.at(w);
        if (R === undefined) continue;
        inside++;
        expect(least(R)).toBeGreaterThan(-1e-9);
        for (let i = 0; i < q; i++) for (let j = 0; j < i; j++) if (fixed(i, j) !== undefined) expect(R[i]![j]).toBe(fixed(i, j));
      }
      // a matrix of the space is its own nearest one
      if (least(target) > 1e-2) space.at(space.near(target)!)!.forEach((r, i) => r.forEach((z, j) => expect(z).toBeCloseTo(target[i]![j]!, 10)));
    }
    expect(inside).toBeGreaterThan(q === 4 && Object.keys(given).length === 4 ? 200 : 399);
  });
  it("a ring that no matrix has", () => {
    const given: Record<string, number> = { "0,1": 0.99, "1,2": 0.99, "2,3": 0.99, "0,3": -0.9 };
    expect(correlationSpace(4, (i, j) => given[`${Math.min(i, j)},${Math.max(i, j)}`])).toBeUndefined();
  });
});
