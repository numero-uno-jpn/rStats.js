import { describe, expect, it } from "vitest";
import { powerTransform, yjPower } from "../src/entries/descriptive.js";
import { boxCox } from "../src/entries/timeseries.js";

const a = Array.from({ length: 40 }, (_, i) => (i + 1) ** 2 + 5);
const mpg = [21, 21, 22.8, 21.4, 18.7, 18.1, 14.3, 24.4, 22.8, 19.2, 17.8, 16.4, 17.3, 15.2, 10.4, 10.4, 14.7, 32.4, 30.4, 33.9, 21.5, 15.5, 15.2, 13.3, 19.2, 27.3, 26, 30.4, 15.8, 19.7, 15, 21.4];
const hp = [110, 110, 93, 110, 175, 105, 245, 62, 95, 123, 123, 180, 180, 180, 205, 215, 230, 66, 52, 65, 97, 150, 150, 245, 175, 66, 91, 113, 264, 175, 335, 109];
const five = [1.2, 3.4, 2.2, 8.9, 15.1];
const neg = [-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2];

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
  it.each([
    ["five bc", [1.2, 3.4, 2.2, 8.9, 15.1], "bcPower", [-0.09948067688303855, 0.5933641256051784, -13.759222802809752, 0.02803478273146883, 3.162405257598425]],
    ["five yj", [1.2, 3.4, 2.2, 8.9, 15.1], "yjPower", [-0.2952396248698074, 0.7710964255568042, -13.968379212128378, 0.14693339227271524, 2.7440924389611725]],
    ["neg yj", [-3.2, -1.1, 0, 0.4, 1.9, 2.5, 4.8, 9.7, 15.2], "yjPower", [0.6065401299485133, 0.20576858993830122, -26.46839023875557, 8.24507224147866, 3.1581182841440367]],
    ["allneg yj", [-9.5, -4, -3.1, -1, -0.5, -0.1], "yjPower", [2.242833643466401, 0.6235305902355599, -13.452215530430124, 12.448071179692834, 4.1266878683060115]],
    ["dates bc", [18262, 18263, 18265, 18270, 18300, 18628], "bcPower", [-250.58126994950098, 108.52427487678482, -33.726789370797405, 8.20979284793193, 8.28592292888733]],
    ["tiny bc", [1e-09, 2e-09, 3.5e-09, 9e-09, 4e-08], "bcPower", [-0.24790988323040855, 0.39887249024111776, 87.64518285418974, 0.39520459870419344, 9.133659534834772]],
    ["huge bc", [1000000000000, 3000000000000, 4000000000000, 9000000000000, 50000000000000], "bcPower", [-0.1951898162357803, 0.35500171468220465, -155.01462731506479, 0.3050714559584464, 9.642055817881461]],
    ["offset bc", [1000000000000, 1000000000001, 1000000000002, 1000000000007], "bcPower", [-283767436650.56165, 245915699519.51105, -8.93594353231742, 1.4036270764589427, 1.4036270764688736]],
    ["outlier bc", [1, 2, 3, 4, 5, 1000000000000], "bcPower", [-0.19885545273008845, 0.0833576129285199, -50.25223029869602, 8.935724549435617, 236.25056903603857]],
    ["mixed scales bc", [1e-09, 0.001, 1, 2, 1000000000000], "bcPower", [-0.017574314156716564, 0.02783640214812444, -21.37213400379419, 0.4027009565031458, 238.5924211649948]],
    ["tiny yj", [-3e-09, -1e-09, 1e-09, 2e-09, 8e-09], "yjPower", [-110328213.37714005, 129867375.19048487, 90.32660707839646, 0.7477558566931106, 0.7477558703231684]],
    ["huge mixed yj", [-2, 0.5, 1000000000, 2000000000, 2500000000, 7000000000], "yjPower", [0.10050527298830042, 0.06654663494693114, -107.43095232373894, 2.583974461428261, 61.28880665468992]],
    ["two bc", [1, 1, 1, 2], "bcPower", [-5.1843418976969335, 3.2801962554268442, 0.07965851770244875, 3.2691105632221693, 4.814919566755593]],
    ["ties bc", [1, 1, 1, 2], "bcPower", [-5.1843418976969335, 3.2801962554268442, 0.07965851770244875, 3.2691105632221693, 4.814919566755593]],
    ["ties yj", [1, 1, 1, 2], "yjPower", [-8.862691012339337, 5.607532536500951, -0.26041799154068895, 3.2691105632221693, 4.134766548269318]],
    ["three bc", [1, 2, 7], "bcPower", [-0.35867255246149404, 0.9390592223990811, -6.173343282702391, 0.14574573670560584, 1.9566740569498708]],
    ["three yj", [1, 2, 7], "yjPower", [-0.7346267928276415, 1.351070435453059, -6.356094491795465, 0.29586366269555947, 1.5911716387637223]],
    ["big bc", [1, 2, 3, 4, 5, 1000000], "bcPower", [-0.3315366886225441, 0.1400208917864114, -32.75881971053734, 7.588691774320278, 105.45122751683863]],
    ["big yj", [1, 2, 3, 4, 5, 1000000], "yjPower", [-0.3899927332376326, 0.16311734114798696, -33.947591277687124, 8.420119522071296, 103.07368438253906]],
  ] as const)("against mpmath: %s", (_, x, family, [lambda, se, logLik, lrt0, lrt1]) => {
    const r = powerTransform(x, { family });
    near(r.lambda, lambda, 1e-10);
    near(r.se, se, 1e-10);
    near(r.logLik, logLik, 1e-10);
    expect(Math.abs(r.tests.lambda0.statistic - lrt0)).toBeLessThan(1e-9 * (1 + lrt0));
    expect(Math.abs(r.tests.lambda1.statistic - lrt1)).toBeLessThan(1e-9 * (1 + lrt1));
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
