// format() and print() (rStats.js/format): the number formatting, the labels and the alignment, and the text of
// representative results in English and Japanese (snapshots; the intermediate blocks do not depend on the language).
import { describe, expect, it, vi } from "vitest";
import { anova, chisqTest, corTest, coxph, distSummary, fisherTest, glm, lm, metagen, pairwiseTTest, powerTTest, prcomp, rma, survdiff, survfit, tTest, TukeyHSD, wilcoxTest } from "../src/index.js";
import { lmer } from "../src/entries/mixed.js";
import { arima } from "../src/entries/timeseries.js";
import { emmeans, emmSummary } from "../src/entries/emmeans.js";
import { format, localeEn, localeJa, print, resolveText, toBlocks, type FormatLocale } from "../src/entries/format.js";
import { formatNumber } from "../src/format/number.js";
import { displayWidth, resolve } from "../src/format/render.js";

const ja = localeJa();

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
  it("looks a label up in the locale, then in English, then keeps the name as it is (1.44.2)", () => {
    expect(resolve({ label: "pValue" }, ja)).toBe("p 値");
    expect(resolve({ label: "power" }, { ...ja, labels: {} })).toBe("power");
    // (a name in no dictionary is a variable's or a level's: neither split into words nor changed)
    expect(resolve({ label: "fooBarDf" }, ja)).toBe("fooBarDf");
    expect(resolve({ label: "Sepal.Length" }, ja)).toBe("Sepal.Length");
    // (R's column names padded with spaces are looked up trimmed; the prototype's keys are not labels)
    expect(resolve({ label: "   Df" }, ja)).toBe("自由度");
    expect(resolve({ label: "constructor" }, ja)).toBe("constructor");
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
  it("lists what it leaves out (a hint for the programmer, from 1.40.1 outside the text), and shows it with full", () => {
    const fit = lm("y ~ x + g", data);
    const hints = (o?: { full: boolean }) => toBlocks(fit, o).flatMap((b) => (b.type === "note" && b.developer === true ? [b.text] : []));
    expect(hints()[0]).toMatch(/^Not shown: residuals, fittedValues/);
    expect(format(fit)).not.toContain("Not shown");
    expect(format(fit, { full: true })).toContain("residuals");
    expect(hints({ full: true })).toEqual([]);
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
  it("the hints for the programmer are English, outside format's text, and print writes them after it (1.40.1)", () => {
    const c = chisqTest([[12, 5, 9], [7, 11, 4], [3, 6, 10]]);
    const hint = "Not shown: observed, expected, residuals, stdres, ftResiduals (format(x, { full: true }) shows them)";
    expect(toBlocks(c).filter((b) => b.type === "note" && b.developer === true).map((b) => (b as { text: unknown }).text)).toEqual([hint]);
    for (const locale of [undefined, ja]) {
      const s = format(c, locale && { locale });
      expect(s).not.toContain("observed, expected");
      expect(format(c, { ...(locale && { locale }), as: "markdown" })).not.toContain("observed, expected");
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      print(c, locale && { locale });
      expect(log.mock.calls).toEqual([[s], [hint]]);
      log.mockRestore();
    }
    // a long table: that rows were left out is in the text, in the locale's words; how to show them is a hint
    const long = { values: Array.from({ length: 30 }, (_, i) => i + 0.5), labels: Array.from({ length: 30 }, (_, i) => `r${i}`), other: Array.from({ length: 30 }, (_, i) => i * 2) };
    const blocks = toBlocks(long);
    if (blocks.some((b) => b.type === "note" && b.developer !== true)) {
      expect(format(long, { locale: ja })).toMatch(/… ほか \d+ 行$/);
      expect(blocks.filter((b) => b.type === "note" && b.developer === true).map((b) => (b as { text: unknown }).text)).toContain("format(x, { full: true }) shows all the rows");
    }
  });
  it("never throws: a family's layout that fails falls back to the generic walk", () => {
    const odd = { pValue: 0.5, method: "a test", statistic: 1, estimate: { not: "numbers" }, confInt: [1], parameter: "x" };
    expect(() => format(odd)).not.toThrow();
    const cyc: Record<string, unknown> = { a: 1 };
    cyc.self = cyc;
    expect(format(cyc, { full: true })).toContain("<circular>");
    expect(format(new Map([["a", 1], ["b", 2]]))).toBe("a  1\nb  2");
    expect(format(null)).toBe("NA");
  });
});

// The families with a layout of their own, and the generic rules, in English and Japanese
describe("families", () => {
  const n = 24;
  const d = {
    y: Array.from({ length: n }, (_, i) => 3 + 0.4 * (i % 6) + ((i * 7) % 5) * 0.3 + (i % 3 === 0 ? 1 : 0)),
    x: Array.from({ length: n }, (_, i) => i % 6),
    g: Array.from({ length: n }, (_, i) => "abcd"[i % 4]!),
    s: Array.from({ length: n }, (_, i) => `s${Math.floor(i / 4)}`),
    time: Array.from({ length: n }, (_, i) => 1 + ((i * 13) % 17)),
    status: Array.from({ length: n }, (_, i) => (i % 3 === 0 ? 0 : 1)),
  };
  const cases: [string, () => unknown][] = [
    ["lmer", () => lmer("y ~ x + (1 | s)", d)],
    ["coxph", () => coxph("Surv(time, status) ~ x", d)],
    ["survfit", () => survfit("Surv(time, status) ~ g", d)],
    ["survdiff", () => survdiff(d.time, d.status, d.g)],
    ["rma", () => rma([0.1, 0.3, 0.25, 0.5, 0.05], [0.01, 0.0144, 0.04, 0.0225, 0.01])],
    ["metagen", () => metagen([0.1, 0.3, 0.25, 0.5, 0.05], [0.1, 0.12, 0.2, 0.15, 0.1])],
    ["TukeyHSD", () => TukeyHSD(d.y, d.g)],
    ["pairwiseTTest", () => pairwiseTTest(d.y, d.g)],
    ["powerTTest", () => powerTTest({ n: 20, delta: 1 })],
    ["emmeans", () => emmeans(lm("y ~ g", d), "~ g")],
    ["emmSummary", () => emmSummary(emmeans(lm("y ~ g", d), "~ g"))],
    ["arima", () => arima(d.y, { order: [1, 0, 0] })],
    ["prcomp", () => prcomp([[1, 2], [2, 3.5], [3, 3], [4, 6], [5, 5.5]])],
    ["a data frame", () => ({ g: ["a", "b", "c"], n: [3, 5, 2], share: [0.3, 0.5, 0.2] })],
  ];
  for (const [name, f] of cases) {
    it(name, () => {
      const v = f();
      expect(format(v)).toMatchSnapshot();
      expect(format(v, { locale: ja })).toMatchSnapshot();
    });
  }
  it("cuts a long table and says how many rows are left", () => {
    const s = format({ i: Array.from({ length: 60 }, (_, k) => k), v: Array.from({ length: 60 }, (_, k) => k / 2) });
    expect(s).toContain("… 10 more rows");
  });
});



// The edges of the numbers shown (HANDOFF's C, 2026-12-10, session 68)
describe("format: the edges of the numbers", () => {
  it("keeps the other rows of a coefficient table with an aliased coefficient (its row NA, as R; NaN before 1.44.2)", () => {
    const s = format(lm("y ~ x1 + x2", { y: [1, 3, 2, 5, 4, 7], x1: [1, 2, 3, 4, 5, 6], x2: [2, 4, 6, 8, 10, 12] }));
    expect(s).toMatch(/estimate\s+standard error\s+t value\s+p-value/);
    expect(s).toMatch(/x1\s+1\.029\s+0\.2624\s+3\.92\s+0\.01725/);
    expect(s).toMatch(/x2\s+NA\s+NA\s+NA\s+NA$/m);
  });
  it("writes a p-value below the floor as \"p-value < 0.0001\", not \"= <\" (English and Japanese)", () => {
    const t = chisqTest([[1000, 10], [10, 1000]]);
    expect(format(t)).toContain("p-value < 0.0001");
    expect(format(t, { locale: localeJa() })).toContain("p 値 < 0.0001");
    expect(format(t)).not.toContain("= <");
    expect(format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]))).toMatch(/p-value = 0\.0\d/);
  });
  it("stops on digits that are not a whole number from 1 to 22 (it gave an empty text) and on a locale that is a string", () => {
    for (const digits of [0, -1, 2.5, 23, 101, NaN, Infinity]) {
      expect(() => format({ a: Math.PI }, { digits }), String(digits)).toThrow(RangeError);
      expect(() => toBlocks({ a: Math.PI }, { digits }), String(digits)).toThrow(RangeError);
    }
    expect(format({ a: Math.PI }, { digits: 22 })).toContain("3.141592653589793115998");
    expect(() => format({ a: 1 }, { locale: "ja" as never })).toThrow(/locale object such as localeJa/);
    expect(() => print({ a: 1 }, { locale: "ja" as never })).toThrow(TypeError);
  });
  it("shows the two limits of a tiny confidence interval apart", () => {
    const s = format(tTest([1, 1.0000001, 1.0000002, 1.0000001], { mu: 0 }));
    const limits = s.split("\n")[s.split("\n").findIndex((l) => l.includes("confidence interval")) + 1]!.trim().split(/\s+/);
    expect(limits[0]).not.toBe(limits[1]);
    expect(Number(limits[0])).toBeLessThan(Number(limits[1]));
  });
  it("writes a number rounded up to 1e6 as the numbers from 1e6 are", () => {
    expect(formatNumber(999999.7)).toBe("1e+06");
    expect(formatNumber(999999.4)).toBe("999999");
    expect(formatNumber(-999999.7)).toBe("-1e+06");
    expect(formatNumber(1000000.3)).toBe("1e+06");
  });
});

// The English words and the resolution of the blocks' texts, for a renderer of one's own (1.41.1)
describe("localeEn and resolveText", () => {
  const t = tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]);
  it("localeEn is format's default", () => {
    expect(format(t, { locale: localeEn() })).toBe(format(t));
    expect(localeEn().labels.pValue).toBe("p-value");
  });
  it("resolves every text of the blocks as format writes it, in English and Japanese", () => {
    for (const locale of [undefined, localeJa()]) {
      const lines = toBlocks(t).flatMap((b) => (b.type === "title" || b.type === "line" ? [resolveText(b.text, locale)] : []));
      const text = format(t, locale === undefined ? {} : { locale });
      for (const l of lines) expect(text).toContain(l);
    }
    expect(resolveText({ label: "pValue" }, localeJa())).toBe("p 値");
    expect(resolveText({ term: "Welch Two Sample t-test" }, localeJa())).toBe("Welch の 2 標本 t 検定");
    expect(resolveText({ msg: "confInt", params: { level: "95" } })).toBe("95 percent confidence interval:");
    expect(resolveText({ join: ["a", { label: "pValue" }], sep: " / " })).toBe("a / p-value");
    expect(resolveText({ explain: "pValue", family: "htest" }, localeJa())).toBe("検定の p 値です。");
    expect(resolveText("as it is")).toBe("as it is");
  });
  it("takes a word the locale lacks from English, and stops on a locale that is not an object", () => {
    const mine: FormatLocale = { tag: "x", labels: {}, messages: {}, terms: {} };
    expect(resolveText({ label: "pValue" }, mine)).toBe("p-value");
    expect(() => resolveText({ label: "pValue" }, "ja" as never)).toThrow(/locale object such as localeJa/);
  });
});
