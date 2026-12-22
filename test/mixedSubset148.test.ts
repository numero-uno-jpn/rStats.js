// lmer's and glmer's subset (1.48.0 B3; src/models/mixedSubset.ts) against lme4 2.0.6 (experiments/w148/b3/07-subset.R
// and .txt: R's values printed to 12 significant digits; lme4's optimiser stops 1e-6 to 1e-4 from the optimum, so the
// estimates are compared at relative 1e-4, D0542) and against the fit of the data restricted beforehand (exact).
import { describe, expect, it } from "vitest";
import { lmer } from "../src/models/lmer.js";
import { glmer } from "../src/models/glmer.js";
import { lmerAnova } from "../src/models/lmerAnova.js";

const d = {
  y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2],
  x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, null, 3, 4, 4, 4, 4],
  A: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "r"],
  w: [1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5],
  k: [0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0],
  g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d", "a", "b", "c", "e"],
};
const near = (got: readonly number[], want: readonly number[], tol: number): void => {
  const top = Math.max(...want.map(Math.abs));
  expect(got).toHaveLength(want.length);
  got.forEach((g, i) => expect(Math.abs(g - want[i]!)).toBeLessThanOrEqual(tol * top));
};
const rowsOf = (rows: readonly number[]) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, rows.map((i) => (v as unknown[])[i])])) as typeof d;

describe("lmer and glmer: subset", () => {
  it("a logical subset (a missing value drops the row), with weights and naAction exclude", () => {
    const keep = [...new Array<boolean | null>(14).fill(true), null, false];
    const fit = lmer("y ~ x + A + (1 | g)", d, { subset: keep, weights: d.w, naAction: "exclude" });
    near(fit.fixef, [11.3280744091, -0.44327799663, -0.371369327899], 1e-4);
    near(fit.theta, [2.18095781672], 1e-4);
    expect(fit.nObs).toBe(13);
    expect(fit.fixefNames).toEqual(["(Intercept)", "x", "Aq"]);
    // the rows of the restricted data (14: R's 15th, the row of NA its logical NA makes, is not there)
    expect(fit.naAction).toEqual({ type: "exclude", omitted: [10], nInput: 14 });
    const pre = lmer("y ~ x + A + (1 | g)", rowsOf(Array.from({ length: 14 }, (_, i) => i)), { weights: "w", naAction: "exclude" });
    expect(fit.fixef).toEqual(pre.fixef);
    expect(fit.rows).toEqual(pre.rows);
  });
  it("row indices in a new order, with a repeat (R's 1-based c(3, 1, 2, 4:9, 9, 12:14))", () => {
    const idx = [2, 0, 1, 3, 4, 5, 6, 7, 8, 8, 11, 12, 13];
    const fit = lmer("y ~ x + (1 | g)", d, { subset: idx });
    near(fit.fixef, [10.8817242843, -0.354578311449], 1e-4);
    expect(fit.nObs).toBe(13);
    const sorted = lmer("y ~ x + (1 | g)", d, { subset: [0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13] });
    near(sorted.fixef, [10.932391505, -0.389517108992], 1e-4);
  });
  it("glmer", () => {
    const fit = glmer("k ~ x + (1 | g)", d, { family: "binomial", subset: d.A.map((a) => a !== "r") });
    near(fit.fixef, [-1.50895648262, 0.785902298173], 1e-4);
    expect(fit.nObs).toBe(14);
  });
  it("fits with the same subset of the same data can be compared", () => {
    const keep = d.w.map((v) => v > 0.5);
    const a = lmer("y ~ 1 + (1 | g)", d, { subset: keep, REML: false });
    const b = lmer("y ~ A + (1 | g)", d, { subset: keep, REML: false });
    expect(lmerAnova([a, b]).Df[1]).toBe(1);
    // and a mutated data object gives a new restricted copy, not the old one
    const d2 = { ...d, y: [...d.y] };
    const c = lmer("y ~ 1 + (1 | g)", d2, { subset: keep, REML: false });
    d2.y[0] = 100;
    const e = lmer("y ~ A + (1 | g)", d2, { subset: keep, REML: false });
    expect(() => lmerAnova([c, e])).toThrow();
  });
  it("errors", () => {
    expect(() => lmer("y ~ x + (1 | g)", d, { subset: [true, false] })).toThrow("a logical subset must have one value per row of the data (16), not 2");
    expect(() => lmer("y ~ x + (1 | g)", d, { subset: [0, 16] })).toThrow("0-based row indices from 0 to 15");
    expect(() => lmer("y ~ x + (1 | g)", d, { subset: [0.5] })).toThrow(RangeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { subset: "w > 1" as never })).toThrow(TypeError);
    expect(() => lmer("y ~ x + (1 | g)", d, { subset: [0, 1], weights: [1, 2] })).toThrow("variable lengths differ (found for '(weights)')");
  });
});
