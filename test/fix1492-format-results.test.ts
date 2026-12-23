import { describe, expect, it } from "vitest";
import { format, report } from "../src/entries/format.js";
import { emmeans, emmSummary, refGrid } from "../src/entries/emmeans.js";
import * as R from "../src/index.js";
import * as Ts from "../src/entries/timeseries.js";

/** The words of the lines of a text, spaces collapsed */
const rows = (s: string): string[] => s.split("\n").map((l) => l.trim().replace(/\s+/g, " "));

const d = { y: [3, 5, 4, 8, 9, 7, 12, 10, 14], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"], e: [1, 2, 3, 4, 5, 6, 7, 8, 9] };

describe("format(emmeans grid) shows emmSummary's numbers", () => {
  it("adds the offset", () => {
    const fit = R.lm("y ~ g", d);
    // means of y are 4, 8, 12; with an offset of 100 they are 104, 108, 112
    const out = rows(format(emmeans(fit, ["g"], { offset: 100 })));
    expect(out.some((l) => /^(1 )?a 104 /.test(l))).toBe(true);
  });
  it("shows a non-estimable mean as nonEst", () => {
    const e = { y: [3, 5, 4, 8, 9, 7], g: ["a", "a", "a", "b", "b", "b"], h: ["u", "v", "u", "u", "u", "u"] };
    const grid = emmeans(R.lm("y ~ g + h + g:h", e), ["g", "h"]);
    expect(Number.isNaN(emmSummary(grid).data.emmean![3] as number)).toBe(true);
    expect(rows(format(grid)).some((l) => /b v nonEst/.test(l))).toBe(true);
  });
  it("back-transforms for type response and keeps the grid's warnings", () => {
    const fit = R.glm("y ~ g", d, { family: "poisson" });
    // poisson means are the group means 4, 8, 12
    const grid = emmeans(fit, ["g"], { type: "response" });
    const out = format(grid);
    expect(out).toContain("rate");
    expect(rows(out).some((l) => /a 4 /.test(l))).toBe(true);
    const warned = { ...refGrid(fit), warnings: ["a warning of the grid"] };
    Object.setPrototypeOf(warned, Object.getPrototypeOf(grid));
    expect(format(warned)).toContain("a warning of the grid");
  });
});

describe("labels and tables", () => {
  it("does not call a proportion or a count a p-value", () => {
    const out = format(R.ssizeEpi({ x1: [0, 1, 1, 0, 1, 1], x2: [0, 0, 1, 1, 0, 1], failureFlag: [1, 0, 1, 1, 0, 1] }, 0.8, 2));
    expect(out).not.toContain("p-value");
    expect(format(R.selectionDesign({ p: 0.2, D: 0.15, k: 3, n: 40 }))).not.toContain("p-value");
    const mv = R.rmaMv([0.1, 0.3, 0.2, 0.5, 0.4, 0.8], [0.01, 0.02, 0.03, 0.01, 0.02, 0.03], { random: "~ 1 | study/id", data: { study: [1, 1, 2, 2, 3, 3], id: [1, 2, 3, 4, 5, 6] } });
    // p is the number of coefficients
    expect(rows(format(mv))).toContain("p 1");
    expect(rows(format(mv))).not.toContain("p-value 1");
  });
  it("does not put a pair of log-likelihoods on coefficient rows", () => {
    const s = { time: [5, 8, 12, 3, 9, 15, 7, 11], status: [1, 1, 0, 1, 1, 0, 1, 1], x: [1, 0, 1, 0, 1, 1, 0, 0] };
    const out = format(R.survreg("Surv(time,status) ~ x", s), { full: true });
    expect(rows(out).filter((l) => /^x /.test(l) && /log-likelihood/.test(l))).toEqual([]);
    expect(rows(out).some((l) => /^log-likelihood -?[\d.]+, -?[\d.]+$/.test(l))).toBe(true);
  });
  it("does not put the two limits of an interval on the rows of the two tests", () => {
    const out = format(R.binomDiffEquivalenceTest(20, 50, 22, 50, { margin: 0.2 }));
    // one field with both limits, not a column beside the two statistics
    expect(rows(out).some((l) => /^confidence interval -0\.2\d*, 0\.1\d*$/.test(l))).toBe(true);
  });
  it("shows the standard error that z uses for a robust Cox model", () => {
    const s = { time: [5, 8, 12, 3, 9, 15, 7, 11], status: [1, 1, 0, 1, 1, 0, 1, 1], x: [1, 0, 1, 0, 1, 1, 0, 0], c: [1, 1, 2, 2, 3, 3, 4, 4] };
    expect(format(R.coxph("Surv(time,status) ~ x + cluster(c)", s))).toContain("robust se");
  });
  it("heads Knapp-Hartung tests with t and the moderators with F", () => {
    const m = R.rma([1.1, 2, 3.2, 3.9, 5.1, 4.4], [0.4, 0.5, 0.4, 0.6, 0.5, 0.4], { mods: [[1, 1], [2, 0], [3, 1], [4, 0], [5, 1], [6, 0]], test: "knha" });
    const out = format(m);
    expect(out).toContain("t value");
    expect(out).toContain("F(df1 = 2, df2 = 3)");
  });
  it("shows s.e. 0 for a fixed ARIMA coefficient and the others in their places", () => {
    const x = [1, 3, 2, 5, 4, 6, 5, 8, 6, 9, 8, 7, 9, 11, 10, 12, 9, 13, 12, 15];
    const a = Ts.arima(x, { order: [2, 0, 0], fixed: [0, NaN, NaN] });
    const se = rows(format(a, { digits: 8 })).find((l) => l.startsWith("s.e."))!.split(" ").slice(1).map(Number);
    expect(se[0]).toBe(0);
    expect(se[1]).toBeCloseTo(Math.sqrt(a.varCoef[0]![0]!), 6);
    expect(se[2]).toBeCloseTo(Math.sqrt(a.varCoef[1]![1]!), 6);
  });
  it("keeps tau² and I² of a two-study meta-analysis", () => {
    const out = format(R.metacont([20, 30], [5, 6], [2, 1], [22, 28], [4, 5], [2, 1.5]));
    expect(out).toContain("tau²");
    expect(out).toContain("I²");
  });
  it("does not print a covariate named pA as a p-value", () => {
    const e = { y: [3, 5, 4, 8, 9, 7], pA: [0.01, 0.02, 0.03, 0.04, 0.05, 0.06] };
    const out = format(emmSummary(refGrid(R.lm("y ~ pA", e), { at: { pA: [0.00001, 0.05] } })));
    expect(out).not.toContain("< 0.0001 ");
    expect(out).toContain("1e-05");
  });
  it("states the confidence level as given, whatever the digits", () => {
    const t = R.tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8], { confLevel: 0.975 });
    expect(format(t, { digits: 2 })).toContain("97.5 percent");
  });
});

describe("report()", () => {
  const a = [1, 4, 6, 7, 9, 12, 15], b = [3, 5, 8, 10, 11, 14, 20];
  it("does not call Wilcoxon's location shift a difference of means", () => {
    const out = report(R.wilcoxTest(a, b, { confInt: true }));
    expect(out).not.toContain("mean difference");
    expect(out).toMatch(/\d\d(\.\d{1,3})?% CI \[/);
  });
  it("reports Fisher's exact test", () => {
    expect(report(R.fisherTest([[3, 9], [10, 2]]))).toMatch(/^OR = 0\.\d\d, p = /);
  });
  it("does not call a G-rho test with rho = 1 a log-rank test", () => {
    const out = report({ chisq: 10.5, df: 2, pValue: 0.005, rho: 1 });
    expect(out).toContain("G-rho test (rho = 1)");
  });
});

describe("aovSummary with Error strata", () => {
  it("shows the table of each stratum", () => {
    const d = { y: [3, 5, 4, 8, 9, 7, 6, 8], a: ["p", "q", "p", "q", "p", "q", "p", "q"], s: ["1", "1", "2", "2", "3", "3", "4", "4"] };
    const out = format(R.aovSummary(R.aov("y ~ a + Error(s)", d)));
    expect(out).toContain("Error: s");
    expect(rows(out).some((l) => /^Residuals 3 /.test(l))).toBe(true);
  });
  it("keeps the p-values' label where the result has them under two names, and the related vectors in one table", () => {
    const s = { time: [4, 3, 1, 1, 2, 2, 3, 5], status: [1, 1, 1, 0, 1, 1, 0, 1], x: [0, 2, 1, 1, 1, 0, 0, 2] };
    const fit = R.coxph("Surv(time,status) ~ x", s);
    expect(format(fit)).toContain("p-value");
    expect(format(R.coxZph(fit))).toContain("p-value");
    const mv = R.rmaMv([0.1, 0.3, 0.2, 0.5, 0.4, 0.8], [0.01, 0.02, 0.03, 0.01, 0.02, 0.03], { random: "~ 1 | study/id", data: { study: [1, 1, 2, 2, 3, 3], id: [1, 2, 3, 4, 5, 6] } });
    expect(format(mv).split("\n").some((l) => /sigma².*names of the sigma² terms/.test(l))).toBe(true);
  });
});
