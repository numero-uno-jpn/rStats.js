// The error of 1.35.1 P4 for NEW-mpost-4 (the mixed area, fuzz1351-mixed-post): case 234 of
// experiments/fuzz1351-mixed-post.json, lmer of y ~ x + (x | S) with x one constant near 4e-306. θ is minimised on Z
// rescaled, but in the data's units its covariance element (near -1.7e305) overflowed in Λ'Z'ZΛ and the fit stopped
// with an internal message ("the penalised least-squares matrix is not positive definite"); lme4 returns its start,
// theta (0, 0, 1), with convergence warnings. See experiments/check1351-mpost-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lmer } from "../src/entries/mixed.js";
import { nums } from "./helpers/fuzz.js";

const c = JSON.parse(readFileSync("experiments/fuzz1351-mixed-post.json", "utf8")).cases[234];
const y = nums(c.input.data.y);
const keep = y.map((v) => !Number.isNaN(v));
const pick = <T>(v: readonly T[]): T[] => v.filter((_, i) => keep[i]);
const data = { y: pick(y), x: pick(nums(c.input.data.x)), S: pick([c.input.data.S].flat() as string[]) };

describe("check1351 lmer with a random-effects column beyond 2^±500", () => {
  it("is a RangeError that names the scale, not the internal factorisation", () => {
    expect(data.x[0]).toBe(3.8146972656250001e-306);
    expect(() => lmer("y ~ x + (x | S)", data, { REML: false })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (x | S)", data, { REML: false })).toThrow(/overflows in the units of the data .*rescale that predictor/);
  });

  it("fits the same data with x rescaled (x 2^1014 times larger, near 0.67)", () => {
    const f = lmer("y ~ x + (x | S)", { ...data, x: data.x.map((v) => v * 2 ** 1014) }, { REML: false });
    expect(f.theta.every(Number.isFinite)).toBe(true);
  });
});
