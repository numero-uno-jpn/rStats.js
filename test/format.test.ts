// format() and print() (rStats.js/format): the number formatting, the labels and the alignment, and the text of
// representative results in English and Japanese (snapshots; the intermediate blocks do not depend on the language).
import { describe, expect, it, vi } from "vitest";
import { anova, chisqTest, corTest, distSummary, fisherTest, glm, lm, tTest, wilcoxTest } from "../src/index.js";
import { format, localeJa, print, toBlocks, type FormatLocale } from "../src/entries/format.js";
import { formatNumber } from "../src/format/number.js";

const ja = localeJa();
import { displayWidth, resolve } from "../src/format/render.js";

const x = [5.1, 4.9, 6.2, 5.8, 6.0, 5.5, 5.3, 6.1];
const y = [4.1, 4.5, 5.0, 4.8, 5.2, 4.4, 4.9, 5.6];
const data = { y: [1.2, 2.3, 2.9, 4.1, 5.2, 5.8, 7.1, 8.3], x: [1, 2, 3, 4, 5, 6, 7, 8], g: ["a", "b", "a", "b", "a", "b", "a", "b"], k: [0, 1, 0, 1, 1, 1, 0, 1] };

describe("formatNumber", () => {
  it("gives a few significant digits, integers in full and scientific notation outside [1e-4, 1e6)", () => {
    expect(formatNumber(3.327201567424232)).toBe("3.327");
    expect(formatNumber(0.0049870920936890915)).toBe("0.004987");
    expect(formatNumber(14)).toBe("14");
    expect(formatNumber(13.995193135912533)).toBe("14");
    expect(formatNumber(0.5)).toBe("0.5");
    expect(formatNumber(123456.7)).toBe("123457");
    expect(formatNumber(2.1407875011132464e-6)).toBe("2.141e-06");
    expect(formatNumber(1.5e300)).toBe("1.5e+300");
    expect(formatNumber(NaN)).toBe("NaN");
    expect(formatNumber(-Infinity)).toBe("-Inf");
    expect(formatNumber(Math.PI, 7)).toBe("3.141593");
  });
});

describe("labels and alignment", () => {
  it("looks a label up in the locale, then in English, then splits the property's name", () => {
    expect(resolve({ label: "pValue" }, ja)).toBe("p 値");
    expect(resolve({ label: "power" }, { ...ja, labels: {} })).toBe("power");
    expect(resolve({ label: "residDf" }, ja)).toBe("resid df");
    expect(resolve({ label: "pval.Q" }, ja)).toBe("pval Q");
    expect(resolve({ label: "F value" }, { tag: "xx", labels: {}, messages: {}, terms: {} })).toBe("F value");
  });
  it("counts East Asian wide characters as two columns", () => {
    expect(displayWidth("p 値")).toBe(4);
    expect(displayWidth("推定値")).toBe(6);
  });
  it("takes a locale of one's own", () => {
    const de: FormatLocale = { tag: "de", labels: { pValue: "p-Wert" }, messages: { estimates: "Schätzwerte:" }, terms: { "Welch Two Sample t-test": "Welch-t-Test" } };
    const s = format(tTest(x, y), { locale: de });
    expect(s).toContain("Welch-t-Test");
    expect(s).toContain("p-Wert = 0.004987");
    expect(s).toContain("Schätzwerte:");
    // what the locale lacks comes from English
    expect(s).toContain("95 percent confidence interval:");
  });
});

describe("format", () => {
  it("a test as R prints it, in English and Japanese, with explanations, and as Markdown", () => {
    const t = tTest(x, y);
    expect(format(t)).toMatchSnapshot();
    expect(format(t, { locale: ja })).toMatchSnapshot();
    expect(format(t, { locale: ja, explain: true })).toMatchSnapshot();
    expect(format(t, { as: "markdown", locale: ja })).toMatchSnapshot();
  });
  it("other tests", () => {
    expect(format(chisqTest([[10, 20], [30, 15]]), { locale: ja })).toMatchSnapshot();
    expect(format(wilcoxTest(x, y), { locale: ja })).toMatchSnapshot();
    expect(format(fisherTest([[3, 1], [1, 3]]), { locale: ja })).toMatchSnapshot();
    expect(format(corTest(x, y))).toMatchSnapshot();
  });
  it("fitted models and an analysis-of-variance table", () => {
    const fit = lm("y ~ x + g", data);
    expect(format(fit)).toMatchSnapshot();
    expect(format(fit, { locale: ja })).toMatchSnapshot();
    expect(format(anova(fit), { locale: ja })).toMatchSnapshot();
    expect(format(glm("k ~ x", data, { family: "binomial" }), { locale: ja })).toMatchSnapshot();
    expect(format(fit, { as: "markdown" })).toMatchSnapshot();
  });
  it("any other object field by field, and plain vectors", () => {
    expect(format(distSummary("gamma", { shape: 2.5, rate: 2 }), { locale: ja })).toMatchSnapshot();
    expect(format([1.5, 2.25, 1e-7])).toBe("1.5  2.25  1e-07");
    expect(format({ a: 1, b: "x", c: true }, { locale: ja })).toBe("a  1\nb  x\nc  はい");
  });
  it("lists what it leaves out, and shows it with full", () => {
    const fit = lm("y ~ x + g", data);
    expect(format(fit)).toContain("Not shown: residuals, fittedValues");
    const all = format(fit, { full: true });
    expect(all).toContain("residuals");
    expect(all).not.toContain("Not shown");
  });
  it("the blocks do not depend on the language", () => {
    expect(toBlocks(tTest(x, y))).toEqual(toBlocks(tTest(x, y), { locale: ja }));
  });
  it("print writes the text to the console", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    print(tTest(x, y), { locale: ja });
    expect(log).toHaveBeenCalledWith(format(tTest(x, y), { locale: ja }));
    log.mockRestore();
  });
});
