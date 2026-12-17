import { describe, expect, it } from "vitest";
import { report, localeJa } from "../src/entries/format.js";

describe("1.47.0 APA report", () => {
  it("formats a Welch test and keeps the exact p-value threshold", () => {
    const x = { method: "Welch Two Sample t-test", statistic: 2.74, statisticName: "t", parameter: 10.42,
      pValue: 0.021, confInt: [0.12, 1.63], confLevel: 0.95, warnings: [] };
    expect(report(x)).toBe("Welch's t(10.42) = 2.74, p = .021, 95% CI [0.12, 1.63].");
    expect(report({ ...x, pValue: 0.0009 })).toContain("p < .001");
    expect(report({ ...x, pValue: 0.001 })).toContain("p = .001");
    expect(report(x, { locale: localeJa() })).toContain("Welch の t(10.42)");
  });

  it("reports a correlation estimate rather than mistaking its t statistic for r", () => {
    const x = { method: "Pearson's product-moment correlation", statistic: 2.5, statisticName: "t",
      parameter: 28, pValue: 0.024, estimate: 0.42, estimateNames: "correlation", confInt: [0.08, 0.67], confLevel: 0.95 };
    expect(report(x)).toContain("r(28) = .42, p = .024");
  });

  it("formats ANOVA terms and explicitly associated effect-size columns", () => {
    const x = { colNames: ["Df", "Sum Sq", "Mean Sq", "F value", "Pr(>F)"],
      rowNames: ["group", "Residuals"], table: [[2, 20, 10, 4.31, 0.03], [18, 42, 2.33, NaN, NaN]] };
    const es = { colNames: ["Eta2_partial", "CI", "CI_low", "CI_high"], rowNames: ["group"], table: [[0.32, 0.95, 0.10, 0.55]], warnings: [] };
    expect(report(x, { effectSize: es })).toContain("F(2, 18) = 4.31, p = .030, η²p = .32");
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
    expect(report(x, { pooled: "random", exponentiate: "never" })).toContain("lnOR = 0.3");
  });

  it("reports log-rank and Cox results without exponentiating an already exponentiated CI", () => {
    expect(report({ chisq: 3.87, df: 1, pValue: 0.049 })).toContain("χ²(1) = 3.87, p = .049");
    const x = { coefNames: ["x"], coefficients: [Math.log(1.34)], se: [0.1], z: [2.34], p: [0.019],
      lower: [1.02], upper: [1.75], confLevel: 0.9 };
    expect(report(x)).toContain("HR = 1.34");
    expect(report(x)).toContain("90% CI [1.02, 1.75]");
  });

  it("rejects unsupported shapes and invalid precision options", () => {
    expect(() => report({ arbitrary: true })).toThrow(TypeError);
    expect(() => report({ method: "x", statistic: 1, statisticName: "t", pValue: 0.1 }, { digits: 9 })).toThrow(RangeError);
  });
});
