import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { powerTransform, yjPower } from "../src/entries/descriptive.js";
import { boxCox } from "../src/entries/timeseries.js";

const a = Array.from({ length: 40 }, (_, i) => (i + 1) ** 2 + 5);
const mpg = [21, 21, 22.8, 21.4, 18.7, 18.1, 14.3, 24.4, 22.8, 19.2, 17.8, 16.4, 17.3, 15.2, 10.4, 10.4, 14.7, 32.4, 30.4, 33.9, 21.5, 15.5, 15.2, 13.3, 19.2, 27.3, 26, 30.4, 15.8, 19.7, 15, 21.4];
const hp = [110, 110, 93, 110, 175, 105, 245, 62, 95, 123, 123, 180, 180, 180, 205, 215, 230, 66, 52, 65, 97, 150, 150, 245, 175, 66, 91, 113, 264, 175, 335, 109];
const five = [1.2, 3.4, 2.2, 8.9, 15.1];
const neg = [-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2];

const load = <T>(name: string): T => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;
type Family = "bcPower" | "yjPower";
const car = load<{ powerTransform: { sample: string; family: Family; x: number[]; lambda: number[]; confInt: number[]; lrt: number[] }[]; mpgConfInt90: number[]; yjPower: { x: number[]; cases: { lambda: number; y: number[] }[] } }>("fix1492-powerTransform.json");
const exact = load<{ cases: Record<string, { x: number[]; family: Family; lambda_: number; se: number; logLik: number; lrt0: number; lrt1: number }> }>("fix1492-powerTransform.mpmath.json");

function near(got: number, want: number, rel: number): void {
  expect(Math.abs(got - want)).toBeLessThanOrEqual(rel * Math.max(Math.abs(want), 1e-12));
}

describe("powerTransform", () => {
  // car 3.1-5 (R 4.5.2): the request's table (claude-code-work #12); car's optimiser stops at about 1e-6
  it.each([
    ["mpg", mpg, 0.02956537, -0.02122691, [2.991818, 2.991818, 3.065405]],
    ["hp", hp, 0.09409712, 0.08784947, [5.833254, 5.833254, 5.583659]],
    ["a", a, 0.3445756, 0.3417584, [2.763798, 3.501414, 4.456735]],
    ["five", five, -0.0994802, -0.2952396, [0.7034123, 1.2000599, 0.9844593]],
  ] as const)("car's lambdas: %s", (_, x, bc, yj, first) => {
    expect(Math.abs(powerTransform(x).lambda - bc)).toBeLessThan(5e-6);
    expect(Math.abs(powerTransform(x, { family: "yjPower" }).lambda - yj)).toBeLessThan(5e-6);
    yjPower(x, yj).slice(0, 3).forEach((v, i) => expect(Math.abs(v - first[i]!)).toBeLessThan(1e-6));
  });

  it("car's Yeo-Johnson sample with values of 0 and below", () => {
    expect(Math.abs(powerTransform(neg, { family: "yjPower" }).lambda - 0.6065403)).toBeLessThan(5e-6);
    yjPower(neg, 0.6065403).slice(0, 3).forEach((v, i) => expect(Math.abs(v - [-4.583612, -1.300287, 0][i]!)).toBeLessThan(1e-6));
    expect(() => powerTransform(neg)).toThrow("strictly positive");
  });

  it("car's summary: interval and likelihood ratio tests (mtcars$mpg)", () => {
    const r = powerTransform(mpg);
    // (car's standard error comes from optim's numerical Hessian: 4e-5 above the exact one)
    near(r.confInt[0], -1.0106969, 5e-5);
    near(r.confInt[1], 1.0698276, 5e-5);
    near(r.tests.lambda0.statistic, 0.0031059501, 1e-5);
    near(r.tests.lambda0.pValue, 0.95556, 1e-5);
    near(r.tests.lambda1.statistic, 3.2126636607, 1e-7);
    near(r.tests.lambda1.pValue, 0.07307, 1e-4);
    expect([r.tests.lambda0.df, r.tests.lambda1.df, r.n, r.family, r.confLevel]).toEqual([1, 1, 32, "bcPower", 0.95]);
    const wide = powerTransform(mpg, { confLevel: 0.99 });
    near((wide.confInt[1] - wide.lambda) / wide.se, 2.5758293035489, 1e-12);
  });

  // experiments/fix1492/L/mp_pt.py: the textbook likelihood at 200 digits
  it.each(Object.entries(exact.cases))("against mpmath: %s", (_, c) => {
    const r = powerTransform(c.x, { family: c.family });
    near(r.lambda, c.lambda_, 1e-10);
    near(r.se, c.se, 1e-10);
    near(r.logLik, c.logLik, 1e-10);
    expect(Math.abs(r.tests.lambda0.statistic - c.lrt0)).toBeLessThan(1e-9 * (1 + c.lrt0));
    expect(Math.abs(r.tests.lambda1.statistic - c.lrt1)).toBeLessThan(1e-9 * (1 + c.lrt1));
  });

  // car 3.1.5 in the oracle image (experiments/fix1492/L/fixtures.R)
  it.each(car.powerTransform)("against car: $sample $family", (c) => {
    const r = powerTransform(c.x, { family: c.family });
    expect(Math.abs(r.lambda - c.lambda[0]!)).toBeLessThan(5e-6);
    r.confInt.forEach((v, i) => expect(Math.abs(v - c.confInt[i]!)).toBeLessThan(5e-5));
    near(r.tests.lambda0.statistic, c.lrt[0]!, 1e-5);
    near(r.tests.lambda1.statistic, c.lrt[1]!, 1e-5);
  });

  it("car's interval at another level", () => {
    powerTransform(mpg, { confLevel: 0.9 }).confInt.forEach((v, i) => expect(Math.abs(v - car.mpgConfInt90[i]!)).toBeLessThan(5e-5));
  });

  it("does not depend on the order of the sample", () => {
    for (const family of ["bcPower", "yjPower"] as const) {
      expect(powerTransform(mpg.slice().reverse(), { family })).toEqual(powerTransform(mpg, { family }));
    }
  });

  it("Box-Cox does not depend on the unit; Yeo-Johnson of one sign is Box-Cox of 1 + |x|", () => {
    const r = powerTransform(a);
    for (const k of [1e-9, 1e-6, 1e6, 1e12, 1e300]) {
      const s = powerTransform(a.map((v) => v * k));
      near(s.lambda, r.lambda, 1e-9);
      near(s.se, r.se, 1e-9);
      near(s.logLik, r.logLik - 40 * Math.log(k), 1e-9);
    }
    const shifted = mpg.map((v) => v + 1e6);
    expect(powerTransform(shifted, { family: "yjPower" }).lambda).toBeCloseTo(powerTransform(shifted.map((v) => v + 1)).lambda, 6);
    near(powerTransform(a.map((v) => -v), { family: "yjPower" }).lambda, 2 - powerTransform(a.map((v) => v + 1)).lambda, 1e-10);
  });

  it("2 different values: the estimate, with a warning", () => {
    expect(powerTransform([1, 3]).lambda).toBeCloseTo(0, 12);
    expect(powerTransform([1, 3], { family: "yjPower" }).lambda).toBeCloseTo(0, 12);
    expect(powerTransform([1, 1, 1, 2]).warnings).toHaveLength(1);
    expect(powerTransform([1, 2, 7]).warnings).toEqual([]);
  });

  it("missing values are left out; null and typed arrays", () => {
    const x = [1.2, NaN, 3.4, 2.2, null as unknown as number, 8.9, 15.1];
    const r = powerTransform(x);
    expect(r.lambda).toBe(powerTransform(five).lambda);
    expect(r.n).toBe(5);
    expect(r.dataUsage).toMatchObject({ unit: "row", nInput: 7, nUsed: 5 });
    expect(powerTransform(Float64Array.from(five) as unknown as number[])).toEqual(powerTransform(five));
  });

  it("a large sample", () => {
    const x = Array.from({ length: 100000 }, (_, i) => Math.exp(Math.sin(i)));
    const r = powerTransform(x);
    expect(Math.abs(r.lambda)).toBeLessThan(0.02);
    expect(r.se).toBeGreaterThan(0);
  });

  it("refusals", () => {
    expect(() => powerTransform([])).toThrow("at least 2 different values");
    expect(() => powerTransform([3])).toThrow("at least 2 different values");
    expect(() => powerTransform([2, 2, 2, NaN])).toThrow("at least 2 different values");
    expect(() => powerTransform([0, 0], { family: "yjPower" })).toThrow("at least 2 different values");
    expect(() => powerTransform([1, 0, 2])).toThrow("strictly positive");
    expect(() => powerTransform([1, 2, Infinity])).toThrow("infinite values");
    expect(() => powerTransform([1, 2, -Infinity], { family: "yjPower" })).toThrow("infinite values");
    expect(() => powerTransform(five, { family: "log" as "bcPower" })).toThrow("family");
    expect(() => powerTransform(five, { confLevel: 1 })).toThrow("confLevel");
    expect(() => powerTransform(five, { famly: "yjPower" } as object)).toThrow("famly");
    expect(() => powerTransform(["1", "2"] as unknown as number[])).toThrow(TypeError);
    expect(() => powerTransform([[1, 2], [3, 4]] as unknown as number[])).toThrow(TypeError);
  });
});

describe("yjPower", () => {
  it("car's values", () => {
    const x = [-2, -0.5, 0, 1, 3];
    yjPower(x, 0.5).forEach((v, i) => expect(Math.abs(v - [-2.7974349, -0.5580782, 0, 0.8284271, 2][i]!)).toBeLessThan(1e-7));
    near(yjPower([-2], 2)[0]!, -Math.log(3), 1e-15);
  });

  it.each(car.yjPower.cases)("against car::yjPower at lambda = $lambda", ({ lambda, y }) => {
    yjPower(car.yjPower.x, lambda).forEach((v, i) => near(v, y[i]!, 1e-13));
  });

  it("exact at 0 and 2, accurate beside them", () => {
    expect(yjPower([3, -3], 0)[0]).toBe(Math.log1p(3));
    expect(yjPower([3, -3], 2)[1]).toBe(-Math.log1p(3));
    for (const e of [1e-7, 1e-12, 1e-300, 5e-324]) {
      near(yjPower([3], e)[0]!, Math.log(4) * (1 + (e * Math.log(4)) / 2), 1e-14);
      near(yjPower([-3], 2 - e)[0]!, -Math.log(4) * (1 + ((2 - (2 - e)) * Math.log(4)) / 2), 1e-14);
    }
  });

  it("is Box-Cox of x + 1 for x >= 0; missing stays missing", () => {
    near(yjPower([4], 0.3)[0]!, boxCox([5], 0.3)[0]!, 1e-15);
    expect(yjPower([NaN, null as unknown as number, 1], 1)).toEqual([NaN, NaN, 1]);
    expect(yjPower([1], NaN)).toEqual([NaN]);
    expect(yjPower([0], 0.5)).toEqual([0]);
  });
});
