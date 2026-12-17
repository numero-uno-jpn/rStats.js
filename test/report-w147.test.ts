import { describe, expect, it } from "vitest";
import { report, localeJa } from "../src/entries/format.js";
import { lm, anova, etaSquared, omegaSquared, epsilonSquared, varTest, onewayTest, quadeTest } from "../src/index.js";

describe("1.47.0 APA report", () => {
  it("formats a Welch test and keeps the exact p-value threshold", () => {
    const x = { method: "Welch Two Sample t-test", statistic: 2.74, statisticName: "t", parameter: 10.42, parameterName: "df",
      pValue: 0.021, confInt: [0.12, 1.63], confLevel: 0.95, warnings: [] };
    expect(report(x)).toBe("Welch's t(10.42) = 2.74, p = .021, 95% CI [0.12, 1.63].");
    expect(report({ ...x, pValue: 0.0009 })).toContain("p < .001");
    expect(report({ ...x, pValue: 0.001 })).toContain("p = .001");
    expect(report({ ...x, pValue: 0.0095 }, { pDigits: 2 })).toContain("p = .01");
    expect(report({ ...x, pValue: 0.001 }, { pDigits: 2 })).toContain("p = .001");
    expect(report({ ...x, pValue: 0.0014 }, { pDigits: 2 })).toContain("p = .001");
    expect(report({ ...x, pValue: 0.004 }, { pDigits: 2 })).toContain("p = .004");
    expect(report({ ...x, pValue: 0.0009 }, { pDigits: 2 })).toContain("p < .001");
    expect(report({ ...x, confLevel: undefined })).toContain("CI [0.12, 1.63]");
    expect(report({ ...x, confLevel: undefined })).not.toContain("95%");
    expect(report({ ...x, confInt: [-Infinity, 1.63] })).toContain("95% CI (−∞, 1.63]");
    expect(report({ ...x, confInt: [0.12, Infinity] })).toContain("95% CI [0.12, ∞)");
    expect(report(x, { locale: localeJa() })).toContain("Welch の t(10.42)");
    expect(report(x, { locale: { tag: "es", labels: {}, messages: {}, terms: {} } })).toContain("t de Welch(10.42)");
    expect(report(x, { locale: { tag: "fr", labels: {}, messages: {}, terms: {} } })).toContain("t de Welch(10.42)");
    expect(report(x, { locale: { tag: "pt", labels: {}, messages: {}, terms: {} } })).toContain("t de Welch(10.42)");
  });

  it("formats Fisher odds ratios and labels paired intervals as mean differences", () => {
    const fisher = { method: "Fisher's Exact Test for Count Data", statistic: 0, statisticName: "odds ratio",
      estimate: 2.31, estimateNames: "odds ratio", pValue: 0.041, confInt: [1.02, 5.22], confLevel: 0.95 };
    expect(report(fisher)).toBe("OR = 2.31, p = .041, 95% CI [1.02, 5.22].");
    const paired = { method: "Paired t-test", statistic: 2.74, statisticName: "t", parameter: 9, parameterName: "df",
      pValue: 0.022, confInt: [0.12, 1.63], confLevel: 0.95 };
    expect(report(paired)).toContain("95% CI for mean difference [0.12, 1.63]");
    expect(report({ ...paired, confInt: [-Infinity, 1.63] })).toContain("95% CI for mean difference (−∞, 1.63]");
    expect(report({ ...paired, confLevel: 0.925 })).toContain("92.5% CI for mean difference");
    expect(report({ ...paired, confLevel: 0.999 })).toContain("99.9% CI for mean difference");
  });

  it("reports a correlation estimate rather than mistaking its t statistic for r", () => {
    const x = { method: "Pearson's product-moment correlation", statistic: 2.5, statisticName: "t",
      parameter: 28, parameterName: "df", pValue: 0.024, estimate: 0.42, estimateNames: "cor", confInt: [0.08, 0.67], confLevel: 0.95 };
    expect(report(x)).toContain("r(28) = .42, p = .024, 95% CI [.08, .67]");
  });

  it("formats ANOVA terms and explicitly associated effect-size columns", () => {
    const x = { colNames: ["Df", "Sum Sq", "Mean Sq", "F value", "Pr(>F)"],
      rowNames: ["group", "Residuals"], table: [[2, 20, 10, 4.31, 0.03], [18, 42, 2.33, NaN, NaN]] };
    const es = { colNames: ["Eta2_partial", "CI", "CI_low", "CI_high"], rowNames: ["group"], table: [[0.32, 0.95, 0.10, 0.55]], warnings: [] };
    expect(report(x, { effectSize: es })).toContain("F(2, 18) = 4.31, p = .030, η²p = .32");
    expect(report(x, { effectSize: es })).toContain("95% CI for η²p [.10, .55]");
    const alternateDf = { colNames: ["numDF", "denDF", "F value", "Pr(>F)"],
      rowNames: ["group"], table: [[2, 18, 4.31, 0.03]] };
    expect(report(alternateDf)).toContain("F(2, 18) = 4.31");
  });

  it("attaches only an explicitly supplied standardized effect size and italicizes APA symbols in Markdown", () => {
    const x = { method: "Paired t-test", statistic: 2.74, statisticName: "t", parameter: 9, parameterName: "df",
      pValue: 0.022, confInt: [0.12, 1.63], confLevel: 0.95 };
    const d = { name: "Cohens_d" as const, value: 0.89, ci: 0.95, ciLow: 0.2, ciHigh: 1.5, warnings: [] };
    expect(report(x, { effectSize: d })).toContain("d = 0.89, 95% CI for d [0.20, 1.50]");
    expect(report(x, { effectSize: { ...d, ci: 0.925 } })).toContain("92.5% CI for d [0.20, 1.50]");
    expect(report(x, { effectSize: { ...d, ciLow: -Infinity } })).toContain("95% CI for d (−∞, 1.50]");
    expect(report(x, { effectSize: { ...d, ciHigh: Infinity } })).toContain("95% CI for d [0.20, ∞)");
    expect(report(x, { as: "markdown" })).toContain("*t*(9) = 2.74, *p* = .022");
    expect(() => report(x, { effectSize: { colNames: [], rowNames: [], table: [], warnings: [] } as never })).toThrow(TypeError);
  });

  it("supports an actual lm formula result through its coefficient table", () => {
    const fit = lm("y ~ x", { y: [1, 2, 4, 5, 7, 8], x: [1, 2, 3, 4, 5, 6] });
    const out = report(fit);
    expect(out).toContain("For x, b = ");
    expect(out).toContain("SE = ");
    expect(out).toContain("t(4) = ");
    const aliased = lm("y ~ x + z", { y: [1, 2, 4, 5, 7, 8], x: [1, 2, 3, 4, 5, 6], z: [2, 4, 6, 8, 10, 12] });
    const aliasedOut = report(aliased);
    expect(aliasedOut.split("For ").length - 1).toBe(aliased.coefTable.estimate.length);
  });

  it("formats coefficient rows without deriving new statistics", () => {
    const x = { coefNames: ["x"], estimate: [0.82], stdError: [0.21], statistic: [3.9],
      statisticName: "t value", pValue: [0.0005], dfResidual: 48 };
    expect(report(x)).toContain("b = 0.82, SE = 0.21, t(48) = 3.90, p < .001");
  });

  it("requires a pooled meta-analysis model and applies only the selected exponentiation mode", () => {
    const x = { sm: "OR", k: 12, levelMa: 0.9, "TE.common": 0.4, "seTE.common": 0.1,
      "lower.common": 0.2, "upper.common": 0.6, "statistic.common": 4, "pval.common": 0.0001,
      "TE.random": 0.3, "seTE.random": 0.12, "lower.random": 0.06, "upper.random": 0.54,
      "statistic.random": 2.5, "pval.random": 0.02, "df.random": 11 };
    expect(() => report(x)).toThrow(RangeError);
    expect(report(x, { pooled: "random" })).toContain("OR = 1.35");
    expect(report(x, { pooled: "random" })).toContain("k = 12");
    expect(report(x, { pooled: "random", exponentiate: "never" })).toContain("lnOR = 0.3");
  });

  it("reports log-rank and Cox results without exponentiating an already exponentiated CI", () => {
    expect(report({ chisq: 3.87, df: 1, pValue: 0.049 })).toContain("χ²(1) = 3.87, p = .049");
    const x = { coefNames: ["x"], coefficients: [Math.log(1.34)], se: [0.1], z: [2.34], p: [0.019],
      lower: [1.02], upper: [1.75], confLevel: 0.9 };
    expect(report(x)).toContain("HR = 1.34");
    expect(report(x)).toContain("90% CI [1.02, 1.75]");
    expect(report({ ...x, confLevel: undefined })).toContain("CI [1.02, 1.75]");
    expect(report({ ...x, confLevel: undefined })).not.toContain("95%");
  });

  it("uses the dedicated dictionaries for all eight locales without changing decimal points", () => {
    const x = { method: "Welch Two Sample t-test", statistic: 2.74, statisticName: "t", parameter: 10.42,
      parameterName: "df", pValue: 0.021, confInt: [0.12, 1.63], confLevel: 0.95 };
    const cases: Array<[string, string]> = [["zh", "置信区间"], ["ko", "신뢰구간"], ["es", "IC"], ["de", "KI"], ["fr", "IC"], ["pt", "IC"]];
    for (const [tag, phrase] of cases) {
      const locale = { tag, labels: {}, messages: {}, terms: {} };
      const out = report(x, { locale });
      expect(out).toContain(phrase);
      expect(out).toContain("0.12");
      expect(out).toContain(".021");
    }
  });

  it("preserves decimal confidence levels in every interval path", () => {
    const h = { method: "t test", statistic: 2.1, statisticName: "t", parameter: 9, parameterName: "df",
      pValue: 0.02, confInt: [0.1, 0.8], confLevel: 0.925 };
    expect(report(h)).toContain("92.5% CI [0.10, 0.80]");
    const meanDiff = { ...h, method: "Paired t-test" };
    expect(report(meanDiff)).toContain("92.5% CI for mean difference");
    const d = { name: "Cohens_d" as const, value: 0.89, ci: 0.999, ciLow: 0.2, ciHigh: 1.5, warnings: [] };
    expect(report(h, { effectSize: d })).toContain("99.9% CI for d");
    const a = { colNames: ["Df", "F value", "Pr(>F)"], rowNames: ["A", "Residuals"],
      table: [[1, 2, 0.2], [10, NaN, NaN]] };
    const es = { colNames: ["Eta2_partial", "CI", "CI_low", "CI_high"], rowNames: ["A"],
      table: [[0.2, 0.925, 0.1, 0.4]], warnings: [] };
    expect(report(a, { effectSize: es })).toContain("92.5% CI for η²p [.10, .40]");
  });

  it("formats actual ANOVA effect-size result columns from all three public functions", () => {
    const fit = lm("y ~ g + h", {
      y: [2.1, 2.8, 3.9, 4.4, 5.2, 5.8, 6.2, 6.9, 7.8, 8.3, 9.1, 9.7],
      g: ["a", "a", "a", "a", "a", "a", "b", "b", "b", "b", "b", "b"],
      h: ["u", "u", "u", "v", "v", "v", "u", "u", "u", "v", "v", "v"],
    });
    const a = anova(fit);
    const eta = etaSquared(a, { generalized: true });
    const omega = omegaSquared(a);
    const epsilon = epsilonSquared(a);
    expect(eta.colNames[0]).toBe("Eta2_generalized");
    expect(omega.colNames[0]).toBe("Omega2_partial");
    expect(epsilon.colNames[0]).toBe("Epsilon2_partial");
    expect(report(a, { effectSize: eta })).toContain("η²G = ");
    expect(report(a, { effectSize: omega })).toContain("ω²p = ");
    expect(report(a, { effectSize: epsilon })).toContain("ε²p = ");
    expect(report(a, { effectSize: omega })).toContain("95% CI for ω²p [");
  });

  it("keeps repeated ANOVA effects unattached when the primary rows have no stratum identity", () => {
    const a = { colNames: ["Df", "F value", "Pr(>F)"], rowNames: ["W", "W", "Residuals"],
      table: [[1, 2, 0.2], [1, 3, 0.1], [10, NaN, NaN]] };
    const es = { colNames: ["Eta2_partial"], rowNames: ["W", "W"], groups: ["id", "id:W"],
      table: [[0.2], [0.3]], warnings: [] };
    const out = report(a, { effectSize: es });
    expect(out.match(/For W,/g)).toHaveLength(2);
    expect(out).not.toContain("η²p");
  });

  it("formats the two degrees of freedom from actual F-test result objects", () => {
    const variance = varTest([1, 3, 2, 5, 4], [2, 9, 4, 12, 7, 1]);
    expect(variance.parameterName).toEqual(["num df", "denom df"]);
    expect(report(variance)).toContain("F(4, 5) = 0.14");
    const oneway = onewayTest([[2.9, 3.0, 2.5, 2.6, 3.2], [3.8, 2.7, 4.0, 2.4], [2.8, 3.4, 3.7, 2.2, 2.0]]);
    expect(oneway.parameterName).toEqual(["num df", "denom df"]);
    expect(report(oneway)).toContain("F(");
    const quade = quadeTest([[5.4, 5.5, 5.55], [5.85, 5.7, 5.75], [5.2, 5.6, 5.5], [5.55, 5.5, 5.4], [5.9, 5.85, 5.7]]);
    expect(quade.parameterName).toEqual(["num df", "denom df"]);
    expect(report(quade)).toContain("F(");
  });

  it("uses Japanese spacing between Latin confidence labels and Japanese text", () => {
    const paired = { method: "Paired t-test", statistic: 2.74, statisticName: "t", parameter: 9, parameterName: "df",
      pValue: 0.022, confInt: [0.12, 1.63], confLevel: 0.95 };
    expect(report(paired, { locale: localeJa() })).toContain("平均差の 95% 信頼区間");
    const d = { name: "Cohens_d" as const, value: 0.89, ci: 0.95, ciLow: 0.2, ciHigh: 1.5, warnings: [] };
    expect(report(paired, { locale: localeJa(), effectSize: d })).toContain("d の 95% 信頼区間");
  });

  it("rejects unsupported shapes and invalid precision options", () => {
    expect(() => report({ arbitrary: true })).toThrow(TypeError);
    expect(() => report({ method: "x", statistic: 1, statisticName: "t", pValue: 0.1 }, { digits: 9 })).toThrow(RangeError);
  });
});
