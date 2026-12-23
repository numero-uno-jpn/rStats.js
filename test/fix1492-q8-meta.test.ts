// 1.49.2, Q8 (T3 to T6): tables with one possible value, calendar years in CM.EL, a missing value in a vector newmods and
// redundant powers
import { describe, expect, it } from "vitest";
import { predictRma, predictRmaMv, rma, rmaGlmm, rmaMv } from "../src/index.js";

const cmel = { measure: "OR", model: "CM.EL" } as const;

describe("T3: a study with an empty group has a conditional likelihood of 1 everywhere", () => {
  const sparse = { ai: [1, 0, 2, 0, 1], n1i: [50, 60, 40, 80, 50], ci: [0, 1, 0, 1, 0], n2i: [50, 60, 40, 80, 50] };
  const plus = (d: typeof sparse, n = 1) => ({ ai: [...d.ai, ...Array<number>(n).fill(0)], n1i: [...d.n1i, ...Array<number>(n).fill(0)], ci: [...d.ci, ...Array<number>(n).fill(5)], n2i: [...d.n2i, ...Array<number>(n).fill(40)] });
  it("the maximum exists or not as without it", () => {
    for (const d of [sparse, plus(sparse), plus(sparse, 3)]) expect(() => rmaGlmm({ ...cmel, ...d })).toThrow("the likelihood has no finite maximum");
  });
  it("neither hides a separation nor makes one", () => {
    const e = { ai: [3, 5, 9, 2, 1, 0], n1i: [50, 60, 40, 80, 50, 0], ci: [6, 1, 4, 1, 0, 5], n2i: [50, 60, 40, 80, 50, 40], mods: [0, 0, 0, 0, 1, 1] };
    expect(() => rmaGlmm({ ...cmel, ...e })).toThrow("the moderators separate");
    // both studies with x = 1 have an empty group
    expect(() => rmaGlmm({ ...cmel, ...e, ai: [3, 5, 9, 2, 0, 0], ci: [6, 1, 4, 1, 5, 5], n1i: [50, 60, 40, 80, 0, 0] })).toThrow("do not determine every coefficient");
  });
  it("the estimates of other tables are those without it", () => {
    const d = { ai: [3, 5, 9, 2, 14], n1i: [50, 60, 40, 80, 50], ci: [6, 1, 4, 1, 3], n2i: [50, 60, 40, 80, 50] };
    const a = rmaGlmm({ ...cmel, ...d }), b = rmaGlmm({ ...cmel, ...plus(d) });
    expect(b.beta[0]).toBeCloseTo(a.beta[0]!, 8);
    expect(b.tau2).toBeCloseTo(a.tau2, 8);
  });
});

it("T4: a calendar year as given and less 2010 give the same slope, standard error and likelihood", () => {
  // (14 studies: the events and the sizes of both groups, from a seeded generator)
  let seed = 11;
  const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const binomial = (n: number, p: number) => Array.from({ length: n }, () => +(u() < p)).reduce((s, v) => s + v, 0);
  const year: number[] = [], g: string[] = [], ai: number[] = [], n1i: number[] = [], ci: number[] = [], n2i: number[] = [];
  for (let i = 0; i < 14; i++) {
    const t = 2000 + Math.floor(20 * u()), h = i % 3, eta = -1.2 + 0.05 * (t - 2010) + 0.4 * h + 1.3 * z();
    year.push(t); g.push(`L${h}`); n1i.push(20 + Math.floor(60 * u())); n2i.push(20 + Math.floor(60 * u()));
    ai.push(binomial(n1i[i]!, 1 / (1 + Math.exp(-eta)))); ci.push(binomial(n2i[i]!, 0.2));
  }
  const fit = (y: number[]) => rmaGlmm({ ...cmel, ai, n1i, ci, n2i, mods: "~ year + g", data: { year: y, g } });
  const raw = fit(year), centred = fit(year.map((t) => t - 2010));
  expect(raw["fit.stats"].ll).toBeCloseTo(centred["fit.stats"].ll, 9);
  for (const j of [1, 2, 3]) {
    expect(raw.beta[j]! / centred.beta[j]!).toBeCloseTo(1, 5);
    expect(raw.se[j]! / centred.se[j]!).toBeCloseTo(1, 5);
  }
  expect(raw.beta[0]! + 2010 * raw.beta[1]!).toBeCloseTo(centred.beta[0]!, 5);
  expect(raw["QE.Wld"]).toBeCloseTo(centred["QE.Wld"], 7);
});

it("T5: a missing value in a vector of newmods for x and 2x: one prediction per value", () => {
  const x = [1, 2, 4, 5, 7, 8], y = [0.2, 0.1, 0.5, 0.4, 0.9, 0.7], v = x.map(() => 0.05), mods = x.map((t) => [t, 2 * t]);
  const f = rma(y, v, { mods }), at10 = predictRma(f, { newmods: [[10, 20]] }).pred;
  const p = predictRma(f, { newmods: [null, 10] as never }).pred as number[];
  expect(p).toHaveLength(2);
  expect(p[0]).toBeNaN();
  expect(p[1]).toBeCloseTo([at10].flat()[0]!, 12);
  const g = rmaMv(y, v, { mods, random: "~ 1 | id", data: { id: x.map(String) } }), q = predictRmaMv(g, { newmods: [null, 10] as never });
  expect(q.pred).toHaveLength(2);
  expect([q.pred[0], q.se[0], q["ci.lb"][0]]).toEqual([NaN, NaN, NaN]);
  expect(q.pred[1]).toBeCloseTo(predictRmaMv(g, { newmods: [[10, 20]] }).pred[0]!, 12);
  // (a complete row is one still)
  expect([predictRma(f, { newmods: [5, 10] }).pred].flat()).toHaveLength(1);
});

describe("T6: rma and rmaMv keep as many columns as there are different values of x", () => {
  // the values of x, and the centre of the rounded power
  it.each([
    ["year", [1981, 2004, 1986, 1992], 1987.24], ["decimal year", [2001.95, 2009.4, 2013.71], 2005.39], ["day", [44192, 44744, 44943, 44461], 44562.25], ["year, square", [2005, 2009, 2006], 2007.36],
  ])("%s", (_, values, c) => {
    const x = Array.from({ length: 12 }, (_v, i) => values[i % values.length]!), d = values.length;
    for (const deg of [d, d + 1]) {
      const mods = x.map((t) => [...Array.from({ length: deg - 1 }, (_v, j) => t ** (j + 1)), (t - c) ** (deg - 1)]);
      const y = x.map((_v, i) => Math.sin(3 * i)), v = x.map((_v, i) => 0.1 + 0.01 * i);
      const a = rma(y, v, { method: "EE", mods }), b = rmaMv(y, v, { mods });
      expect(a.beta.rows).toHaveLength(d);
      expect(b.beta).toHaveLength(d);
      // the fit of the means of each value of x: the residual sum of squares within them
      const w = v.map((z) => 1 / z);
      const within = values.reduce((s, t) => {
        const at = x.flatMap((z, i) => (z === t ? [i] : [])), sum = at.reduce((q, i) => q + w[i]!, 0), mean = at.reduce((q, i) => q + w[i]! * y[i]!, 0) / sum;
        return s + at.reduce((q, i) => q + w[i]! * (y[i]! - mean) ** 2, 0);
      }, 0);
      expect(a.QE / within).toBeCloseTo(1, 6);
      expect(b.QE / within).toBeCloseTo(1, 6);
    }
  });
});
