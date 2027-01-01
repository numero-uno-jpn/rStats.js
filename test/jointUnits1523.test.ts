/**
 * The joint tests of means with a covariate in large units (1.52.3): the F and the degrees of freedom do not change with
 * the unit. Found by comparing with R on random data. References: R 4.6.2, emmeans, the covariate in units near 1
 * (experiments/fuzz-judge-1523: joint-tests-direct.R, joint-tests-interaction-units.R, emm-joint-units.R).
 * classIntervals, style "box": classInt (new-kinds-2.R).
 */
import { describe, expect, it } from "vitest";
import { lm } from "../src/index.js";
import { emmeans, emmTest, jointTests } from "../src/entries/emmeans.js";
import { classIntervals } from "../src/entries/multivariate.js";

const rep = <T>(values: T[], times: number[]): T[] => values.flatMap((v, i) => Array<T>(times[i]!).fill(v));

describe("jointTests: the row (confounded) with a covariate in large units", () => {
  const x = [110000000, 109000000, 129000000, 115000000, 136000000, 99000000, 131000000, 141000000, 95000000, 132000000, 101000000, 126000000, 118000000, 126000000, 133000000, 132000000, 118000000, 105000000, 121000000, 118000000, 10116000000, 141000000, 115000000, 117000000];
  const y = [325, 325, 234, 282, 25900, 445, 294, 275, 333, 326, 305, 304, 347, 261, 236, 193, 308, 226, 212, 182, 315, 159, 242, 300];
  const g = rep(["mid", "high", "control", "low"], [8, 5, 5, 6]), h = rep(["drug", "placebo"], [12, 12]);
  it.each([1e-10, 1e-8, 1e-2, 1, 100])("empty cells and a far value, times %s", (k) => {
    const t = jointTests(lm("y ~ g * h + z", { y, g, h, z: x.map((v) => v * k) })).data;
    expect(t["model term"]).toEqual(["z", "(confounded)"]);
    expect(t.df1).toEqual([1, 4]);
    expect(t["F.ratio"]![1]).toBeCloseTo(0.441, 3);
    expect(t["p.value"]![1]).toBeCloseTo(0.7774, 3);
  });

  const d = { g: ["g1","g2","g1","g3","g1","g3","g2","g0","g3","g3","g3","g3","g1"], h: ["h0","h0","h0","h0","h0","h0","h0","h1","h0","h0","h1","h1","h0"], y: [3.84,4.99,1.24,6.64,8.53,5.78,8.46,6.06,7.38,5.65,8.6,4,8.71] };
  const x2 = [4.53,6.68,6.69,4.54,4.09,5.74,4.44,4.18,5.65,4.94,6.75,4.66,6.24];
  it.each([1, 1e3, 1e6])("an interaction with the covariate, times %s", (k) => {
    const t = jointTests(lm("y ~ g * z + h", { ...d, z: x2.map((v) => v * k) })).data;
    expect(t["model term"]).toEqual(["g", "h", "g:z", "(confounded)"]);
    expect(t.df1).toEqual([2, 1, 2, 2]);
    [0.194, 0.104, 1.135, 0.0987].forEach((f, i) => expect(t["F.ratio"]![i]).toBeCloseTo(f, 3));
  });
});

describe("emmTest: the joint test of the means with a covariate in large units", () => {
  const x = [121000000000000, 111000000000000, 100000000000000, 134000000000000, 98000000000000, 137000000000000, 101000000000000, 130000000000000, 124000000000000, 117000000000000, 128000000000000, 110000000000000, 142000000000000, 151000000000000, 111000000000000, 144000000000000, 139000000000000, 128000000000000, 106000000000000, 123000000000000, 125000000000000, 121000000000000, 118000000000000, 125000000000000, 113000000000000, 122000000000000, 100000000000000, 122000000000000, 131000000000000, 139000000000000, 131000000000000, 117000000000000, 100000000000000, 123000000000000, 110000000000000, 109000000000000, 101000000000000, 147000000000000, 107000000000000, 129000000000000, 114000000000000, 113000000000000, 123000000000000, 131000000000000, 84000000000000, 127000000000000, 141000000000000, 114000000000000, 149000000000000, 124000000000000, 121000000000000, 111000000000000, 106000000000000];
  const d = { g: ["B", "B", "C", "C", "B", "B", "A", "C", "C", "C", "C", "B", "C", "B", "B", "C", "B", "A", "B", "B", "B", "C", "C", "A", "A", "C", "B", "A", "B", "A", "B", "C", "A", "B", "C", "C", "C", "C", "A", "A", "B", "A", "A", "B", "A", "B", "A", "C", "A", "A", "C", "B", "B"], y: [53.8, 44.1, 55.1, 47, 48.5, 46.1, 48.7, 55, 56.9, 49.1, 36.1, 41.6, 44.5, 40.2, 48.8, 46.7, 41.3, 40.3, 41.3, 39.8, 55.3, 45.9, 53.6, 52.4, 41.4, 38.1, 45.4, 44.5, 49.7, 30.5, 51.2, 37, 41.9, 62.2, 43, 60.7, 50.4, 40.5, 50.4, 42.6, 40.7, 53.6, 52.5, 43.3, 53, 47.3, 56.2, 57.2, 45.2, 48.5, 48.4, 57.8, 57.1] };
  it.each([1, 1e-14])("times %s", (k) => {
    const z = x.map((v) => v * k);
    const t = emmTest(emmeans(lm("y ~ g + z", { ...d, z }), "g", { at: { z: 111000000000000 * k } }), { joint: true }).data;
    expect(t.df1).toEqual([3]);
    expect(t["F.ratio"]![0]).toBeCloseTo(629.456, 3);
  });
});

describe("classIntervals, style box: a fence on the smallest or largest value", () => {
  it.each([
    [[0, 4, 5, 6, 8], [0, 2, 4, 5, 6, 8, 8]],
    [[2, 4, 5, 6, 10], [2, 2, 4, 5, 6, 8, 10]],
    [[2, 4, 5, 6, 8], [2, 2, 4, 5, 6, 8, 8]],
    [[3, 4, 5, 6, 7], [-Infinity, 2, 4, 5, 6, 8, Infinity]],
  ])("%j", (v, brks) => {
    expect(classIntervals(v, undefined, { style: "box", iqrMult: 1 }).brks).toEqual(brks);
  });
});
