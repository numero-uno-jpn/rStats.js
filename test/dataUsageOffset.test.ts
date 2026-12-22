// dataUsage of lmer and glmer: a row with a missing offset (mustart, etastart) is "missing" in "(offset)"
// ("(mustart)", "(etastart)"), not a missing weight (it was, until the offset was given to the model frame apart).
import { describe, expect, it } from "vitest";
import { glmer } from "../src/models/glmer.js";
import { lmer } from "../src/models/lmer.js";
import type { DataFrame } from "../src/models/modelFrame.js";

const n = 40;
const x = Array.from({ length: n }, (_, i) => (i % 7) - 3 + i / 40);
const g = Array.from({ length: n }, (_, i) => `g${i % 5}`);
const y = x.map((v, i) => 1 + 0.5 * v + [-1, -0.5, 0, 0.5, 1][i % 5]! + Math.sin(i * 1.7));
const count = x.map((v, i) => Math.max(0, Math.round(3 + v + [-1, -0.5, 0, 0.5, 1][i % 5]! + Math.sin(i * 1.7))));
const off = Array.from({ length: n }, (_, i) => (i % 3) / 10);
const w = Array.from({ length: n }, (_, i) => 1 + (i % 2));

/** The values with the rows `at` missing (NaN) or set to `value` */
const set = (v: readonly number[], at: readonly number[], value = NaN): number[] => v.map((a, i) => (at.includes(i) ? value : a));

interface Given {
  offset?: number[] | string;
  weights?: number[] | string;
  subset?: number[];
}
const fits = {
  lmer: (d: DataFrame, o: Given) => lmer("y ~ x + (1 | g)", d, o),
  glmer: (d: DataFrame, o: Given) => glmer("count ~ x + (1 | g)", d, { family: "poisson", ...o }),
};

describe.each(Object.entries(fits))("%s: dataUsage of rows left out by the arguments", (_, fit) => {
  const data = (extra: DataFrame = {}): DataFrame => ({ y, count, x, g, ...extra });
  const drop = (reason: string, variables: string[], rows: number[]): object => ({
    reason, variable: variables[0], ...(variables.length > 1 ? { variables } : {}), count: rows.length, rows,
  });

  it("a missing offset, given as values or as a column's name", () => {
    for (const r of [fit(data(), { offset: set(off, [3, 8]) }), fit(data({ o: set(off, [3, 8]) }), { offset: "o" })]) {
      expect(r.dataUsage!.dropped).toEqual([drop("missing", ["(offset)"], [3, 8])]);
      expect(r.dataUsage!.nUsed).toBe(n - 2);
    }
  });

  it("a missing weight", () => {
    const r = fit(data(), { offset: off, weights: set(w, [5]) });
    expect(r.dataUsage!.dropped).toEqual([drop("missingWeight", ["(weights)"], [5])]);
  });

  it("missing weights, offsets and variables in one data", () => {
    const d = data({ x: set(x, [1, 9]) });
    const r = fit(d, { offset: set(off, [2, 5, 9]), weights: set(w, [4, 5]) });
    expect(r.dataUsage!.dropped).toEqual([
      drop("missing", ["x"], [1]),
      drop("missing", ["(offset)"], [2]),
      drop("missingWeight", ["(weights)"], [4]),
      drop("missingWeight", ["(weights)", "(offset)"], [5]),
      drop("missing", ["x", "(offset)"], [9]),
    ]);
    // the fit is that of the other rows
    const keep = Array.from({ length: n }, (_, i) => i).filter((i) => ![1, 2, 4, 5, 9].includes(i));
    const pick = <T>(v: readonly T[]): T[] => keep.map((i) => v[i]!);
    const rest = fit({ y: pick(y), count: pick(count), x: pick(x), g: pick(g) }, { offset: pick(off), weights: pick(w) });
    expect(r.fixef).toEqual(rest.fixef);
    expect(r.theta).toEqual(rest.theta);
  });

  it("with subset (rows of the data restricted to it)", () => {
    const subset = Array.from({ length: n - 2 }, (_, i) => i + 2);
    const r = fit(data(), { offset: set(off, [0, 6]), weights: set(w, [7]), subset });
    expect(r.dataUsage!.dropped).toEqual([drop("missing", ["(offset)"], [4]), drop("missingWeight", ["(weights)"], [5])]);
  });
});

it("lmer: a weight of 0 is recorded as such, unless the row is left out for its offset", () => {
  const r = lmer("y ~ x + (1 | g)", { y, x, g }, { offset: set(off, [3]), weights: set(w, [3, 4], 0) });
  expect(r.dataUsage!.dropped).toEqual([
    { reason: "missing", variable: "(offset)", count: 1, rows: [3] },
    { reason: "zeroWeight", variable: "(weights)", count: 1, rows: [4] },
  ]);
});

it("glmer: a missing mustart or etastart is named as such", () => {
  const eta = count.map((c) => Math.log(c + 0.5));
  const mu = count.map((c) => c + 0.5);
  const r = glmer("count ~ x + (1 | g)", { count, x, g }, { family: "poisson", mustart: set(mu, [2]), etastart: set(eta, [6]) });
  expect(r.dataUsage!.dropped).toEqual([
    { reason: "missing", variable: "(mustart)", count: 1, rows: [2] },
    { reason: "missing", variable: "(etastart)", count: 1, rows: [6] },
  ]);
});
