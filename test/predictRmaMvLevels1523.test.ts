// predictRmaMv of an intercept-only model whose inner levels have variances of their own, without levels given (1.52.3): one
// prediction per level, per pair of levels with two such terms. R's numbers: experiments/fuzz-judge-1523/rma-mv-levels.R
import { describe, expect, it } from "vitest";
import { predictRmaMv, rmaMv, type RmaMvStruct } from "../src/index.js";

const y = [0.678, 0.172, 0.901, 2.007, 0.68, -0.564, 1.306, 1.769, 0.956, -0.239, 0.521, 1.712, 0.722, -0.707, 0.615, 0.536, 0.967, -0.049, -0.085, 0.118, 0.716, -0.187, 0.863, 0.313];
const v = [0.057, 0.037, 0.084, 0.072, 0.046, 0.078, 0.043, 0.095, 0.082, 0.072, 0.057, 0.027, 0.055, 0.064, 0.031, 0.094, 0.02, 0.041, 0.042, 0.062, 0.038, 0.053, 0.069, 0.037];
const data = {
  f: y.map((_, i) => `s${Math.floor(i / 2) + 1}`), a: y.map((_, i) => "pq"[i % 2]!),
  h: y.map((_, i) => `t${(i % 8) + 1}`), b: y.map((_, i) => "uvw"[i % 3]!),
};
const near = (got: number[], want: number[]): void => { expect(got.length).toBe(want.length); got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThan(2e-4)); };
const two = (struct: RmaMvStruct[]) => predictRmaMv(rmaMv(y, v, { random: ["~ a | f", "~ b | h"], struct, data }));

describe("predictRmaMv without levels", () => {
  const one = rmaMv(y, v, { random: "~ a | f", struct: "HCS", data });
  it("one term", () => {
    const p = predictRmaMv(one);
    near(p.pred, [0.715673819, 0.715673819]);
    near(p["pi.lb"], [0.149078098, -1.079446232]);
    near(p["pi.ub"], [1.28226954, 2.51079387]);
    expect(p["tau2.level"]).toEqual(["p", "q"]);
    expect(p["gamma2.level"]).toEqual([null, null]);
    expect(predictRmaMv(one, { tau2Levels: [2] })["pi.lb"]).toEqual([p["pi.lb"][1]]);
  });
  it("two terms: the pairs, or the levels of the one with several variances", () => {
    const p = two(["HCS", "HCS"]);
    near(p["pi.lb"], [-0.462179539, -0.565866317, -0.438918362, -1.007788372, -1.077900773, -0.992565661]);
    expect(p["tau2.level"]).toEqual(["p", "p", "p", "q", "q", "q"]);
    expect(p["gamma2.level"]).toEqual(["u", "v", "w", "u", "v", "w"]);
    const g = two(["CS", "HCS"]), t = two(["HCS", "CS"]);
    near(g["pi.lb"], [-0.793889102, -0.623928236, -0.938467121]);
    expect(g["tau2.level"]).toEqual([null, null, null]);
    expect(g["gamma2.level"]).toEqual(["u", "v", "w"]);
    near(t["pi.lb"], [-0.494907719, -0.994931772]);
  });
  it("one variance, or new moderator values: as before", () => {
    expect(predictRmaMv(rmaMv(y, v, { random: "~ a | f", struct: "CS", data })).pred.length).toBe(1);
    const mod = rmaMv(y, v, { mods: y.map((_, i) => [i % 2]), random: "~ a | f", struct: "HCS", data });
    expect(predictRmaMv(mod, { newmods: [[0], [1]] })["pi.lb"]).toEqual([NaN, NaN]);
  });
});
