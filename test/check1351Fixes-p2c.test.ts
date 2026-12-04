// Regression tests of the rStats.js errors found by the random comparisons of 1.35.1 P2 (third part: causal inference,
// plot data, smoothing, time series; experiments/check1351-p2c-log.md). The values are R's: the cases of the
// experiments named beside them, or experiments/check1351-p2c-causal-fixes.json (R 4.6.2, cobalt 5.0.0, WeightIt
// 2.1.0, tableone 0.13.2).
import { describe, expect, it } from "vitest";
import { balTab, tableOneSmd, trimWeights, weightit } from "../src/entries/causal.js";
import { isoreg, ksmooth, loess, loessSmooth, smoothSpline, supsmu } from "../src/entries/smoothing.js";
import { emmipData } from "../src/entries/plot.js";
import { glm, lm } from "../src/entries/tests.js";
import { setWarningHandler } from "../src/index.js";

const near = (a: readonly number[], b: readonly number[], tol = 1e-12): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `[${i}] ${v} vs ${b[i]}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!))));
};
const warningsOf = (f: () => unknown): string[] => {
  const w: string[] = [];
  const previous = setWarningHandler((x) => { w.push(...(Array.isArray(x) ? x : [String((x as { message?: string }).message ?? x)])); });
  try { f(); } finally { setWarningHandler(previous); }
  return w;
};

describe("tableOneSmd: a group of one value or of none", () => {
  it("is NaN (tableone's NA) also when the means are equal (fuzz1351-causal-fns, ExtractSmd)", () => {
    expect(tableOneSmd([7.9e-306, 7.9e-306], ["b", "a"])).toBeNaN();
    expect(tableOneSmd([2, 2, 2], ["a", "a", "b"])).toBeNaN();
    expect(tableOneSmd([1, 3, 2], ["a", "a", "b"])).toBeNaN();
    expect(tableOneSmd([2, 2, 2, 2], ["a", "a", "b", "b"])).toBe(0);
  });
  it("is NaN for a categorical variable whose group has only missing values (smd_empty)", () => {
    expect(tableOneSmd([1, 2, 1, NaN, NaN], ["a", "a", "a", "b", "b"], { factor: true })).toBeNaN();
  });
});

const TR = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
const X1 = [52, 40, 61, 58, 33, 47, 50, 45, 39, 44];
const X2 = [3, 3, 7, 3, 7, 7, 3, 3, 7, 3];
const S = ["a", "c", "a", "c", "a", "c", "c", "a", "a", "c"];
const W = [1.2, 0.8, 1.5, 1, 0.6, 2, 1.1, 0.9, 1.3, 0.7];

describe("balTab: cobalt's defaults, rows and observations", () => {
  it("uses the pooled SD without an estimand and gives one row All without weights (plain, plain_att)", () => {
    const b = balTab(TR, { x1: X1, x2: X2 });
    expect(b.rows).toEqual(["x1", "x2_7"]);
    expect(b.type).toEqual(["Contin.", "Binary"]);
    near(b.diffUn, [0.534896569498526, 0.583333333333333]);
    near([b.vRatioUn[0]!], [1.16643772893773]);
    expect(b.observations).toEqual({ rows: ["All"], control: [6], treated: [4] });
    near([balTab(TR, { x1: X1, x2: X2 }, { estimand: "ATT" }).diffUn[0]!], [0.515462577014333]);
  });
  it("drops levels without units, and gives Unadjusted and Adjusted for given weights (weights)", () => {
    const b = balTab(TR, { x1: X1, s: S }, { weights: W, levels: { s: ["c", "b", "a"] } });
    expect(b.rows).toEqual(["x1", "s_a"]);
    near(b.diffUn, [0.534896569498526, 0.416666666666667]);
    near(b.diffAdj, [0.391043064842886, 0.372549019607843]);
    expect(b.observations.rows).toEqual(["Unadjusted", "Adjusted"]);
    near(b.observations.control, [6, 5.76718403547672]);
    near(b.observations.treated, [4, 3.83795309168443]);
  });
  it("takes a constant covariate as binary (constant)", () => {
    const b = balTab(TR, { x1: new Array<number>(10).fill(4.5), x2: X2 }, { weights: W });
    expect(b.type).toEqual(["Binary", "Binary"]);
    near(b.diffUn, [0, 0.583333333333333]);
    near(b.diffAdj, [0, 0.68235294117647]);
  });
});

describe("weightit and trimWeights: R's warnings", () => {
  it("warns for equal weights of any value, with R's 15 digits (fuzz1351-causal-fns: \"All weights are 0.5\")", () => {
    const w = weightit([1, 0, 1, 0, 1, 0, 1, 0], { x1: new Array<number>(8).fill(2) }, { estimand: "ATO" });
    expect(w.weights.every((v) => v === 0.5)).toBe(true);
    expect(w.warnings).toContain("All weights are 0.5, possibly indicating an estimation failure.");
    expect(weightit(TR, { x1: new Array<number>(10).fill(4.5) }, { stabilize: true }).warnings)
      .toEqual(["All weights are 1, possibly indicating an estimation failure."]);
  });
  it("gives R's text for weights the same within each treatment group (trim_groups)", () => {
    const w = [2, 3, 2, 3, 3, 2, 3, 3, 2, 3];
    let out: number[] = [];
    expect(warningsOf(() => { out = trimWeights(w, { at: 0.8, treat: TR }); }))
      .toEqual(["Weights are all the same in each treatment group and will not be trimmed."]);
    expect(out).toEqual(w);
  });
  it("checks at against the units to trim first, with R's text naming the focal group (trim_at)", () => {
    const t = trimWeights(weightit(TR, { x1: X1 }, { estimand: "ATT" }), { at: 6 });
    expect(t.warnings).toEqual(["`at` must be less than 6, the number of units for which treat is not 1. Weights will not be trimmed."]);
    near(t.weights, [1, 0.385417686359368, 1, 1.474734682239, 0.228714709625643, 1, 0.812268401566519, 0.559519980013753, 1, 0.519324495124875], 1e-9);
  });
});

describe("smoothing: R's handling of missing values, counts and control values", () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8];
  const y = [1.2, 0.8, 2.5, 1.9, 3.3, 2.7, 4.1, 3.6];
  it("supsmu warns as R for the observations left out and stops without any (experiments/check1351-p2c-smooth-probe1.txt)", () => {
    expect(warningsOf(() => supsmu(x, y.map((v, i) => (i === 2 ? NaN : v))))).toEqual(["1 observation with NA, NaN or Inf deleted"]);
    expect(warningsOf(() => supsmu(x, y.map((v, i) => (i === 2 || i === 5 ? NaN : v))))).toEqual(["2 observations with NAs, NaNs and/or Infs deleted"]);
    expect(() => supsmu([1], [NaN])).toThrow("no finite observations");
  });
  it("ksmooth rounds n.points up and refuses a negative one (probe1: 0.5 gives 1 point, 2.5 gives 3)", () => {
    expect(ksmooth(x, y, { nPoints: 0.5 })).toEqual({ x: [1], y: [1.2] });
    expect(ksmooth(x, y, { nPoints: 2.5 }).x).toEqual([1, 4.5, 8]);
    expect(() => ksmooth(x, y, { nPoints: -1 })).toThrow("'length.out' must be a non-negative number");
  });
  it("loessSmooth leaves out pairs with a missing value (probe1: R's values with and without the pair agree)", () => {
    const r = loessSmooth(x, y.map((v, i) => (i === 2 ? NaN : v)), { evaluation: 4 });
    near(r.x, [1, 3.3333333, 5.6666667, 8], 1e-7);
    near(r.y, [0.9988295, 1.3235343, 3.0978408, 3.8035332], 1e-6);
    expect(() => loessSmooth(x, y, { evaluation: -1 })).toThrow("'length.out' must be a non-negative number");
    expect(() => loessSmooth([1], [2])).toThrow("span is too small");
  });
  it("loess with a formula leaves out the weights of the rows it leaves out, and one observation is an error", () => {
    const w = [1, 2, 1, 2, 1, 2, 1, 2];
    const withNa = loess("y ~ x", { x, y: y.map((v, i) => (i === 2 ? null : v)) }, { weights: w });
    const without = loess(x.filter((_, i) => i !== 2), y.filter((_, i) => i !== 2), { weights: w.filter((_, i) => i !== 2) });
    near(withNa.fitted, without.fitted, 1e-14);
    expect(() => loess([1], [2])).toThrow("span is too small");
    expect(() => loess(x, y, { iterations: 0.5 })).toThrow("as.integer(iterations) > 0L is not TRUE");
  });
  it("smoothSpline checks control.spar's maxit first, df.offset and penalty (fuzz1351-smoothing-models)", () => {
    expect(() => smoothSpline([1, 1], [1, 2], { controlSpar: { maxit: 0 } })).toThrow("invalid 'control.spar'");
    expect(() => smoothSpline(x, y, { dfOffset: -1 })).toThrow("df.offset must be numeric and >= 0");
    expect(() => smoothSpline(x, y, { penalty: 0 })).toThrow("penalty must be numeric and > 0");
  });
  it("isoreg ends a block at every equal value, as R (fuzz1351-smoothing-fns: constant y over tied x, 50 knots)", () => {
    expect(isoreg([3, 1, 2, 1, 3, 2], [5, 5, 5, 5, 5, 5]).iKnots).toEqual([1, 2, 3, 4, 5, 6]);
    expect(isoreg([1, 0, 4, 3, 3, 5, 4, 2, 0]).yf).toEqual([0.5, 0.5, 3, 3, 3, 3, 3, 3, 3]);
  });
});

describe("emmipData: the option by and the warnings (fuzz1351-plot-emmip)", () => {
  const d = {
    y: [5.1, 7.2, 6.3, 9.4, 11.5, 10.2, 8.8, 12.1, 6.6, 7.9, 9.9, 10.8], x: [1, 4, 2, 6, 7, 3, 5, 8, 2, 4, 6, 7],
    A: ["a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3"], B: ["b1", "b1", "b1", "b1", "b1", "b1", "b2", "b2", "b2", "b2", "b2", "b2"],
  };
  it("varies the by variables fastest and puts their columns last, as R's emmip (cases with by = \"B\")", () => {
    const rows = emmipData(lm("y ~ A * B + x", d), "A ~ x", { by: "B", at: { x: [3, 7] } }).layers.lines;
    expect(Object.keys(rows[0]!).slice(0, 3)).toEqual(["A", "x", "B"]);
    expect(rows.map((r) => `${String(r.A)} ${String(r.x)} ${String(r.B)}`).slice(0, 8)).toEqual(
      ["a1 3 b1", "a1 3 b2", "a2 3 b1", "a2 3 b2", "a3 3 b1", "a3 3 b2", "a1 7 b1", "a1 7 b2"]);
  });
  it("returns R's warnings (a bias adjustment without a valid sigma)", () => {
    const fit = glm("y ~ A + x", { ...d, y: [1, 3, 2, 5, 4, 2, 3, 6, 1, 2, 4, 5] }, { family: "poisson" });
    expect(emmipData(fit, "~ A", { type: "response", biasAdjust: true, sigma: -0.5 }).meta.warnings)
      .toEqual(["Bias adjustment skipped: No valid 'sigma' provided\n(And perhaps bias.adjust should NOT be used; see ? summary.emmGrid)"]);
  });
});
