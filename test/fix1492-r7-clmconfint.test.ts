// 1.49.2, r26 M2 to M4: limits of clmConfint far out. Expected: own likelihood with the coefficient held, at given points
// (one with a statistic below the level proves that the limit lies further out) or minimised from several starts
import { describe, expect, it } from "vitest";
import { optim, setWarningHandler } from "../src/index.js";
import { clm, clmConfint, type ClmOptions } from "../src/entries/regression.js";

const LEVEL = 3.841458820694124;
interface Data { x: number[]; g: string[]; y: string[] }
const confint = (formula: string, d: Data, o: ClmOptions) => {
  setWarningHandler(() => {});
  try {
    const fit = clm(formula, { ...d }, o);
    return { fit, ...clmConfint(fit) };
  } finally {
    setWarningHandler(null);
  }
};
const reversed = (d: Data): Data => ({ x: d.x.slice().reverse(), g: d.g.slice().reverse(), y: d.y.slice().reverse() });
/** F and 1 - F */
const LINKS = {
  cauchit: (t: number): [number, number] => {
    const small = Math.abs(t) < 1 ? 0.5 - Math.atan(Math.abs(t)) / Math.PI : Math.atan(1 / Math.abs(t)) / Math.PI;
    return t < 0 ? [small, 1 - small] : [1 - small, small];
  },
  cloglog: (t: number): [number, number] => [-Math.expm1(-Math.exp(t)), Math.exp(-Math.exp(t))],
  loglog: (t: number): [number, number] => [Math.exp(-Math.exp(-t)), -Math.expm1(-Math.exp(-t))],
};
/** -2 log L where row i has the thresholds, the location and the log of the scale given by `row` */
const deviance = (link: keyof typeof LINKS, d: Data, row: (x: number, b: number) => { t: number[]; location: number; log: number }): number =>
  -2 * d.y.reduce((sum, y, i) => {
    const { t, location, log } = row(d.x[i]!, Number(d.g[i] === "b")), k = Number(y);
    const at = (v: number | undefined, none: [number, number]): [number, number] => (v === undefined ? none : LINKS[link]((v - location) * Math.exp(-log)));
    const upper = at(t[k], [1, 0]), lower = at(t[k - 1], [0, 1]), p = lower[0] > 0.5 ? lower[1] - upper[1] : upper[0] - lower[0];
    return sum + Math.log(p > 0 ? p : 0);
  }, 0);
const least = (f: (p: readonly number[]) => number, starts: readonly (readonly number[])[]): number =>
  Math.min(...starts.filter((p) => Number.isFinite(f(p))).map((p) => {
    let at = p.slice();
    for (let i = 0; i < 6; i++) at = Array.from(optim(at, f, { control: { reltol: 1e-15, maxit: 3000 } }).par);
    return f(at);
  }));

describe("a scale coefficient whose profile has levelled off below the level (M2)", () => {
  const o: ClmOptions = { link: "cauchit", scale: "~ g", nominal: "~ x" };
  it("cauchit, scale and nominal effects: the upper limit is Infinity, for any order of the rows", () => {
    const d: Data = { x: [-1.3,0.3,1.9,-0.1,-0.5,1.5,1.6,1,-2,-1.2,-1.6,0.7,2,-1.5,-1,-0.3,-0.1,1.9,1.3], g: [..."aaabbbaaabbababbbab"], y: [..."1102210120200112201"] };
    const { fit, warnings } = confint("y ~ g", d, o);
    // the statistic at points that grow with the scale: at most -0.67, whatever the coefficient
    for (const b of [12, 30, 60, 372.6]) {
      const f = Math.exp(b - 12);
      const found = deviance("cauchit", d, (x, g) => ({ t: [-2.4094 + 2.88381 * x, 249853 * f + 125187 * f * x], location: 259695 * f * g, log: b * g })) + 2 * fit.logLik;
      expect(found).toBeLessThan(-0.67);
    }
    for (const v of [d, reversed(d)]) expect(confint("y ~ g", v, o).values[1]![1]).toBe(Infinity);
    expect(warnings).toContain("the profile of sca.gb does not reach the upper limit");
  });
  it("another set, whose limit depended on the order of the rows", () => {
    const d: Data = { x: [0.4,1.8,-0.3,-1.9,-0.7,-2,-1.7,1.4,1.9,0.1,-1.1,1.3,-1.8,0.3,-0.7,-1.7,0.2,1.8,1.5,-1.7,0.1,2,-1.7,1.1,-0.5], g: [..."bbbabaabababbaabaaaabaabb"], y: [..."1010021211120211122202110"] };
    for (const v of [d, reversed(d)]) expect(confint("y ~ g", v, o).values[1]![1]).toBe(Infinity);
  });
});

describe("cloglog and loglog with a scale part, a group without a category (M3)", () => {
  it("the limits exist, with the statistic of the level", () => {
    const d: Data = { x: [0.8,-0.7,-0.6,1,0.7,0.9,1.4,-1.2,1.1,1.7,-1.9,0.5,0.4,-1.4,0.1,1.9,-0.4,-0.2,-0.6,-1,-1.1,0.3,0.9,0.6,-1.6,2,-1,0.4,1.2,-2,0,0.9,2,0.5,-0.6,-0.6,-0.6,-0.7,-1.5,-0.3,-0.1,-1.5,-1,-1.6,-1.9,-1.1,1.6,0.9,1.1,-1.4,-1.7,0.1,0.1,-0.2,-0.1,1.1,0.8,-0.5,-1,-0.4,-1.3], g: [..."bbbbaaabbabbabaaabbbbabbabbabbababaabbbbbaaabaababbbbaababbab"], y: [..."1100000110011100011112011010010010120111100001110111010110110"] };
    const { fit, values, warnings } = confint("y ~ x + g", d, { link: "cloglog", scale: "~ g" });
    // (the third category is in group a only)
    expect(d.y.some((y, i) => y === "2" && d.g[i] === "b")).toBe(false);
    const held = (gb: number): number => least(([t1, gap, bx, log]) => deviance("cloglog", d, (x, g) => ({ t: [t1!, t1! + Math.exp(gap!)], location: bx! * x + gb * g, log: log! * g })),
      [-3, -1, 0].map((log) => [fit.coefficients[0]!, Math.log(fit.coefficients[1]! - fit.coefficients[0]!), fit.coefficients[2]!, log])) + 2 * fit.logLik;
    for (const b of values[1]!) expect(held(b)).toBeCloseTo(LEVEL, 4);
    // the scale of group b towards 0 with the slope of g at its first threshold: the statistic levels off
    expect(values[2]![0]).toBe(-Infinity);
    expect(warnings).toEqual(["the profile of sca.gb does not reach the lower limit"]);
  });
});

describe("a slope whose profile levels off like 1 / b (M3)", () => {
  it("both limits are infinite", () => {
    const d: Data = { x: [-1.9,1.9,-1.2,1,1.9,0.2,-0.2,-0.7,-0.5,-0.1,-1.1,0.9,-0.2,1.3,0.6,-0.9,-1,-0.6,-1.4,-0.8,-0.9,0.9,-0.5,-1.4,-0.8,0.6,2,1.6,1.5,1.7,-0.6,-0.9,0.7,1.9,-0.8,-1,0.4,2,0.1,-1.7,-0.2,-1.5,-0.6,0.9,-0.9,1.6,-1.9,-1.4,1.3,0.5,1.9], g: [..."abbbbbaabbbabbaaabbbbbaaababbbbaaababbbabbbbbabaaab"], y: [..."221111122221211110222111121222221121121212211222121"] };
    const { values, warnings } = confint("y ~ g", d, { link: "loglog", scale: "~ g", nominal: "~ x" });
    expect(values[0]).toEqual([-Infinity, Infinity]);
    expect(warnings.some((w) => w.includes("jumps") || w.includes("could not be followed"))).toBe(false);
  });
});

describe("cauchit without a scale part: maxima with most rows far out (M4)", () => {
  it("n = 16, the upper limit of g", () => {
    const d: Data = { x: [1.2,-0.1,-0.4,-0.2,-1.5,-1.6,2,0,1.3,0.4,-0.5,1,-0.9,1.2,-1,-1.8], g: [..."bbbbbaabbbabbabb"], y: [..."2122103221122211"] };
    const { fit, values, warnings } = confint("y ~ x + g", d, { link: "cauchit" });
    const at = (t: number[], bx: number, gb: number): number => deviance("cauchit", d, (x, g) => ({ t, location: bx * x + gb * g, log: 0 })) + 2 * fit.logLik;
    expect(at([-51.246, -11.844, 66.384], 34.11, 20)).toBeLessThan(1.3);
    expect(at([-121.91, -24.12, 156.66], 79.755, 50)).toBeLessThan(3.44);
    const b = values[1]![1]!;
    expect(b).toBeGreaterThan(50);
    expect(least((p) => at(p.slice(0, 3), p[3]!, b), [[-139.9, -27.04, 179.6, 91.3], [-100, -20, 130, 60]])).toBeCloseTo(LEVEL, 4);
    expect(warnings).toEqual([]);
  });
  it("n = 17, the lower limit of g", () => {
    const d: Data = { x: [0.8,-0.7,0.9,1.1,-1.5,0.7,1.7,-1.5,-1.4,0.3,0.4,-0.3,-1.9,-1.5,-1.5,0.6,-1.7], g: [..."aabbbbbabaabbabab"], y: [..."11120021111121011"] };
    const { fit, values } = confint("y ~ x + g", d, { link: "cauchit" }), b = values[1]![0]!;
    const held = (gb: number): number => least(([t1, gap, bx]) => deviance("cauchit", d, (x, g) => ({ t: [t1!, t1! + Math.exp(gap!)], location: bx! * x + gb * g, log: 0 })),
      [-40, -20, -10, -5].flatMap((t1) => [1, 2, 3].flatMap((gap) => [0.2, 2, 8, 20].map((bx) => [t1, gap, bx])))) + 2 * fit.logLik;
    expect(held(-5)).toBeLessThan(LEVEL);
    expect(held(b)).toBeCloseTo(LEVEL, 4);
    expect(b).toBeCloseTo(-5.21759, 4);
  });
});

describe("a scale covariate of many values", () => {
  it("a limit where the scales of two rows are a factor of e^29 apart (cauchit)", () => {
    const d = { x: [-1.9,-1.5,-1.2,-0.1,-1.1,0.5,-1.2,-1.8,-1.9,1,0.7,0.1,1.4,1.2,1,1.7,1.4,-0.5,1.9,-0.6], g: [..."aabbbabbabbabaababaa"], z: [0.4,0.4,0.2,2.5,2.1,0.8,0.4,2.8,1.7,2.4,2.5,1,1.7,2.5,1.1,2.5,0.2,1.9,2.1,0.9], y: [..."20022202110201122111"] };
    // (the limit by another search with z held, followed from the estimate in 30 steps: experiments/fix1492/R7/judge.mjs)
    expect(confint("y ~ x + g", d, { link: "cauchit", scale: "~ g + z" }).values[3]![0]).toBeCloseTo(-9.7807, 3);
  });
});
