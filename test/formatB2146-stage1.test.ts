import { describe, expect, it } from "vitest";
import { format, localeJa } from "../src/entries/format.js";
import { glm, glmSummary } from "../src/models/glm.js";

describe("format 1.46.0 b2, stage 1", () => {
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

  it("prints a forecast with one interval level", () => {
    const x = { mean: [137.2237], lower: [[114.702]], upper: [[159.7454]], level: [90], time: [25] };
    expect(format(x)).toContain("Lo 90");
    expect(format(x)).toContain("Hi 90");
  });
});
