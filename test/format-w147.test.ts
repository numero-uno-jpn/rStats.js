import { describe, expect, it } from "vitest";
import { format, localeJa, toBlocks } from "../src/entries/format.js";
import { resolve } from "../src/format/render.js";
import { en } from "../src/format/locale.js";
import { glm } from "../src/index.js";
import { glmSummary } from "../src/models/glm.js";
import { metagen } from "../src/meta/metagen.js";
import { metacum, metainf } from "../src/meta/metaextra.js";
import { cuminc, timepoints } from "../src/models/competingRisks.js";

describe("1.47.0 format display additions", () => {
  it("spaces ASCII hypothesis names on either side in Japanese only", () => {
    const locale = localeJa();
    const message = { msg: "alternative.two.sided", params: { name: "rho", value: "0" } };
    expect(resolve(message, locale)).toBe("対立仮説: 真の rho は 0 と等しくない");
    expect(resolve({ ...message, params: { name: "平均の差", value: "0" } }, locale))
      .toBe("対立仮説: 真の平均の差は 0 と等しくない");
    expect(resolve(message, en)).toBe("alternative hypothesis: true rho is not equal to 0");
    expect(resolve({ ...message, params: { name: "rho の平均", value: "0" } }, locale))
      .toBe("対立仮説: 真の rho の平均は 0 と等しくない");
  });

  it("prints the 4-by-4 reference timepoints as separate estimate and variance tables", () => {
    const x = {
      curveNames: ["A 1", "B 1", "A 2", "B 2"], times: [2, 5, 10, 20],
      est: [[0.1428571, 0.3142857, 0.3142857, NaN], [0, 0.1428571, 0.4285714, NaN],
        [0, 0, 0.2285714, NaN], [0.1428571, 0.1428571, 0.2857143, NaN]],
      var: [[0.02040816, 0.04244898, 0.04244898, NaN], [0, 0.02097506, 0.04702948, NaN],
        [0, 0, 0.05696145, NaN], [0.02040816, 0.02040816, 0.03539683, NaN]],
      warnings: ["retained warning"],
    };
    const en = format(x);
    const ja = format(x, { locale: localeJa() });
    expect(en).toContain("Estimates:");
    expect(en).toContain("Variances:");
    expect(en.match(/NA/g)).toHaveLength(8);
    expect(en).toContain("A 1");
    expect(en).toContain("0.1429");
    expect(en).toContain("retained warning");
    expect(ja).toContain("推定値:");
    expect(ja).toContain("分散:");
  });

  it("keeps timepoints result dimensions and sorted unique times from cuminc", () => {
    const fit = cuminc([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      [1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0],
      { group: ["A", "A", "A", "B", "B", "B", "A", "A", "A", "B", "B", "B"] });
    const result = timepoints(fit, [20, 5, 2, 10, 5, NaN]);
    expect(result.times).toEqual([2, 5, 10, 20]);
    expect(result.curveNames).toEqual(["A 1", "B 1", "A 2", "B 2"]);
    expect(result.est).toHaveLength(4);
    expect(result.var).toHaveLength(4);
    expect(result.est.every((row) => row.length === 4)).toBe(true);
    expect(result.var.every((row) => row.length === 4)).toBe(true);
    expect(result.est.every((row) => Number.isNaN(row[3]!))).toBe(true);
    expect(result.var.every((row) => Number.isNaN(row[3]!))).toBe(true);
    expect(result.est.every((row) => Number.isNaN(row[0]!) === false)).toBe(true);
    // NA at 20 for every curve and at 10 for group A's curves (A's last observed time is 9; R's timepoints gives NA
    // beyond a curve's observation): 6 in est and 6 in var (Claude, check-7)
    const expectedNa = [...result.est, ...result.var].flat().filter(Number.isNaN).length;
    expect(expectedNa).toBe(12);
    expect(format(result).match(/NA/g)).toHaveLength(expectedNa);
    const tables = toBlocks(result).filter((block) => block.type === "table");
    expect(tables).toHaveLength(2);
    for (const table of tables) {
      if (table.type !== "table") continue;
      expect(table.columns).toEqual(["2", "5", "10", "20"]);
      expect(table.cells).toHaveLength(4);
      expect(table.cells.every((row) => row[3] === "NA")).toBe(true);
    }
    const outside = timepoints(fit, [-1, 20]);
    expect(outside.times).toEqual([-1, 20]);
    expect(outside.est.every((row) => row.every(Number.isNaN))).toBe(true);
    expect(outside.var.every((row) => row.every(Number.isNaN))).toBe(true);
    expect(format(outside).match(/NA/g)).toHaveLength(16);
    const empty = timepoints(fit, []);
    expect(empty.times).toEqual([]);
    expect(format(empty)).toContain("Estimates:");
  });

  it("shows actual cumulative study counts and dots for heterogeneity with fewer than two studies", () => {
    const x = {
      studlab: ["study A", "study B"], action: "add",
      k: [1, 2], TE: [0.2, 0.3], seTE: [0.1, 0.1], lower: [0.0, 0.1], upper: [0.4, 0.5],
      pval: [0.04, 0.01], tau2: [NaN, 0.02], I2: [NaN, 0.25],
    };
    const out = format(x);
    expect(out).toContain("Adding study A (k=1)");
    expect(out).toContain("Adding study B (k=2)");
    expect(out).toContain("0.02");
    const table = toBlocks(x).find((block) => block.type === "table");
    expect(table?.type).toBe("table");
    if (table?.type === "table") {
      expect(table.cells[0]?.slice(4)).toEqual([".", ".", "."]);
      expect(table.cells[1]?.slice(4)).toEqual(["0.02", "0.1414", "25%"]);
    }
    const legacy = { ...x, k: undefined };
    expect(format(legacy)).toContain("Adding study A");
  });


  it("keeps k=0 as a valid cumulative count and suppresses heterogeneity only below k=2", () => {
    const x = {
      studlab: ["no usable studies", "one usable study", "two usable studies"], action: "add",
      k: [0, 1, 2], TE: [0.2, 0.25, 0.3], seTE: [0.1, 0.1, 0.1],
      lower: [0.0, 0.05, 0.1], upper: [0.4, 0.45, 0.5],
      pval: [0.04, 0.02, 0.01], tau2: [NaN, NaN, 0.02], I2: [NaN, NaN, 0.25],
    };
    const out = format(x);
    expect(out).toContain("Adding no usable studies (k=0)");
    expect(out).toContain("Adding one usable study (k=1)");
    expect(out).toContain("Adding two usable studies (k=2)");
    const table = toBlocks(x).find((block) => block.type === "table");
    expect(table?.type).toBe("table");
    if (table?.type === "table") {
      expect(table.cells[0]?.slice(4)).toEqual([".", ".", "."]);
      expect(table.cells[1]?.slice(4)).toEqual([".", ".", "."]);
      expect(table.cells[2]?.slice(4)).toEqual(["0.02", "0.1414", "25%"]);
    }
  });

  it("copies fit statistics through glmSummary and prints them once", () => {
    const fit = glm([1, 2, 3, 4, 5, 6], [0, 0, 1, 0, 1, 1], { family: "binomial" });
    const summary = glmSummary(fit);
    expect(summary.family).toBe(fit.family);
    expect(summary.nullDeviance).toBe(fit.nullDeviance);
    expect(summary.dfNull).toBe(fit.dfNull);
    expect(summary.deviance).toBe(fit.deviance);
    expect(summary.aic).toBe(fit.aic);
    expect(summary.iter).toBe(fit.iter);
    const out = format(summary);
    expect(out.match(/Coefficients:/g)).toHaveLength(1);
    expect(out.match(/Null deviance:/g)).toHaveLength(1);
    expect(out).toContain("Fisher scoring iterations:");
    expect(out).toContain("Dispersion parameter for binomial family:");
    const changedDispersion = glmSummary(fit, { dispersion: 2 });
    expect(changedDispersion.nullDeviance).toBe(summary.nullDeviance);
    expect(changedDispersion.deviance).toBe(summary.deviance);
    expect(changedDispersion.aic).toBe(summary.aic);
    expect(changedDispersion.iter).toBe(summary.iter);
    const quasi = format({ ...summary, family: "quasipoisson", statisticName: "t value", aic: NaN });
    expect(quasi).toContain("AIC: NA");
    expect(quasi).toContain("estimated as");
  });

  it("uses the refitted usable-study count for cumulative meta-analysis labels", () => {
    const fit = metagen([0.1, 0.2, 0.3], [0.1, 0.2, 0.3]);
    const cumulative = metacum(fit);
    expect(cumulative.k).toEqual([1, 2, 3]);
    const leaveOneOut = metainf(fit);
    expect(leaveOneOut.k).toEqual([2, 2, 2]);
    const out = format(cumulative);
    expect(out).toContain("(k=1)");
    expect(out).toContain("(k=2)");
  });

  it("keeps old serialized GLM summaries printable without fabricating new fit statistics", () => {
    const legacy = {
      coefNames: ["(Intercept)", "x"], estimate: [1, 2], stdError: [0.1, 0.2],
      statistic: [10, 10], pValue: [0.001, 0.001], statisticName: "z value",
    };
    const out = format(legacy);
    expect(out).toContain("Coefficients:");
    expect(out).not.toContain("undefined");
    expect(out).not.toContain("Null deviance");
  });

  it("uses explicit exponentiation modes and rejects conflicting legacy options", () => {
    const meta = {
      sm: "MD", k: 2, TE: [0.1, 0.2], seTE: [0.1, 0.1],
      "TE.common": 0.15, "seTE.common": 0.07, "lower.common": 0.01, "upper.common": 0.29,
      "statistic.common": 2.1, "pval.common": 0.03,
      "TE.random": 0.15, "seTE.random": 0.07, "lower.random": 0.01, "upper.random": 0.29,
      "statistic.random": 2.1, "pval.random": 0.03, "df.random": null,
      "seTE.predict": NaN, "lower.predict": NaN, "upper.predict": NaN,
      warnings: [],
    };
    const autoMd = format(meta);
    expect(autoMd).toContain("MD");
    expect(autoMd).toContain("0.15");
    const alwaysMd = format(meta, { exponentiate: "always", digits: 6 });
    expect(alwaysMd).toContain("exp(MD)");
    expect(alwaysMd).toContain("1.16183");
    expect(format({ ...meta, sm: "OR" }, { exponentiate: "auto", digits: 6 })).toContain("1.16183");
    const neverOr = format({ ...meta, sm: "OR" }, { exponentiate: "never" });
    expect(neverOr).toContain("lnOR");
    expect(neverOr).toContain("0.15");
    expect(format({ ...meta, sm: "unrecognized" }, { exponentiate: "always" })).toContain("exp(TE)");
    expect(format({ ...meta, sm: undefined }, { exponentiate: "always" })).toContain("exp(TE)");
    expect(format(meta, { backtransf: true })).toContain("0.15");
    expect(format({ ...meta, sm: "OR" }, { backtransf: true, digits: 6 })).toContain("1.16183");
    expect(format({ ...meta, sm: "OR" }, { backtransf: false })).toContain("lnOR");
    const influence = { sm: "MD", studlab: ["one"], action: "add", k: [2], TE: [0.2], seTE: [0.1],
      lower: [0.0], upper: [0.4], pval: [0.04], tau2: [0.01], I2: [0.2], warnings: [] };
    const influenceAlways = format(influence, { exponentiate: "always", digits: 6 });
    expect(influenceAlways).toContain("exp(MD)");
    expect(influenceAlways).toContain("1.2214");
    expect(format(influence, { exponentiate: "never" })).toContain("0.2");
    const subgroup = { sm: "MD", levels: ["A"], k: 2, "k.w": [2], "TE.common.w": [0.2], "seTE.common.w": [0.1],
      "lower.common.w": [0.0], "upper.common.w": [0.4], "TE.random.w": [0.2], "seTE.random.w": [0.1],
      "lower.random.w": [0.0], "upper.random.w": [0.4], "Q.w": [1], "I2.w": [0.2], "tau2.w": [0.01],
      "Q.b.common": 1, "Q.b.random": 1, "Q.w.common": 1, "df.Q.b": 1, "df.Q.w": 1,
      "pval.Q.b.common": 0.3, "pval.Q.b.random": 0.3, "pval.Q.w.common": 0.3, warnings: [] };
    const subgroupAlways = format(subgroup, { exponentiate: "always", digits: 6 });
    expect(subgroupAlways).toContain("exp(MD)");
    expect(subgroupAlways).toContain("1.2214");
    expect(format(subgroup, { exponentiate: "never" })).toContain("0.2");
    const trimfill = { k0: 1, side: "left", TE: [0.2], seTE: [0.1], filled: [false], meta,
      warnings: [] };
    const trimfillAlways = format(trimfill, { exponentiate: "always", digits: 6 });
    expect(trimfillAlways).toContain("exp(MD)");
    expect(trimfillAlways).toContain("1.16183");
    expect(() => format(meta, { exponentiate: "auto", backtransf: true })).toThrow(RangeError);
  });
});
