// 1.51.0: covariates predicted by a formula of `covReduce`, `combine` with tukey, and unknown `by` variables, as emmeans
// 2.0.4 in R 4.6.2. More cases with R's values: emm-*-reduce-formula* and emm-pairs-combine* of test/rCode.test.ts.
import { describe, expect, it } from "vitest";
import { contrast, emmConfint, emmeans, emmSummary, emmTest, emtrends, jointTests, pairs, refGrid } from "../src/entries/emmeans.js";
import { lm } from "../src/entries/tests.js";
import { emmCases } from "./helpers/rCodeEmmCases.js";

const { d } = emmCases()[0]!.frames!;
const slope = lm("y ~ A * x + B + w", d!);
const add = lm("y ~ A + B + x", d!);
const covReduce = { x: "x ~ B" };

describe("a covariate predicted by a formula", () => {
  it("has the predicted values in the grid", () => {
    const { x } = emmSummary(refGrid(slope, { covReduce })).data as { x: number[] };
    [3.008182, 3.008182, 3.008182, 3.3688, 3.3688, 3.3688].forEach((v, i) => expect(x[i]).toBeCloseTo(v, 6));
  });

  it("trends at the predicted values, the other predicted covariates staying where they are", () => {
    const trend = (fit: object, name: string, reduce: Record<string, string>): number[] => emmSummary(emtrends(fit, "A", { var: name, covReduce: reduce })).data[`${name}.trend`] as number[];
    [2.1018475, 2.3203467, 0.4265207].forEach((v, i) => expect(trend(slope, "log(x)", covReduce)[i]).toBeCloseTo(v, 6));
    const both = lm("y ~ A + x + w + I(w*x)", d!);
    expect(trend(both, "x", { w: "w ~ x" })[0]).toBeCloseTo(0.5205308, 6);
    expect(trend(both, "w", { x: "x ~ w" })[0]).toBeCloseTo(-0.04057441, 7);
    [0.5237947, 0.5176527, 0.5197733].forEach((v, i) => expect(trend(both, "x", { x: "x ~ A", w: "w ~ x" })[i]).toBeCloseTo(v, 6));
  });

  it("joint tests with the row (confounded), which R computes from rounded F ratios", () => {
    const { df1, "F.ratio": f } = jointTests(slope, { covReduce }).data as Record<string, number[]>;
    expect(df1).toEqual([2, 1, 2]);
    [19.435, 20.659, 1.059].forEach((v, i) => expect(Math.abs(f![i]! - v)).toBeLessThan(2e-3));
    expect(jointTests(add, { covReduce: { x: "x ~ A * B" } }).data.df1).toEqual([2, 1, 1]);
  });

  it("is no variable to take means at", () => {
    expect(() => emmeans(slope, "x", { covReduce })).toThrow(/covReduce/);
    expect(() => emmeans(slope, "~ A | x", { covReduce })).toThrow(/covReduce/);
    expect(() => contrast(refGrid(slope, { covReduce }), "eff", { by: "x" })).toThrow(/covReduce/);
    expect(() => emtrends(slope, "A", { var: "x", covReduce, nuisance: ["B"] })).toThrow(/nuisance/);
    expect(emmSummary(refGrid(add, { covReduce, nuisance: ["B"] })).columns).not.toContain("x");
  });
});

describe("combined simple contrasts", () => {
  const means = emmeans(lm("y ~ A * B + x", d!), "A");
  const p = (options: Parameters<typeof pairs>[1]): number[] => emmSummary(pairs(means, options)).data["p.value"] as number[];
  it("one variable: bonferroni, and tukey changed to sidak with a note", () => {
    [0.0777522, 0.000332446, 0.233045].forEach((v, i) => expect(p({ simple: "each", combine: true })[i]).toBeCloseTo(v, 6));
    [0.0757545, 0.000332409, 0.215411].forEach((v, i) => expect(p({ simple: "each", combine: true, adjust: "tukey" })[i]).toBeCloseTo(v, 6));
    expect(emmSummary(pairs(means, { simple: "each", combine: true, adjust: "tukey" })).messages.join()).toContain('"tukey" was changed to "sidak"');
    [0.064904, 0.000317782, 0.178027].forEach((v, i) => expect(p({ simple: "A", combine: true })[i]).toBeCloseTo(v, 6));
  });
});

it("a `by` variable that is not in the grid is an error", () => {
  const con = pairs(emmeans(add, "A"));
  expect(() => emmSummary(con, { by: "B" })).toThrow(/'B' in 'by'/);
  expect(() => emmConfint(con, { by: ["contrast", "nope"] })).toThrow(/'nope' in 'by'/);
  expect(() => emmTest(con, { by: "B" })).toThrow(/'B' in 'by'/);
  expect(() => emmTest(con, { by: "B", joint: true })).toThrow(/'B' in 'by'/);
  expect(emmSummary(con, { by: "contrast" }).data["p.value"]).toHaveLength(3);
});

it("`nuisance` as one name, not in an array", () => {
  const { data } = emmSummary(emmeans(add, "A", { nuisance: "B" }));
  expect(data).toEqual(emmSummary(emmeans(add, "A", { nuisance: ["B"] })).data);
  expect(() => emmeans(add, "A", { nuisance: "x" })).toThrow(/nuisance 'x'/);
});
