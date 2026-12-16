import { describe, expect, it } from "vitest";
import { format, localeEn, localeJa, toBlocks } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";
import { glm, glmSummary } from "../src/models/glm.js";

describe("format 1.46.0 b2, stage 1", () => {
  it("has the forecast headings in all eight locales", () => {
    for (const locale of [localeEn(), localeJa(), localeZh(), localeKo(), localeEs(), localeDe(), localeFr(), localePt()]) {
      expect(locale.messages.forecastPoint).toBeTruthy();
      expect(locale.messages.forecastLower).toBeTruthy();
      expect(locale.messages.forecastUpper).toBeTruthy();
    }
  });

  it("prints { rows, cols, values } as a named table", () => {
    const x = { rows: ["r1", "r2"], cols: ["c1", "c2"], values: [[1, 2], [3, 4]] };
    const en = format(x);
    const ja = format(x, { locale: localeJa() });
    for (const s of [en, ja]) {
      expect(s).toContain("r1");
      expect(s).toContain("r2");
      expect(s).toContain("c1");
      expect(s).toContain("c2");
    }
    expect(en).toContain("3");
    const blocks = toBlocks(x);
    expect(blocks[0]?.type).toBe("table");
    if (blocks[0]?.type === "table") {
      expect(blocks[0].rowNames).toEqual(["r1", "r2"]);
      expect(blocks[0].columns).toEqual(["c1", "c2"]);
      expect(blocks[0].cells).toEqual([["1", "2"], ["3", "4"]]);
    }
  });

  it("uses coefficient names in glmSummary and keeps covariance for full output", () => {
    const data = {
      y: [0, 1, 0, 1, 0, 1, 1, 0, 1, 0],
      x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      g: ["a", "b", "a", "b", "a", "b", "a", "b", "a", "b"],
    };
    const s = glmSummary(glm("y ~ x + g", data, { family: "binomial" }));
    const en = format(s);
    const ja = format(s, { locale: localeJa() });
    expect(en).toContain("(Intercept)");
    expect(en).toContain("gb");
    expect(ja).toContain("(Intercept)");
    expect(ja).toContain("gb");
    const table = toBlocks(s).find((b) => b.type === "table");
    expect(table?.type === "table" ? table.rowNames : undefined).toEqual(["(Intercept)", "x", "gb"]);
    expect(en).not.toContain("covUnscaled");
    expect(en).not.toContain("covScaled");
    expect(format(s, { full: true })).toContain("covUnscaled");
  });

  it("prints point forecasts and paired intervals for every level", () => {
    const x = {
      mean: [137.2237, 135.4398, 134.2935],
      lower: [[119.6764, 110.3874], [114.5823, 103.54101], [112.2136, 100.52524]],
      upper: [[154.771, 164.06], [156.2973, 167.3386], [156.3734, 168.0618]],
      level: [80, 95],
      time: [25, 26, 27],
    };
    const en = format(x);
    const ja = format(x, { locale: localeJa() });
    expect(en).toContain("Point Forecast");
    expect(en).toContain("Lo 80");
    expect(en).toContain("Hi 80");
    expect(en).toContain("Lo 95");
    expect(en).toContain("Hi 95");
    expect(en).toContain("137.2");
    expect(ja).toContain("予測値");
    expect(ja).toContain("下限 80");
    expect(ja).toContain("上限 95");
  });

  it("prints a forecast with one interval level and preserves string time labels", () => {
    const x = { mean: [137.2237, 135.4398], lower: [[114.702], [108.6695]], upper: [[159.7454], [162.2101]], level: [90], time: ["2027 Q1", "2027 Q2"] };
    const blocks = toBlocks(x);
    const table = blocks.find((b) => b.type === "table");
    expect(table?.type === "table" ? table.rowNames : undefined).toEqual(["2027 Q1", "2027 Q2"]);
    expect(format(x)).toContain("Lo 90");
    expect(format(x)).toContain("Hi 90");
  });

  it("keeps a zero-rank glm summary recognizable", () => {
    const fit = glm([[0], [0], [0], [0]], [0, 1, 0, 1], { family: "binomial", intercept: false });
    const summary = glmSummary(fit);
    expect(summary.coefNames).toEqual([]);
    expect(toBlocks(summary).some((b) => b.type === "table")).toBe(true);
  });
});
